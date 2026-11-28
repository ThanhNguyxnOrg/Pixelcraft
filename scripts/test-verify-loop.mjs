#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('Usage: node scripts/test-verify-loop.mjs\n\nTests verify-loop.mjs, pixelcraft-stop-hook.mjs, hooks/hooks.json, and pixelcraft verify / init-hook.');
  process.exit(0);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const verifyLoop = path.join(root, 'skills/pixelcraft-visual-qa/scripts/verify-loop.mjs');
const stopHook = path.join(root, 'scripts/pixelcraft-stop-hook.mjs');
const cliBin = path.join(root, 'bin/pixelcraft.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelcraft-verify-loop-'));

function runNode(script, args, opts = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    ...opts,
  });
}

try {
  // 1. --help contracts and hooks/hooks.json schema
  for (const [label, script, args] of [
    ['verify-loop.mjs --help', verifyLoop, ['--help']],
    ['pixelcraft-stop-hook.mjs --help', stopHook, ['--help']],
    ['pixelcraft verify --help', cliBin, ['verify', '--help']],
  ]) {
    const res = runNode(script, args);
    assert.equal(res.status, 0, `${label} failed: ${res.stderr}`);
    assert.match(res.stdout, /Usage:/i, `${label} missing Usage text`);
  }

  const hooksJson = JSON.parse(fs.readFileSync(path.join(root, 'hooks/hooks.json'), 'utf8'));
  assert.ok(Array.isArray(hooksJson.hooks?.Stop) && hooksJson.hooks.Stop.length >= 1, 'hooks/hooks.json must define Stop hook');
  assert.match(hooksJson.hooks.Stop[0].hooks[0].command, /pixelcraft-stop-hook\.mjs/);
  console.log('ok 1 - verify-loop.mjs, pixelcraft-stop-hook.mjs, pixelcraft verify --help, and hooks/hooks.json pass schema checks');

  // 2. Anti-Design-Theater conformance + slop-scan blocking + ReLook monotonic regression ledger
  const projDir = path.join(tmp, 'proj-theater');
  fs.mkdirSync(path.join(projDir, '.pixelcraft'), { recursive: true });
  fs.mkdirSync(path.join(projDir, 'src'), { recursive: true });

  // Incomplete direction.md (missing Logo-Swap Proof & Taboos) + declared font Fraunces never used + box-soup violating Mode 2
  fs.writeFileSync(path.join(projDir, '.pixelcraft/direction.md'), `# Visual Direction
Containment Strategy: Mode 2 — Typographic Hairlines & Index Rules (zero floating cards).
Signature Element: Editorial margin index rule.
Display font: Fraunces
Primary accent: #C4451C
`);
  fs.writeFileSync(path.join(projDir, 'src/Page.tsx'), `
export function Page() {
  return (
    <main>
      <h1>Ledger</h1>
      <h3>Skipped heading</h3>
      <Card><Card>Nested box soup</Card></Card>
      <p>Stop guessing. Start shipping.</p>
    </main>
  );
}
`);

  const round1 = runNode(verifyLoop, ['--target', 'src', '--json'], { cwd: projDir });
  assert.equal(round1.status, 1, 'failing project must exit 1 (BLOCKED_FIX_AND_RERUN)');
  const r1 = JSON.parse(round1.stdout);
  assert.equal(r1.verdict, 'BLOCKED_FIX_AND_RERUN');
  assert.equal(r1.directionConformance.status, 'fail');
  const dirRules = new Set(r1.directionConformance.issues.map((i) => i.rule));
  assert.ok(dirRules.has('direction-missing-logo-swap-proof'), `missing logo-swap check: ${[...dirRules]}`);
  assert.ok(dirRules.has('direction-missing-taboos'), `missing taboos check: ${[...dirRules]}`);
  assert.ok(dirRules.has('design-theater-font-drift'), `missing font drift check: ${[...dirRules]}`);
  assert.ok(dirRules.has('design-theater-token-drift'), `missing token drift check: ${[...dirRules]}`);
  assert.ok(dirRules.has('design-theater-containment-drift'), `missing containment drift check: ${[...dirRules]}`);
  assert.equal(r1.monotonic.previousBlocking, null);
  assert.equal(r1.monotonic.monotonicRegression, false);

  // Round 2: introduce an additional defect -> monotonicRegression must be true!
  fs.writeFileSync(path.join(projDir, 'src/Page.tsx'), `
export function Page() {
  return (
    <main>
      <h1>Ledger</h1>
      <h3>Skipped heading</h3>
      <Card><Card>Nested box soup</Card></Card>
      <p>Stop guessing. Start shipping.</p>
      <button className="animate-bounce">✨ Magic</button>
    </main>
  );
}
`);
  const round2 = runNode(verifyLoop, ['--target', 'src', '--json'], { cwd: projDir });
  assert.equal(round2.status, 1);
  const r2 = JSON.parse(round2.stdout);
  assert.equal(r2.monotonic.monotonicRegression, true, 'increasing blocking defects must trigger monotonicRegression');
  assert.ok(r2.monotonic.delta > 0, `expected positive delta, got ${r2.monotonic.delta}`);

  // Round 3: fix direction.md & Page.tsx cleanly -> VERDICT: PASS (exit 0)
  fs.writeFileSync(path.join(projDir, '.pixelcraft/direction.md'), `# Visual Direction
Containment Strategy: Mode 2 — Typographic Hairlines & Index Rules.
Signature Element: 1px horizontal ledger index rail with tabular numerals.
Logo-Swap Proof:
1. Hairline index grid with zero rounded card frames.
2. Live double-entry reconciliation ledger artifact.
3. Accounting journal terminology throughout.
Project Taboos: Use 1px hairline rules instead of rounded bordered cards.
Display font: Fraunces
Primary accent: #C4451C
`);
  fs.writeFileSync(path.join(projDir, 'src/Page.tsx'), `
export function Page() {
  return (
    <main style={{ fontFamily: 'Fraunces, serif', color: '#C4451C' }}>
      <h1>Ledger</h1>
      <h2>Reconciliation Entries</h2>
      <p>Review settled journal entries by posting period.</p>
    </main>
  );
}
`);
  const round3 = runNode(cliBin, ['verify', '--target', 'src', '--json'], { cwd: projDir });
  assert.equal(round3.status, 0, `clean project should pass: ${round3.stdout}\n${round3.stderr}`);
  const r3 = JSON.parse(round3.stdout);
  assert.equal(r3.verdict, 'PASS');
  assert.equal(r3.totalBlocking, 0);
  assert.equal(r3.monotonic.monotonicRegression, false);
  assert.ok(r3.monotonic.delta < 0);
  console.log('ok 2 - verify-loop.mjs detects Anti-Design-Theater drift, ReLook monotonic regressions, and clean PASS via pixelcraft verify');

  // 3. PENDING_RENDERED_ENV (exit 2) vs --allow-not-checked (exit 0 PASS_STATIC_PENDING_RENDERED)
  const accPath = path.join(projDir, '.pixelcraft/acceptance.json');
  const initAcc = runNode(path.join(root, 'skills/pixelcraft-review/scripts/check-acceptance.mjs'), ['--init', 'web', '--out', accPath]);
  assert.equal(initAcc.status, 0, initAcc.stderr);
  const manifest = JSON.parse(fs.readFileSync(accPath, 'utf8'));
  manifest.target = 'Ledger reconciliation web app';
  manifest.sowThresholds = {
    devicesAndEnvironments: 'Desktop Chrome + Safari macOS + iPhone 15 Safari',
    numericBudgets: 'LCP <= 2.5s, INP <= 200ms, CLS <= 0.1',
  };
  for (const sec of [manifest.baseline, manifest.surfaceMatrix, manifest.platformGates]) {
    for (const item of Object.values(sec)) {
      if (item.requiresRendered) {
        item.result = 'not-checked';
        item.label = 'not-checked';
        item.reason = 'Headless CI container lacks physical Safari iOS and desktop browser harness';
      } else {
        item.result = 'pass';
        item.label = 'static';
        item.evidence = 'pixelcraft verify static pass + direction conformance verified';
      }
    }
  }
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));

  const pendingStrict = runNode(verifyLoop, ['--target', 'src', '--json'], { cwd: projDir });
  assert.equal(pendingStrict.status, 2, `expected exit 2 on PENDING_RENDERED_ENV, got ${pendingStrict.status}: ${pendingStrict.stdout}`);
  assert.equal(JSON.parse(pendingStrict.stdout).verdict, 'PENDING_RENDERED_ENV');

  const pendingAllowed = runNode(verifyLoop, ['--target', 'src', '--allow-not-checked', '--json'], { cwd: projDir });
  assert.equal(pendingAllowed.status, 0, pendingAllowed.stdout);
  assert.equal(JSON.parse(pendingAllowed.stdout).verdict, 'PASS_STATIC_PENDING_RENDERED');
  console.log('ok 3 - verify-loop.mjs enforces exit 2 on PENDING_RENDERED_ENV and exit 0 with --allow-not-checked');

  // 4. pixelcraft-stop-hook.mjs: silent non-UI passthrough, block JSON on failure, maxAutoRetries cap, and clean pass reset
  const nonUiDir = path.join(tmp, 'non-ui-repo');
  fs.mkdirSync(nonUiDir, { recursive: true });
  const nonUiRes = runNode(stopHook, [], {
    input: JSON.stringify({ cwd: nonUiDir, stop_hook_active: false, session_id: 's0' }),
  });
  assert.equal(nonUiRes.status, 0);
  assert.equal(nonUiRes.stdout.trim(), '', 'non-UI repo without .pixelcraft manifest must exit silently');

  const hookProj = path.join(tmp, 'hook-proj');
  fs.mkdirSync(path.join(hookProj, '.pixelcraft'), { recursive: true });
  fs.mkdirSync(path.join(hookProj, 'src'), { recursive: true });
  fs.writeFileSync(path.join(hookProj, '.pixelcraft/verify-gate.json'), JSON.stringify({
    target: 'src',
    maxAutoRetries: 2,
  }));
  fs.writeFileSync(path.join(hookProj, 'src/Bad.tsx'), `export const Bad = () => <main><h1>Hi</h1><h3>Skip</h3></main>;\n`);

  const hookBlock1 = runNode(stopHook, [], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: false, session_id: 'sess-1' }),
  });
  assert.equal(hookBlock1.status, 0);
  const blockJson1 = JSON.parse(hookBlock1.stdout);
  assert.equal(blockJson1.decision, 'block');
  assert.match(blockJson1.reason, /heading-level-skip/);
  assert.match(blockJson1.reason, /attempt 1\/2/);

  const hookBlock2 = runNode(stopHook, [], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: true, session_id: 'sess-1' }),
  });
  assert.equal(hookBlock2.status, 0);
  const blockJson2 = JSON.parse(hookBlock2.stdout);
  assert.equal(blockJson2.decision, 'block');
  assert.match(blockJson2.reason, /attempt 2\/2/);

  // 3rd cycle with stop_hook_active=true exceeds maxAutoRetries=2 -> must allow stop (no infinite loop!)
  const hookStopCap = runNode(stopHook, [], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: true, session_id: 'sess-1' }),
  });
  assert.equal(hookStopCap.status, 0);
  assert.equal(hookStopCap.stdout.trim(), '', 'must allow stop once maxAutoRetries cap is reached');
  assert.match(hookStopCap.stderr, /maxAutoRetries/);

  // Fix source -> stop hook passes silently and removes .stop-hook-state.json
  fs.writeFileSync(path.join(hookProj, 'src/Bad.tsx'), `export const Good = () => <main><h1>Hi</h1><h2>Section</h2></main>;\n`);
  const hookPass = runNode(stopHook, [], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: false, session_id: 'sess-2' }),
  });
  assert.equal(hookPass.status, 0);
  assert.equal(hookPass.stdout.trim(), '');
  assert.equal(fs.existsSync(path.join(hookProj, '.pixelcraft/.stop-hook-state.json')), false);
  console.log('ok 4 - pixelcraft-stop-hook.mjs stays silent on non-UI repos, blocks failing UI repos, enforces maxAutoRetries, and clears state on pass');

  // 5. pixelcraft init-hook --dry-run and safe merge into .claude/settings.json
  const hookInstallDir = path.join(tmp, 'init-hook-repo');
  fs.mkdirSync(path.join(hookInstallDir, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(hookInstallDir, '.claude/settings.json'), JSON.stringify({
    permissions: { allow: ['Bash(npm test)'] },
    hooks: { PreToolUse: [{ matcher: 'Edit', hooks: [] }] },
  }, null, 2));

  const dryHook = runNode(cliBin, ['init-hook', '--agent', 'claude', '--dir', hookInstallDir, '--dry-run']);
  assert.equal(dryHook.status, 0, dryHook.stderr);
  assert.match(dryHook.stdout, /dry-run: added Pixelcraft Claude Code Stop hook/);

  const realHook = runNode(cliBin, ['init-hook', '--agent', 'claude', '--dir', hookInstallDir]);
  assert.equal(realHook.status, 0, realHook.stderr);
  const settingsAfter = JSON.parse(fs.readFileSync(path.join(hookInstallDir, '.claude/settings.json'), 'utf8'));
  assert.deepEqual(settingsAfter.permissions, { allow: ['Bash(npm test)'] }, 'must preserve existing permissions');
  assert.equal(settingsAfter.hooks.PreToolUse.length, 1, 'must preserve existing non-Stop hooks');
  assert.equal(settingsAfter.hooks.Stop.length, 1, 'must install Stop hook');
  assert.match(settingsAfter.hooks.Stop[0].hooks[0].command, /pixelcraft-stop-hook\.mjs/);

  // Idempotent second run without --force
  const repeatHook = runNode(cliBin, ['init-hook', '--agent', 'claude', '--dir', hookInstallDir]);
  assert.equal(repeatHook.status, 0);
  assert.match(repeatHook.stdout, /skipped existing Pixelcraft Stop hook/);
  console.log('ok 5 - pixelcraft init-hook supports --dry-run, safely merges into .claude/settings.json, and is idempotent');

  console.log('verify-loop and stop-hook tests passed');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
