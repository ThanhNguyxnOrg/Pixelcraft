#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('Usage: node scripts/test-cross-platform-qa.mjs\n\nTests check-contrast.mjs, check-email.mjs, check-tui.mjs, and check-pdf.mjs.');
  process.exit(0);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const qaScripts = path.join(root, 'skills/pixelcraft-visual-qa/scripts');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelcraft-cross-qa-'));

function runScript(name, args) {
  return spawnSync(process.execPath, [path.join(qaScripts, name), ...args], { encoding: 'utf8' });
}

try {
  // 1. --help contract on all 4 scripts
  for (const script of ['check-contrast.mjs', 'check-email.mjs', 'check-tui.mjs', 'check-pdf.mjs']) {
    const res = runScript(script, ['--help']);
    assert.equal(res.status, 0, `${script} --help failed: ${res.stderr}`);
    assert.match(res.stdout, /Usage:/i, `${script} --help missing Usage text`);
  }
  console.log('ok 1 - all 4 cross-platform QA scripts implement --help');

  // 2. check-contrast.mjs: auto-detect on bundled tokens.example.json & modes, passing/failing pairs, hex/rgb/oklch, APCA Lc
  const exampleTokens = path.join(root, 'skills/pixelcraft-tokens/assets/tokens.example.json');
  const exRes = runScript('check-contrast.mjs', [exampleTokens, '--json']);
  assert.equal(exRes.status, 0, exRes.stderr || exRes.stdout);
  const exJson = JSON.parse(exRes.stdout);
  assert.equal(exJson.label, 'static');
  assert.equal(exJson.pass, true);
  assert.ok(exJson.totalPairs >= 2, 'should auto-detect semantic foreground/action pairs');

  const modesTokens = path.join(root, 'skills/pixelcraft-tokens/assets/tokens.modes.example.json');
  const darkRes = runScript('check-contrast.mjs', [modesTokens, '--mode', 'dark', '--json']);
  assert.equal(darkRes.status, 0, darkRes.stderr || darkRes.stdout);
  const darkJson = JSON.parse(darkRes.stdout);
  assert.equal(darkJson.mode, 'dark');
  assert.equal(darkJson.pass, true);
  assert.ok(darkJson.results.some((r) => r.apcaLc < -70), 'dark mode light-on-dark should produce negative APCA Lc');

  const customTokens = path.join(tmp, 'contrast-tokens.json');
  fs.writeFileSync(customTokens, JSON.stringify({
    color: {
      $type: 'color',
      bg: { $value: '#ffffff' },
      ink: { $value: 'rgb(0, 0, 0)' },
      oklchGood: { $value: 'oklch(0.35 0.12 250)' },
      lowContrast: { $value: '#aaaaaa' },
      uiBorder: { $value: '#767676' },
    },
  }, null, 2));
  const customPairs = path.join(tmp, 'pairs.json');
  fs.writeFileSync(customPairs, JSON.stringify([
    { foreground: 'color.ink', background: 'color.bg', role: 'text', name: 'Black on white' },
    { foreground: 'color.oklchGood', background: 'color.bg', role: 'text', name: 'OKLCH on white' },
    { foreground: 'color.uiBorder', background: 'color.bg', role: 'ui', name: 'UI border' },
  ]));
  const customPass = runScript('check-contrast.mjs', [customTokens, '--pairs', customPairs, '--json']);
  assert.equal(customPass.status, 0, customPass.stderr || customPass.stdout);
  const customJson = JSON.parse(customPass.stdout);
  assert.equal(customJson.results[0].wcagRatio, 21);
  assert.ok(customJson.results[0].apcaLc >= 105 && customJson.results[0].apcaLc <= 107, `unexpected APCA Lc for black-on-white: ${customJson.results[0].apcaLc}`);
  assert.equal(customJson.results[1].pass, true);
  assert.equal(customJson.results[2].pass, true);

  const failPairs = path.join(tmp, 'fail-pairs.json');
  fs.writeFileSync(failPairs, JSON.stringify([
    { foreground: 'color.lowContrast', background: 'color.bg', role: 'text' },
  ]));
  const customFail = runScript('check-contrast.mjs', [customTokens, '--pairs', failPairs, '--json']);
  assert.equal(customFail.status, 1, 'low contrast text pair (< 4.5:1) must fail');
  const failJson = JSON.parse(customFail.stdout);
  assert.equal(failJson.pass, false);
  assert.equal(failJson.failedPairs, 1);
  console.log('ok 2 - check-contrast.mjs computes exact WCAG 2.2 + APCA Lc for hex/rgb/oklch/DTCG tokens and modes');

  // 3. check-email.mjs: clean HTML + plaintext passes; Outlook CSS, Gmail >102KB, missing body lang/dir, bare link text, WebP/AVIF, inline SVG, empty plaintext fail
  const goodEmail = path.join(tmp, 'good-email.html');
  const goodText = path.join(tmp, 'good-email.txt');
  fs.writeFileSync(goodEmail, `<!doctype html>
<html lang="en">
<head><title>Invoice #4821</title></head>
<body>
  <div role="article" aria-roledescription="email" lang="en" dir="ltr">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0">
      <tr><td><img src="https://example.com/logo.png" alt="Northwind Billing" width="120" height="32"></td></tr>
      <tr><td>Invoice #4821 for USD 42.00 is ready. View details at <a href="https://example.com/inv/4821">billing portal</a>.</td></tr>
    </table>
  </div>
</body>
</html>
`);
  fs.writeFileSync(goodText, 'Invoice #4821 for USD 42.00 is ready.\nView details: https://example.com/inv/4821\n');
  const emailPass = runScript('check-email.mjs', [goodEmail, '--plaintext', goodText, '--json']);
  assert.equal(emailPass.status, 0, emailPass.stderr || emailPass.stdout);
  const emailPassJson = JSON.parse(emailPass.stdout);
  assert.equal(emailPassJson.pass, true);
  assert.equal(emailPassJson.label, 'static');
  assert.equal(emailPassJson.plaintextStatus, 'pass');

  const badEmail = path.join(tmp, 'bad-email.html');
  const emptyText = path.join(tmp, 'empty-email.txt');
  fs.writeFileSync(badEmail, `<html><head><style>.wrap { display: flex; color: var(--brand); } .grid { display: grid; position: fixed; }</style></head>
<body><table><tr><td><img src="x.webp"><svg width="16" height="16"></svg><a href="https://example.com/x">Click here</a></td></tr></table>${' '.repeat(105 * 1024)}</body></html>`);
  fs.writeFileSync(emptyText, '   \n');
  const emailFail = runScript('check-email.mjs', [badEmail, '--plaintext', emptyText, '--json']);
  assert.equal(emailFail.status, 1, 'bad email must fail');
  const emailFailJson = JSON.parse(emailFail.stdout);
  const emailRules = new Set(emailFailJson.findings.map((f) => f.rule));
  for (const expected of [
    'gmail-clip-risk', 'missing-lang', 'missing-body-lang', 'missing-body-dir',
    'missing-title', 'outlook-unsafe-css', 'img-missing-alt', 'email-webp-avif-image',
    'email-inline-svg', 'non-descriptive-link-text', 'layout-table-missing-role', 'plaintext-empty',
  ]) {
    assert.ok(emailRules.has(expected), `missing email finding '${expected}': ${[...emailRules]}`);
  }

  // Email Studio-Grade checks: image-only link empty alt, short preheader spacer, and --headers RFC 8058 One-Click
  const promoEmail = path.join(tmp, 'promo-email.html');
  const badHeaders = path.join(tmp, 'bad-headers.eml');
  const goodHeaders = path.join(tmp, 'good-headers.eml');
  fs.writeFileSync(promoEmail, `<!doctype html>
<html lang="en">
<head>
  <title>Spring Release</title>
  <style>@layer base { .btn { color: #111111; } } ${'/*p*/'.repeat(3500)}</style>
</head>
<body lang="en" dir="ltr">
  <div style="display:none;max-height:0;overflow:hidden;">Preview copy &#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
  <table role="presentation" width="600">
    <tr><td>Xin chao {{customer_name}}, <a href="https://example.com/buy"><img src="https://example.com/cta.png" alt=""></a></td></tr>
  </table>
</body>
</html>`);
  fs.writeFileSync(badHeaders, 'Subject: Spring Release\nList-Unsubscribe: <mailto:unsub@example.com>\n');
  const promoFail = runScript('check-email.mjs', [promoEmail, '--headers', badHeaders, '--json']);
  assert.equal(promoFail.status, 1, 'image-only CTA + short preheader + @layer + >16KB style + merge tag + missing RFC 8058 headers must fail');
  const promoRules = new Set(JSON.parse(promoFail.stdout).findings.map((f) => f.rule));
  for (const expected of ['image-only-link-empty-alt', 'short-preheader-spacer', 'style-block-too-large', 'gmail-unsafe-modern-css', 'unfilled-merge-tag', 'missing-list-unsubscribe', 'missing-one-click-unsubscribe']) {
    assert.ok(promoRules.has(expected), `missing promo email finding '${expected}': ${[...promoRules]}`);
  }

  fs.writeFileSync(goodHeaders, 'List-Unsubscribe: <https://example.com/unsub?id=1>, <mailto:unsub@example.com>\nList-Unsubscribe-Post: List-Unsubscribe=One-Click\n');
  const headerPass = runScript('check-email.mjs', [goodEmail, '--plaintext', goodText, '--headers', goodHeaders, '--json']);
  assert.equal(headerPass.status, 0, headerPass.stderr || headerPass.stdout);
  assert.equal(JSON.parse(headerPass.stdout).headersStatus, 'pass');
  console.log('ok 3 - check-email.mjs catches Gmail 102KB/>16KB style/@layer, body lang/dir, bare links, WebP/AVIF, inline SVG, Outlook CSS, image-only CTAs, merge tags, RFC 8058 headers, and plaintext gaps');

  // 4. check-tui.mjs: clean capture & live NO_COLOR command pass; ZWJ/VS16/NFD grapheme width exact; ANSI/overflow/6-step teardown fail; --expect-json JSON/NDJSON check
  const goodTui = path.join(tmp, 'good-tui.txt');
  // Family ZWJ emoji (2 cols) + Warning VS16 (2 cols) + NFD Vietnamese "Tiếng Việt" (10 cols) + CJK "日本" (4 cols)
  const graphemeLine = '👨‍👩‍👧‍👦 ⚠️ Tie\u0302\u0301ng Vie\u0323\u0302t 日本';
  fs.writeFileSync(goodTui, `STATUS   SERVICE    LATENCY\n${graphemeLine}\n`);
  const tuiPassInput = runScript('check-tui.mjs', ['--input', goodTui, '--cols', '30', '--json']);
  assert.equal(tuiPassInput.status, 0, tuiPassInput.stderr || tuiPassInput.stdout);
  const tuiGraphemeJson = JSON.parse(tuiPassInput.stdout);
  assert.equal(tuiGraphemeJson.label, 'static');
  assert.equal(tuiGraphemeJson.pass, true);

  // Exact grapheme width check on ZWJ + VS16 + NFD + CJK line (2 + 1 + 2 + 1 + 10 + 1 + 4 = 21 cols)
  const exactGraphemeFile = path.join(tmp, 'grapheme-exact.txt');
  fs.writeFileSync(exactGraphemeFile, `${graphemeLine}\n`);
  const exactRes = JSON.parse(runScript('check-tui.mjs', ['--input', exactGraphemeFile, '--cols', '21', '--json']).stdout);
  assert.equal(exactRes.maxWidth, 21, `expected ZWJ+VS16+NFD+CJK line to equal 21 cols, got ${exactRes.maxWidth}`);
  assert.equal(exactRes.pass, true);

  const tuiPassCmd = runScript('check-tui.mjs', [
    '--cols', '60', '--json', '--', process.execPath, '-e',
    'if (process.env.NO_COLOR !== "1") process.exit(2); console.log("Clean TUI line under 60 cols");',
  ]);
  assert.equal(tuiPassCmd.status, 0, tuiPassCmd.stderr || tuiPassCmd.stdout);
  const tuiCmdJson = JSON.parse(tuiPassCmd.stdout);
  assert.equal(tuiCmdJson.label, 'rendered');
  assert.equal(tuiCmdJson.pass, true);

  // --expect-json valid JSON, valid NDJSON/JSONL, and polluted prose stdout failure
  const tuiJsonOk = runScript('check-tui.mjs', [
    '--expect-json', '--json', '--', process.execPath, '-e',
    'console.log(JSON.stringify({ ok: true, count: 3 })); console.error("hint on stderr");',
  ]);
  assert.equal(tuiJsonOk.status, 0, tuiJsonOk.stdout || tuiJsonOk.stderr);
  assert.equal(JSON.parse(tuiJsonOk.stdout).jsonFormat, 'json');

  const tuiNdjsonOk = runScript('check-tui.mjs', [
    '--expect-json', '--json', '--', process.execPath, '-e',
    'console.log(JSON.stringify({ event: "start" })); console.log(JSON.stringify({ event: "done" }));',
  ]);
  assert.equal(tuiNdjsonOk.status, 0, tuiNdjsonOk.stdout || tuiNdjsonOk.stderr);
  assert.equal(JSON.parse(tuiNdjsonOk.stdout).jsonFormat, 'ndjson');

  const tuiJsonBad = runScript('check-tui.mjs', [
    '--expect-json', '--json', '--', process.execPath, '-e',
    'console.log("Fetching data...\\n{\\"ok\\":true}");',
  ]);
  assert.equal(tuiJsonBad.status, 1, 'prose leaked onto stdout under --expect-json must fail');
  assert.ok(JSON.parse(tuiJsonBad.stdout).findings.some((f) => f.rule === 'invalid-json-stdout'));

  const tuiFailAnsiWidth = runScript('check-tui.mjs', [
    '--cols', '40', '--json', '--', process.execPath, '-e',
    'process.stdout.write("\\x1b[?1049h\\x1b[?2004h\\x1b[?1006h\\x1b[>1u\\x1b[31m" + "X".repeat(55) + "\\x1b[0m\\n"); process.exit(1);',
  ]);
  assert.equal(tuiFailAnsiWidth.status, 1, 'leaking ANSI, overflow, teardown leak, and nonzero exit must fail');
  const tuiFailJson = JSON.parse(tuiFailAnsiWidth.stdout);
  const tuiRules = new Set(tuiFailJson.findings.map((f) => f.rule));
  for (const expected of ['nonzero-exit', 'teardown-leak', 'ansi-leak-no-color', 'line-overflow']) {
    assert.ok(tuiRules.has(expected), `missing TUI finding '${expected}': ${[...tuiRules]}`);
  }
  const teardownMsgs = tuiFailJson.findings.filter((f) => f.rule === 'teardown-leak').map((f) => f.message).join(' | ');
  assert.match(teardownMsgs, /2004h/, 'should report unclosed bracketed paste ?2004h');
  assert.match(teardownMsgs, /1006h/, 'should report unclosed mouse tracking ?1006h');
  assert.match(teardownMsgs, /Kitty keyboard/, 'should report unclosed Kitty keyboard push');
  console.log('ok 4 - check-tui.mjs validates UAX #29 grapheme widths, --expect-json JSON/NDJSON stdout, NO_COLOR, 6-step teardown leaks, and exit status');

  // 5. check-pdf.mjs: valid tagged PDF passes; missing DisplayDocTitle fails; PDF/UA-2/WTPDF/Artifact markers exposed; subset font missing /ToUnicode fails; --prepress checks /TrimBox /BleedBox /OutputIntents
  const goodPdf = path.join(tmp, 'tagged.pdf');
  fs.writeFileSync(goodPdf, Buffer.from(
    '%PDF-2.0\n'
    + '1 0 obj << /Type /Catalog /Pages 2 0 R /StructTreeRoot 5 0 R /MarkInfo << /Marked true >> /ViewerPreferences << /DisplayDocTitle true >> /Lang (en-US) >> endobj\n'
    + '2 0 obj << /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >> endobj\n'
    + '3 0 obj << /Type /Page /Parent 2 0 R >> endobj\n'
    + '4 0 obj << /Type /Page /Parent 2 0 R >> endobj\n'
    + '5 0 obj << /Type /StructTreeRoot /K [/Artifact /Artifact] >> endobj\n'
    + '6 0 obj << /Title (Quarterly Statement) >> endobj\n'
    + '7 0 obj << /Type /FontDescriptor /FontFile2 8 0 R >> endobj\n'
    + '8 0 obj << /Metadata (pdfuaid:part>2< wtpdf) >> endobj\n'
    + '%%EOF\n',
    'latin1',
  ));
  const pdfPass = runScript('check-pdf.mjs', [goodPdf, '--json']);
  assert.equal(pdfPass.status, 0, pdfPass.stderr || pdfPass.stdout);
  const pdfPassJson = JSON.parse(pdfPass.stdout);
  assert.equal(pdfPassJson.label, 'static');
  assert.equal(pdfPassJson.validHeader, true);
  assert.equal(pdfPassJson.pageCount, 2);
  assert.equal(pdfPassJson.markers.structTreeRoot, true);
  assert.equal(pdfPassJson.markers.displayDocTitle, true);
  assert.equal(pdfPassJson.markers.pdfUa2, true);
  assert.equal(pdfPassJson.markers.wtpdf, true);
  assert.equal(pdfPassJson.markers.artifactMarkers, 2);
  assert.equal(pdfPassJson.markers.embeddedFonts, true);
  assert.match(pdfPassJson.matterhornManualAuditNote, /Matterhorn/i);
  assert.equal(pdfPassJson.pass, true);

  const subsetNoUnicodePdf = path.join(tmp, 'subset-no-unicode.pdf');
  fs.writeFileSync(subsetNoUnicodePdf, Buffer.from(
    '%PDF-1.7\n'
    + '1 0 obj << /Type /Catalog /StructTreeRoot 2 0 R /MarkInfo << /Marked true >> /ViewerPreferences << /DisplayDocTitle true >> /Lang (vi-VN) /Title (Bao Cao) >> endobj\n'
    + '3 0 obj << /Type /Page >> endobj\n'
    + '4 0 obj << /Type /Font /Subtype /Type0 /BaseFont /ABCDEF+BeVietnamPro /Encoding /Identity-H /FontFile2 5 0 R >> endobj\n'
    + '%%EOF\n',
    'latin1',
  ));
  const subsetFail = runScript('check-pdf.mjs', [subsetNoUnicodePdf, '--json']);
  assert.equal(subsetFail.status, 1, 'subset Type0 font without /ToUnicode must fail');
  assert.ok(JSON.parse(subsetFail.stdout).findings.some((f) => f.rule === 'missing-tounicode-cmap'));

  const prepressFail = runScript('check-pdf.mjs', [goodPdf, '--prepress', '--json']);
  assert.equal(prepressFail.status, 1, '--prepress without TrimBox/BleedBox/OutputIntents/ToUnicode must fail');
  const prepressRules = new Set(JSON.parse(prepressFail.stdout).findings.map((f) => f.rule));
  for (const expected of ['missing-tounicode-cmap', 'missing-trim-box', 'missing-bleed-box', 'missing-output-intent']) {
    assert.ok(prepressRules.has(expected), `missing prepress finding '${expected}': ${[...prepressRules]}`);
  }

  const prepressPassPdf = path.join(tmp, 'prepress-ok.pdf');
  fs.writeFileSync(prepressPassPdf, Buffer.from(
    '%PDF-1.7\n'
    + '1 0 obj << /Type /Catalog /StructTreeRoot 2 0 R /MarkInfo << /Marked true >> /ViewerPreferences << /DisplayDocTitle true >> /Lang (en) /Title (Brochure) /OutputIntents [9 0 R] >> endobj\n'
    + '3 0 obj << /Type /Page /TrimBox [0 0 595 842] /BleedBox [-8.5 -8.5 603.5 850.5] >> endobj\n'
    + '4 0 obj << /Type /Font /Subtype /Type0 /BaseFont /ABCDEF+Fraunces /ToUnicode 6 0 R /FontFile2 7 0 R >> endobj\n'
    + '%%EOF\n',
    'latin1',
  ));
  const prepressOk = runScript('check-pdf.mjs', [prepressPassPdf, '--prepress', '--json']);
  assert.equal(prepressOk.status, 0, prepressOk.stderr || prepressOk.stdout);

  const untaggedPdf = path.join(tmp, 'untagged.pdf');
  fs.writeFileSync(untaggedPdf, Buffer.from('%PDF-1.4\n1 0 obj << /Type /Page >> endobj\n%%EOF\n', 'latin1'));
  const pdfFail = runScript('check-pdf.mjs', [untaggedPdf, '--json']);
  assert.equal(pdfFail.status, 1, 'untagged PDF without fonts/lang/title/DisplayDocTitle must fail');
  const pdfFailRules = new Set(JSON.parse(pdfFail.stdout).findings.map((f) => f.rule));
  for (const expected of ['missing-struct-tree', 'missing-mark-info', 'missing-pdf-lang', 'missing-pdf-title', 'missing-display-doc-title', 'unembedded-fonts']) {
    assert.ok(pdfFailRules.has(expected), `missing PDF finding '${expected}': ${[...pdfFailRules]}`);
  }

  const fakePdf = path.join(tmp, 'not-a-pdf.pdf');
  fs.writeFileSync(fakePdf, '<html>not a pdf</html>');
  const fakePdfRes = runScript('check-pdf.mjs', [fakePdf, '--json']);
  assert.equal(fakePdfRes.status, 1);
  assert.equal(JSON.parse(fakePdfRes.stdout).findings[0].rule, 'invalid-pdf-header');
  console.log('ok 5 - check-pdf.mjs validates %PDF header, PDF/UA-2/WTPDF/DisplayDocTitle/Artifact markers, embedded fonts, /ToUnicode CMap, and --prepress PDF/X gates');

  // 6. check-acceptance.mjs: all 14 platforms initialize cleanly, pending/static-on-rendered fail (Rule #0.3), PASS_STUDIO_10K_20K & EXCEEDS_STUDIO pass
  const acceptanceCli = path.join(root, 'skills/pixelcraft-review/scripts/check-acceptance.mjs');
  const runAcc = (args) => spawnSync(process.execPath, [acceptanceCli, ...args], { encoding: 'utf8' });

  const accHelp = runAcc(['--help']);
  assert.equal(accHelp.status, 0);
  assert.match(accHelp.stdout, /Rule #0\.3/);

  const listRes = JSON.parse(runAcc(['--list-platforms', '--json']).stdout);
  assert.equal(listRes.platforms.length, 14, `expected 14 platforms, got ${listRes.platforms.length}`);

  // Unwalked initialized template must exit 1 (FAIL) so agents cannot stop without filling it
  const accPath = path.join(tmp, 'web-acceptance.json');
  const initRes = runAcc(['--init', 'web', '--out', accPath]);
  assert.equal(initRes.status, 0, initRes.stderr);
  const rawFail = runAcc([accPath, '--json']);
  assert.equal(rawFail.status, 1, 'unwalked pending template must fail');
  assert.equal(JSON.parse(rawFail.stdout).grade, 'FAIL');

  // Fill every row, intentionally violating Rule #0.3 (marking A4-accessibility pass with static!)
  const manifest = JSON.parse(fs.readFileSync(accPath, 'utf8'));
  manifest.target = 'https://billing.example.com/checkout';
  manifest.sowThresholds = {
    devicesAndEnvironments: 'Chrome/Firefox/Safari macOS + iPhone 15 Safari + Galaxy S23 Chrome under 4G throttle',
    numericBudgets: 'LCP <= 2.5s, INP <= 200ms, CLS <= 0.1, initial JS+CSS <= 220 KB gzip',
  };
  for (const sec of [manifest.baseline, manifest.surfaceMatrix, manifest.platformGates]) {
    for (const item of Object.values(sec)) {
      item.result = 'pass';
      item.label = item.requiresRendered ? 'rendered' : 'static';
      item.evidence = item.requiresRendered
        ? 'visual-qa/checkout-390-768-1440.png + Lighthouse 3-run median Perf 94 / A11y 98'
        : 'slop-scan score 0 + tsc --noEmit exit 0 + package-lock.json audit clean';
    }
  }
  manifest.baseline['A4-accessibility-floor'].label = 'static'; // Violates Rule #0.3!
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const rule03Fail = runAcc([accPath, '--json']);
  assert.equal(rule03Fail.status, 1, 'Rule #0.3 violation (static on requiresRendered) must exit 1');
  const rule03Json = JSON.parse(rule03Fail.stdout);
  assert.equal(rule03Json.grade, 'FAIL');
  assert.equal(rule03Json.issues[0].rule, 'static-or-model-judgment-insufficient');

  // Fix Rule #0.3, test PENDING_RENDERED_ENV (exit 2 without flag, exit 0 with --allow-not-checked)
  manifest.baseline['A4-accessibility-floor'].label = 'rendered';
  manifest.platformGates['WEB-6-deliverable-bundle'] = {
    ...manifest.platformGates['WEB-6-deliverable-bundle'],
    result: 'not-checked',
    label: 'not-checked',
    reason: 'Physical iPhone Safari device unavailable in headless Linux CI container',
  };
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const envBlocked = runAcc([accPath, '--json']);
  assert.equal(envBlocked.status, 2, 'PENDING_RENDERED_ENV must exit 2 by default');
  assert.equal(JSON.parse(envBlocked.stdout).grade, 'PENDING_RENDERED_ENV');
  const envAllowed = runAcc([accPath, '--allow-not-checked', '--json']);
  assert.equal(envAllowed.status, 0, '--allow-not-checked should exit 0 while keeping PENDING_RENDERED_ENV grade');
  assert.equal(JSON.parse(envAllowed.stdout).grade, 'PENDING_RENDERED_ENV');

  // Full rendered pass + valid client waiver -> PASS_STUDIO_10K_20K (exit 0)
  manifest.platformGates['WEB-6-deliverable-bundle'] = {
    title: manifest.platformGates['WEB-6-deliverable-bundle'].title,
    requiresRendered: true,
    result: 'pass',
    label: 'rendered',
    evidence: 'qa/lighthouse-median-3runs.json + qa/safari-ios18-recording.mp4 + qa/voiceover-notes.md',
  };
  manifest.surfaceMatrix['M7-text-scale-and-localization'] = {
    title: manifest.surfaceMatrix['M7-text-scale-and-localization'].title,
    requiresRendered: true,
    result: 'pass',
    label: 'waived',
    approvedBy: 'Client SOW §4.2 (2026-11-25)',
    scope: 'RTL Arabic mirroring deferred to Phase 2; 200% zoom & EN/VI verified',
    consequence: 'RTL locales remain unsupported in v1.0 launch',
  };
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const studioPass = runAcc([accPath, '--json']);
  assert.equal(studioPass.status, 0, studioPass.stderr || studioPass.stdout);
  assert.equal(JSON.parse(studioPass.stdout).grade, 'PASS_STUDIO_10K_20K');

  // Adding verified usability study -> EXCEEDS_STUDIO (exit 0)
  manifest.exceeds = [
    { id: 'usability-study-8-users', result: 'pass', label: 'rendered', evidence: 'research/moderated-checkout-study-n8.md (8/8 task completion)' },
  ];
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const exceedsPass = runAcc([accPath, '--json']);
  assert.equal(exceedsPass.status, 0);
  assert.equal(JSON.parse(exceedsPass.stdout).grade, 'EXCEEDS_STUDIO');
  console.log('ok 6 - check-acceptance.mjs enforces all 14 platform checklists, Rule #0.3 rendered-evidence law, waivers, and 3-tier Studio grading');

  // 7. Hybrid Weighted 100-Point Rubric (25/25/20/15/15) + Hard-Floor Lock & --require-rubric
  const missingRubric = runAcc([accPath, '--require-rubric', '--json']);
  assert.equal(missingRubric.status, 1, '--require-rubric must fail when rubric scores are unpopulated');
  assert.ok(JSON.parse(missingRubric.stdout).issues.some((i) => i.rule === 'invalid-rubric-score'));

  // Weighted score 84.5 (GOOD, <90) must FAIL even when all hard-floor rows pass
  manifest.rubric = {
    visualAndMotion: { weight: 25, score: 85, notes: 'Clean layout, minor exit timing drift' },
    uxAndResponsive: { weight: 25, score: 88, notes: 'All flows work across breakpoints' },
    performanceAndA11y: { weight: 20, score: 82, notes: 'LCP borderline on slow 4G' },
    codeQuality: { weight: 15, score: 84, notes: 'Strict checks pass' },
    seoSecurityContent: { weight: 15, score: 82, notes: 'Meta tags complete' },
  };
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const goodBelow90 = runAcc([accPath, '--require-rubric', '--json']);
  assert.equal(goodBelow90.status, 1, 'weighted score <90 must fail Studio bar');
  const goodBelowJson = JSON.parse(goodBelow90.stdout);
  assert.equal(goodBelowJson.grade, 'FAIL');
  assert.equal(goodBelowJson.rubric.weightedScore, 84.6);
  assert.equal(goodBelowJson.rubric.band, 'GOOD');
  assert.ok(goodBelowJson.issues.some((i) => i.rule === 'rubric-below-studio-bar'));

  // Boundary precision: 89/90/91/90/90 = 89.95 must NOT round up to 90.0 and pass STUDIO_10K_PLUS
  manifest.rubric = {
    visualAndMotion: 89,
    uxAndResponsive: 90,
    performanceAndA11y: 91,
    codeQuality: 90,
    seoSecurityContent: 90,
  };
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const boundaryBelow90 = runAcc([accPath, '--require-rubric', '--json']);
  assert.equal(boundaryBelow90.status, 1, 'raw weighted total 89.95 must fail >=90 Studio bar without rounding up');
  const boundaryJson = JSON.parse(boundaryBelow90.stdout);
  assert.equal(boundaryJson.grade, 'FAIL');
  assert.equal(boundaryJson.rubric.rawWeightedScore, 89.95);
  assert.equal(boundaryJson.rubric.weightedScore, 89.95);
  assert.equal(boundaryJson.rubric.band, 'GOOD');
  assert.ok(boundaryJson.issues.some((i) => i.rule === 'rubric-below-studio-bar'));

  // Weighted score >= 90 (94.0, STUDIO_10K_PLUS) WITH a Rule #0.3 hard-floor failure must STILL FAIL!
  manifest.rubric = {
    visualAndMotion: 94,
    uxAndResponsive: 96,
    performanceAndA11y: 92,
    codeQuality: 94,
    seoSecurityContent: 94,
  };
  manifest.baseline['A4-accessibility-floor'].label = 'static';
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const floorLocked = runAcc([accPath, '--require-rubric', '--json']);
  assert.equal(floorLocked.status, 1, 'hard-floor violation must override >=90 weighted rubric score');
  const floorLockedJson = JSON.parse(floorLocked.stdout);
  assert.equal(floorLockedJson.grade, 'FAIL');
  assert.equal(floorLockedJson.rubric.weightedScore, 94.1);
  assert.equal(floorLockedJson.rubric.band, 'STUDIO_10K_PLUS');

  // Fix hard-floor violation -> >=90 + 0 issues + exceeds -> EXCEEDS_STUDIO (exit 0)
  manifest.baseline['A4-accessibility-floor'].label = 'rendered';
  fs.writeFileSync(accPath, JSON.stringify(manifest, null, 2));
  const fullRubricPass = runAcc([accPath, '--require-rubric', '--json']);
  assert.equal(fullRubricPass.status, 0, fullRubricPass.stderr || fullRubricPass.stdout);
  const fullRubricJson = JSON.parse(fullRubricPass.stdout);
  assert.equal(fullRubricJson.grade, 'EXCEEDS_STUDIO');
  assert.equal(fullRubricJson.rubric.weightedScore, 94.1);
  assert.equal(fullRubricJson.rubric.band, 'STUDIO_10K_PLUS');
  console.log('ok 7 - check-acceptance.mjs enforces Hybrid Weighted 100-Point Rubric (25/25/20/15/15) + Hard-Floor Lock and --require-rubric');

  // 8. shoot-scroll.mjs, encode-scrub.mjs, and deal-direction.mjs grammarForbids contracts
  const scrollHelp = runScript('shoot-scroll.mjs', ['--help']);
  assert.equal(scrollHelp.status, 0, scrollHelp.stderr);
  assert.match(scrollHelp.stdout, /--per-act/);
  assert.match(scrollHelp.stdout, /--act-selector/);
  assert.match(scrollHelp.stdout, /--fail-on-defect/);
  for (const [args, pattern] of [
    [['--per-act', '1'], /--per-act must be an integer between 2 and 20/],
    [['--width', '100'], /--width must be an integer >= 240/],
    [['--timeout', '0'], /--timeout must be a positive number/],
  ]) {
    const failRes = runScript('shoot-scroll.mjs', ['https://example.com', ...args]);
    assert.notEqual(failRes.status, 0, `expected shoot-scroll failure for ${args.join(' ')}`);
    assert.match(failRes.stderr, pattern);
  }

  const encodeScript = path.join(root, 'skills/pixelcraft-media/scripts/encode-scrub.mjs');
  const runEncode = (args) => spawnSync(process.execPath, [encodeScript, ...args], { encoding: 'utf8' });
  const encHelp = runEncode(['--help']);
  assert.equal(encHelp.status, 0, encHelp.stderr);
  assert.match(encHelp.stdout, /--doctor/);
  assert.match(encHelp.stdout, /--sequence/);
  const encDoc = runEncode(['--doctor', '--json']);
  const docJson = JSON.parse(encDoc.stdout);
  assert.equal(typeof docJson.ok, 'boolean');
  assert.ok(docJson.node && docJson.platform);
  for (const [args, pattern] of [
    [['--mode', 'cinema'], /--mode must be 'desktop', 'mobile', or 'both'/],
    [['--crf', '99'], /--crf must be an integer between 0 and 51/],
    [['--format', 'bmp'], /--format must be 'webp', 'avif', or 'jpg'/],
  ]) {
    const failRes = runEncode(['in.mp4', 'out.mp4', ...args]);
    assert.notEqual(failRes.status, 0, `expected encode-scrub failure for ${args.join(' ')}`);
    assert.match(failRes.stderr, pattern);
  }

  const dealScript = path.join(root, 'skills/pixelcraft-direction/scripts/deal-direction.mjs');
  const dealRes = spawnSync(process.execPath, [dealScript, 'deal', '--kind', 'product', '--seed', 'test42', '--json'], { encoding: 'utf8' });
  assert.equal(dealRes.status, 0, dealRes.stderr);
  const dealJson = JSON.parse(dealRes.stdout);
  assert.ok(Array.isArray(dealJson.deals) && dealJson.deals.length === 3);
  assert.ok(dealJson.deals.every((d) => Array.isArray(d.grammarForbids) && d.grammarForbids.length > 0), 'every dealt grammar must emit structural grammarForbids');
  console.log('ok 8 - shoot-scroll.mjs, encode-scrub.mjs, and deal-direction.mjs grammarForbids pass CLI contracts');

  // 9. copy-lint.mjs, comp-diff.mjs (pure-Node PNG diff + heatmap), and shoot.mjs --rhythm
  const copyLintScript = path.join(root, 'skills/pixelcraft-review/scripts/copy-lint.mjs');
  const runCopyLint = (args) => spawnSync(process.execPath, [copyLintScript, ...args], { encoding: 'utf8' });
  const clHelp = runCopyLint(['--help']);
  assert.equal(clHelp.status, 0, clHelp.stderr);
  assert.match(clHelp.stdout, /--max-words-per-screen/);

  const cleanHtml = path.join(tmp, 'clean-landing.html');
  fs.writeFileSync(cleanHtml, `<!doctype html>
<html lang="en"><body>
  <main>
    <section id="hero">
      <h1>Sourdough bakery on Rue Oberkampf</h1>
      <p>Baked at 5am every morning with stone-milled Normandy wheat.</p>
      <a href="#visit">See daily bake times</a>
    </section>
  </main>
</body></html>`);
  const clClean = runCopyLint([cleanHtml, '--kind', 'place', '--fail-on', 'warn', '--json']);
  assert.equal(clClean.status, 0, clClean.stdout || clClean.stderr);
  const clCleanJson = JSON.parse(clClean.stdout);
  assert.equal(clCleanJson.pass, true);
  assert.equal(clCleanJson.findings.length, 0);

  const sloppyHtml = path.join(tmp, 'sloppy-landing.html');
  fs.writeFileSync(sloppyHtml, `<!doctype html>
<html lang="en"><body>
  <main>
    <section id="hero">
      <h1>Next-gen effortless platform to supercharge your seamless workflow in today's fast-paced world</h1>
      <p>Stop guessing. Start shipping. Lorem ipsum dolor sit amet.</p>
      <a href="#more">Learn more</a>
      <figure><img src="a.jpg" alt="Room"><figcaption>Caption</figcaption></figure>
      <p>${'word '.repeat(95)}</p>
    </section>
  </main>
</body></html>`);
  const clSloppy = runCopyLint([sloppyHtml, '--kind', 'place', '--json']);
  assert.equal(clSloppy.status, 1, 'sloppy HTML must fail copy-lint');
  const clSloppyJson = JSON.parse(clSloppy.stdout);
  const clRules = new Set(clSloppyJson.findings.map((f) => f.rule));
  for (const expectedRule of ['placeholder-copy', 'ai-copy-cliche', 'antithesis-formula', 'vague-cta', 'image-caption-clutter', 'section-word-bloat']) {
    assert.ok(clRules.has(expectedRule), `copy-lint missed ${expectedRule}: ${JSON.stringify(clSloppyJson.findings)}`);
  }

  // Helper to write a valid 8-bit RGBA PNG in pure Node for comp-diff testing
  const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i += 1) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const t = Buffer.from(type, 'ascii');
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const writeTestPng = (filePath, w, h, paintFn) => {
    const raw = Buffer.alloc(h * (w * 4 + 1));
    for (let y = 0; y < h; y += 1) {
      raw[y * (w * 4 + 1)] = 0;
      for (let x = 0; x < w; x += 1) {
        const [r, g, b, a] = paintFn(x, y);
        const o = y * (w * 4 + 1) + 1 + x * 4;
        raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
      }
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
    const png = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', zlib.deflateSync(raw)),
      chunk('IEND', Buffer.alloc(0)),
    ]);
    fs.writeFileSync(filePath, png);
  };

  const compPng = path.join(tmp, 'comp.png');
  const buildSamePng = path.join(tmp, 'build-same.png');
  const buildMissingPng = path.join(tmp, 'build-missing.png');
  const buildInventedPng = path.join(tmp, 'build-invented.png');
  const heatmapPng = path.join(tmp, 'diff-heatmap.png');

  // Top-left quadrant has crisp high-contrast stripes (detail); bottom-right is calm flat sand
  const compPainter = (x, y) => {
    if (x < 48 && y < 48) return (x % 6 < 3) ? [20, 24, 30, 255] : [245, 240, 230, 255];
    return [240, 236, 228, 255];
  };
  writeTestPng(compPng, 96, 96, compPainter);
  writeTestPng(buildSamePng, 96, 96, compPainter);
  writeTestPng(buildMissingPng, 96, 96, () => [240, 236, 228, 255]);
  writeTestPng(buildInventedPng, 96, 96, (x, y) => {
    if (x >= 48 && y >= 48) return ((x + y) % 6 < 3) ? [15, 15, 20, 255] : [240, 236, 228, 255];
    return compPainter(x, y);
  });

  const cdHelp = runScript('comp-diff.mjs', ['--help']);
  assert.equal(cdHelp.status, 0, cdHelp.stderr);

  const cdSame = runScript('comp-diff.mjs', ['--comp', compPng, '--build', buildSamePng, '--grid', '2x2', '--json']);
  assert.equal(cdSame.status, 0, cdSame.stdout || cdSame.stderr);
  const cdSameJson = JSON.parse(cdSame.stdout);
  assert.equal(cdSameJson.overallSimilarityPct, 100);
  assert.equal(cdSameJson.pass, true);
  assert.equal(cdSameJson.dispositionHint, 'ship');

  const cdMissing = runScript('comp-diff.mjs', ['--comp', compPng, '--build', buildMissingPng, '--grid', '2x2', '--out-diff', heatmapPng, '--json']);
  assert.equal(cdMissing.status, 1, 'missing region must trigger hard veto');
  const cdMissingJson = JSON.parse(cdMissing.stdout);
  assert.equal(cdMissingJson.pass, false);
  assert.equal(cdMissingJson.regions.find((r) => r.id === 'r1c1').verdict, 'missing');
  assert.ok(fs.existsSync(heatmapPng) && fs.readFileSync(heatmapPng).subarray(0, 4).equals(Buffer.from([137, 80, 78, 71])), 'valid PNG heatmap must be written');

  const cdInvented = runScript('comp-diff.mjs', ['--comp', compPng, '--build', buildInventedPng, '--grid', '2x2', '--json']);
  assert.equal(cdInvented.status, 1, 'invented ink on calm region must trigger hard veto');
  const cdInventedJson = JSON.parse(cdInvented.stdout);
  assert.equal(cdInventedJson.regions.find((r) => r.id === 'r2c2').verdict, 'invented-ink');

  const shootHelp = runScript('shoot.mjs', ['--help']);
  assert.equal(shootHelp.status, 0, shootHelp.stderr);
  assert.match(shootHelp.stdout, /--rhythm/);
  console.log('ok 9 - copy-lint.mjs, comp-diff.mjs (pure-Node PNG + heatmap), and shoot.mjs --rhythm pass contracts');

  // 10. check-cls.mjs CLI validation & before/after regression compare (zero-dep)
  const clsHelp = runScript('check-cls.mjs', ['--help']);
  assert.equal(clsHelp.status, 0, clsHelp.stderr);
  assert.match(clsHelp.stdout, /--network/);
  assert.match(clsHelp.stdout, /--compare/);
  const clsBadNet = runScript('check-cls.mjs', ['https://example.com', '--network', 'dialup']);
  assert.notEqual(clsBadNet.status, 0);
  assert.match(clsBadNet.stderr, /--network must be 'slow4g', '3g', or 'none'/);

  const beforeCls = path.join(tmp, 'cls-before.json');
  const afterImproved = path.join(tmp, 'cls-after-ok.json');
  const afterRegressed = path.join(tmp, 'cls-after-bad.json');
  fs.writeFileSync(beforeCls, JSON.stringify({
    runs: [
      { route: '/', viewport: '390x844', cls: 0.18 },
      { route: '/', viewport: '1440x900', cls: 0.04 },
    ],
  }));
  fs.writeFileSync(afterImproved, JSON.stringify({
    runs: [
      { route: '/', viewport: '390x844', cls: 0.02 },
      { route: '/', viewport: '1440x900', cls: 0.04 },
    ],
  }));
  fs.writeFileSync(afterRegressed, JSON.stringify({
    runs: [
      { route: '/', viewport: '390x844', cls: 0.25 },
      { route: '/', viewport: '1440x900', cls: 0.04 },
    ],
  }));

  const cmpOk = runScript('check-cls.mjs', ['--compare', beforeCls, afterImproved, '--json']);
  assert.equal(cmpOk.status, 0, cmpOk.stdout || cmpOk.stderr);
  const cmpOkJson = JSON.parse(cmpOk.stdout);
  assert.equal(cmpOkJson.regressed, false);
  assert.equal(cmpOkJson.comparisons[0].status, 'improved');

  const cmpBad = runScript('check-cls.mjs', ['--compare', beforeCls, afterRegressed, '--json']);
  assert.equal(cmpBad.status, 1, 'CLS regression must exit 1');
  const cmpBadJson = JSON.parse(cmpBad.stdout);
  assert.equal(cmpBadJson.regressed, true);
  assert.equal(cmpBadJson.comparisons[0].status, 'regressed');
  console.log('ok 10 - check-cls.mjs validates flags and detects CLS improvement vs regression via --compare');

  // 11. diff-review-scope.mjs: resolves git diff, excludes lockfiles, flags removed regression signals, expands 1-hop consumers
  const diffScopeScript = path.join(root, 'skills/pixelcraft-review/scripts/diff-review-scope.mjs');
  const runDiffScope = (args) => spawnSync(process.execPath, [diffScopeScript, ...args], { encoding: 'utf8' });
  const dsHelp = runDiffScope(['--help']);
  assert.equal(dsHelp.status, 0, dsHelp.stderr);
  assert.match(dsHelp.stdout, /--max-consumers/);

  const gitTmp = path.join(tmp, 'diff-repo');
  fs.mkdirSync(path.join(gitTmp, 'src'), { recursive: true });
  const g = (args) => spawnSync('git', args, { cwd: gitTmp, encoding: 'utf8' });
  g(['init', '-b', 'main']);
  g(['config', 'user.name', 'Test']);
  g(['config', 'user.email', 'test@example.com']);
  fs.writeFileSync(path.join(gitTmp, 'src/ActionCard.tsx'), 'export function ActionCard() { return <button aria-label="Save" className="focus-visible:ring-2">Save</button>; }\n');
  fs.writeFileSync(path.join(gitTmp, 'src/Dashboard.tsx'), 'import { ActionCard } from "./ActionCard";\nexport const Dashboard = () => <ActionCard />;\n');
  fs.writeFileSync(path.join(gitTmp, 'package-lock.json'), '{"lockfileVersion":3}\n');
  g(['add', '-A']);
  g(['commit', '-m', 'init']);

  // Clean tree -> emptyScope: true
  const dsClean = runDiffScope(['--cwd', gitTmp, '--base', 'main', '--json']);
  assert.equal(dsClean.status, 0, dsClean.stderr);
  assert.equal(JSON.parse(dsClean.stdout).emptyScope, true);

  // Introduce UI regression (remove aria-label & focus-visible) + touch lockfile
  fs.writeFileSync(path.join(gitTmp, 'src/ActionCard.tsx'), 'export function ActionCard() { return <button>Save</button>; }\n');
  fs.writeFileSync(path.join(gitTmp, 'package-lock.json'), '{"lockfileVersion":3,"x":1}\n');
  const dsDirty = runDiffScope(['--cwd', gitTmp, '--base', 'main', '--json']);
  assert.equal(dsDirty.status, 0, dsDirty.stderr);
  const dsJson = JSON.parse(dsDirty.stdout);
  assert.equal(dsJson.emptyScope, false);
  assert.ok(dsJson.excludedFiles.includes('package-lock.json'), 'lockfile must be excluded');
  assert.ok(dsJson.uiFiles.includes('src/ActionCard.tsx'), 'UI file must be in scope');
  assert.ok(dsJson.blastRadius.consumers.includes('src/Dashboard.tsx'), '1-hop consumer must be discovered');
  const sigIds = new Set(dsJson.regressionSignals.map((s) => s.signal));
  assert.ok(sigIds.has('removed-aria-attr'), 'must flag removed aria-label');
  assert.ok(sigIds.has('removed-focus-visible'), 'must flag removed focus-visible');
  console.log('ok 11 - diff-review-scope.mjs resolves scope, excludes lockfiles, flags removed a11y/focus signals, and finds 1-hop consumers');

  // 12. check-deck-diagram.mjs (HTML deck CSS/stage/density + SVG diagram viewBox/a11y/nodes/focal/font)
  const deckDiagScript = path.join(root, 'skills/pixelcraft-document/scripts/check-deck-diagram.mjs');
  const runDeckDiag = (args) => spawnSync(process.execPath, [deckDiagScript, ...args], { encoding: 'utf8' });
  const ddHelp = runDeckDiag(['--help']);
  assert.equal(ddHelp.status, 0, ddHelp.stderr);
  assert.match(ddHelp.stdout, /--max-nodes/);

  const badDeck = path.join(tmp, 'bad-deck.html');
  fs.writeFileSync(badDeck, `<!doctype html><html><head><style>
    .slide { display: none; margin-top: -clamp(1rem, 2vw, 2rem); }
  </style></head><body>
    <section class="slide"><ul>${'<li>Item</li>'.repeat(10)}</ul></section>
  </body></html>`);
  const badDeckRes = runDeckDiag([badDeck, '--mode', 'deck', '--json']);
  assert.equal(badDeckRes.status, 1, 'negated -clamp() must fail deck audit');
  const badDeckRules = new Set(JSON.parse(badDeckRes.stdout).findings.map((f) => f.rule));
  assert.ok(badDeckRules.has('deck-negated-css-fn'));
  assert.ok(badDeckRules.has('deck-display-none-switch'));
  assert.ok(badDeckRules.has('deck-missing-16-9-stage'));
  assert.ok(badDeckRules.has('deck-missing-reduced-motion'));
  assert.ok(badDeckRules.has('deck-slide-bullet-overload'));

  const badDiag = path.join(tmp, 'bad-diagram.svg');
  fs.writeFileSync(badDiag, `<svg width="800" height="400">
    ${Array.from({ length: 10 }, (_, i) => `<g class="node ${i < 3 ? 'focal' : ''}"${i === 0 ? ' opacity="0"' : ''}><text x="20" y="30" font-size="8px">N${i}</text></g>`).join('')}
  </svg>`);
  const badDiagRes = runDeckDiag([badDiag, '--mode', 'diagram', '--json']);
  assert.equal(badDiagRes.status, 1, 'missing viewBox and a11y name must fail diagram audit');
  const badDiagRules = new Set(JSON.parse(badDiagRes.stdout).findings.map((f) => f.rule));
  assert.ok(badDiagRules.has('diagram-missing-viewbox'));
  assert.ok(badDiagRules.has('diagram-missing-a11y-name'));
  assert.ok(badDiagRules.has('diagram-node-overload'));
  assert.ok(badDiagRules.has('diagram-focal-overuse'));
  assert.ok(badDiagRules.has('diagram-tiny-text'));
  assert.ok(badDiagRules.has('diagram-hidden-static-opacity'));
  assert.ok(badDiagRules.has('diagram-overlap-risk'));

  const goodDiag = path.join(tmp, 'good-diagram.svg');
  fs.writeFileSync(goodDiag, `<svg viewBox="0 0 800 400" role="img"><title>Order pipeline</title>
    <g class="node focal"><text x="20" y="40" font-size="14px">API</text></g>
    <g class="node"><text x="220" y="40" font-size="14px">Worker</text></g>
  </svg>`);
  const goodDiagRes = runDeckDiag([goodDiag, '--fail-on', 'warn', '--json']);
  assert.equal(goodDiagRes.status, 0, goodDiagRes.stderr || goodDiagRes.stdout);
  assert.equal(JSON.parse(goodDiagRes.stdout).status, 'PASS');
  console.log('ok 12 - check-deck-diagram.mjs audits HTML fixed-stage decks and SVG diagrams cleanly');

  // 13. extract-design-md.mjs, shoot.mjs --fold-cap, and check-deck-diagram.mjs --render CLI contracts
  const extractScript = path.join(root, 'skills/pixelcraft-handoff/scripts/extract-design-md.mjs');
  const runExtract = (args) => spawnSync(process.execPath, [extractScript, ...args], { encoding: 'utf8' });
  const exHelp = runExtract(['--help']);
  assert.equal(exHelp.status, 0, exHelp.stderr);
  assert.match(exHelp.stdout, /--out/);

  const exDir = path.join(tmp, 'sample-site');
  fs.mkdirSync(exDir, { recursive: true });
  fs.writeFileSync(
    path.join(exDir, 'styles.css'),
    `:root { --radius-md: 8px; --space-4: 16px; --font-sans: "Plus Jakarta Sans", sans-serif; color: #111827; background: #f9fafb; }\n.dark { background: #0f172a; }\nbody { font-family: "Plus Jakarta Sans", sans-serif; }\n`
  );
  fs.writeFileSync(
    path.join(exDir, 'tokens.json'),
    JSON.stringify({ color: { accent: { $type: 'color', $value: '#2563eb' } } }, null, 2)
  );
  const exJsonRes = runExtract([exDir, '--json']);
  assert.equal(exJsonRes.status, 0, exJsonRes.stderr);
  const extractJson = JSON.parse(exJsonRes.stdout);
  assert.equal(extractJson.evidence, 'static');
  assert.equal(extractJson.filesScanned, 2);
  assert.ok(extractJson.palette.some((p) => p.value.includes('#2563eb')), 'must extract DTCG token color');
  assert.ok(extractJson.palette.some((p) => p.value.includes('#111827')), 'must extract CSS hex color');
  assert.ok(extractJson.typography.some((f) => f.value.includes('Plus Jakarta Sans')), 'must extract font-family');
  assert.ok(extractJson.darkMode.length >= 1, 'must detect dark-mode selector');

  const exMdPath = path.join(tmp, 'DESIGN.md');
  const exMdRes = runExtract([exDir, '--out', exMdPath]);
  assert.equal(exMdRes.status, 0, exMdRes.stderr);
  assert.match(fs.readFileSync(exMdPath, 'utf8'), /# DESIGN\.md \(Extracted Starter\)/);

  const shootFoldHelp = runScript('shoot.mjs', ['--help']);
  assert.equal(shootFoldHelp.status, 0, shootFoldHelp.stderr);
  assert.match(shootFoldHelp.stdout, /--fold-cap/);
  assert.match(ddHelp.stdout, /--render/);
  console.log('ok 13 - extract-design-md.mjs, shoot.mjs --fold-cap, and check-deck-diagram.mjs --render pass CLI contracts');

  // 14. palette-forge.mjs generates tinted OKLCH palettes with static contrast evidence
  const forgeScript = path.join(root, 'skills/pixelcraft-craft/scripts/palette-forge.mjs');
  const forgeRes = spawnSync(process.execPath, [forgeScript, '--accent', '#e8550f', '--json'], { encoding: 'utf8' });
  assert.ok([0, 2].includes(forgeRes.status), forgeRes.stderr);
  const forge = JSON.parse(forgeRes.stdout);
  assert.equal(forge.evidence, 'static');
  assert.equal(forge.ramp.length, 11);
  assert.match(forge.gradient, /in oklch/);
  assert.ok(forge.light.surface.C > 0, 'neutrals must be hue-tinted');
  assert.equal(spawnSync(process.execPath, [forgeScript, '--accent', 'nope'], { encoding: 'utf8' }).status, 1);
  assert.equal(spawnSync(process.execPath, [forgeScript, '--help'], { encoding: 'utf8' }).status, 0);
  assert.notEqual(forge.ramp[0].H, forge.ramp[10].H, 'ramp must hue-shift across lightness');
  assert.match(forge.radialGlow, /radial-gradient/);
  assert.ok(forge.chromaticShadow.includes('color-mix'));
  const noirRes = spawnSync(process.execPath, [forgeScript, '--accent', '#09090b', '--json'], { encoding: 'utf8' });
  assert.equal(noirRes.status, 0, noirRes.stderr);
  const noir = JSON.parse(noirRes.stdout);
  assert.equal(noir.mode, 'noir-split-tone');
  assert.equal(noir.splitTone.shadowH, 255);
  assert.equal(noir.splitTone.highlightH, 72);
  const blue = JSON.parse(spawnSync(process.execPath, [forgeScript, '--accent', '#0a6cff', '--json'], { encoding: 'utf8' }).stdout);
  assert.equal(blue.sector, 'cobalt-blue');
  assert.ok(blue.splitTone.highlightH < blue.accent.H, 'blue highlights must shift toward cyan');
  assert.ok(blue.splitTone.shadowH > blue.accent.H, 'blue shadows must shift toward indigo');
  const green = JSON.parse(spawnSync(process.execPath, [forgeScript, '--accent', '#10b981', '--json'], { encoding: 'utf8' }).stdout);
  assert.equal(green.sector, 'emerald-green');
  assert.ok(green.cta.dark.contrast >= 4.5 && green.cta.light.contrast >= 4.5, 'auto-contrast CTA must clear 4.5:1');
  assert.equal(green.tension.name, 'burnt-terracotta');
  assert.ok(green.tension.light.bg.startsWith('#') && green.tension.dark.bg.startsWith('#'));
  console.log('ok 14 - palette-forge.mjs emits 360-degree hue-shifted ramp, 4-tier ink, auto-contrast CTA, Sanzo Wada tension, noir split-tone, and eased glow');

  console.log('cross-platform QA CLI tests passed');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
