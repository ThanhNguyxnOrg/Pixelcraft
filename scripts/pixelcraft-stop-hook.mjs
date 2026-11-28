#!/usr/bin/env node
/**
 * Zero-dependency Claude Code Stop Hook for Pixelcraft verification enforcement.
 *
 * Behavior:
 *   1. Zero noise on non-UI tasks: exits 0 silently unless `.pixelcraft/acceptance.json`
 *      or `.pixelcraft/verify-gate.json` exists in the active workspace `cwd`.
 *   2. Anti-infinite-loop safety: reads Claude Code Stop hook JSON from stdin (`cwd`,
 *      `stop_hook_active`, `session_id`) and caps consecutive forced-fix retries via
 *      `.pixelcraft/.stop-hook-state.json` (default `maxAutoRetries = 3`).
 *   3. Executes `verify-loop.mjs --allow-not-checked --json` (so unavailable physical
 *      devices never deadlock, while any blocking P0-P2 scan, Design Theater drift,
 *      platform check failure, Rule #0.3 violation, fail/pending row, or rubric < 90
 *      blocks completion!).
 *   4. On failure, prints official Claude Code Stop hook JSON to stdout:
 *      `{"decision":"block","reason":"..."}` and exits 0 so Claude resumes & fixes!
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const verifyLoopScript = path.join(repoRoot, 'skills', 'pixelcraft-visual-qa', 'scripts', 'verify-loop.mjs');
const DEFAULT_MAX_RETRIES = 3;

function help() {
  return `Usage: node scripts/pixelcraft-stop-hook.mjs [--cwd DIR] [--dry-run] [--help]

Claude Code Stop hook for Pixelcraft verification enforcement.
Reads optional hook event JSON from stdin ({ cwd, stop_hook_active, session_id }).
Silently exits 0 when the workspace has neither .pixelcraft/acceptance.json nor
.pixelcraft/verify-gate.json. Otherwise runs verify-loop.mjs --allow-not-checked
and emits {"decision":"block","reason":"..."} on stdout until blocking checks pass
(capped at maxAutoRetries=3 consecutive stop-hook cycles to prevent infinite loops).

Options:
  --cwd DIR     Override workspace directory instead of stdin payload cwd / process.cwd()
  --dry-run     Evaluate verification without mutating .pixelcraft/.stop-hook-state.json
  --help        Show this help`;
}

function parseCli(argv) {
  const opts = { help: false, dryRun: false, cwd: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--cwd') {
      if (!argv[i + 1]) throw new Error('--cwd requires a directory path');
      opts.cwd = argv[++i];
    } else if (arg.startsWith('--cwd=')) opts.cwd = arg.slice('--cwd='.length);
    else throw new Error(`unknown option: ${arg}`);
  }
  return opts;
}

function readStdinJson() {
  if (process.stdin.isTTY) return {};
  try {
    const raw = fs.readFileSync(0, 'utf8').trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function summarizeReport(report) {
  if (!report || typeof report !== 'object') return 'verification failed';
  const parts = [];
  const dirIssues = report.directionConformance?.issues || [];
  if (dirIssues.length > 0) {
    parts.push(`direction(${dirIssues.length}: ${dirIssues.slice(0, 2).map((i) => i.rule).join(', ')})`);
  }
  const slopBlocking = report.slopScan?.counts?.blocking || 0;
  if (slopBlocking > 0) {
    const rules = [...new Set((report.slopScan?.findings || []).map((f) => f.rule))].slice(0, 3);
    parts.push(`slop-scan(${slopBlocking} blocking: ${rules.join(', ')})`);
  }
  for (const pc of report.platformChecks || []) {
    if (pc.status === 'fail') {
      parts.push(`${pc.tool}(${pc.findings?.length || 1} issue(s))`);
    }
  }
  if (report.acceptance?.status === 'fail') {
    const accRules = (report.acceptance.issues || []).slice(0, 3).map((i) => `${i.id}:${i.rule}`);
    parts.push(`acceptance(${report.acceptance.issues?.length || 1}: ${accRules.join(', ')})`);
  }
  if (report.finishGate?.status === 'fail') {
    parts.push(`finish-gate(${report.finishGate.gateStatus || 'FAIL'})`);
  }
  if (report.monotonic?.monotonicRegression) {
    parts.push(`REGRESSION(+${report.monotonic.delta} vs prior round)`);
  }
  return parts.join('; ') || `${report.totalBlocking || 1} blocking defect(s)`;
}

function main() {
  const opts = parseCli(process.argv.slice(2));
  if (opts.help) {
    console.log(help());
    return;
  }

  const payload = readStdinJson();
  const workspaceDir = path.resolve(opts.cwd || payload.cwd || process.cwd());
  const pixelcraftDir = path.join(workspaceDir, '.pixelcraft');
  const acceptanceFile = path.join(pixelcraftDir, 'acceptance.json');
  const gateConfigFile = path.join(pixelcraftDir, 'verify-gate.json');

  // Silent passthrough on non-UI projects with no Pixelcraft verification manifest
  if (!fs.existsSync(acceptanceFile) && !fs.existsSync(gateConfigFile)) {
    return;
  }

  const gateConfig = readJsonSafe(gateConfigFile, {});
  const maxAutoRetries = Number.isInteger(gateConfig.maxAutoRetries) && gateConfig.maxAutoRetries > 0
    ? gateConfig.maxAutoRetries
    : DEFAULT_MAX_RETRIES;

  const stateFile = path.join(pixelcraftDir, '.stop-hook-state.json');
  const sessionId = String(payload.session_id || 'default');
  const prevState = readJsonSafe(stateFile, { sessionId, attempts: 0 });
  const priorAttempts = prevState.sessionId === sessionId && Number.isInteger(prevState.attempts)
    ? prevState.attempts
    : 0;

  if (payload.stop_hook_active && priorAttempts >= maxAutoRetries) {
    console.error(`pixelcraft-stop-hook: reached maxAutoRetries (${maxAutoRetries}) for session '${sessionId}'; allowing stop to avoid an infinite loop. Review remaining failures manually.`);
    return;
  }

  const verifyArgs = [
    verifyLoopScript,
    '--target', String(gateConfig.target || '.'),
    '--allow-not-checked',
    '--json',
  ];
  if (gateConfig.platform) verifyArgs.push('--platform', String(gateConfig.platform));
  if (gateConfig.direction) verifyArgs.push('--direction', String(gateConfig.direction));
  if (gateConfig.tokens) verifyArgs.push('--tokens', String(gateConfig.tokens));
  if (gateConfig.acceptance) verifyArgs.push('--acceptance', String(gateConfig.acceptance));
  if (gateConfig.evidence) verifyArgs.push('--evidence', String(gateConfig.evidence));
  if (gateConfig.waivers) verifyArgs.push('--waivers', String(gateConfig.waivers));
  if (gateConfig.failOn) verifyArgs.push('--fail-on', String(gateConfig.failOn));
  if (gateConfig.requireRubric) verifyArgs.push('--require-rubric');
  if (opts.dryRun) verifyArgs.push('--no-history');

  const res = spawnSync(process.execPath, verifyArgs, {
    cwd: workspaceDir,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });

  if (res.status === 0) {
    if (!opts.dryRun && fs.existsSync(stateFile)) {
      try {
        fs.rmSync(stateFile, { force: true });
      } catch {
        // Ignore cleanup error
      }
    }
    return;
  }

  let report = null;
  try {
    report = JSON.parse((res.stdout || '').trim());
  } catch {
    report = null;
  }

  const nextAttempts = priorAttempts + 1;
  if (!opts.dryRun) {
    try {
      fs.mkdirSync(pixelcraftDir, { recursive: true });
      fs.writeFileSync(stateFile, `${JSON.stringify({
        sessionId,
        attempts: nextAttempts,
        updatedAt: new Date().toISOString(),
        lastVerdict: report?.verdict || 'BLOCKED_FIX_AND_RERUN',
      }, null, 2)}\n`, 'utf8');
    } catch {
      // Non-fatal
    }
  }

  const summary = summarizeReport(report);
  const output = {
    decision: 'block',
    reason: `Pixelcraft Verification Gate BLOCKED completion (attempt ${nextAttempts}/${maxAutoRetries}): ${summary}. Fix every failing item and re-run \`pixelcraft verify\` before finishing.`,
  };
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

try {
  main();
} catch (error) {
  console.error(`pixelcraft-stop-hook: ${error.message}`);
  process.exit(1);
}
