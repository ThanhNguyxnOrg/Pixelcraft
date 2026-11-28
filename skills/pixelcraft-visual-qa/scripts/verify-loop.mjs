#!/usr/bin/env node
/**
 * Unified one-command Pixelcraft verification loop runner (`pixelcraft verify`).
 *
 * Cross-stack & multi-surface orchestration across all 21 languages and 14 surfaces:
 *   1. Anti-Design-Theater conformance check (.pixelcraft/direction.md & DTCG tokens vs target source
 *      across Web CSS, SwiftUI, Compose, Flutter, XAML, Qt/QML, GTK4, Slint, Textual, Ratatui,
 *      Bubble Tea, Typst, LaTeX, Godot, and Unity)
 *   2. Static floor, native platform, and positive-paired anti-slop scan (slop-scan.mjs)
 *   3. Auto-dispatched platform validators (check-email.mjs, check-pdf.mjs, check-tui.mjs, check-contrast.mjs)
 *   4. Studio Acceptance Checklist & Rubric gate (check-acceptance.mjs)
 *   5. Rendered Finish Gate (finish-gate.mjs)
 *   6. Monotonic violation ledger (.pixelcraft/.verify-history.json) catching repair regressions
 *
 * Exit codes:
 *   0 — PASS (or PASS_STATIC_PENDING_RENDERED with --allow-not-checked)
 *   1 — BLOCKED_FIX_AND_RERUN (blocking defects remain; do not stop)
 *   2 — PENDING_RENDERED_ENV (deterministic checks clean; rendered runtime checks remain not-checked)
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const skillsParentDir = path.resolve(scriptDir, '..', '..');
const slopScanPath = path.join(skillsParentDir, 'pixelcraft-review', 'scripts', 'slop-scan.mjs');
const acceptancePath = path.join(skillsParentDir, 'pixelcraft-review', 'scripts', 'check-acceptance.mjs');
const checkEmailPath = path.join(scriptDir, 'check-email.mjs');
const checkPdfPath = path.join(scriptDir, 'check-pdf.mjs');
const checkTuiPath = path.join(scriptDir, 'check-tui.mjs');
const checkContrastPath = path.join(scriptDir, 'check-contrast.mjs');
const finishGatePath = path.join(scriptDir, 'finish-gate.mjs');

const CODE_EXTS = new Set([
  '.html', '.htm', '.css', '.scss', '.sass', '.less', '.pcss',
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.vue', '.svelte', '.astro', '.mdx',
  '.swift', '.kt', '.kts', '.java', '.dart', '.py', '.rb', '.php', '.cs', '.rs', '.go',
  '.qml', '.xaml', '.axaml', '.slint', '.uxml', '.uss', '.tcss', '.qss', '.gd', '.tscn', '.tres',
  '.mjml', '.typ', '.tex', '.qmd', '.cpp', '.hpp', '.h', '.c', '.lua', '.fxml', '.blp', '.ets',
  '.r', '.jl', '.elm', '.cljs', '.fs', '.scala', '.zig', '.ex', '.exs',
  '.razor', '.heex', '.erb', '.templ', '.twig', '.xml', '.json',
]);

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.svelte-kit', '.astro',
  'target', 'coverage', '.pixelcraft', '.claude', '.cursor', '.agents', '.gemini',
  '.windsurf', '.kiro', '.cline', '.roo', '.factory', '.opencode', '__pycache__', '.venv', 'venv',
  'Pods', '.dart_tool', '.gradle', 'vendor',
]);

function help() {
  return `Usage: node verify-loop.mjs [options] [target]

Unified Pixelcraft verification runner across all supported tech stacks & surfaces.
Executes Anti-Design-Theater conformance (.pixelcraft/direction.md & tokens vs shipped code),
slop-scan (--fail-on p2), auto-dispatched platform validators (email/PDF/TUI/contrast),
acceptance checklist verification, rendered finish gate, and monotonic regression tracking.

Options:
  --target PATH            Target UI source file or directory (default: .)
  --platform NAME          Surface platform (web, mobile, desktop, tui, email, document, data-apps, game-ui, extensions, chat-ui, constrained, spatial, media, brandkit)
  --direction FILE         Path to direction file (auto-uses .pixelcraft/direction.md if present)
  --tokens FILE            Path to DTCG tokens JSON (auto-uses .pixelcraft/tokens.json if present)
  --visual-state FILE      Path to Image-to-Code visual state JSON (auto-uses .pixelcraft/visual-state.json if present)
  --acceptance FILE        Path to acceptance JSON (auto-uses .pixelcraft/acceptance.json if present)
  --evidence FILE          Path to finish-gate evidence JSON (auto-uses .pixelcraft/evidence.json if present)
  --history FILE           Monotonic history ledger path (default: .pixelcraft/.verify-history.json when .pixelcraft/ exists)
  --no-history             Do not read or write monotonic verification history
  --waivers FILE           Scoped brand waivers JSON passed to slop-scan.mjs
  --fail-on LEVEL          Minimum slop-scan blocking severity: p0|p1|p2|any (default: p2)
  --require-rubric         Require populated weighted 100-point rubric (>=90) in acceptance manifest
  --allow-not-checked      Exit 0 (PASS_STATIC_PENDING_RENDERED) when only rendered rows are not-checked
  --tui-input FILE         Captured TUI output file passed to check-tui.mjs
  --tui-cmd CMD            Command string executed via check-tui.mjs under NO_COLOR=1 & non-TTY pipe
  --tui-cols N             Maximum visible column width for check-tui.mjs (default: 80)
  --expect-json            Require valid JSON/NDJSON stdout in check-tui.mjs
  --email-plaintext FILE   Companion plaintext file passed to check-email.mjs
  --email-headers FILE     Headers file passed to check-email.mjs (List-Unsubscribe / RFC 8058)
  --pdf-prepress           Enforce commercial PDF/X prepress gates in check-pdf.mjs
  --json                   Emit machine-readable JSON report
  --help                   Show this help

Exit codes:
  0  PASS (or PASS_STATIC_PENDING_RENDERED with --allow-not-checked)
  1  BLOCKED_FIX_AND_RERUN — fix every failing item and re-run until PASS
  2  PENDING_RENDERED_ENV — static checks clean; rendered checks still not-checked`;
}

function parseCli(argv) {
  const opts = {
    help: false,
    json: false,
    noHistory: false,
    requireRubric: false,
    allowNotChecked: false,
    expectJson: false,
    pdfPrepress: false,
    target: '',
    platform: '',
    direction: '',
    tokens: '',
    visualState: '',
    acceptance: '',
    evidence: '',
    history: '',
    waivers: '',
    tuiInput: '',
    tuiCmd: '',
    tuiCols: '',
    emailPlaintext: '',
    emailHeaders: '',
    failOn: 'p2',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const nextVal = (flag) => {
      if (!argv[i + 1]) throw new Error(`${flag} requires a value`);
      i += 1;
      return argv[i];
    };
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--no-history') opts.noHistory = true;
    else if (arg === '--require-rubric') opts.requireRubric = true;
    else if (arg === '--allow-not-checked') opts.allowNotChecked = true;
    else if (arg === '--expect-json') opts.expectJson = true;
    else if (arg === '--pdf-prepress') opts.pdfPrepress = true;
    else if (arg === '--target') opts.target = nextVal('--target');
    else if (arg.startsWith('--target=')) opts.target = arg.slice('--target='.length);
    else if (arg === '--platform') opts.platform = nextVal('--platform').toLowerCase();
    else if (arg.startsWith('--platform=')) opts.platform = arg.slice('--platform='.length).toLowerCase();
    else if (arg === '--direction') opts.direction = nextVal('--direction');
    else if (arg.startsWith('--direction=')) opts.direction = arg.slice('--direction='.length);
    else if (arg === '--tokens') opts.tokens = nextVal('--tokens');
    else if (arg.startsWith('--tokens=')) opts.tokens = arg.slice('--tokens='.length);
    else if (arg === '--visual-state') opts.visualState = nextVal('--visual-state');
    else if (arg.startsWith('--visual-state=')) opts.visualState = arg.slice('--visual-state='.length);
    else if (arg === '--acceptance') opts.acceptance = nextVal('--acceptance');
    else if (arg.startsWith('--acceptance=')) opts.acceptance = arg.slice('--acceptance='.length);
    else if (arg === '--evidence') opts.evidence = nextVal('--evidence');
    else if (arg.startsWith('--evidence=')) opts.evidence = arg.slice('--evidence='.length);
    else if (arg === '--history') opts.history = nextVal('--history');
    else if (arg.startsWith('--history=')) opts.history = arg.slice('--history='.length);
    else if (arg === '--waivers') opts.waivers = nextVal('--waivers');
    else if (arg.startsWith('--waivers=')) opts.waivers = arg.slice('--waivers='.length);
    else if (arg === '--tui-input') opts.tuiInput = nextVal('--tui-input');
    else if (arg.startsWith('--tui-input=')) opts.tuiInput = arg.slice('--tui-input='.length);
    else if (arg === '--tui-cmd') opts.tuiCmd = nextVal('--tui-cmd');
    else if (arg.startsWith('--tui-cmd=')) opts.tuiCmd = arg.slice('--tui-cmd='.length);
    else if (arg === '--tui-cols') opts.tuiCols = nextVal('--tui-cols');
    else if (arg.startsWith('--tui-cols=')) opts.tuiCols = arg.slice('--tui-cols='.length);
    else if (arg === '--email-plaintext') opts.emailPlaintext = nextVal('--email-plaintext');
    else if (arg.startsWith('--email-plaintext=')) opts.emailPlaintext = arg.slice('--email-plaintext='.length);
    else if (arg === '--email-headers') opts.emailHeaders = nextVal('--email-headers');
    else if (arg.startsWith('--email-headers=')) opts.emailHeaders = arg.slice('--email-headers='.length);
    else if (arg === '--fail-on') opts.failOn = nextVal('--fail-on').toLowerCase();
    else if (arg.startsWith('--fail-on=')) opts.failOn = arg.slice('--fail-on='.length).toLowerCase();
    else if (arg.startsWith('-')) throw new Error(`unknown option: ${arg}`);
    else if (!opts.target) opts.target = arg;
    else throw new Error(`unexpected argument: ${arg}`);
  }
  if (!['p0', 'p1', 'p2', 'any'].includes(opts.failOn)) {
    throw new Error(`invalid --fail-on '${opts.failOn}'; expected p0, p1, p2, or any`);
  }
  if (!opts.target) opts.target = '.';
  return opts;
}

function splitCommandArgs(cmdString) {
  const args = [];
  let current = '';
  let quote = '';
  for (let i = 0; i < cmdString.length; i += 1) {
    const ch = cmdString[i];
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < cmdString.length) {
        i += 1;
        current += cmdString[i];
      } else if (ch === quote) {
        quote = '';
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current) {
        args.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (quote) throw new Error('unterminated quote in --tui-cmd');
  if (current) args.push(current);
  return args;
}

function walkMatchingFiles(targetPath, predicate, maxFiles = 120) {
  const files = [];
  const walk = (p) => {
    if (files.length >= maxFiles) return;
    let st;
    try {
      st = fs.lstatSync(p);
    } catch {
      return;
    }
    if (st.isSymbolicLink()) return;
    if (st.isDirectory()) {
      for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(path.join(p, entry.name));
        if (files.length >= maxFiles) break;
      }
      return;
    }
    if (!st.isFile()) return;
    if (predicate(p)) files.push(p);
  };
  walk(targetPath);
  return files;
}

function collectSourceText(targetPath, maxFiles = 120, maxBytes = 1024 * 1024) {
  const files = walkMatchingFiles(targetPath, (p) => CODE_EXTS.has(path.extname(p).toLowerCase()), maxFiles);
  let combined = '';
  for (const file of files) {
    if (combined.length >= maxBytes) break;
    try {
      const content = fs.readFileSync(file, 'utf8');
      combined += `\n/* file: ${file} */\n${content.slice(0, Math.max(0, maxBytes - combined.length))}`;
    } catch {
      // Ignore unreadable binary files
    }
  }
  return { fileCount: files.length, files, combined };
}

function readTextSafe(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

function inferPlatform(targetPath, cwd, sourceFiles) {
  const stat = fs.statSync(targetPath);
  const singleExt = stat.isFile() ? path.extname(targetPath).toLowerCase() : '';
  if (singleExt === '.pdf' || singleExt === '.typ' || singleExt === '.tex' || singleExt === '.qmd') return 'document';
  if (singleExt === '.mjml') return 'email';
  if ((singleExt === '.html' || singleExt === '.htm')
      && (/email|newsletter|receipt|digest|mail/i.test(path.basename(targetPath))
        || /<mjml\b|urn:schemas-microsoft-com:vml|mso-/i.test(readTextSafe(targetPath)))) {
    return 'email';
  }
  if (['.swift', '.dart', '.kt', '.ets'].includes(singleExt)) return 'mobile';
  if (['.xaml', '.axaml', '.qml', '.qss', '.slint', '.blp'].includes(singleExt)) return 'desktop';
  if (singleExt === '.tcss') return 'tui';
  if (['.gd', '.tscn', '.uxml', '.uss'].includes(singleExt)) return 'game-ui';

  // Inspect directory manifests in cwd / targetPath
  const probeDirs = stat.isDirectory() && targetPath !== cwd ? [targetPath, cwd] : [cwd];
  for (const dir of probeDirs) {
    if (fs.existsSync(path.join(dir, 'project.godot')) || fs.existsSync(path.join(dir, 'ProjectSettings', 'ProjectVersion.txt'))) return 'game-ui';
    if (fs.existsSync(path.join(dir, 'tauri.conf.json')) || fs.existsSync(path.join(dir, 'src-tauri'))) return 'desktop';
    if (fs.existsSync(path.join(dir, 'pubspec.yaml'))) return 'mobile';
    if (fs.existsSync(path.join(dir, 'Package.swift'))) return 'mobile';
    if (fs.existsSync(path.join(dir, 'Cargo.toml'))) {
      const cargo = readTextSafe(path.join(dir, 'Cargo.toml'));
      if (/\b(?:ratatui|crossterm)\b/i.test(cargo)) return 'tui';
      if (/\b(?:bevy|macroquad)\b/i.test(cargo)) return 'game-ui';
      if (/\b(?:gpui|egui|iced|slint|tauri|gtk4)\b/i.test(cargo)) return 'desktop';
      if (/\b(?:embedded-graphics|lvgl)\b/i.test(cargo)) return 'constrained';
    }
    if (fs.existsSync(path.join(dir, 'go.mod'))) {
      const gomod = readTextSafe(path.join(dir, 'go.mod'));
      if (/bubbletea|lipgloss|tview/i.test(gomod)) return 'tui';
      if (/ebiten/i.test(gomod)) return 'game-ui';
      if (/fyne|wails|gioui/i.test(gomod)) return 'desktop';
    }
    if (fs.existsSync(path.join(dir, 'pyproject.toml')) || fs.existsSync(path.join(dir, 'requirements.txt'))) {
      const py = `${readTextSafe(path.join(dir, 'pyproject.toml'))}\n${readTextSafe(path.join(dir, 'requirements.txt'))}`;
      if (/\b(?:textual|rich)\b/i.test(py)) return 'tui';
      if (/\b(?:streamlit|gradio|marimo|dash|panel|nicegui|reflex|shiny)\b/i.test(py)) return 'data-apps';
      if (/\b(?:pyside6|pyqt6|pygobject)\b/i.test(py)) return 'desktop';
    }
    if (fs.existsSync(path.join(dir, 'manifest.json'))) {
      const mf = readTextSafe(path.join(dir, 'manifest.json'));
      if (/"manifest_version"\s*:\s*[23]\b/.test(mf) || /"editorType"\s*:/.test(mf)) return 'extensions';
    }
  }

  // Fallback to collected source file extensions
  const exts = new Set(sourceFiles.map((f) => path.extname(f).toLowerCase()));
  if (exts.has('.mjml')) return 'email';
  if (exts.has('.typ') || exts.has('.tex') || exts.has('.qmd')) return 'document';
  if (exts.has('.tcss')) return 'tui';
  if (exts.has('.swift') || exts.has('.dart') || exts.has('.kt') || exts.has('.ets')) return 'mobile';
  if (exts.has('.xaml') || exts.has('.axaml') || exts.has('.qml') || exts.has('.qss') || exts.has('.slint') || exts.has('.blp')) return 'desktop';
  if (exts.has('.gd') || exts.has('.tscn') || exts.has('.uxml') || exts.has('.uss')) return 'game-ui';
  if (exts.has('.html') || exts.has('.tsx') || exts.has('.jsx') || exts.has('.vue') || exts.has('.svelte') || exts.has('.astro') || exts.has('.css')) return 'web';
  return 'auto';
}

function extractDeclaredFonts(directionText, tokensObj) {
  const fonts = new Set();
  const genericFamilies = new Set([
    'serif', 'sans-serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace',
    'cursive', 'fantasy', 'inherit', 'initial', 'unset', 'none', 'auto', 'default', 'tbd', 'n/a',
  ]);
  const addCandidate = (raw) => {
    const cleaned = String(raw || '')
      .replace(/[`'"*]/g, '')
      .replace(/\(.*?\)/g, '')
      .trim();
    for (const part of cleaned.split(/[,+/|]/)) {
      const name = part.trim();
      if (name.length < 3 || name.length > 42) continue;
      if (genericFamilies.has(name.toLowerCase())) continue;
      if (!/^[A-Za-z][A-Za-z0-9\s-]+$/.test(name)) continue;
      fonts.add(name);
    }
  };

  if (directionText) {
    const fontLineRe = /^\s*(?:[-*]\s*)?(?:\*\*)?(?:display|heading|body|mono|code|primary|secondary)?\s*font(?:s|\s+family|\s+stack)?(?:\*\*)?\s*:\s*(.+)$/gim;
    let m;
    while ((m = fontLineRe.exec(directionText))) {
      addCandidate(m[1]);
    }
  }

  if (tokensObj && typeof tokensObj === 'object') {
    const walkTokens = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.$type === 'fontFamily' && node.$value !== undefined) {
        const vals = Array.isArray(node.$value) ? node.$value : [node.$value];
        for (const v of vals) addCandidate(v);
        return;
      }
      for (const [k, v] of Object.entries(node)) {
        if (k.startsWith('$')) continue;
        walkTokens(v);
      }
    };
    walkTokens(tokensObj);
  }
  return [...fonts];
}

function extractDeclaredColors(directionText, tokensObj) {
  const colors = new Set();
  const hexRe = /#[0-9a-fA-F]{6}\b/g;
  if (directionText) {
    for (const m of directionText.matchAll(hexRe)) colors.add(m[0].toLowerCase());
  }
  if (tokensObj && typeof tokensObj === 'object') {
    const walk = (node) => {
      if (!node || typeof node !== 'object') return;
      if (typeof node.$value === 'string') {
        for (const m of node.$value.matchAll(hexRe)) colors.add(m[0].toLowerCase());
      }
      for (const [k, v] of Object.entries(node)) {
        if (k.startsWith('$')) continue;
        walk(v);
      }
    };
    walk(tokensObj);
  }
  return [...colors];
}

function usesCrossStackSemanticColorTokens(combined) {
  return /var\(\s*--(?:color|bg|surface|ink|accent|brand|text)-/i.test(combined) // CSS / USS
    || /\bColor\s*\(\s*"[^"]+"\s*\)|\bColor\.accentColor\b|\bNSColor\.|\bUIColor\(/i.test(combined) // SwiftUI / Apple
    || /\bMaterialTheme\.colorScheme\.|\bR\.color\.|@color\//i.test(combined) // Jetpack Compose / Android
    || /\bTheme\.of\s*\([^)]*\)\.colorScheme\.|\bColorScheme\./i.test(combined) // Flutter / Dart
    || /\{(?:StaticResource|DynamicResource|ThemeResource)\s+[^}]*(?:Brush|Color|Background|Foreground|Surface|Accent|Ink|Primary|Text)/i.test(combined) // XAML / WinUI / WPF / Avalonia
    || /@define-color\s+[a-z0-9_-]+|\b(?:accent_bg_color|window_bg_color|view_bg_color)\b/i.test(combined) // GTK4 / Libadwaita
    || /\b(?:Palette|Theme|Tokens)\.[A-Za-z_][A-Za-z0-9_-]*/.test(combined) // Slint / Qt QML / Go / Rust theme structs
    || /\$(?:primary|secondary|accent|surface|background|foreground|text|ink|panel|boost)\b/i.test(combined) // Textual TCSS / Sass semantic tokens
    || /\\definecolor\s*\{/.test(combined); // LaTeX
}

function sourceContainsHexColor(lowerCombined, hex) {
  if (lowerCombined.includes(hex)) return true;
  const bare = hex.slice(1); // rrggbb
  // Native 0xFFRRGGBB or 0xRRGGBB (Flutter, Compose, Rust, C#, C++, Zig, Godot)
  if (lowerCombined.includes(`0xff${bare}`) || lowerCombined.includes(`0x${bare}`)) return true;
  // RGB tuple form: rgb(R, G, B) or Color.fromRGBO(R, G, B, ...)
  const r = Number.parseInt(bare.slice(0, 2), 16);
  const g = Number.parseInt(bare.slice(2, 4), 16);
  const b = Number.parseInt(bare.slice(4, 6), 16);
  const rgbRe = new RegExp(`\\b${r}\\s*,\\s*${g}\\s*,\\s*${b}\\b`);
  return rgbRe.test(lowerCombined);
}

function sourceUsesDeclaredFont(lowerCombined, font) {
  const lower = font.toLowerCase();
  const slug = lower.replace(/\s+/g, '-');
  const snake = lower.replace(/[\s-]+/g, '_');
  const compact = lower.replace(/[\s-]+/g, '');
  return lowerCombined.includes(lower)
    || lowerCombined.includes(slug)
    || lowerCombined.includes(snake)
    || (compact.length >= 5 && lowerCombined.includes(compact));
}

function checkDirectionConformance(directionFile, tokensFile, targetPath, slopFindings, collected = null) {
  const issues = [];
  const hasDirection = Boolean(directionFile && fs.existsSync(directionFile));
  const hasTokens = Boolean(tokensFile && fs.existsSync(tokensFile));
  if (!hasDirection && !hasTokens) {
    return { status: 'not-present', label: 'not-checked', issues: [] };
  }

  const directionText = hasDirection ? fs.readFileSync(directionFile, 'utf8') : '';
  let tokensObj = null;
  if (hasTokens) {
    try {
      tokensObj = JSON.parse(fs.readFileSync(tokensFile, 'utf8'));
    } catch (err) {
      issues.push({
        rule: 'invalid-tokens-json',
        severity: 'P1',
        message: `Failed to parse tokens file '${tokensFile}': ${err.message}`,
        fix: 'Fix JSON syntax in the DTCG tokens manifest before verifying conformance.',
      });
    }
  }

  if (hasDirection) {
    const requiredSections = [
      {
        rule: 'direction-missing-containment-strategy',
        re: /containment\s+(?:strategy|mode)|mode\s+[1-5]\b|open\s+canvas|typographic\s+hairlines|full-bleed\s+tonal|asymmetric\s+split|selective\s+bounded/i,
        message: 'Direction file lacks an explicit 5-Mode Containment Strategy commitment.',
        fix: 'Record one primary containment mode (Mode 1–5) in .pixelcraft/direction.md so components do not default to boxed cards.',
      },
      {
        rule: 'direction-missing-signature-element',
        re: /signature\s+(?:element|detail|motif|move)/i,
        message: 'Direction file lacks an explicit Signature Element commitment.',
        fix: 'Define a concrete, subject-derived Signature Element in .pixelcraft/direction.md.',
      },
      {
        rule: 'direction-missing-logo-swap-proof',
        re: /logo[- ]swap\s+proof|brand[- ]unique\s+invariants?/i,
        message: 'Direction file lacks a Logo-Swap Proof (3 concrete brand-unique invariants).',
        fix: 'Add a Logo-Swap Proof listing 3 concrete structural, material, and verbal invariants that would break if the logo were swapped to a competitor.',
      },
      {
        rule: 'direction-missing-taboos',
        re: /(?:project\s+)?taboos?|explicit\s+bans?|instead\s+of\b/i,
        message: 'Direction file lacks positive-paired Project Taboos ("Do X instead of Y").',
        fix: 'List project-specific taboos paired with concrete positive replacements ("Do X instead of Y") in .pixelcraft/direction.md.',
      },
    ];
    for (const req of requiredSections) {
      if (!req.re.test(directionText)) {
        issues.push({ rule: req.rule, severity: 'P2', message: req.message, fix: req.fix });
      }
    }
  }

  const { fileCount, combined } = collected || collectSourceText(targetPath);
  if (fileCount > 0) {
    const lowerCombined = combined.toLowerCase();
    const declaredFonts = extractDeclaredFonts(directionText, tokensObj);
    if (declaredFonts.length > 0) {
      const anyFontUsed = declaredFonts.some((font) => sourceUsesDeclaredFont(lowerCombined, font));
      if (!anyFontUsed) {
        issues.push({
          rule: 'design-theater-font-drift',
          severity: 'P2',
          message: `Design Theater detected: declared font(s) [${declaredFonts.join(', ')}] in direction/tokens do not appear anywhere in target source.`,
          fix: `Wire the committed font family (${declaredFonts[0]}) into typography tokens/theme definitions instead of leaving default system/fallback fonts.`,
        });
      }
    }

    const declaredColors = extractDeclaredColors(directionText, tokensObj);
    const usesSemanticTokens = usesCrossStackSemanticColorTokens(combined);
    if (declaredColors.length > 0 && !usesSemanticTokens) {
      const anyColorUsed = declaredColors.some((hex) => sourceContainsHexColor(lowerCombined, hex));
      if (!anyColorUsed) {
        issues.push({
          rule: 'design-theater-token-drift',
          severity: 'P2',
          message: `Design Theater detected: none of the ${declaredColors.length} declared palette values (or native/CSS semantic color tokens) appear in target source.`,
          fix: 'Bind components to the committed semantic color tokens or palette values from .pixelcraft/direction.md / tokens.json.',
        });
      }
    }

    const committedNonBoxMode = /mode\s+[1-4]\b|open\s+canvas|typographic\s+hairlines|full-bleed\s+tonal|asymmetric\s+split/i.test(directionText);
    const hasBoxSoupHit = slopFindings.some((f) => f.rule === 'nested-card-box-soup');
    if (hasDirection && committedNonBoxMode && hasBoxSoupHit) {
      issues.push({
        rule: 'design-theater-containment-drift',
        severity: 'P2',
        message: 'Design Theater detected: .pixelcraft/direction.md committed to a non-boxed containment mode (Mode 1–4), yet built source triggers nested-card-box-soup.',
        fix: 'Remove nested/repeated bordered card boxes and implement the committed containment strategy (whitespace, hairlines, tonal shifts, or asymmetric layout).',
      });
    }
  }

  return {
    status: issues.length === 0 ? 'pass' : 'fail',
    label: 'static',
    filesInspected: fileCount,
    issues,
  };
}

function checkVisualStateConformance(visualStateFile, cwd) {
  if (!visualStateFile) {
    return { status: 'not-present', label: 'not-checked', bindingsChecked: 0, issues: [] };
  }
  const issues = [];
  if (!fs.existsSync(visualStateFile)) {
    issues.push({
      rule: 'visual-state-missing-file',
      severity: 'P1',
      message: `Visual state manifest not found: ${visualStateFile}`,
      fix: 'Create .pixelcraft/visual-state.json during Image-to-Code Stage 1 or pass an existing --visual-state path.',
    });
    return { status: 'fail', label: 'static', bindingsChecked: 0, issues };
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(visualStateFile, 'utf8'));
  } catch (err) {
    issues.push({
      rule: 'visual-state-invalid-json',
      severity: 'P1',
      message: `Failed to parse visual state JSON '${visualStateFile}': ${err.message}`,
      fix: 'Fix JSON syntax in .pixelcraft/visual-state.json before re-running verification.',
    });
    return { status: 'fail', label: 'static', bindingsChecked: 0, issues };
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    issues.push({
      rule: 'visual-state-invalid-root',
      severity: 'P1',
      message: 'Visual state manifest root must be a JSON object.',
      fix: 'Structure .pixelcraft/visual-state.json with schemaVersion, source, H_hierarchy, I_interactions, and sourceBindings.',
    });
    return { status: 'fail', label: 'static', bindingsChecked: 0, issues };
  }

  if (!Number.isInteger(data.schemaVersion) || data.schemaVersion < 1) {
    issues.push({
      rule: 'visual-state-missing-schema-version',
      severity: 'P1',
      message: 'Visual state manifest requires integer schemaVersion >= 1.',
      fix: 'Add "schemaVersion": 1 to .pixelcraft/visual-state.json.',
    });
  }
  const hasValidSource = (typeof data.source === 'string' && data.source.trim().length > 0)
    || (data.source && typeof data.source === 'object' && !Array.isArray(data.source) && Object.keys(data.source).length > 0);
  if (!hasValidSource) {
    issues.push({
      rule: 'visual-state-missing-source',
      severity: 'P1',
      message: 'Visual state manifest requires a non-empty "source" field describing the approved mockup, screenshot, or hybrid export.',
      fix: 'Record provenance under "source" (type, path/frame, viewport/device) in .pixelcraft/visual-state.json.',
    });
  }
  const hasValidHierarchy = (Array.isArray(data.H_hierarchy) && data.H_hierarchy.length > 0)
    || (data.H_hierarchy && typeof data.H_hierarchy === 'object' && !Array.isArray(data.H_hierarchy) && Object.keys(data.H_hierarchy).length > 0);
  if (!hasValidHierarchy) {
    issues.push({
      rule: 'visual-state-missing-hierarchy',
      severity: 'P1',
      message: 'Visual state manifest requires a non-empty "H_hierarchy" region/component tree.',
      fix: 'Populate "H_hierarchy" with semantic regions and repeated motifs before implementation.',
    });
  }
  if (!Array.isArray(data.I_interactions)) {
    issues.push({
      rule: 'visual-state-missing-interactions',
      severity: 'P1',
      message: 'Visual state manifest requires an "I_interactions" array (use [] only for static non-interactive views).',
      fix: 'Declare inferred controls, navigation routes, validation states, or empty array in "I_interactions".',
    });
  }

  let bindingsChecked = 0;
  const bindings = data.sourceBindings;
  if (!bindings || typeof bindings !== 'object' || Array.isArray(bindings) || Object.keys(bindings).length === 0) {
    issues.push({
      rule: 'visual-state-missing-source-bindings',
      severity: 'P1',
      message: 'Visual state manifest requires a non-empty "sourceBindings" object mapping region/component IDs to source files.',
      fix: 'Bind each semantic region in "sourceBindings" to its relative implementation file (e.g. "hero": "src/HeroView.swift#HeroView").',
    });
  } else {
    const resolvedCwd = path.resolve(cwd);
    for (const [nodeId, rawBinding] of Object.entries(bindings)) {
      const bindingList = Array.isArray(rawBinding) ? rawBinding : [rawBinding];
      for (const entry of bindingList) {
        bindingsChecked += 1;
        if (typeof entry !== 'string' || !entry.trim()) {
          issues.push({
            rule: 'visual-state-invalid-binding',
            severity: 'P1',
            message: `sourceBindings['${nodeId}'] must be a non-empty relative file path (optionally suffixed with #Symbol or :line).`,
            fix: `Replace sourceBindings['${nodeId}'] with a valid relative path inside the repository.`,
          });
          continue;
        }
        const strippedPath = entry.trim().split('#')[0].split(':')[0];
        if (!strippedPath || path.isAbsolute(strippedPath)) {
          issues.push({
            rule: 'visual-state-binding-outside-workspace',
            severity: 'P1',
            message: `sourceBindings['${nodeId}'] ('${entry}') must be a relative path inside the workspace.`,
            fix: `Use a project-relative path for sourceBindings['${nodeId}'].`,
          });
          continue;
        }
        const resolved = path.resolve(resolvedCwd, strippedPath);
        const rel = path.relative(resolvedCwd, resolved);
        if (rel.startsWith('..') || path.isAbsolute(rel)) {
          issues.push({
            rule: 'visual-state-binding-outside-workspace',
            severity: 'P1',
            message: `sourceBindings['${nodeId}'] ('${entry}') escapes the workspace boundary.`,
            fix: `Point sourceBindings['${nodeId}'] to a file inside the repository root.`,
          });
          continue;
        }
        if (!fs.existsSync(resolved)) {
          issues.push({
            rule: 'visual-state-binding-missing',
            severity: 'P1',
            message: `sourceBindings['${nodeId}'] points to missing file '${strippedPath}'.`,
            fix: `Implement '${strippedPath}' or update sourceBindings['${nodeId}'] in .pixelcraft/visual-state.json to the actual component path.`,
          });
        }
      }
    }
  }

  return {
    status: issues.length === 0 ? 'pass' : 'fail',
    label: 'static',
    bindingsChecked,
    issues,
  };
}

function runJsonScript(scriptFile, args) {
  if (!fs.existsSync(scriptFile)) {
    return { available: false, status: 0, parsed: null, stderr: `script not found: ${scriptFile}` };
  }
  const res = spawnSync(process.execPath, [scriptFile, ...args], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  let parsed = null;
  const raw = (res.stdout || '').trim();
  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  return {
    available: true,
    status: res.status ?? 1,
    parsed,
    stdout: raw,
    stderr: (res.stderr || '').trim(),
  };
}

function countSlopBlocking(findings, failOn) {
  const rank = { P0: 0, P1: 1, P2: 2, P3: 3 };
  const maxRank = failOn === 'any' ? 3 : (rank[failOn.toUpperCase()] ?? 2);
  let p0 = 0;
  let p1 = 0;
  let p2 = 0;
  let p3 = 0;
  let blocking = 0;
  for (const f of findings) {
    const sev = String(f.severity || 'P2').toUpperCase();
    if (sev === 'P0') p0 += 1;
    else if (sev === 'P1') p1 += 1;
    else if (sev === 'P2') p2 += 1;
    else p3 += 1;
    if ((rank[sev] ?? 2) <= maxRank) blocking += 1;
  }
  return { p0, p1, p2, p3, blocking };
}

function updateMonotonicHistory(historyFile, targetKey, totalBlocking, summaryCounts) {
  let entries = [];
  if (fs.existsSync(historyFile)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(historyFile, 'utf8'));
      if (Array.isArray(loaded)) entries = loaded;
    } catch {
      entries = [];
    }
  }
  const priorForTarget = [...entries].reverse().find((e) => e && e.target === targetKey);
  const previousBlocking = priorForTarget ? priorForTarget.totalBlocking : null;
  const delta = previousBlocking === null ? 0 : totalBlocking - previousBlocking;
  const monotonicRegression = previousBlocking !== null && totalBlocking > previousBlocking;

  let consecutiveNonImproving = 0;
  if (totalBlocking > 0) {
    const recentSame = entries.filter((e) => e && e.target === targetKey).slice(-3);
    if (previousBlocking !== null && totalBlocking >= previousBlocking) {
      consecutiveNonImproving = 1;
      for (let i = recentSame.length - 1; i > 0; i -= 1) {
        if (recentSame[i].totalBlocking >= recentSame[i - 1].totalBlocking && recentSame[i].totalBlocking > 0) {
          consecutiveNonImproving += 1;
        } else {
          break;
        }
      }
    }
  }

  const record = {
    timestamp: new Date().toISOString(),
    target: targetKey,
    totalBlocking,
    ...summaryCounts,
    delta,
    monotonicRegression,
  };
  entries.push(record);
  if (entries.length > 25) entries = entries.slice(-25);

  try {
    fs.mkdirSync(path.dirname(historyFile), { recursive: true });
    fs.writeFileSync(historyFile, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');
  } catch {
    // Non-fatal if history path is read-only
  }

  return {
    historyFile,
    previousBlocking,
    currentBlocking: totalBlocking,
    delta,
    monotonicRegression,
    scrapAndRestartRecommended: consecutiveNonImproving >= 2,
  };
}

function main() {
  const opts = parseCli(process.argv.slice(2));
  if (opts.help) {
    console.log(help());
    return;
  }

  const cwd = process.cwd();
  const targetPath = path.resolve(cwd, opts.target);
  if (!fs.existsSync(targetPath)) {
    throw new Error(`target not found: ${opts.target}`);
  }

  const autoFile = (explicit, relDefault) => {
    if (explicit) return path.resolve(cwd, explicit);
    const candidate = path.join(cwd, relDefault);
    return fs.existsSync(candidate) ? candidate : '';
  };

  const directionFile = autoFile(opts.direction, '.pixelcraft/direction.md');
  const tokensFile = autoFile(opts.tokens, '.pixelcraft/tokens.json');
  const visualStateFile = autoFile(opts.visualState, '.pixelcraft/visual-state.json');
  const acceptanceFile = autoFile(opts.acceptance, '.pixelcraft/acceptance.json');
  const evidenceFile = autoFile(opts.evidence, '.pixelcraft/evidence.json');

  const collected = collectSourceText(targetPath);

  // Auto-detect platform from explicit flag, acceptance manifest, target extension, or repo manifests
  let platform = opts.platform;
  if (!platform && acceptanceFile) {
    try {
      const acc = JSON.parse(fs.readFileSync(acceptanceFile, 'utf8'));
      if (acc && typeof acc.platform === 'string') platform = acc.platform.toLowerCase();
    } catch {
      // Handled by check-acceptance.mjs below
    }
  }
  const stat = fs.statSync(targetPath);
  const ext = stat.isFile() ? path.extname(targetPath).toLowerCase() : '';
  if (!platform) {
    platform = inferPlatform(targetPath, cwd, collected.files);
  }

  // 1. Static Floor + Native + Anti-Slop Scan
  let slop = { status: 'skipped', label: 'not-checked', score: 0, findings: [], counts: { p0: 0, p1: 0, p2: 0, p3: 0, blocking: 0 } };
  if (ext !== '.pdf') {
    const slopArgs = [targetPath, '--fail-on', opts.failOn, '--json'];
    if (opts.waivers) slopArgs.push('--waivers', path.resolve(cwd, opts.waivers));
    const res = runJsonScript(slopScanPath, slopArgs);
    const findings = Array.isArray(res.parsed?.findings) ? res.parsed.findings : [];
    const counts = countSlopBlocking(findings, opts.failOn);
    slop = {
      status: res.status === 0 ? 'pass' : 'fail',
      label: 'static',
      exitCode: res.status,
      score: res.parsed?.score ?? 0,
      counts,
      findings,
      stderr: res.stderr || undefined,
    };
  }

  // 2. Anti-Design-Theater Conformance Check (Cross-Stack)
  const directionConformance = checkDirectionConformance(directionFile, tokensFile, targetPath, slop.findings, collected);

  // 2b. Image-to-Code Visual State Conformance (.pixelcraft/visual-state.json)
  const visualStateConformance = checkVisualStateConformance(visualStateFile, cwd);

  // 3. Auto-Dispatched Platform Validators (email / pdf / tui / contrast)
  const platformChecks = [];

  // 3a. HTML Email checks (single file OR all .html/.htm in directory when --platform email)
  const emailTargets = [];
  if (stat.isFile() && (ext === '.html' || ext === '.htm')) {
    if (platform === 'email'
        || /email|newsletter|receipt|digest/i.test(path.basename(targetPath))
        || /urn:schemas-microsoft-com:vml|mso-/i.test(readTextSafe(targetPath))) {
      emailTargets.push(targetPath);
    }
  } else if (stat.isDirectory() && platform === 'email') {
    emailTargets.push(...walkMatchingFiles(targetPath, (p) => ['.html', '.htm'].includes(path.extname(p).toLowerCase()), 20));
  }
  for (const emailFile of emailTargets) {
    const emailArgs = [emailFile, '--json'];
    if (opts.emailPlaintext) emailArgs.push('--plaintext', path.resolve(cwd, opts.emailPlaintext));
    if (opts.emailHeaders) emailArgs.push('--headers', path.resolve(cwd, opts.emailHeaders));
    const res = runJsonScript(checkEmailPath, emailArgs);
    platformChecks.push({
      tool: 'check-email',
      target: path.relative(cwd, emailFile) || path.basename(emailFile),
      status: res.status === 0 ? 'pass' : 'fail',
      label: res.parsed?.label || 'static',
      findings: res.parsed?.findings || [],
      stderr: res.stderr || undefined,
    });
  }

  // 3b. PDF checks (single file OR .pdf files in directory)
  const pdfTargets = [];
  if (stat.isFile() && ext === '.pdf') {
    pdfTargets.push(targetPath);
  } else if (stat.isDirectory()) {
    pdfTargets.push(...walkMatchingFiles(targetPath, (p) => path.extname(p).toLowerCase() === '.pdf', 20));
  }
  for (const pdfFile of pdfTargets) {
    const pdfArgs = [pdfFile, '--json'];
    if (opts.pdfPrepress) pdfArgs.push('--prepress');
    const res = runJsonScript(checkPdfPath, pdfArgs);
    platformChecks.push({
      tool: 'check-pdf',
      target: path.relative(cwd, pdfFile) || path.basename(pdfFile),
      status: res.status === 0 ? 'pass' : 'fail',
      label: res.parsed?.label || 'static',
      findings: res.parsed?.findings || [],
      stderr: res.stderr || undefined,
    });
  }

  // 3c. TUI / CLI checks (--tui-input or --tui-cmd)
  if (opts.tuiInput || opts.tuiCmd) {
    const tuiArgs = ['--json'];
    if (opts.tuiCols) tuiArgs.push('--cols', String(opts.tuiCols));
    if (opts.expectJson) tuiArgs.push('--expect-json');
    if (opts.tuiInput) {
      tuiArgs.push('--input', path.resolve(cwd, opts.tuiInput));
    } else {
      const cmdParts = splitCommandArgs(opts.tuiCmd);
      if (cmdParts.length === 0) throw new Error('--tui-cmd must not be empty');
      tuiArgs.push('--', ...cmdParts);
    }
    const res = runJsonScript(checkTuiPath, tuiArgs);
    platformChecks.push({
      tool: 'check-tui',
      target: opts.tuiInput || opts.tuiCmd,
      status: res.status === 0 ? 'pass' : 'fail',
      label: res.parsed?.label || (opts.tuiCmd ? 'rendered' : 'static'),
      findings: res.parsed?.findings || [],
      stderr: res.stderr || undefined,
    });
  }

  // 3d. DTCG Token Contrast check
  if (tokensFile) {
    const res = runJsonScript(checkContrastPath, [tokensFile, '--json']);
    const failedPairs = Array.isArray(res.parsed?.results) ? res.parsed.results.filter((r) => !r.pass) : [];
    platformChecks.push({
      tool: 'check-contrast',
      target: path.relative(cwd, tokensFile) || path.basename(tokensFile),
      status: res.status === 0 ? 'pass' : 'fail',
      label: res.parsed?.label || 'static',
      findings: failedPairs.map((r) => ({
        rule: 'contrast-below-floor',
        severity: 'P0',
        message: `${r.name || `${r.foreground} on ${r.background}`}: WCAG ${r.wcagRatio}:1 (APCA Lc ${r.apcaLc}) failed ${r.role} threshold`,
        fix: 'Adjust foreground/background token lightness until WCAG 2.2 AA (>=4.5:1 text / >=3:1 UI) passes.',
      })),
      stderr: res.stderr || undefined,
    });
  }

  // 4. Studio Acceptance Checklist & Rubric Gate
  let acceptance = { status: 'not-present', label: 'not-checked', grade: null, issues: [] };
  if (acceptanceFile) {
    const accArgs = [acceptanceFile, '--json'];
    if (opts.requireRubric) accArgs.push('--require-rubric');
    if (opts.allowNotChecked) accArgs.push('--allow-not-checked');
    const res = runJsonScript(acceptancePath, accArgs);
    const grade = res.parsed?.grade || (res.status === 0 ? 'PASS_STUDIO_10K_20K' : 'FAIL');
    acceptance = {
      status: grade === 'FAIL' || res.status === 1 ? 'fail' : (grade === 'PENDING_RENDERED_ENV' ? 'pending-rendered' : 'pass'),
      label: 'static',
      grade,
      rubric: res.parsed?.rubric || null,
      counts: res.parsed?.counts || null,
      issues: res.parsed?.issues || (res.stderr ? [{ id: 'acceptance', rule: 'exec-error', message: res.stderr }] : []),
    };
  }

  // 5. Rendered Finish Gate
  let finishGate = { status: 'not-present', label: 'not-checked', issues: [] };
  if (evidenceFile) {
    const res = runJsonScript(finishGatePath, [evidenceFile, '--json']);
    const fgStatus = String(res.parsed?.status || '').toUpperCase();
    const mapped = fgStatus === 'PASS'
      ? 'pass'
      : (fgStatus === 'NOT CHECKED' ? 'pending-rendered' : 'fail');
    finishGate = {
      status: mapped,
      label: fgStatus === 'PASS' ? 'rendered' : 'not-checked',
      gateStatus: fgStatus || 'ERROR',
      issues: [
        ...(res.parsed?.failures || []).map((id) => ({ id, rule: 'finish-gate-failure', message: `Rendered finish-gate check failed: ${id}` })),
        ...(res.parsed?.errors || []).map((msg) => ({ id: 'evidence', rule: 'finish-gate-error', message: msg })),
      ],
      stderr: res.stderr || undefined,
    };
  }

  // Aggregate blocking violations
  const platformBlocking = platformChecks.reduce((sum, c) => sum + (c.status === 'fail' ? Math.max(1, c.findings.length) : 0), 0);
  const directionBlocking = directionConformance.issues.length;
  const visualStateBlocking = visualStateConformance.issues.length;
  const acceptanceBlocking = acceptance.status === 'fail' ? Math.max(1, acceptance.issues.length) : 0;
  const finishBlocking = finishGate.status === 'fail' ? Math.max(1, finishGate.issues.length) : 0;
  const totalBlocking = slop.counts.blocking + directionBlocking + visualStateBlocking + platformBlocking + acceptanceBlocking + finishBlocking;

  // 6. Monotonic Violation Ledger (ReLook Accept Rule)
  let monotonic = null;
  if (!opts.noHistory) {
    const historyFile = opts.history
      ? path.resolve(cwd, opts.history)
      : (fs.existsSync(path.join(cwd, '.pixelcraft')) ? path.join(cwd, '.pixelcraft', '.verify-history.json') : '');
    if (historyFile) {
      monotonic = updateMonotonicHistory(historyFile, path.relative(cwd, targetPath) || '.', totalBlocking, {
        slopBlocking: slop.counts.blocking,
        directionBlocking,
        visualStateBlocking,
        platformBlocking,
        acceptanceBlocking,
        finishBlocking,
      });
    }
  }

  const hasPendingRendered = acceptance.status === 'pending-rendered' || finishGate.status === 'pending-rendered';
  let verdict = 'PASS';
  let exitCode = 0;
  if (totalBlocking > 0) {
    verdict = 'BLOCKED_FIX_AND_RERUN';
    exitCode = 1;
  } else if (hasPendingRendered) {
    if (opts.allowNotChecked) {
      verdict = 'PASS_STATIC_PENDING_RENDERED';
      exitCode = 0;
    } else {
      verdict = 'PENDING_RENDERED_ENV';
      exitCode = 2;
    }
  }

  const report = {
    verdict,
    exitCode,
    target: opts.target,
    platform: platform || 'auto',
    failOn: opts.failOn,
    totalBlocking,
    directionConformance,
    visualStateConformance,
    slopScan: slop,
    platformChecks,
    acceptance,
    finishGate,
    monotonic,
    directive: verdict === 'BLOCKED_FIX_AND_RERUN'
      ? 'DO NOT STOP OR REPORT COMPLETION. Fix every failure above and re-run `pixelcraft verify` until PASS.'
      : (verdict === 'PENDING_RENDERED_ENV' || verdict === 'PASS_STATIC_PENDING_RENDERED'
        ? 'All deterministic checks passed, but rendered runtime/device checks remain not-checked; do not claim ready-to-ship until rendered verification runs.'
        : 'All configured Pixelcraft verification gates passed cleanly.'),
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`VERDICT: ${report.verdict} (target=${report.target}, platform=${report.platform}, blocking=${report.totalBlocking})`);
    if (directionConformance.status !== 'not-present') {
      console.log(`  direction-conformance [${directionConformance.label}]: ${directionConformance.status.toUpperCase()} (${directionConformance.issues.length} issue(s))`);
      for (const i of directionConformance.issues) {
        console.log(`    ${i.severity} ${i.rule} — ${i.message}\n      fix: ${i.fix}`);
      }
    }
    if (visualStateConformance.status !== 'not-present') {
      console.log(`  visual-state-conformance [${visualStateConformance.label}]: ${visualStateConformance.status.toUpperCase()} (bindings=${visualStateConformance.bindingsChecked}, ${visualStateConformance.issues.length} issue(s))`);
      for (const i of visualStateConformance.issues) {
        console.log(`    ${i.severity} ${i.rule} — ${i.message}\n      fix: ${i.fix}`);
      }
    }
    if (slop.status !== 'skipped') {
      console.log(`  slop-scan [${slop.label}]: ${slop.status.toUpperCase()} (score=${slop.score}, blocking=${slop.counts.blocking}, P0=${slop.counts.p0} P1=${slop.counts.p1} P2=${slop.counts.p2} P3=${slop.counts.p3})`);
      for (const f of slop.findings) {
        console.log(`    ${f.severity} ${f.file}:${f.line} ${f.rule} — ${f.match}\n      fix: ${f.fix}`);
      }
    }
    for (const pc of platformChecks) {
      console.log(`  ${pc.tool}${pc.target ? ` (${pc.target})` : ''} [${pc.label}]: ${pc.status.toUpperCase()} (${pc.findings.length} finding(s))`);
      for (const f of pc.findings) {
        console.log(`    ${f.severity || 'P1'} ${f.rule} — ${f.message}\n      fix: ${f.fix || 'Fix and re-run verification.'}`);
      }
    }
    if (acceptance.status !== 'not-present') {
      console.log(`  check-acceptance [${acceptance.label}]: ${acceptance.grade} (${acceptance.issues.length} issue(s))`);
      for (const i of acceptance.issues) {
        console.log(`    FAIL ${i.id} [${i.rule}] — ${i.message}`);
      }
    }
    if (finishGate.status !== 'not-present') {
      console.log(`  finish-gate [${finishGate.label}]: ${finishGate.gateStatus} (${finishGate.issues.length} issue(s))`);
      for (const i of finishGate.issues) {
        console.log(`    FAIL ${i.id} [${i.rule}] — ${i.message}`);
      }
    }
    if (monotonic) {
      const regNote = monotonic.monotonicRegression
        ? ` [REGRESSION +${monotonic.delta}: revert regressive edits before continuing!]`
        : (monotonic.previousBlocking !== null ? ` [delta=${monotonic.delta >= 0 ? `+${monotonic.delta}` : monotonic.delta}]` : '');
      console.log(`  monotonic-ledger: prev=${monotonic.previousBlocking ?? 'none'} -> current=${monotonic.currentBlocking}${regNote}`);
      if (monotonic.scrapAndRestartRecommended) {
        console.log('  advisory: >=2 consecutive non-improving rounds detected — invoke Scrap-and-Restart on fixated sections instead of patching margins/shadows.');
      }
    }
    console.log(`directive: ${report.directive}`);
  }

  process.exitCode = exitCode;
}

try {
  main();
} catch (error) {
  console.error(`verify-loop: ${error.message}`);
  process.exit(1);
}
