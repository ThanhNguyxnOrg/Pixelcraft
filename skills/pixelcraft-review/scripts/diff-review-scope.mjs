#!/usr/bin/env node
/**
 * Pixelcraft Diff-Scoped UI Review & Regression Signal Extractor (zero-dep, Node >= 18).
 *
 * Resolves a git change range (branch vs merge-base + uncommitted edits), excludes
 * lockfiles/generated artifacts, scans removed ("-") lines for unmatched accessibility,
 * focus, motion, and typography regression signals, and expands 1-hop direct importers
 * (up to 5 consumers) so PR reviews inspect blast radius instead of isolated files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function help() {
  return `Usage: node diff-review-scope.mjs [options]

Resolves a git UI change scope, flags unmatched removed-line regression signals
("-" lines in the diff), and finds 1-hop direct consumers (capped at 5).

Options:
  --cwd DIR          Repository directory (default: current directory)
  --base REF         Base git ref (default: auto merge-base with origin/main or main)
  --head REF         Head git ref (default: HEAD + working tree)
  --max-consumers N  Max 1-hop consumer files to report (default: 5)
  --json             Emit machine-readable JSON
  --help             Show this help`;
}

function optionValue(args, i, name) {
  const val = args[i + 1];
  if (val === undefined || val === '') throw new Error(`${name} requires a value`);
  return val;
}

function inlineValue(arg, prefix, name) {
  const val = arg.slice(prefix.length);
  if (val === '') throw new Error(`${name} requires a value`);
  return val;
}

function parse(args) {
  const options = {
    cwd: process.cwd(),
    base: null,
    head: 'HEAD',
    maxConsumers: 5,
    json: false,
    help: false,
  };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--help' || a === '-h') options.help = true;
    else if (a === '--json') options.json = true;
    else if (a === '--cwd') { options.cwd = optionValue(args, i, '--cwd'); i += 1; }
    else if (a.startsWith('--cwd=')) options.cwd = inlineValue(a, '--cwd=', '--cwd');
    else if (a === '--base') { options.base = optionValue(args, i, '--base'); i += 1; }
    else if (a.startsWith('--base=')) options.base = inlineValue(a, '--base=', '--base');
    else if (a === '--head') { options.head = optionValue(args, i, '--head'); i += 1; }
    else if (a.startsWith('--head=')) options.head = inlineValue(a, '--head=', '--head');
    else if (a === '--max-consumers') { options.maxConsumers = Number(optionValue(args, i, '--max-consumers')); i += 1; }
    else if (a.startsWith('--max-consumers=')) options.maxConsumers = Number(inlineValue(a, '--max-consumers=', '--max-consumers'));
    else throw new Error(`Unknown option: ${a}`);
  }
  if (!options.help && (!Number.isInteger(options.maxConsumers) || options.maxConsumers < 0 || options.maxConsumers > 25)) {
    throw new Error('--max-consumers must be an integer between 0 and 25');
  }
  return options;
}

function git(cwd, args) {
  return spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
}

const EXCLUDED_PATTERNS = [
  /(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|Cargo\.lock|Gemfile\.lock|poetry\.lock)$/,
  /(?:^|\/)(?:dist|build|out|\.next|coverage|node_modules|vendor)\//,
  /\.snap$/,
  /\.(?:png|jpe?g|webp|avif|gif|ico|woff2?|ttf|eot|pdf|mp4|webm|zip)$/i,
];

const UI_EXT = /\.(?:html?|css|scss|less|pcss|jsx?|tsx?|vue|svelte|astro|mdx?|swift|kt|dart|xaml|qml|rs)$/i;

const REGRESSION_SIGNALS = [
  { id: 'removed-aria-attr', re: /\baria-[a-z-]+\s*=/i, note: 'Removed ARIA attribute — verify replacement or native semantic equivalent' },
  { id: 'removed-role', re: /\brole\s*=\s*["'][^"']+["']/i, note: 'Removed ARIA role — verify native element replaced it' },
  { id: 'removed-alt', re: /\balt\s*=/i, note: 'Removed image alt attribute — verify alt="" or meaningful description remains' },
  { id: 'removed-focus-visible', re: /focus-visible|focus-within|:focus\b/i, note: 'Removed focus indicator rule — verify keyboard focus remains visible' },
  { id: 'removed-reduced-motion', re: /prefers-reduced-motion/i, note: 'Removed reduced-motion guard — verify motion fallback remains' },
  { id: 'removed-scroll-margin', re: /scroll-margin|scroll-padding/i, note: 'Removed scroll-margin/padding — check WCAG 2.4.11 sticky-header focus occlusion' },
  { id: 'removed-safe-area', re: /safe-area-inset/i, note: 'Removed safe-area inset — verify mobile notch/home-indicator clearance' },
  { id: 'removed-tabular-nums', re: /tabular-nums|tnum/i, note: 'Removed tabular numerals — check live counters/tables for digit jitter' },
  { id: 'removed-label-binding', re: /\bhtmlFor\s*=|\bfor\s*=\s*["']/i, note: 'Removed label-to-input association — verify wrapping <label> or aria-labelledby' },
  { id: 'removed-translate-no', re: /\btranslate\s*=\s*["']no["']/i, note: 'Removed translate="no" guard on brand/code token' },
];

function resolveBase(cwd, explicit) {
  if (explicit) return explicit;
  for (const cand of ['origin/main', 'origin/master', 'main', 'master']) {
    const mb = git(cwd, ['merge-base', cand, 'HEAD']);
    if (mb.status === 0 && mb.stdout.trim()) return mb.stdout.trim();
  }
  return null;
}

function scanRemovedSignals(diffText) {
  const leads = [];
  let currentFile = null;
  let removedLines = [];
  let addedBlob = '';

  const flushFile = () => {
    if (!currentFile || removedLines.length === 0) return;
    for (const sig of REGRESSION_SIGNALS) {
      const removedMatches = removedLines.filter((l) => sig.re.test(l));
      if (removedMatches.length > 0 && !sig.re.test(addedBlob)) {
        leads.push({
          file: currentFile,
          signal: sig.id,
          removedCount: removedMatches.length,
          sample: removedMatches[0].trim().slice(0, 120),
          note: sig.note,
        });
      }
    }
  };

  for (const line of diffText.split('\n')) {
    if (line.startsWith('diff --git ')) {
      flushFile();
      const m = /^diff --git a\/(.+?) b\/(.+)$/.exec(line);
      currentFile = m ? m[2] : null;
      removedLines = [];
      addedBlob = '';
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      removedLines.push(line.slice(1));
    } else if (line.startsWith('+') && !line.startsWith('+++')) {
      addedBlob += `${line.slice(1)}\n`;
    }
  }
  flushFile();
  return leads;
}

function findConsumers(cwd, changedFiles, maxConsumers) {
  if (maxConsumers === 0 || changedFiles.length === 0) return { consumers: [], omittedCount: 0 };
  const changedSet = new Set(changedFiles);
  const stems = changedFiles
    .filter((f) => UI_EXT.test(f))
    .map((f) => path.basename(f, path.extname(f)))
    .filter((s) => s.length >= 3 && s !== 'index' && s !== 'page' && s !== 'layout');
  if (stems.length === 0) return { consumers: [], omittedCount: 0 };

  const allFound = new Set();
  for (const stem of stems.slice(0, 12)) {
    const res = git(cwd, ['grep', '-l', '-F', stem, '--']);
    if (res.status !== 0) continue;
    for (const hit of res.stdout.split('\n').map((s) => s.trim()).filter(Boolean)) {
      if (!changedSet.has(hit) && UI_EXT.test(hit) && !EXCLUDED_PATTERNS.some((re) => re.test(hit))) {
        allFound.add(hit);
      }
    }
  }
  const sorted = Array.from(allFound).sort();
  return {
    consumers: sorted.slice(0, maxConsumers),
    omittedCount: Math.max(0, sorted.length - maxConsumers),
  };
}

function main() {
  let options;
  try {
    options = parse(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
  if (options.help) {
    console.log(help());
    process.exit(0);
  }

  const cwd = path.resolve(options.cwd);
  const inside = git(cwd, ['rev-parse', '--is-inside-work-tree']);
  if (inside.status !== 0) {
    console.error(`Error: not a git repository: ${cwd}`);
    process.exit(1);
  }

  const base = resolveBase(cwd, options.base);
  const headSha = git(cwd, ['rev-parse', '--short', options.head]).stdout.trim();
  const statusPorcelain = git(cwd, ['status', '--porcelain']).stdout.split('\n').filter(Boolean);
  const uncommittedCount = statusPorcelain.length;

  let commitCount = 0;
  let changedRaw = [];
  let diffText = '';

  if (base) {
    const revCount = git(cwd, ['rev-list', '--count', `${base}..${options.head}`]);
    commitCount = Number(revCount.stdout.trim()) || 0;
    const names = git(cwd, ['diff', '--name-only', base]);
    changedRaw = names.stdout.split('\n').map((s) => s.trim()).filter(Boolean);
    diffText = git(cwd, ['diff', '--unified=0', base]).stdout || '';
  } else if (uncommittedCount > 0) {
    const names = git(cwd, ['diff', '--name-only', 'HEAD']);
    changedRaw = names.stdout.split('\n').map((s) => s.trim()).filter(Boolean);
    diffText = git(cwd, ['diff', '--unified=0', 'HEAD']).stdout || '';
  }

  // Include untracked files
  for (const line of statusPorcelain) {
    if (line.startsWith('?? ')) {
      const f = line.slice(3).trim();
      if (f && !changedRaw.includes(f)) changedRaw.push(f);
    }
  }

  const excludedFiles = changedRaw.filter((f) => EXCLUDED_PATTERNS.some((re) => re.test(f)));
  const inScopeFiles = changedRaw.filter((f) => !EXCLUDED_PATTERNS.some((re) => re.test(f)));
  const uiFiles = inScopeFiles.filter((f) => UI_EXT.test(f));

  const emptyScope = inScopeFiles.length === 0;
  const regressionSignals = emptyScope ? [] : scanRemovedSignals(diffText);
  const blastRadius = emptyScope ? { consumers: [], omittedCount: 0 } : findConsumers(cwd, uiFiles, options.maxConsumers);

  const report = {
    evidence: 'static',
    base: base ? base.slice(0, 12) : null,
    head: headSha || null,
    commitCount,
    uncommittedCount,
    emptyScope,
    inScopeFiles,
    uiFiles,
    excludedFiles,
    regressionSignals,
    blastRadius,
  };

  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else if (emptyScope) {
    console.log('diff-review-scope: no in-scope changes found (do not fabricate a review; ask user for PR #, commit range, or full-repo audit).');
    if (excludedFiles.length) console.log(`  Excluded (${excludedFiles.length}): ${excludedFiles.join(', ')}`);
  } else {
    console.log(`diff-review-scope [static]: base=${report.base || 'HEAD'} head=${report.head} (${commitCount} commit(s), ${uncommittedCount} uncommitted)`);
    console.log(`  UI files in scope (${uiFiles.length}): ${uiFiles.join(', ') || 'none'}`);
    if (excludedFiles.length) console.log(`  Excluded (${excludedFiles.length}): ${excludedFiles.join(', ')}`);
    if (blastRadius.consumers.length) {
      console.log(`  1-hop consumers (${blastRadius.consumers.length}${blastRadius.omittedCount ? `, +${blastRadius.omittedCount} omitted` : ''}): ${blastRadius.consumers.join(', ')}`);
    }
    if (regressionSignals.length) {
      console.log(`  Removed-line regression leads (${regressionSignals.length}):`);
      for (const s of regressionSignals) {
        console.log(`    - [${s.signal}] ${s.file}: ${s.note}`);
      }
    }
  }
}

main();
