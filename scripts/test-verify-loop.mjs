#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('Usage: node scripts/test-verify-loop.mjs\n\nTests cross-stack verify-loop.mjs, multi-agent pixelcraft-stop-hook.mjs, hooks/hooks.json, and pixelcraft verify / init-hook.');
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

  // 4. Cross-stack verify-loop.mjs: SwiftUI / Compose / XAML native semantic tokens, auto-platform detection, TUI --tui-cmd/--expect-json, and directory-level Email/PDF dispatch
  const nativeDirection = `# Visual Direction
Containment Strategy: Mode 2 — Typographic Hairlines & Index Rules.
Signature Element: Monospace reconciliation rail.
Logo-Swap Proof:
1. Hairline grouped rows with zero nested cards.
2. Live double-entry settlement ledger.
3. Accounting domain vocabulary.
Project Taboos: Use hairline dividers instead of nested cards.
Display font: IBM Plex Sans
Primary accent: #C4451C
`;

  // 4a. SwiftUI app with Color("BrandAccent") & Font.custom("IBM Plex Sans", size: 17, relativeTo: .body)
  const swiftProj = path.join(tmp, 'swift-proj');
  fs.mkdirSync(path.join(swiftProj, '.pixelcraft'), { recursive: true });
  fs.mkdirSync(path.join(swiftProj, 'Sources'), { recursive: true });
  fs.writeFileSync(path.join(swiftProj, 'Package.swift'), '// swift-tools-version: 5.9\n');
  fs.writeFileSync(path.join(swiftProj, '.pixelcraft/direction.md'), nativeDirection);
  fs.writeFileSync(path.join(swiftProj, 'Sources/LedgerView.swift'), `import SwiftUI
struct LedgerView: View {
  var body: some View {
    Text("Settled")
      .font(.custom("IBM Plex Sans", size: 17, relativeTo: .body))
      .foregroundStyle(Color("BrandAccent"))
  }
}
`);
  const swiftRes = runNode(verifyLoop, ['--target', 'Sources', '--json'], { cwd: swiftProj });
  assert.equal(swiftRes.status, 0, `SwiftUI semantic token project must pass: ${swiftRes.stdout}`);
  const swiftJson = JSON.parse(swiftRes.stdout);
  assert.equal(swiftJson.platform, 'mobile');
  assert.equal(swiftJson.directionConformance.status, 'pass');

  // 4b. Jetpack Compose app with 0xFFC4451C & MaterialTheme.colorScheme.primary & snake_case R.font.ibm_plex_sans
  const composeProj = path.join(tmp, 'compose-proj');
  fs.mkdirSync(path.join(composeProj, '.pixelcraft'), { recursive: true });
  fs.mkdirSync(path.join(composeProj, 'app'), { recursive: true });
  fs.writeFileSync(path.join(composeProj, '.pixelcraft/direction.md'), nativeDirection);
  fs.writeFileSync(path.join(composeProj, 'app/LedgerScreen.kt'), `package app
val fontRes = R.font.ibm_plex_sans
val accent = Color(0xFFC4451C)
val surface = MaterialTheme.colorScheme.surface
Text("Ledger", fontSize = 16.sp, color = accent)
`);
  const composeRes = runNode(verifyLoop, ['--target', 'app', '--json'], { cwd: composeProj });
  assert.equal(composeRes.status, 0, `Compose native project must pass: ${composeRes.stdout}`);
  assert.equal(JSON.parse(composeRes.stdout).platform, 'mobile');

  // 4c. XAML Desktop app with {StaticResource BrandAccentBrush}
  const xamlProj = path.join(tmp, 'xaml-proj');
  fs.mkdirSync(path.join(xamlProj, '.pixelcraft'), { recursive: true });
  fs.mkdirSync(path.join(xamlProj, 'Views'), { recursive: true });
  fs.writeFileSync(path.join(xamlProj, '.pixelcraft/direction.md'), nativeDirection);
  fs.writeFileSync(path.join(xamlProj, 'Views/MainWindow.axaml'), `<Window xmlns="https://github.com/avaloniaui">
  <TextBlock FontFamily="IBM Plex Sans" Foreground="{StaticResource BrandAccentBrush}" Text="Ledger" />
</Window>
`);
  const xamlRes = runNode(verifyLoop, ['--target', 'Views', '--json'], { cwd: xamlProj });
  assert.equal(xamlRes.status, 0, `XAML native desktop project must pass: ${xamlRes.stdout}`);
  assert.equal(JSON.parse(xamlRes.stdout).platform, 'desktop');

  // 4d. TUI verification via --tui-cmd + --expect-json (fail on prose, pass on clean JSON)
  const tuiProj = path.join(tmp, 'tui-proj');
  fs.mkdirSync(path.join(tuiProj, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tuiProj, 'Cargo.toml'), '[dependencies]\nratatui = "0.29"\n');
  fs.writeFileSync(path.join(tuiProj, 'src/main.rs'), 'fn main() { let _no_color = std::env::var("NO_COLOR"); }\n');
  const tuiFail = runNode(verifyLoop, ['--target', 'src', '--tui-cmd', `${process.execPath} -e "console.log('not json')"`, '--expect-json', '--json'], { cwd: tuiProj });
  assert.equal(tuiFail.status, 1, 'non-JSON stdout with --expect-json must block');
  const tuiFailJson = JSON.parse(tuiFail.stdout);
  assert.equal(tuiFailJson.platform, 'tui');
  assert.equal(tuiFailJson.platformChecks[0].tool, 'check-tui');
  assert.equal(tuiFailJson.platformChecks[0].status, 'fail');

  const tuiPass = runNode(verifyLoop, ['--target', 'src', '--tui-cmd', `${process.execPath} -e "console.log(JSON.stringify({ok:true}))"`, '--expect-json', '--json'], { cwd: tuiProj });
  assert.equal(tuiPass.status, 0, `valid JSON stdout with --expect-json must pass: ${tuiPass.stdout}`);
  assert.equal(JSON.parse(tuiPass.stdout).platformChecks[0].status, 'pass');

  // 4e. Directory-level Email & PDF auto-dispatch
  const docEmailDir = path.join(tmp, 'dir-dispatch');
  fs.mkdirSync(path.join(docEmailDir, 'emails'), { recursive: true });
  fs.mkdirSync(path.join(docEmailDir, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(docEmailDir, 'emails/bad.html'), '<html><body><div style="display:flex"><img src="a.webp"></div></body></html>\n');
  const emailDirRes = runNode(verifyLoop, ['--target', 'emails', '--platform', 'email', '--json'], { cwd: docEmailDir });
  assert.equal(emailDirRes.status, 1, 'directory-level email dispatch must catch Outlook flex + missing alt + WebP');
  assert.ok(JSON.parse(emailDirRes.stdout).platformChecks.some((c) => c.tool === 'check-email' && c.status === 'fail'));

  fs.writeFileSync(path.join(docEmailDir, 'docs/report.pdf'), Buffer.from('%PDF-1.7\n1 0 obj << /Type /Page /StructTreeRoot 2 0 R /MarkInfo << /Marked true >> /ViewerPreferences << /DisplayDocTitle true >> /Lang (en) /Title (Report) /FontFile2 3 0 R >> endobj\n%%EOF\n', 'latin1'));
  const pdfDirRes = runNode(verifyLoop, ['--target', 'docs', '--platform', 'document', '--json'], { cwd: docEmailDir });
  assert.equal(pdfDirRes.status, 0, `directory-level PDF dispatch should pass clean PDF: ${pdfDirRes.stdout}`);
  assert.ok(JSON.parse(pdfDirRes.stdout).platformChecks.some((c) => c.tool === 'check-pdf' && c.status === 'pass'));
  console.log('ok 4 - verify-loop.mjs handles cross-stack native tokens (SwiftUI/Compose/XAML), auto-platform detection, TUI --tui-cmd/--expect-json, and directory-level Email/PDF dispatch');

  // 5. pixelcraft-stop-hook.mjs across ALL host protocols: claude, cursor, gemini, copilot, codex, droid, cline, kiro, windsurf, git
  const nonUiDir = path.join(tmp, 'non-ui-repo');
  fs.mkdirSync(nonUiDir, { recursive: true });
  const nonUiClaude = runNode(stopHook, ['--host', 'claude'], {
    input: JSON.stringify({ cwd: nonUiDir, stop_hook_active: false, session_id: 's0' }),
  });
  assert.equal(nonUiClaude.status, 0);
  assert.equal(nonUiClaude.stdout.trim(), '', 'non-UI repo on claude must exit silently');

  const nonUiCline = runNode(stopHook, ['--host', 'cline'], {
    input: JSON.stringify({ workspaceRoots: [nonUiDir], taskId: 't0', hookName: 'TaskComplete' }),
  });
  assert.equal(nonUiCline.status, 0);
  assert.deepEqual(JSON.parse(nonUiCline.stdout), { cancel: false }, 'non-UI repo on cline must emit {"cancel":false}');

  const nonUiCursor = runNode(stopHook, ['--host', 'cursor'], {
    input: JSON.stringify({ workspace_roots: [nonUiDir], conversation_id: 'c0', status: 'completed' }),
  });
  assert.equal(nonUiCursor.status, 0);
  assert.deepEqual(JSON.parse(nonUiCursor.stdout), {}, 'non-UI repo on cursor must emit {}');

  const hookProj = path.join(tmp, 'hook-proj');
  fs.mkdirSync(path.join(hookProj, '.pixelcraft'), { recursive: true });
  fs.mkdirSync(path.join(hookProj, 'src'), { recursive: true });
  fs.writeFileSync(path.join(hookProj, '.pixelcraft/verify-gate.json'), JSON.stringify({
    target: 'src',
    maxAutoRetries: 2,
  }));
  fs.writeFileSync(path.join(hookProj, 'src/Bad.tsx'), 'export const Bad = () => <main><h1>Hi</h1><h3>Skip</h3></main>;\n');

  // 5a. Claude / Codex / Copilot / Droid standard Stop block JSON + maxAutoRetries cap
  const hookBlock1 = runNode(stopHook, ['--host', 'claude'], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: false, session_id: 'sess-1' }),
  });
  assert.equal(hookBlock1.status, 0);
  const blockJson1 = JSON.parse(hookBlock1.stdout);
  assert.equal(blockJson1.decision, 'block');
  assert.match(blockJson1.reason, /heading-level-skip/);
  assert.match(blockJson1.reason, /attempt 1\/2/);

  const hookBlock2 = runNode(stopHook, ['--host', 'claude'], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: true, session_id: 'sess-1' }),
  });
  assert.equal(hookBlock2.status, 0);
  assert.match(JSON.parse(hookBlock2.stdout).reason, /attempt 2\/2/);

  const hookStopCap = runNode(stopHook, ['--host', 'claude'], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: true, session_id: 'sess-1' }),
  });
  assert.equal(hookStopCap.status, 0);
  assert.equal(hookStopCap.stdout.trim(), '', 'must allow stop once maxAutoRetries cap is reached');
  assert.match(hookStopCap.stderr, /maxAutoRetries/);

  // 5b. Cursor auto-detect (workspace_roots + conversation_id) -> followup_message + aborted passthrough
  const cursorBlock = runNode(stopHook, ['--dry-run'], {
    input: JSON.stringify({ workspace_roots: [hookProj], conversation_id: 'cur-1', status: 'completed', loop_count: 0 }),
  });
  assert.equal(cursorBlock.status, 0);
  assert.match(JSON.parse(cursorBlock.stdout).followup_message, /heading-level-skip/);

  const cursorAborted = runNode(stopHook, ['--host', 'cursor', '--dry-run'], {
    input: JSON.stringify({ workspace_roots: [hookProj], conversation_id: 'cur-1', status: 'aborted' }),
  });
  assert.equal(cursorAborted.status, 0);
  assert.deepEqual(JSON.parse(cursorAborted.stdout), {});

  // 5c. Gemini CLI AfterAgent -> decision: "deny" + systemMessage
  const geminiBlock = runNode(stopHook, ['--dry-run'], {
    input: JSON.stringify({ cwd: hookProj, session_id: 'gem-1', hook_event_name: 'AfterAgent' }),
  });
  assert.equal(geminiBlock.status, 0);
  const gemOut = JSON.parse(geminiBlock.stdout);
  assert.equal(gemOut.decision, 'deny');
  assert.match(gemOut.systemMessage, /heading-level-skip/);

  // 5d. GitHub Copilot (camelCase sessionId) -> decision: "block"
  const copilotBlock = runNode(stopHook, ['--dry-run'], {
    input: JSON.stringify({ cwd: hookProj, sessionId: 'cop-1' }),
  });
  assert.equal(copilotBlock.status, 0);
  assert.equal(JSON.parse(copilotBlock.stdout).decision, 'block');

  // 5e. Cline auto-detect (workspaceRoots + taskId + hookName) -> cancel: true
  const clineBlock = runNode(stopHook, ['--dry-run'], {
    input: JSON.stringify({ workspaceRoots: [hookProj], taskId: 'cl-1', hookName: 'TaskComplete' }),
  });
  assert.equal(clineBlock.status, 0);
  const clineOut = JSON.parse(clineBlock.stdout);
  assert.equal(clineOut.cancel, true);
  assert.match(clineOut.errorMessage, /heading-level-skip/);

  // 5f. Kiro & Windsurf -> exit 2 + stderr diagnostic
  for (const host of ['kiro', 'windsurf']) {
    const res = runNode(stopHook, ['--host', host, '--dry-run'], {
      input: JSON.stringify({ cwd: hookProj, session_id: `${host}-1` }),
    });
    assert.equal(res.status, 2, `${host} must exit 2 on block`);
    assert.match(res.stderr, /heading-level-skip/);
  }

  // 5g. Universal Git pre-commit -> exit 1 + stderr diagnostic
  const gitBlock = runNode(stopHook, ['--host', 'git', '--cwd', hookProj]);
  assert.equal(gitBlock.status, 1, 'git pre-commit hook must exit 1 on blocking defect');
  assert.match(gitBlock.stderr, /pre-commit verification BLOCKED/);

  // Fix source -> clean pass across claude, cline, cursor, git and clears state
  fs.writeFileSync(path.join(hookProj, 'src/Bad.tsx'), 'export const Good = () => <main><h1>Hi</h1><h2>Section</h2></main>;\n');
  const hookPass = runNode(stopHook, ['--host', 'claude'], {
    input: JSON.stringify({ cwd: hookProj, stop_hook_active: false, session_id: 'sess-2' }),
  });
  assert.equal(hookPass.status, 0);
  assert.equal(hookPass.stdout.trim(), '');
  assert.equal(fs.existsSync(path.join(hookProj, '.pixelcraft/.stop-hook-state.json')), false);

  const gitPass = runNode(stopHook, ['--host', 'git', '--cwd', hookProj]);
  assert.equal(gitPass.status, 0);
  console.log('ok 5 - pixelcraft-stop-hook.mjs enforces native protocols across claude, cursor, gemini, copilot, codex, droid, cline, kiro, windsurf, and git');

  // 6. pixelcraft init-hook across ALL 14 agents + git + auto-detect + safe merge + idempotency
  const hookAllDir = path.join(tmp, 'init-hook-all');
  fs.mkdirSync(path.join(hookAllDir, '.claude'), { recursive: true });
  fs.mkdirSync(path.join(hookAllDir, '.git/hooks'), { recursive: true });
  fs.writeFileSync(path.join(hookAllDir, '.claude/settings.json'), JSON.stringify({
    permissions: { allow: ['Bash(npm test)'] },
    hooks: { PreToolUse: [{ matcher: 'Edit', hooks: [] }] },
  }, null, 2));
  fs.writeFileSync(path.join(hookAllDir, '.git/hooks/pre-commit'), '#!/usr/bin/env bash\necho "existing pre-commit"\n');

  const dryAll = runNode(cliBin, ['init-hook', '--agent', 'all', '--dir', hookAllDir, '--dry-run']);
  assert.equal(dryAll.status, 0, dryAll.stderr);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Claude Code Stop hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Cursor stop hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Gemini CLI AfterAgent hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft GitHub Copilot agentStop hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Codex Stop hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Factory Droid Stop hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Kiro Stop hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Windsurf post_cascade_response hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Cline TaskComplete hook/);
  assert.match(dryAll.stdout, /dry-run: added Pixelcraft Git pre-commit hook/);
  assert.equal(fs.existsSync(path.join(hookAllDir, '.cursor/hooks.json')), false, 'dry-run must not write files');

  const realAll = runNode(cliBin, ['init-hook', '--agent', 'all', '--dir', hookAllDir]);
  assert.equal(realAll.status, 0, realAll.stderr);

  // Validate EVERY generated host config schema
  const claudeCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.claude/settings.json'), 'utf8'));
  assert.deepEqual(claudeCfg.permissions, { allow: ['Bash(npm test)'] });
  assert.equal(claudeCfg.hooks.PreToolUse.length, 1);
  assert.match(claudeCfg.hooks.Stop[0].hooks[0].command, /--host claude/);

  const cursorCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.cursor/hooks.json'), 'utf8'));
  assert.equal(cursorCfg.version, 1);
  assert.equal(cursorCfg.hooks.stop[0].loop_limit, 3);
  assert.match(cursorCfg.hooks.stop[0].command, /--host cursor/);

  const geminiCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.gemini/settings.json'), 'utf8'));
  assert.equal(geminiCfg.hooks.AfterAgent[0].hooks[0].timeout, 60000);
  assert.match(geminiCfg.hooks.AfterAgent[0].hooks[0].command, /--host gemini/);

  const copilotCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.github/hooks/pixelcraft.json'), 'utf8'));
  assert.equal(copilotCfg.version, 1);
  assert.match(copilotCfg.hooks.agentStop[0].bash, /--host copilot/);

  const codexCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.codex/hooks.json'), 'utf8'));
  assert.match(codexCfg.hooks.Stop[0].hooks[0].command, /--host codex/);

  const droidCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.factory/hooks.json'), 'utf8'));
  assert.match(droidCfg.Stop[0].hooks[0].command, /--host droid/);

  const kiroCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.kiro/hooks/pixelcraft-verify.json'), 'utf8'));
  assert.equal(kiroCfg.version, 'v1');
  assert.equal(kiroCfg.hooks[0].trigger, 'Stop');
  assert.match(kiroCfg.hooks[0].action.command, /--host kiro/);

  const windsurfCfg = JSON.parse(fs.readFileSync(path.join(hookAllDir, '.windsurf/hooks.json'), 'utf8'));
  assert.match(windsurfCfg.hooks.post_cascade_response[0].command, /--host windsurf/);

  const clineScript = fs.readFileSync(path.join(hookAllDir, '.clinerules/hooks/TaskComplete'), 'utf8');
  assert.match(clineScript, /^#!\/usr\/bin\/env bash/);
  assert.match(clineScript, /--host cline/);

  const gitHookContent = fs.readFileSync(path.join(hookAllDir, '.git/hooks/pre-commit'), 'utf8');
  assert.ok(gitHookContent.includes('existing pre-commit'), 'git hook must preserve existing user pre-commit commands');
  assert.match(gitHookContent, /--host git/);

  // Idempotent second run without --force
  const repeatAll = runNode(cliBin, ['init-hook', '--agent', 'all', '--dir', hookAllDir]);
  assert.equal(repeatAll.status, 0);
  assert.match(repeatAll.stdout, /skipped existing Pixelcraft Claude Code Stop hook/);
  assert.match(repeatAll.stdout, /skipped existing Pixelcraft Cursor stop hook/);
  assert.match(repeatAll.stdout, /skipped existing Pixelcraft Git pre-commit hook/);

  // Auto-detect when --agent omitted (detects .cursor + .gemini without defaulting to claude!)
  const autoDetectDir = path.join(tmp, 'init-hook-auto');
  fs.mkdirSync(path.join(autoDetectDir, '.cursor'), { recursive: true });
  fs.mkdirSync(path.join(autoDetectDir, '.gemini'), { recursive: true });
  const autoRes = runNode(cliBin, ['init-hook', '--dir', autoDetectDir]);
  assert.equal(autoRes.status, 0, autoRes.stderr);
  assert.equal(fs.existsSync(path.join(autoDetectDir, '.cursor/hooks.json')), true);
  assert.equal(fs.existsSync(path.join(autoDetectDir, '.gemini/settings.json')), true);
  assert.equal(fs.existsSync(path.join(autoDetectDir, '.claude/settings.json')), false, 'omitting --agent must not hardcode claude');

  // Non-native-hook agents (opencode, roo, devin, antigravity) install git fallback cleanly without throwing
  const fallbackDir = path.join(tmp, 'init-hook-fallback');
  fs.mkdirSync(path.join(fallbackDir, '.git/hooks'), { recursive: true });
  const fallbackRes = runNode(cliBin, ['init-hook', '--agent', 'opencode,roo,devin,antigravity', '--dir', fallbackDir]);
  assert.equal(fallbackRes.status, 0, fallbackRes.stderr);
  assert.equal(fs.existsSync(path.join(fallbackDir, '.git/hooks/pre-commit')), true);
  assert.match(fallbackRes.stdout, /init-router/);
  console.log('ok 6 - pixelcraft init-hook configures all 9 native agent hooks + universal git pre-commit, supports auto-detect and router-fallback hosts, preserves existing files, and is idempotent');

  // 7. Image-to-Code .pixelcraft/visual-state.json & --visual-state conformance
  const vsDir = path.join(tmp, 'visual-state-proj');
  fs.mkdirSync(path.join(vsDir, '.pixelcraft'), { recursive: true });
  fs.mkdirSync(path.join(vsDir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(vsDir, 'src/InvoiceView.swift'), 'import SwiftUI\nstruct InvoiceView: View { var body: some View { Text("Ledger").font(.body) } }\n');

  // 7a. Missing bound file -> BLOCKED_FIX_AND_RERUN
  fs.writeFileSync(path.join(vsDir, '.pixelcraft/visual-state.json'), JSON.stringify({
    schemaVersion: 1,
    source: { type: 'approved-mockup', path: '.pixelcraft/mockups/invoice.png', viewport: '390x844' },
    H_hierarchy: [{ id: 'invoice-header', type: 'header' }, { id: 'line-items', type: 'list' }],
    I_interactions: [{ trigger: 'pay-cta', action: 'present-sheet', target: 'PaymentSheet' }],
    sourceBindings: {
      'invoice-header': 'src/InvoiceView.swift#InvoiceView',
      'line-items': 'src/MissingLineItems.swift#LineItemsList',
    },
  }, null, 2));
  const vsMissingRes = runNode(verifyLoop, ['--target', 'src', '--json'], { cwd: vsDir });
  assert.equal(vsMissingRes.status, 1, 'missing sourceBindings file must block verify-loop');
  const vsMissing = JSON.parse(vsMissingRes.stdout);
  assert.equal(vsMissing.verdict, 'BLOCKED_FIX_AND_RERUN');
  assert.equal(vsMissing.visualStateConformance.status, 'fail');
  assert.ok(vsMissing.visualStateConformance.issues.some((i) => i.rule === 'visual-state-binding-missing'));

  // 7b. Path traversal escape -> BLOCKED_FIX_AND_RERUN
  const escapeFile = path.join(vsDir, 'escape-vs.json');
  fs.writeFileSync(escapeFile, JSON.stringify({
    schemaVersion: 1,
    source: 'mockup.png',
    H_hierarchy: [{ id: 'root', type: 'page' }],
    I_interactions: [],
    sourceBindings: { root: '../outside.swift' },
  }));
  const vsEscapeRes = runNode(verifyLoop, ['--target', 'src', '--visual-state', 'escape-vs.json', '--json'], { cwd: vsDir });
  assert.equal(vsEscapeRes.status, 1);
  assert.ok(JSON.parse(vsEscapeRes.stdout).visualStateConformance.issues.some((i) => i.rule === 'visual-state-binding-outside-workspace'));

  // 7c. Create missing file -> auto-detected .pixelcraft/visual-state.json PASSES cleanly
  fs.writeFileSync(path.join(vsDir, 'src/MissingLineItems.swift'), 'import SwiftUI\nstruct LineItemsList: View { var body: some View { Text("Items").font(.body) } }\n');
  const vsPassRes = runNode(verifyLoop, ['--target', 'src', '--json'], { cwd: vsDir });
  assert.equal(vsPassRes.status, 0, `valid visual-state.json should pass: ${vsPassRes.stdout}`);
  const vsPass = JSON.parse(vsPassRes.stdout);
  assert.equal(vsPass.verdict, 'PASS');
  assert.equal(vsPass.visualStateConformance.status, 'pass');
  assert.equal(vsPass.visualStateConformance.bindingsChecked, 2);
  console.log('ok 7 - verify-loop.mjs validates .pixelcraft/visual-state.json schema, sourceBindings existence, and workspace boundary');

  console.log('verify-loop and multi-agent stop-hook tests passed');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
