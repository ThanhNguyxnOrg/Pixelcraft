#!/usr/bin/env node
/**
 * Zero-dependency Universal Multi-Agent Verification Hook for Pixelcraft.
 *
 * Works across native agent hook runtimes AND universal Git pre-commit fallback:
 *   - Claude Code (`--host claude`, `.claude/settings.json` / plugin `hooks/hooks.json` Stop)
 *   - Cursor (`--host cursor`, `.cursor/hooks.json` stop -> `{"followup_message":"..."}`)
 *   - Gemini CLI (`--host gemini`, `.gemini/settings.json` AfterAgent -> `{"decision":"deny",...}`)
 *   - GitHub Copilot (`--host copilot`, `.github/hooks/pixelcraft.json` agentStop -> `{"decision":"block",...}`)
 *   - OpenAI Codex (`--host codex`, `.codex/hooks.json` Stop -> `{"decision":"block",...}`)
 *   - Factory Droid (`--host droid`, `.factory/hooks.json` Stop -> `{"decision":"block",...}`)
 *   - Cline (`--host cline`, `.clinerules/hooks/TaskComplete` -> `{"cancel":true,...}`)
 *   - Kiro (`--host kiro`, `.kiro/hooks/pixelcraft-verify.json` Stop -> stderr + exit 2)
 *   - Windsurf (`--host windsurf`, `.windsurf/hooks.json` post_cascade_response -> stderr + exit 2)
 *   - Universal Git fallback (`--host git`, `.git/hooks/pre-commit` -> stderr + exit 1; covers OpenCode, Roo, Devin, Antigravity, etc.)
 *
 * Behavior:
 *   1. Zero noise on non-UI tasks: passes cleanly unless `.pixelcraft/acceptance.json`
 *      or `.pixelcraft/verify-gate.json` exists in the active workspace directory.
 *   2. Anti-infinite-loop safety: normalizes workspace root & session ID across host
 *      stdin JSON payloads and caps consecutive forced-fix retries via
 *      `.pixelcraft/.stop-hook-state.json` (default `maxAutoRetries = 3`).
 *   3. Executes `verify-loop.mjs --allow-not-checked --json` across all supported
 *      tech stacks & surfaces (web, mobile, desktop, tui, email, document, data-apps,
 *      game-ui, extensions, chat-ui, constrained, spatial, media, brandkit).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const verifyLoopScript = path.join(repoRoot, 'skills', 'pixelcraft-visual-qa', 'scripts', 'verify-loop.mjs');
const DEFAULT_MAX_RETRIES = 3;
const VALID_HOSTS = new Set([
  'auto', 'claude', 'cursor', 'gemini', 'copilot', 'codex', 'windsurf', 'kiro', 'cline', 'droid', 'git',
]);

function help() {
  return `Usage: node scripts/pixelcraft-stop-hook.mjs [--host NAME] [--cwd DIR] [--dry-run] [--help]

Universal multi-agent verification hook for Pixelcraft.
Reads optional hook event JSON from stdin across Claude Code, Cursor, Gemini CLI,
GitHub Copilot, OpenAI Codex, Factory Droid, Cline, Kiro, Windsurf, or runs directly
as a Git pre-commit hook (--host git).

Passes silently when the workspace has neither .pixelcraft/acceptance.json nor
.pixelcraft/verify-gate.json. Otherwise runs verify-loop.mjs --allow-not-checked
and emits the target host's native block/follow-up contract until blocking checks pass
(capped at maxAutoRetries=3 consecutive cycles on agent hosts to prevent infinite loops).

Options:
  --host NAME   Hook host protocol: auto|claude|cursor|gemini|copilot|codex|windsurf|kiro|cline|droid|git (default: auto)
  --cwd DIR     Override workspace directory instead of stdin payload cwd / process.cwd()
  --dry-run     Evaluate verification without mutating .pixelcraft/.stop-hook-state.json
  --help        Show this help`;
}

function parseCli(argv) {
  const opts = { help: false, dryRun: false, cwd: '', host: 'auto' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--cwd') {
      if (!argv[i + 1]) throw new Error('--cwd requires a directory path');
      opts.cwd = argv[++i];
    } else if (arg.startsWith('--cwd=')) opts.cwd = arg.slice('--cwd='.length);
    else if (arg === '--host') {
      if (!argv[i + 1]) throw new Error('--host requires a host name');
      opts.host = argv[++i].toLowerCase();
    } else if (arg.startsWith('--host=')) opts.host = arg.slice('--host='.length).toLowerCase();
    else throw new Error(`unknown option: ${arg}`);
  }
  if (!VALID_HOSTS.has(opts.host)) {
    throw new Error(`invalid --host '${opts.host}'; expected one of ${[...VALID_HOSTS].join(', ')}`);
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

function detectHost(explicitHost, payload) {
  if (explicitHost && explicitHost !== 'auto') return explicitHost;
  if (payload && typeof payload === 'object') {
    if ('clineVersion' in payload || 'hookName' in payload || 'workspaceRoots' in payload || 'taskId' in payload) return 'cline';
    if ('agent_action_name' in payload) return 'windsurf';
    if ('workspace_roots' in payload || 'conversation_id' in payload || 'loop_count' in payload) return 'cursor';
    if (payload.hook_event_name === 'AfterAgent') return 'gemini';
    if ('sessionId' in payload && !('session_id' in payload)) return 'copilot';
  }
  return 'claude';
}

function resolveWorkspaceDir(opts, payload) {
  const candidates = [
    opts.cwd,
    payload?.cwd,
    Array.isArray(payload?.workspace_roots) ? payload.workspace_roots[0] : '',
    Array.isArray(payload?.workspaceRoots) ? payload.workspaceRoots[0] : '',
    payload?.working_directory,
    process.cwd(),
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return path.resolve(candidate.trim());
    }
  }
  return process.cwd();
}

function resolveSessionId(payload) {
  const raw = payload?.session_id
    || payload?.sessionId
    || payload?.conversation_id
    || payload?.taskId
    || payload?.trajectory_id
    || 'default';
  return String(raw);
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function emitAllow(host) {
  if (host === 'cline') {
    process.stdout.write(`${JSON.stringify({ cancel: false })}\n`);
  } else if (host === 'cursor' || host === 'gemini') {
    process.stdout.write('{}\n');
  }
  // claude, copilot, codex, droid, kiro, windsurf, git: silent exit 0
}

function emitBlock(host, reason, summary) {
  if (host === 'cursor') {
    process.stdout.write(`${JSON.stringify({ followup_message: reason })}\n`);
    return;
  }
  if (host === 'gemini') {
    process.stdout.write(`${JSON.stringify({
      decision: 'deny',
      reason,
      systemMessage: `Pixelcraft verification blocked completion: ${summary}`,
    })}\n`);
    return;
  }
  if (host === 'cline') {
    process.stdout.write(`${JSON.stringify({
      cancel: true,
      errorMessage: reason,
      contextModification: `Fix all Pixelcraft verification failures (${summary}) and re-run pixelcraft verify before completing.`,
    })}\n`);
    return;
  }
  if (host === 'kiro' || host === 'windsurf') {
    console.error(reason);
    process.exitCode = 2;
    return;
  }
  if (host === 'git') {
    console.error(`Pixelcraft pre-commit verification BLOCKED commit: ${summary}. Fix every failing item and re-run \`pixelcraft verify\` before committing (or bypass emergency commits with --no-verify).`);
    process.exitCode = 1;
    return;
  }
  // Standard Stop / agentStop JSON contract: claude, copilot, codex, droid
  process.stdout.write(`${JSON.stringify({ decision: 'block', reason })}\n`);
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
  const host = detectHost(opts.host, payload);

  // Never re-prompt Cursor if the user explicitly aborted or the turn errored out
  if (host === 'cursor' && (payload.status === 'aborted' || payload.status === 'error')) {
    emitAllow(host);
    return;
  }

  const workspaceDir = resolveWorkspaceDir(opts, payload);
  const pixelcraftDir = path.join(workspaceDir, '.pixelcraft');
  const acceptanceFile = path.join(pixelcraftDir, 'acceptance.json');
  const gateConfigFile = path.join(pixelcraftDir, 'verify-gate.json');

  // Zero noise on non-UI projects with no Pixelcraft verification manifest
  if (!fs.existsSync(acceptanceFile) && !fs.existsSync(gateConfigFile)) {
    emitAllow(host);
    return;
  }

  const gateConfig = readJsonSafe(gateConfigFile, {});
  const maxAutoRetries = Number.isInteger(gateConfig.maxAutoRetries) && gateConfig.maxAutoRetries > 0
    ? gateConfig.maxAutoRetries
    : DEFAULT_MAX_RETRIES;

  const stateFile = path.join(pixelcraftDir, '.stop-hook-state.json');
  const sessionId = resolveSessionId(payload);
  const prevState = readJsonSafe(stateFile, { sessionId, attempts: 0 });
  const priorAttempts = prevState.sessionId === sessionId && Number.isInteger(prevState.attempts)
    ? prevState.attempts
    : 0;

  if (host !== 'git') {
    const cursorLoopCapped = host === 'cursor'
      && typeof payload.loop_count === 'number'
      && payload.loop_count >= maxAutoRetries;
    const stopActiveCapped = Boolean(payload.stop_hook_active) && priorAttempts >= maxAutoRetries;
    const statelessHostCapped = ['cursor', 'gemini', 'cline', 'kiro', 'windsurf'].includes(host)
      && priorAttempts >= maxAutoRetries;
    if (cursorLoopCapped || stopActiveCapped || statelessHostCapped) {
      console.error(`pixelcraft-stop-hook (${host}): reached maxAutoRetries (${maxAutoRetries}) for session '${sessionId}'; allowing stop to avoid an infinite loop. Review remaining failures manually.`);
      emitAllow(host);
      return;
    }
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
  if (gateConfig.tuiInput) verifyArgs.push('--tui-input', String(gateConfig.tuiInput));
  if (gateConfig.tuiCmd) verifyArgs.push('--tui-cmd', String(gateConfig.tuiCmd));
  if (gateConfig.tuiCols) verifyArgs.push('--tui-cols', String(gateConfig.tuiCols));
  if (gateConfig.expectJson) verifyArgs.push('--expect-json');
  if (gateConfig.emailPlaintext) verifyArgs.push('--email-plaintext', String(gateConfig.emailPlaintext));
  if (gateConfig.emailHeaders) verifyArgs.push('--email-headers', String(gateConfig.emailHeaders));
  if (gateConfig.pdfPrepress) verifyArgs.push('--pdf-prepress');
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
    emitAllow(host);
    return;
  }

  let report = null;
  try {
    report = JSON.parse((res.stdout || '').trim());
  } catch {
    report = null;
  }

  const nextAttempts = priorAttempts + 1;
  if (!opts.dryRun && host !== 'git') {
    try {
      fs.mkdirSync(pixelcraftDir, { recursive: true });
      fs.writeFileSync(stateFile, `${JSON.stringify({
        host,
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
  const reason = `Pixelcraft Verification Gate BLOCKED completion (attempt ${nextAttempts}/${maxAutoRetries}): ${summary}. Fix every failing item and re-run \`pixelcraft verify\` before finishing.`;
  emitBlock(host, reason, summary);
}

try {
  main();
} catch (error) {
  console.error(`pixelcraft-stop-hook: ${error.message}`);
  process.exit(1);
}
