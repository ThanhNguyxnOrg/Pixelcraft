#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const exts = new Set([
  '.css', '.scss', '.pcss', '.less', '.html', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.mdx',
  '.razor', '.heex', '.php', '.erb', '.templ', '.mjml', '.qml', '.xaml', '.uss', '.uxml',
  '.dart', '.swift', '.kt', '.py', '.rs', '.slint', '.go', '.qss', '.tcss', '.js', '.ts', '.mjs', '.cjs',
  '.gd', '.tscn', '.tres', '.typ', '.tex', '.cs', '.axaml', '.cpp', '.hpp', '.h', '.c',
  '.lua', '.java', '.fxml', '.rb', '.ex', '.exs', '.zig', '.ets', '.blp', '.r', '.jl',
  '.elm', '.cljs', '.fs', '.scala', '.twig', '.xml',
]);
const cssExts = new Set(['.css', '.scss', '.pcss', '.less', '.qss', '.tcss', '.uss']);
const markupExts = new Set(['.html', '.vue', '.svelte', '.astro']);
const skip = new Set([
  'node_modules', '.git', 'dist', 'build', 'coverage',
  '.next', '.nuxt', '.svelte-kit', '.astro', '.output', 'target', '.venv', '__pycache__',
  'Pods', '.dart_tool', '.gradle', 'out', '.turbo', 'vendor',
]);
const skillHosts = new Set([
  '.claude', '.agents', '.cursor', '.gemini', '.github', '.copilot',
  '.opencode', '.windsurf', '.kiro', '.cline', '.roo', '.factory',
]);
const disclaimer = 'A zero score means only that these known fingerprints were not detected; zero findings is not evidence of good design.';
const brandRules = new Set([
  'default-font-only', 'purple-blue-gradient', 'rounded-2xl-repetition',
  'uniform-shadow', 'centered-hero-two-ctas', 'gradient-text-treatment', 'rounded-accent-rail',
  'nested-card-box-soup', 'sparkle-ai-cliche', 'eyebrow-label-spam', 'glass-blur-overload',
  'hairline-border-plus-wide-shadow', 'bounce-elastic-easing', 'decorative-pulsing-dot',
  'justified-or-allcaps-prose', 'em-dash-overuse', 'fake-os-window-chrome',
]);

function help() {
  return `Usage: node slop-scan.mjs <file-or-directory> [--json] [--waivers FILE] [--fail-on p0|p1|p2|any]\n\nScan source files for recurring AI-slop fingerprints, native platform defects, and floor violations.\nOutput includes file:line, severity, score contribution, and a suggested fix.\nWhen --fail-on is passed, exits 1 if any active finding meets or exceeds that severity.\n${disclaimer}`;
}
function partsOf(file) { return file.split(/[\\/]/); }
function isInstalledPixelcraftSkill(file) {
  const parts = partsOf(file);
  return parts.some((part, i) => skillHosts.has(part) && parts[i + 1] === 'skills' && parts[i + 2]?.startsWith('pixelcraft'));
}
function isInsidePixelcraftSkill(file) {
  const parts = partsOf(file);
  return parts.some((part, i) => part === 'skills' && parts[i + 1]?.startsWith('pixelcraft'));
}
function isTauriConfigPath(file) {
  if (path.extname(file).toLowerCase() !== '.json') return false;
  const base = path.basename(file).toLowerCase();
  if (/^tauri(?:\.[^.]+)?\.conf\.json$/.test(base)) return true;
  return partsOf(file).some((part) => part.toLowerCase() === 'capabilities');
}
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (isInstalledPixelcraftSkill(file)) continue;
    if ((entry.name === 'fixtures' || entry.name === 'examples') && isInsidePixelcraftSkill(file)) continue;
    if (entry.isDirectory()) walk(file, out);
    else if (exts.has(path.extname(entry.name)) || isTauriConfigPath(file)) out.push(file);
  }
  return out;
}
function lineOf(text, index) { return text.slice(0, index).split(/\r?\n/).length; }

function maskCssComments(text) {
  const chars = text.split('');
  let quote = '';
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '/' && text[i + 1] === '*') {
      chars[i] = chars[i + 1] = ' ';
      i += 2;
      for (; i < text.length; i += 1) {
        if (text[i] === '*' && text[i + 1] === '/') {
          chars[i] = chars[i + 1] = ' ';
          i += 1;
          break;
        }
        if (text[i] !== '\n' && text[i] !== '\r') chars[i] = ' ';
      }
    }
  }
  return chars.join('');
}

function blankRange(chars, start, end) {
  for (let i = start; i <= end && i < chars.length; i += 1) {
    if (chars[i] !== '\n' && chars[i] !== '\r') chars[i] = ' ';
  }
}

function findBraceEnd(text, open) {
  let depth = 1, quote = '';
  for (let i = open + 1; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function extractNestedBlocks(body) {
  const declarationChars = body.split('');
  const nested = [];
  let chunkStart = 0, depth = 0, quote = '';
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === ';' && depth === 0) chunkStart = i + 1;
    else if (c === '{' && depth === 0) {
      const end = findBraceEnd(body, i);
      if (end < 0) break;
      const rawPrelude = body.slice(chunkStart, i);
      const prelude = rawPrelude.trim();
      if (prelude) {
        nested.push({
          prelude,
          body: body.slice(i + 1, end),
          selectorIndex: chunkStart + rawPrelude.length - rawPrelude.trimStart().length,
          bodyIndex: i + 1
        });
      }
      blankRange(declarationChars, chunkStart, end);
      chunkStart = end + 1;
      i = end;
    }
  }
  return { declarationText: declarationChars.join(''), nested };
}

function skipComment(text, i) {
  const end = text.indexOf('*/', i + 2);
  return end < 0 ? text.length : end + 2;
}

function styleSegments(text) {
  const lower = text.toLowerCase();
  const out = [];
  let pos = 0;
  while (pos < text.length) {
    const open = lower.indexOf('<style', pos);
    if (open < 0) break;
    const tagEnd = lower.indexOf('>', open);
    if (tagEnd < 0) break;
    const close = lower.indexOf('</style', tagEnd + 1);
    if (close < 0) break;
    out.push({ text: text.slice(tagEnd + 1, close), offset: tagEnd + 1 });
    pos = close + 8;
  }
  return out;
}

function cssSegments(file, text) {
  const ext = path.extname(file);
  if (cssExts.has(ext)) return [{ text, offset: 0 }];
  if (markupExts.has(ext)) return styleSegments(text);
  return [];
}

function splitSelectorList(selector) {
  const out = [];
  let start = 0, depth = 0, quote = '';
  for (let i = 0; i < selector.length; i += 1) {
    const c = selector[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === ',' && depth === 0) {
      out.push(selector.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(selector.slice(start).trim());
  return out.filter(Boolean);
}

function stripNotContents(selector) {
  let out = '';
  for (let i = 0; i < selector.length; i += 1) {
    if (selector.slice(i, i + 5).toLowerCase() === ':not(') {
      let depth = 1, quote = '';
      i += 5;
      for (; i < selector.length && depth; i += 1) {
        const c = selector[i];
        if (quote) {
          if (c === '\\') i += 1;
          else if (c === quote) quote = '';
        } else if (c === '"' || c === "'") quote = c;
        else if (c === '(') depth += 1;
        else if (c === ')') depth -= 1;
      }
      i -= 1;
    } else out += selector[i];
  }
  return out;
}

function selectorFocusState(selector) {
  const stripped = stripNotContents(selector);
  return {
    positive: /:focus-visible(?![-_a-z0-9])/i.test(stripped) || /:focus(?![-_a-z0-9])/i.test(stripped),
    excludesFocusVisible: /:not\(\s*:focus-visible\s*\)/i.test(selector)
  };
}

function selectorContexts(selectorText, inherited) {
  const contexts = [];
  const parents = inherited.length ? inherited : [{ positive: false, excludesFocusVisible: false }];
  for (const parent of parents) {
    for (const selector of splitSelectorList(selectorText)) {
      const own = selectorFocusState(selector);
      const sameElement = selector.includes('&');
      const positive = own.positive || (sameElement && parent.positive);
      const excludesFocusVisible = own.excludesFocusVisible || (sameElement && parent.excludesFocusVisible);
      contexts.push({ positive, excludesFocusVisible, relevant: positive && !excludesFocusVisible });
    }
  }
  return contexts;
}

function declarations(body) {
  const out = [];
  let start = 0, depth = 0, quote = '';
  for (let i = 0; i <= body.length; i += 1) {
    const c = body[i] || ';';
    if (c === '/' && body[i + 1] === '*') { i = skipComment(body, i) - 1; continue; }
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth += 1;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (c === ';' && depth === 0) {
      const raw = body.slice(start, i);
      const colon = raw.indexOf(':');
      if (colon > 0) out.push({ prop: raw.slice(0, colon).trim().toLowerCase(), value: raw.slice(colon + 1).trim().toLowerCase(), offset: start + colon + 1 });
      start = i + 1;
    }
  }
  return out;
}

const visibleOutlineStyles = new Set(['auto', 'dotted', 'dashed', 'solid', 'double', 'groove', 'ridge', 'inset', 'outset']);
const invisibleOutlineStyles = new Set(['none', 'hidden']);
const visibleBorderStyles = new Set(['dotted', 'dashed', 'solid', 'double', 'groove', 'ridge', 'inset', 'outset']);
const textDecorationLines = new Set(['underline', 'overline', 'line-through', 'blink', 'spelling-error', 'grammar-error']);
const cssColorKeywords = new Set(('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent currentcolor canvas canvastext linktext visitedtext activetext buttonface buttontext buttonborder field fieldtext highlight highlighttext selecteditem selecteditemtext mark marktext graytext accentcolor accentcolortext').split(' '));

function cleanValue(value) {
  return value.replace(/\s*!important\s*$/, '').trim();
}

function splitValueTokens(value) {
  const out = [];
  let start = 0, depth = 0, quote = '';
  const push = (end) => {
    const token = value.slice(start, end).trim();
    if (token) out.push(token);
  };
  for (let i = 0; i < value.length; i += 1) {
    const c = value[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth += 1;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (/\s/.test(c) && depth === 0) {
      push(i);
      start = i + 1;
    }
  }
  push(value.length);
  return out;
}

function isZeroWidth(token) {
  return /^-?0(?:\.0+)?(?:[a-z%]+)?$/.test(token);
}

function isNonzeroNumericWidth(token) {
  const match = /^(-?(?:\d+|\d*\.\d+))(?:[a-z%]+)?$/.exec(token);
  return match !== null && Number(match[1]) !== 0;
}

function isVisibleWidth(token) {
  return token === 'thin' || token === 'medium' || token === 'thick' || isNonzeroNumericWidth(token);
}

function isColorToken(token) {
  return token.startsWith('#') || cssColorKeywords.has(token)
    || /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|contrast-color)\(/.test(token);
}

function outlineTokenKind(token) {
  if (invisibleOutlineStyles.has(token)) return 'invisible-style';
  if (visibleOutlineStyles.has(token)) return 'visible-style';
  if (isZeroWidth(token)) return 'zero-width';
  if (isVisibleWidth(token)) return 'width';
  if (isColorToken(token)) return 'color';
  return 'unknown';
}

function hasUnresolvedTokens(value) {
  return splitValueTokens(cleanValue(value)).some((token) => outlineTokenKind(token) === 'unknown');
}

function parseOutlineShorthand(value) {
  const parsed = { style: 'none', width: 'medium', removes: false, unknown: false };
  for (const token of splitValueTokens(cleanValue(value))) {
    const kind = outlineTokenKind(token);
    if (kind === 'unknown') parsed.unknown = true;
    else if (kind === 'invisible-style') {
      parsed.style = token;
      parsed.removes = true;
    } else if (kind === 'visible-style') parsed.style = token;
    else if (kind === 'zero-width') {
      parsed.width = token;
      parsed.removes = true;
    } else if (kind === 'width') parsed.width = token;
  }
  if (parsed.unknown) parsed.removes = false;
  return parsed;
}

function analyzeOutline(decls) {
  let style = 'none', width = 'medium', removal = null;
  let styleUnknown = false, widthUnknown = false;
  for (const decl of decls) {
    const value = cleanValue(decl.value);
    if (decl.prop === 'outline') {
      const parsed = parseOutlineShorthand(value);
      if (parsed.unknown) {
        styleUnknown = true;
        widthUnknown = true;
        style = 'none';
        width = 'medium';
      } else {
        style = parsed.style;
        width = parsed.width;
        styleUnknown = false;
        widthUnknown = false;
      }
      if (parsed.removes && !removal) removal = decl;
    } else if (decl.prop === 'outline-style') {
      style = value;
      styleUnknown = hasUnresolvedTokens(value);
      if (!styleUnknown && invisibleOutlineStyles.has(value) && !removal) removal = decl;
    } else if (decl.prop === 'outline-width') {
      width = value;
      widthUnknown = hasUnresolvedTokens(value);
      if (!widthUnknown && isZeroWidth(value) && !removal) removal = decl;
    }
  }
  const styleHides = !styleUnknown && invisibleOutlineStyles.has(style);
  const widthHides = !widthUnknown && isZeroWidth(width);
  const visible = !styleHides && !widthHides
    && (styleUnknown || widthUnknown || (visibleOutlineStyles.has(style) && isVisibleWidth(width)));
  return { removal, visible };
}

function borderShorthandProp(prop) {
  return prop === 'border' || /^border-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?$/.test(prop);
}

function borderColorProp(prop) {
  return prop === 'border-color' || /^border-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?-color$/.test(prop);
}

function visibleBorder(value) {
  let styled = false, zero = false, invisible = false;
  for (const token of splitValueTokens(cleanValue(value))) {
    if (isZeroWidth(token)) zero = true;
    else if (visibleBorderStyles.has(token)) styled = true;
    else if (token === 'none' || token === 'hidden') invisible = true;
  }
  return styled && !zero && !invisible;
}

function visibleTextDecoration(value) {
  return splitValueTokens(cleanValue(value)).some((token) => textDecorationLines.has(token));
}

function isTransparentColorToken(token) {
  if (token === 'transparent') return true;
  const hex4 = /^#[0-9a-f]{3}([0-9a-f])$/.exec(token);
  if (hex4 && hex4[1] === '0') return true;
  const hex8 = /^#[0-9a-f]{6}([0-9a-f]{2})$/.exec(token);
  if (hex8 && hex8[1] === '00') return true;
  const alphaComma = /^(?:rgba|hsla)\([^)]*,\s*([0-9.]+%?)\s*\)$/.exec(token);
  if (alphaComma && Number.parseFloat(alphaComma[1]) === 0) return true;
  const alphaSlash = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^)]*\/\s*([0-9.]+%?)\s*\)$/.exec(token);
  if (alphaSlash && Number.parseFloat(alphaSlash[1]) === 0) return true;
  return false;
}

function visibleBoxShadow(value) {
  const clean = cleanValue(value);
  if (!clean || clean === 'none') return false;
  return splitSelectorList(clean).some((layer) => {
    const tokens = splitValueTokens(layer);
    if (!tokens.length || tokens.includes('none')) return false;
    let hasUnknown = false;
    let hasNonzeroLength = false;
    let lengthCount = 0;
    let hasTransparentColor = false;
    for (const token of tokens) {
      if (token === 'inset') continue;
      if (isZeroWidth(token)) {
        lengthCount += 1;
      } else if (isNonzeroNumericWidth(token)) {
        lengthCount += 1;
        hasNonzeroLength = true;
      } else if (isColorToken(token)) {
        if (isTransparentColorToken(token)) hasTransparentColor = true;
      } else {
        hasUnknown = true;
      }
    }
    if (hasTransparentColor) return false;
    if (hasUnknown) return true;
    return lengthCount > 0 && hasNonzeroLength;
  });
}

function visibleReplacement(decls, outline) {
  if (outline.visible) return true;
  let visibleBorderStyle = false, positiveBorderWidth = false;
  for (const { prop, value } of decls) {
    const tokens = splitValueTokens(cleanValue(value));
    if (prop === 'border-style' && tokens.some((token) => visibleBorderStyles.has(token))) visibleBorderStyle = true;
    if (prop === 'border-width' && tokens.some((token) => isVisibleWidth(token))) positiveBorderWidth = true;
  }
  if (visibleBorderStyle && positiveBorderWidth) return true;
  return decls.some(({ prop, value }) => {
    const clean = cleanValue(value);
    if (prop === 'box-shadow') return visibleBoxShadow(clean);
    if (borderShorthandProp(prop)) return visibleBorder(clean);
    if (borderColorProp(prop)) return clean !== 'none' && clean !== 'transparent';
    if (prop === 'text-decoration' || prop === 'text-decoration-line') return visibleTextDecoration(clean);
    return false;
  });
}

function parseCssLengthPx(rawVal, unit) {
  const n = Number(rawVal);
  if (!Number.isFinite(n)) return null;
  const u = (unit || '').toLowerCase();
  if (u === 'px') return n;
  if (u === 'em' || u === 'rem') return n * 16;
  if (u === 'pt') return n * (4 / 3);
  return null;
}

function isDesktopMediaBranch(branch) {
  const b = branch.trim();
  if (!b) return false;
  if (/\bnot\b/i.test(b)) return false;
  if (/\b(?:pointer\s*:\s*coarse|any-pointer\s*:\s*coarse|hover\s*:\s*none|any-hover\s*:\s*none)\b/i.test(b)) {
    return false;
  }
  if (/\b(?:hover\s*:\s*hover|pointer\s*:\s*fine)\b/i.test(b)) return true;

  let minWidthPx = null;
  let strictGt = false;
  const patterns = [
    { re: /\bmin-width\s*:\s*(\d+(?:\.\d+)?)(px|em|rem|pt)\b/gi, strict: false },
    { re: /\bwidth\s*>=\s*(\d+(?:\.\d+)?)(px|em|rem|pt)\b/gi, strict: false },
    { re: /\bwidth\s*>\s*(\d+(?:\.\d+)?)(px|em|rem|pt)\b/gi, strict: true },
    { re: /(\d+(?:\.\d+)?)(px|em|rem|pt)\s*<=\s*width\b/gi, strict: false },
    { re: /(\d+(?:\.\d+)?)(px|em|rem|pt)\s*<\s*width\b/gi, strict: true },
  ];
  for (const { re, strict } of patterns) {
    let m;
    while ((m = re.exec(b))) {
      const px = parseCssLengthPx(m[1], m[2]);
      if (px !== null && (minWidthPx === null || px > minWidthPx)) {
        minWidthPx = px;
        strictGt = strict;
      }
    }
  }
  return minWidthPx !== null && (strictGt ? minWidthPx >= 767 : minWidthPx >= 768);
}

function isDesktopMediaPrelude(prelude) {
  if (!/^@media\b/i.test(prelude)) return false;
  const body = prelude.replace(/^@media\b/i, '').trim();
  if (!body) return false;
  const branches = body.split(',');
  return branches.length > 0 && branches.every(isDesktopMediaBranch);
}

function scanRuleList(text, baseOffset, sourceText, visit, inherited, inDesktopMedia = false) {
  let i = 0;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i += 1;
    if (i >= text.length) break;
    const start = i;
    let quote = '', depth = 0, terminator = '';
    for (; i < text.length; i += 1) {
      const c = text[i];
      if (quote) {
        if (c === '\\') i += 1;
        else if (c === quote) quote = '';
      } else if (c === '"' || c === "'") quote = c;
      else if (c === '(' || c === '[') depth += 1;
      else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
      else if ((c === '{' || c === ';') && depth === 0) {
        terminator = c;
        break;
      }
    }
    if (terminator === ';') {
      i += 1;
      continue;
    }
    if (terminator !== '{') break;
    const rawPrelude = text.slice(start, i);
    const end = findBraceEnd(text, i);
    if (end < 0) break;
    scanRule({
      prelude: rawPrelude.trim(),
      body: text.slice(i + 1, end),
      selectorIndex: baseOffset + start + rawPrelude.length - rawPrelude.trimStart().length,
      bodyIndex: baseOffset + i + 1
    }, sourceText, visit, inherited, inDesktopMedia);
    i = end + 1;
  }
}

function scanRule(rule, sourceText, visit, inherited, inDesktopMedia = false) {
  const parts = extractNestedBlocks(rule.body);
  let childInherited = inherited;
  const nextDesktopMedia = inDesktopMedia || isDesktopMediaPrelude(rule.prelude);
  if (rule.prelude && !rule.prelude.startsWith('@')) {
    const contexts = selectorContexts(rule.prelude, inherited);
    visit(rule.prelude, declarations(parts.declarationText), {
      selectorIndex: rule.selectorIndex,
      bodyIndex: rule.bodyIndex,
      sourceText,
      inDesktopMedia: nextDesktopMedia,
    }, contexts);
    childInherited = contexts;
  }
  for (const nested of parts.nested) {
    scanRule({
      prelude: nested.prelude,
      body: nested.body,
      selectorIndex: rule.bodyIndex + nested.selectorIndex,
      bodyIndex: rule.bodyIndex + nested.bodyIndex
    }, sourceText, visit, childInherited, nextDesktopMedia);
  }
}

function scanRules(segment, baseOffset, sourceText, visit) {
  scanRuleList(segment.text, baseOffset, sourceText, visit, [{ positive: false, excludesFocusVisible: false }], false);
}

const aiDefaultFonts = new Set(['inter', 'roboto', 'geist', 'arial']);
const defaultOnlyFontStack = new Set(['inter', 'roboto', 'geist', 'arial', 'sans-serif', 'system-ui']);
const slashCommentExts = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.scss', '.less', '.pcss', '.dart', '.swift', '.kt', '.rs', '.slint', '.go', '.qml', '.php',
  '.cs', '.cpp', '.hpp', '.h', '.c', '.java', '.zig', '.ets', '.blp', '.fs', '.scala', '.typ',
]);
const hashCommentExts = new Set(['.py', '.rb', '.gd', '.r', '.jl', '.ex', '.exs']);
const dashCommentExts = new Set(['.lua', '.elm']);
const semiCommentExts = new Set(['.cljs']);
const doubleQuoteOnlyExts = new Set(['.cljs', '.elm', '.rs', '.fs', '.jl']);
const twOutlineRemoveRe = /^(?:[a-z0-9-[\]()]+:)*focus(?:-visible)?:!?outline-(?:none|0)$/i;
const twFocusReplaceRe = /^(?:[a-z0-9-[\]()]+:)*focus(?:-visible)?:!?(?:ring(?!-(?:0(?=$|\/|-)|offset(?:$|-)|transparent(?=$|\/)))(?:$|-[a-z0-9[\]#%./()-]+)|outline(?:$|-(?!none$|0$|offset(?:$|-)|transparent$)[a-z0-9[\]#%./()-]+)|border(?:$|-(?!0$|none$|transparent$)[a-z0-9[\]#%./()-]+)|shadow(?:$|-(?!none$)[a-z0-9[\]#%./()-]+)|underline)$/i;
const twTransitionAllRe = /^(?:[a-z0-9-[\]()]+:)*!?transition-all$/i;
const twAnimateUtilityRe = /^(?:[a-z0-9-[\]()]+:)*!?animate-(?:bounce|pulse|ping|spin)$/i;

function isDefaultFontOnly(value) {
  const cleaned = cleanValue(value).replace(/;.*$/, '').trim();
  if (!cleaned) return false;
  const families = splitSelectorList(cleaned)
    .map((f) => f.trim().replace(/^['"]|['"]$/g, '').trim().toLowerCase())
    .filter(Boolean);
  if (!families.length) return false;
  return families.some((f) => aiDefaultFonts.has(f)) && families.every((f) => defaultOnlyFontStack.has(f));
}

function maskSourceComments(text, ext) {
  const chars = text.split('');
  const allowSlash = slashCommentExts.has(ext);
  const allowHash = hashCommentExts.has(ext);
  const allowDash = dashCommentExts.has(ext);
  const allowSemi = semiCommentExts.has(ext);
  const allowHtml = !cssExts.has(ext);
  const allowBlockSlash = cssExts.has(ext) || allowSlash || markupExts.has(ext)
    || ['.mdx', '.razor', '.heex', '.erb', '.templ', '.mjml', '.twig'].includes(ext);
  for (let i = 0; i < text.length; i += 1) {
    if (allowBlockSlash && text[i] === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end < 0 ? text.length - 1 : end + 1;
      blankRange(chars, i, stop);
      i = stop;
    } else if (allowHtml && text.slice(i, i + 4) === '<!--') {
      const end = text.indexOf('-->', i + 4);
      const stop = end < 0 ? text.length - 1 : end + 2;
      blankRange(chars, i, stop);
      i = stop;
    }
  }
  if (!allowSlash && !allowHash && !allowDash && !allowSemi) return chars.join('');
  const doubleOnly = doubleQuoteOnlyExts.has(ext);
  const outLines = chars.join('').split('\n').map((line) => {
    let quote = '';
    for (let i = 0; i < line.length; i += 1) {
      const c = line[i];
      if (quote) {
        if (c === '\\') i += 1;
        else if (c === quote) quote = '';
      } else if (c === '"' || (!doubleOnly && (c === "'" || c === '`'))) {
        quote = c;
      } else if (allowSlash && c === '/' && line[i + 1] === '/' && (i === 0 || line[i - 1] !== ':')) {
        return line.slice(0, i) + ' '.repeat(line.length - i);
      } else if (allowHash && c === '#' && !/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9a-fA-F_])/.test(line.slice(i))) {
        return line.slice(0, i) + ' '.repeat(line.length - i);
      } else if (allowDash && c === '-' && line[i + 1] === '-') {
        return line.slice(0, i) + ' '.repeat(line.length - i);
      } else if (allowSemi && c === ';') {
        return line.slice(0, i) + ' '.repeat(line.length - i);
      }
    }
    return line;
  });
  return outLines.join('\n');
}

function findTagEnd(text, start) {
  let quote = '', braceDepth = 0;
  for (let i = start; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'" || c === '`') {
      quote = c;
    } else if (c === '{') {
      braceDepth += 1;
    } else if (c === '}' && braceDepth > 0) {
      braceDepth -= 1;
    } else if (c === '>' && braceDepth === 0) {
      return i;
    }
  }
  return -1;
}

function extractStringChunks(expr, baseOffset) {
  const chunks = [];
  for (let i = 0; i < expr.length; i += 1) {
    const c = expr[i];
    if (c === '"' || c === "'") {
      const start = i + 1;
      i += 1;
      for (; i < expr.length; i += 1) {
        if (expr[i] === '\\') i += 1;
        else if (expr[i] === c) break;
      }
      chunks.push({ text: expr.slice(start, i), offset: baseOffset + start });
    } else if (c === '`') {
      let segStart = i + 1;
      i += 1;
      for (; i < expr.length; i += 1) {
        if (expr[i] === '\\') { i += 1; continue; }
        if (expr[i] === '`') {
          chunks.push({ text: expr.slice(segStart, i), offset: baseOffset + segStart });
          break;
        }
        if (expr[i] === '$' && expr[i + 1] === '{') {
          chunks.push({ text: expr.slice(segStart, i), offset: baseOffset + segStart });
          const end = findBraceEnd(expr, i + 1);
          if (end < 0) break;
          chunks.push(...extractStringChunks(expr.slice(i + 2, end), baseOffset + i + 2));
          i = end;
          segStart = end + 1;
        }
      }
    }
  }
  return chunks;
}

function tokenizeClassChunks(chunks) {
  const tokens = [];
  for (const chunk of chunks) {
    const re = /\S+/g;
    let m;
    while ((m = re.exec(chunk.text))) {
      tokens.push({ value: m[0], offset: chunk.offset + m.index });
    }
  }
  return tokens;
}

function extractClassBlocks(text) {
  const blocks = [];
  const re = /\b(?:class|className)\s*=\s*/g;
  let m;
  while ((m = re.exec(text))) {
    const pos = m.index + m[0].length;
    const ch = text[pos];
    if (ch === '"' || ch === "'") {
      let end = pos + 1;
      for (; end < text.length; end += 1) {
        if (text[end] === '\\') end += 1;
        else if (text[end] === ch) break;
      }
      if (end < text.length) {
        const content = text.slice(pos + 1, end);
        blocks.push({ tokens: tokenizeClassChunks([{ text: content, offset: pos + 1 }]), offset: pos + 1, end });
        re.lastIndex = end + 1;
      }
    } else if (ch === '{') {
      const end = findBraceEnd(text, pos);
      if (end > pos) {
        const expr = text.slice(pos + 1, end);
        blocks.push({ tokens: tokenizeClassChunks(extractStringChunks(expr, pos + 1)), offset: pos + 1, end });
        re.lastIndex = end + 1;
      }
    }
  }
  return blocks;
}

function extractInlineStyleBlocks(text) {
  const htmlStyles = [];
  const jsxStyles = [];
  const re = /\bstyle\s*=\s*/g;
  let m;
  while ((m = re.exec(text))) {
    const pos = m.index + m[0].length;
    const ch = text[pos];
    if (ch === '"' || ch === "'") {
      let end = pos + 1;
      for (; end < text.length; end += 1) {
        if (text[end] === '\\') end += 1;
        else if (text[end] === ch) break;
      }
      if (end < text.length) {
        htmlStyles.push({ body: text.slice(pos + 1, end), offset: pos + 1, attrStart: m.index });
        re.lastIndex = end + 1;
      }
    } else if (ch === '{' && text.slice(pos + 1).trimStart().startsWith('{')) {
      const outerEnd = findBraceEnd(text, pos);
      if (outerEnd > pos) {
        const innerOpen = text.indexOf('{', pos + 1);
        const innerEnd = findBraceEnd(text, innerOpen);
        if (innerEnd > innerOpen && innerEnd < outerEnd) {
          jsxStyles.push({ body: text.slice(innerOpen + 1, innerEnd), offset: innerOpen + 1, attrStart: m.index });
        }
        re.lastIndex = outerEnd + 1;
      }
    }
  }
  return { htmlStyles, jsxStyles };
}

function enclosingTagHasFocusClass(text, attrStart) {
  let open = attrStart;
  while (open > 0 && text[open] !== '<') open -= 1;
  if (text[open] !== '<') return false;
  const end = findTagEnd(text, open + 1);
  if (end < attrStart) return false;
  const tagText = text.slice(open, end + 1);
  return extractClassBlocks(tagText).some((block) => block.tokens.some((tok) => twFocusReplaceRe.test(tok.value)));
}

function jsxStyleDecls(body) {
  const out = [];
  const propMap = {
    outline: 'outline',
    outlinestyle: 'outline-style',
    outlinewidth: 'outline-width',
    boxshadow: 'box-shadow',
    border: 'border',
    bordercolor: 'border-color',
    borderstyle: 'border-style',
    borderwidth: 'border-width',
    textdecoration: 'text-decoration',
    textdecorationline: 'text-decoration-line',
    transition: 'transition',
    background: 'background',
    backgroundimage: 'background-image',
    backgroundclip: 'background-clip',
    webkitbackgroundclip: '-webkit-background-clip',
    color: 'color',
    webkittextfillcolor: '-webkit-text-fill-color',
    textalign: 'text-align',
    texttransform: 'text-transform',
    backdropfilter: 'backdrop-filter',
  };
  const re = /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:\s*(?:"([^"]*)"|'([^']*)'|(-?\d+(?:\.\d+)?))/g;
  let m;
  while ((m = re.exec(body))) {
    const mapped = propMap[m[1].toLowerCase()];
    if (!mapped) continue;
    const rawVal = m[2] ?? m[3] ?? m[4] ?? '';
    out.push({ prop: mapped, value: rawVal.trim().toLowerCase(), offset: m.index });
  }
  return out;
}

function scanPlaceholderLabels(text, add) {
  const labeledIds = new Set();
  const labelSpans = [];
  const labelStack = [];
  const inputs = [];
  const tagRe = /<(\/?)(label|input|textarea)(?=[\s/>])/gi;
  let m;
  while ((m = tagRe.exec(text))) {
    const isClose = m[1] === '/';
    const name = m[2].toLowerCase();
    const end = findTagEnd(text, m.index + m[0].length);
    if (end < 0) continue;
    const raw = text.slice(m.index, end + 1);
    if (name === 'label') {
      if (isClose) {
        const openStart = labelStack.pop();
        if (openStart !== undefined) labelSpans.push([openStart, end]);
      } else {
        const forMatch = /\b(?:for|htmlFor)\s*=\s*(?:"([^"]+)"|'([^']+)'|\{\s*["']([^"']+)["']\s*\})/i.exec(raw);
        if (forMatch) labeledIds.add(forMatch[1] || forMatch[2] || forMatch[3]);
        if (!/\/\s*>$/.test(raw)) labelStack.push(m.index);
      }
    } else if (!isClose) {
      inputs.push({ start: m.index, end, raw });
    }
    tagRe.lastIndex = end + 1;
  }
  for (const tag of inputs) {
    if (!/\bplaceholder\s*=/i.test(tag.raw)) continue;
    if (/\btype\s*=\s*(?:["']hidden["']|\{\s*["']hidden["']\s*\})/i.test(tag.raw)) continue;
    if (/\baria-label(?:ledby)?\s*=/i.test(tag.raw)) continue;
    const idMatch = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|\{\s*["']([^"']+)["']\s*\})/i.exec(tag.raw);
    const id = idMatch ? (idMatch[1] || idMatch[2] || idMatch[3]) : null;
    if (id && labeledIds.has(id)) continue;
    if (labelSpans.some(([s, e]) => tag.start > s && tag.end < e)) continue;
    add('placeholder-as-label', 'P1', 4, lineOf(text, tag.start), tag.raw.replace(/\s+/g, ' '),
      'Use a persistent programmatic label; placeholder is only a hint.');
  }
}

function hasGenericCopy(line) {
  const re = /(?<![a-zA-Z0-9_$.-])(?:get started|seamless|unlock|revolutionize|elevate|supercharge|cutting-edge|next-gen|effortless|empower|streamline|all-in-one|reimagine|unleash|ai-powered|game-changing|built for modern teams|delve)(?![a-zA-Z0-9_-])/gi;
  let m;
  while ((m = re.exec(line))) {
    const before = line.slice(0, m.index);
    const after = line.slice(m.index + m[0].length);
    if (/\b(?:const|let|var|function|class|def|fn|func|import|export|from|type|interface|struct|enum)\s+$/.test(before)) continue;
    if (/^\s*=(?!=)|^\(/.test(after)) continue;
    return true;
  }
  return false;
}

function scanEmptyHandlers(masked, text, add) {
  const emptyFnRe = /\bon[A-Z][a-zA-Z0-9]*\s*=\s*\{\s*(?:(?:\([^)]*\)|[a-zA-Z_$][a-zA-Z0-9_$]*)\s*=>\s*(?:\{\s*\}|undefined|null)|function\s*\([^)]*\)\s*\{\s*\})\s*\}/g;
  let m;
  while ((m = emptyFnRe.exec(masked))) {
    add('empty-event-handler', 'P1', 4, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Implement real handler logic or disable/remove the stub control.');
  }
  const preventOnlyRe = /\bon[A-Z][a-zA-Z0-9]*\s*=\s*\{\s*(?:(?:\([^)]*\)|[a-zA-Z_$][a-zA-Z0-9_$]*)\s*=>|function\s*\([^)]*\))\s*\{\s*(?:return\s+)?[a-zA-Z_$][a-zA-Z0-9_$]*\.preventDefault\(\s*\)\s*;?\s*\}\s*\}/g;
  while ((m = preventOnlyRe.exec(masked))) {
    add('empty-event-handler', 'P1', 4, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Complete the submit/event handler instead of calling only preventDefault().');
  }
  const anchorRe = /<a(?=[\s/>])/gi;
  while ((m = anchorRe.exec(masked))) {
    const end = findTagEnd(masked, m.index + m[0].length);
    if (end < 0) continue;
    const raw = masked.slice(m.index, end + 1);
    anchorRe.lastIndex = end + 1;
    if (!/\bhref\s*=\s*(?:["']\s*#\s*["']|\{\s*["']\s*#\s*["']\s*\})/i.test(raw)) continue;
    if (/\brole\s*=/i.test(raw)) continue;
    if (/\b(?:onClick|onclick|@click|v-on:click|on:click|x-on:click|hx-get|hx-post|hx-put|hx-delete|hx-patch|phx-click|wire:click)\s*=/i.test(raw)) continue;
    add('empty-event-handler', 'P1', 4, lineOf(text, m.index), raw.replace(/\s+/g, ' '),
      'Replace dead href="#" links with a real destination or a <button type="button"> handler.');
  }
}

function scanTodoStubs(lines, ext, add) {
  const slashOrHtmlTodoRe = /(?:(?:^|[^:])\/\/|\/\*|<!--)\s*(?:TODO|FIXME)\b/i;
  const slashOrHtmlEllipsisRe = /(?:(?:^|[^:])\/\/|\/\*|<!--)\s*\.\.\.\s*(?:rest\s+of|more\b|remaining|add\s+more|implement|placeholder|omitted|other\b|similar\b|etc\b)/i;
  const isHash = hashCommentExts.has(ext);
  const isDash = dashCommentExts.has(ext);
  const isSemi = semiCommentExts.has(ext);
  const hashTodoRe = /(?:^|\s)#\s*(?:TODO|FIXME)\b/i;
  const hashEllipsisRe = /(?:^|\s)#\s*\.\.\.\s*(?:rest\s+of|more\b|remaining|add\s+more|implement|placeholder|omitted|other\b|similar\b|etc\b)/i;
  const dashTodoRe = /--\s*(?:TODO|FIXME)\b/i;
  const dashEllipsisRe = /--\s*\.\.\.\s*(?:rest\s+of|more\b|remaining|add\s+more|implement|placeholder|omitted|other\b|similar\b|etc\b)/i;
  const semiTodoRe = /;\s*(?:TODO|FIXME)\b/i;
  const semiEllipsisRe = /;\s*\.\.\.\s*(?:rest\s+of|more\b|remaining|add\s+more|implement|placeholder|omitted|other\b|similar\b|etc\b)/i;

  lines.forEach((line, i) => {
    const matched = slashOrHtmlTodoRe.test(line)
      || slashOrHtmlEllipsisRe.test(line)
      || (isHash && (hashTodoRe.test(line) || hashEllipsisRe.test(line)))
      || (isDash && (dashTodoRe.test(line) || dashEllipsisRe.test(line)))
      || (isSemi && (semiTodoRe.test(line) || semiEllipsisRe.test(line)));
    if (matched) {
      add('todo-stub-in-ui', 'P1', 4, i + 1, line,
        'Finish the implementation or remove unfinished TODO/FIXME/ellipsis stub comments before shipping.');
    }
  });
}

function hasMv3ExtensionManifest(file) {
  let dir = path.dirname(file);
  for (let depth = 0; depth < 3; depth += 1) {
    const manifestPath = path.join(dir, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
      try {
        const raw = fs.readFileSync(manifestPath, 'utf8');
        if (/"manifest_version"\s*:\s*3\b/.test(raw)) return true;
      } catch {}
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return false;
}

function stripAllowedImportantBlocks(cssText) {
  const chars = cssText.split('');
  const mediaRe = /@media\b([^{]*)\{/gi;
  let m;
  while ((m = mediaRe.exec(cssText))) {
    const query = m[1] || '';
    if (!/\b(?:prefers-reduced-motion|print|forced-colors|prefers-contrast)\b/i.test(query)) continue;
    const openIdx = m.index + m[0].length - 1;
    const closeIdx = findBraceEnd(cssText, openIdx);
    if (closeIdx > openIdx) {
      blankRange(chars, m.index, closeIdx);
      mediaRe.lastIndex = closeIdx + 1;
    }
  }
  return chars.join('').replace(/\[hidden\]\s*\{\s*display\s*:\s*none\s*!important\s*;?\s*\}/gi, (s) => s.replace(/[^\r\n]/g, ' '));
}

function scanImportantSprawl(file, text, add) {
  const matches = [];
  for (const seg of cssSegments(file, text)) {
    const cleaned = stripAllowedImportantBlocks(maskCssComments(seg.text));
    const re = /!important\b/gi;
    let m;
    while ((m = re.exec(cleaned))) {
      matches.push(seg.offset + m.index);
    }
  }
  if (matches.length >= 4) {
    add('important-override-sprawl', 'P2', 2, lineOf(text, matches[0]),
      `${matches.length} !important declarations outside @media print / reduced-motion / forced-colors`,
      'Resolve specificity cleanly with CSS @layer, semantic tokens, or component state variants instead of !important overrides.');
  }
}

function scanImeEnterGuard(masked, text, ext, add) {
  const webScriptExts = new Set(['.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.html']);
  if (!webScriptExts.has(ext)) return;
  if (/\bisComposing\b|\bkeyCode\s*(?:===?|!==?)\s*229\b|\bcompositionstart\b/.test(masked)) return;

  // 1. Multiline/chat composer Enter-without-Shift submit pattern missing IME composition check
  const shiftEnterRe = /(?:\.key\s*===\s*['"]Enter['"]\s*&&\s*![a-zA-Z0-9_$.]+\.shiftKey|![a-zA-Z0-9_$.]+\.shiftKey\s*&&\s*[a-zA-Z0-9_$.]+\.key\s*===\s*['"]Enter['"])/g;
  let m = shiftEnterRe.exec(masked);
  if (m) {
    add('ime-enter-without-composing', 'P1', 4, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Guard Enter-to-submit handlers with `if (e.isComposing || e.keyCode === 229) return;` so CJK/Vietnamese Telex IME candidate confirmation does not submit prematurely.');
    return;
  }

  // 2. <input> or <textarea> inline keydown Enter submit without isComposing check
  const fieldRe = /<(?:input|textarea)(?=[\s/>])/gi;
  while ((m = fieldRe.exec(masked))) {
    const end = findTagEnd(masked, m.index + m[0].length);
    if (end < 0) continue;
    const raw = masked.slice(m.index, end + 1);
    fieldRe.lastIndex = end + 1;
    if (/\bonKeyDown\s*=\s*\{[\s\S]*?\.key\s*===\s*['"]Enter['"][\s\S]*?\}/i.test(raw)
        || /(?:@keydown|v-on:keydown|on:keydown)\.enter(?![a-zA-Z0-9_-])\s*=/i.test(raw)) {
      add('ime-enter-without-composing', 'P1', 4, lineOf(text, m.index), raw.replace(/\s+/g, ' '),
        'Check `event.isComposing || event.keyCode === 229` before submitting on Enter so IME composition commit never fires premature submission.');
      return;
    }
  }
}

function scanMv3RemoteCode(file, masked, text, ext, add) {
  const extCandidateExts = new Set(['.html', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte']);
  if (!extCandidateExts.has(ext)) return;
  const hasExtApi = /\b(?:chrome|browser)\.(?:runtime|storage|tabs|scripting|action|sidePanel|alarms|permissions|webNavigation)\b|\bdefine(?:Background|ContentScript)\s*\(/.test(masked);
  if (!hasExtApi && !hasMv3ExtensionManifest(file)) return;

  const remoteScriptTag = /<script\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\/[^"']+["'][^>]*>/i.exec(masked);
  if (remoteScriptTag) {
    add('mv3-remote-script', 'P0', 5, lineOf(text, remoteScriptTag.index), remoteScriptTag[0].replace(/\s+/g, ' '),
      'Bundle all executable scripts inside the extension package; Chrome Web Store Manifest V3 strictly rejects Remotely Hosted Code.');
    return;
  }
  const remoteDynamicImport = /\bimport\s*\(\s*["'`]https?:\/\/[^"'`]+["'`]\s*\)/.exec(masked);
  if (remoteDynamicImport) {
    add('mv3-remote-script', 'P0', 5, lineOf(text, remoteDynamicImport.index), remoteDynamicImport[0].replace(/\s+/g, ' '),
      'Do not dynamically import remote https:// modules in a Manifest V3 extension; bundle dependencies locally at build time.');
  }
}

const nonZoomInputTypesRe = /\[type\s*=\s*["']?(?:checkbox|radio|range|hidden|color|file|submit|button|reset|image)["']?\]/i;
const nonZoomInputAttrRe = /\btype\s*=\s*(?:["'](?:checkbox|radio|range|hidden|color|file|submit|button|reset|image)["']|\{\s*["'](?:checkbox|radio|range|hidden|color|file|submit|button|reset|image)["']\s*\})/i;

function selectorTargetsEditableField(selectorText) {
  return splitSelectorList(selectorText).some((sel) => {
    if (sel.includes('::')) return false;
    const stripped = stripNotContents(sel).trim();
    const parts = stripped.split(/[\s>+~]+/).filter(Boolean);
    const tail = parts[parts.length - 1] || '';
    if (!/^(?:input|select|textarea)(?=$|[.#:\[])/i.test(tail)) return false;
    if (nonZoomInputTypesRe.test(tail)) return false;
    return true;
  });
}

function isSub16pxFontSize(value) {
  const clean = cleanValue(value);
  const px = /^(\d+(?:\.\d+)?)px$/i.exec(clean);
  if (px) return Number.parseFloat(px[1]) > 0 && Number.parseFloat(px[1]) < 16;
  const rem = /^(\d+(?:\.\d+)?)rem$/i.exec(clean);
  if (rem) return Number.parseFloat(rem[1]) > 0 && Number.parseFloat(rem[1]) < 1;
  return false;
}

function scanInteractiveMarkupGuards(masked, text, add) {
  const tagRe = /<([a-zA-Z][a-zA-Z0-9:_-]*)(?=[\s/>])/g;
  let m;
  while ((m = tagRe.exec(masked))) {
    const tag = m[1].toLowerCase();
    const end = findTagEnd(masked, m.index + m[0].length);
    if (end < 0) continue;
    const raw = masked.slice(m.index, end + 1);
    tagRe.lastIndex = end + 1;

    // 1. role="alert" paired with aria-live (causes double-speaking in iOS VoiceOver)
    if (/\brole\s*=\s*(?:["']alert["']|\{\s*["']alert["']\s*\})/i.test(raw) && /\baria-live\s*=/i.test(raw)) {
      add('alert-with-aria-live', 'P1', 4, lineOf(text, m.index), raw.replace(/\s+/g, ' '),
        'Remove aria-live from elements with role="alert"; pairing them causes double-speaking in iOS VoiceOver.');
    }

    // 2. Clickable <div> or <span> without complete semantic role, focusability, and keyboard access
    if (tag === 'div' || tag === 'span') {
      const clickMatch = /\b(?:onClick|onclick|@click|v-on:click|on:click|x-on:click|phx-click|wire:click)\s*=\s*(\{[^}]*\}|"[^"]*"|'[^']*')/i.exec(raw);
      if (clickMatch) {
        const handlerBody = clickMatch[1] || '';
        const isStopPropOnly = /stopPropagation\s*\(\s*\)/.test(handlerBody) && !/[;{}]/.test(handlerBody.replace(/^\{\s*|\s*\}$/g, '').replace(/[a-zA-Z0-9_$.]+\.stopPropagation\s*\(\s*\)/, '').replace(/(?:\([^)]*\)|[a-zA-Z_$][a-zA-Z0-9_$]*)\s*=>\s*/, '').trim());
        const isAriaHidden = /\baria-hidden\s*=\s*(?:["']true["']|\{\s*true\s*\})/i.test(raw);
        const hasRole = /\brole\s*=\s*(?:["'][^"']+["']|\{[^}]+\})/i.test(raw);
        const hasTabindex = /\btabindex\s*=\s*(?:["'][^"']+["']|\{[^}]+\})/i.test(raw);
        const hasKeyHandler = /\b(?:onKeyDown|onKeyUp|onKeyPress|onkeydown|onkeyup|onkeypress|phx-keydown|wire:keydown)\s*=|(?:@|v-on:|on:|x-on:|\()key(?:down|up|press)(?:\.[a-z0-9_-]+)*\)?\s*=/i.test(raw);
        const hasCompleteSemantics = isAriaHidden || (hasRole && hasTabindex && hasKeyHandler);
        if (!hasCompleteSemantics && !isStopPropOnly) {
          add('div-as-link-or-button', 'P1', 4, lineOf(text, m.index), raw.replace(/\s+/g, ' '),
            'Use a native <button type="button"> or <a href="..."> instead of a clickable <div>/<span> (or provide role, tabIndex={0}, and Enter/Space keyboard support together for composite widgets).');
        }
      }
    }

    // 3. Tooltip on native disabled <button> (unreachable by keyboard/touch users)
    if (tag === 'button') {
      const isNativeDisabled = /(?<![a-zA-Z0-9_-])disabled(?:\s*=\s*(?:["'](?:true|disabled|)["']|\{\s*(?!false\s*\})[^}]+\})|(?=[\s/>]))/i.test(raw);
      const hasTooltipAttr = /\b(?:title|data-tooltip|data-tip|data-tooltip-content)\s*=\s*(?:["'][^"']+["']|\{[^}]+\})/i.test(raw);
      if (isNativeDisabled && hasTooltipAttr) {
        add('disabled-button-tooltip', 'P2', 2, lineOf(text, m.index), raw.replace(/\s+/g, ' '),
          'Do not attach tooltips to native disabled buttons (invisible to keyboard/touch); use aria-disabled="true" or explain the precondition inline.');
      }
    }

    // 4. Mobile Safari input auto-zoom risk via Tailwind unprefixed text-xs / text-sm on editable fields
    if ((tag === 'input' || tag === 'select' || tag === 'textarea') && !nonZoomInputAttrRe.test(raw)) {
      const blocks = extractClassBlocks(raw);
      for (const block of blocks) {
        const sub16Tok = block.tokens.find((tok) => /^(?:text-(?:xs|sm)|text-\[(?:[0-9]|1[0-5])(?:\.\d+)?px\])$/.test(tok.value));
        const hasSafeMobileOverride = block.tokens.some((tok) => /^(?:text-(?:base|lg|xl|2xl)|text-\[(?:1[6-9]|[2-9]\d)(?:\.\d+)?px\])$/.test(tok.value));
        if (sub16Tok && !hasSafeMobileOverride) {
          add('mobile-input-zoom-risk', 'P1', 4, lineOf(text, m.index), `${tag} class "${sub16Tok.value}"`,
            'Use >=16px (text-base or max(16px, 1em)) on mobile inputs to prevent iOS Safari auto-zoom without setting maximum-scale=1.');
          break;
        }
      }
    }
  }
}

function scanBfcacheUnload(masked, text, ext, add) {
  const webScriptExts = new Set(['.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.html']);
  if (!webScriptExts.has(ext)) return;
  const re = /\baddEventListener\s*\(\s*['"]unload['"]|\b(?:window|self|globalThis)\.onunload\s*=|<body\b[^>]*\bonunload\s*=/g;
  let m;
  while ((m = re.exec(masked))) {
    add('bfcache-unload-listener', 'P1', 4, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Replace unload listeners with pagehide or visibilitychange; unload handlers disqualify pages from Back/Forward Cache (bfcache).');
  }
}

// --- Wave 4: Non-Web Native Platform Rules (+6) ---

function scanSwiftUiFixedFont(masked, text, ext, add) {
  if (ext !== '.swift') return;
  const scaledVars = new Set(
    [...masked.matchAll(/@ScaledMetric\b[^\n]*\bvar\s+([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]),
  );
  const customFixedRe = /(?:Font\s*)?\.custom\s*\([^)]*\bfixedSize\s*:[^)]*\)/g;
  let m;
  while ((m = customFixedRe.exec(masked))) {
    add('swiftui-fixed-size-font', 'P1', 4, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Use Font.custom(..., size: N, relativeTo: .body) or semantic text styles (.font(.body)) instead of fixedSize: so iOS Dynamic Type scales text.');
  }
  const sysSizeRe = /\.font\s*\(\s*(?:Font\s*)?\.system\s*\(\s*size\s*:\s*([^,)]+)([^)]*)\)\s*\)/g;
  while ((m = sysSizeRe.exec(masked))) {
    const sizeExpr = m[1].trim();
    const restArgs = m[2] || '';
    if (/\brelativeTo\s*:/.test(restArgs)) continue;
    if (scaledVars.has(sizeExpr)) continue;
    const trailing = masked.slice(m.index + m[0].length, m.index + m[0].length + 120);
    if (/^\s*\.scaledToFit\s*\(/.test(trailing)) continue;
    add('swiftui-fixed-size-font', 'P1', 4, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Use semantic Dynamic Type styles (.font(.body), .font(.headline)), relativeTo:, or @ScaledMetric instead of fixed .font(.system(size:)) so iOS text scaling applies.');
  }
}

function scanRnFontScaling(masked, text, ext, add) {
  if (!['.js', '.jsx', '.ts', '.tsx'].includes(ext)) return;
  const re = /\ballowFontScaling\s*(?:=\s*\{\s*false\s*\}|:\s*false\b)/g;
  let m;
  while ((m = re.exec(masked))) {
    add('rn-allow-font-scaling-false', 'P1', 4, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Keep allowFontScaling enabled (and cap dense bars with maxFontSizeMultiplier if needed) instead of setting allowFontScaling={false} which breaks mobile text scaling.');
  }
}

function scanElectronWebPreferences(masked, text, ext, add) {
  if (!['.js', '.ts', '.mjs', '.cjs'].includes(ext)) return;
  const prefRe = /\bwebPreferences\s*:\s*\{/g;
  let m;
  while ((m = prefRe.exec(masked))) {
    const openIdx = m.index + m[0].length - 1;
    const closeIdx = findBraceEnd(masked, openIdx);
    if (closeIdx <= openIdx) continue;
    const body = masked.slice(openIdx + 1, closeIdx);
    const unsafeRe = /\b(?:nodeIntegration\s*:\s*true|contextIsolation\s*:\s*false|sandbox\s*:\s*false)\b/g;
    let u;
    while ((u = unsafeRe.exec(body))) {
      add('electron-unsafe-webpreferences', 'P0', 5, lineOf(text, openIdx + 1 + u.index), u[0].replace(/\s+/g, ' '),
        'Keep contextIsolation: true, sandbox: true, and nodeIntegration: false in Electron webPreferences, exposing minimal validated IPC via contextBridge instead.');
    }
  }
}

function scanTauriSecurityConfig(file, text, ext, add) {
  if (ext !== '.json') return;
  const looksLikeTauri = isTauriConfigPath(file)
    || /"(?:withGlobalTauri|dangerousDisableAssetCspModification|dangerousInsecureTransportProtocol)"/.test(text)
    || (/"permissions"\s*:/.test(text) && /"windows"\s*:/.test(text) && /"identifier"\s*:/.test(text));
  if (!looksLikeTauri) return;
  const rules = [
    /"withGlobalTauri"\s*:\s*true\b/g,
    /"dangerousDisableAssetCspModification"\s*:\s*true\b/g,
    /"dangerousInsecureTransportProtocol"\s*:\s*true\b/g,
    /"csp"\s*:\s*null\b/g,
    /"windows"\s*:\s*\[\s*"\*"\s*\]/g,
  ];
  for (const re of rules) {
    let m;
    while ((m = re.exec(text))) {
      add('tauri-unsafe-security-config', 'P0', 5, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
        'Enforce a strict Tauri CSP (never null), set withGlobalTauri: false, disable dangerous* overrides, and scope capability windows to explicit window labels instead of ["*"].');
    }
  }
}

function scanAndroidGuards(masked, text, ext, add) {
  if (['.xml', '.kt', '.java'].includes(ext)) {
    const optOutRe = /\bwindowOptOutEdgeToEdgeEnforcement\b/g;
    let m;
    while ((m = optOutRe.exec(masked))) {
      add('android-edge-to-edge-optout', 'P1', 4, lineOf(text, m.index), m[0],
        'Adopt enableEdgeToEdge() with WindowInsets / safeDrawingPadding instead of windowOptOutEdgeToEdgeEnforcement (removed in Android 16 / API 36).');
    }
  }
  if (['.kt', '.java'].includes(ext)) {
    const backRe = /\b(?:override\s+fun|public\s+void|protected\s+void)\s+onBackPressed\s*\(/g;
    let m;
    while ((m = backRe.exec(masked))) {
      add('android-deprecated-onbackpressed', 'P2', 2, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
        'Use OnBackPressedDispatcher / OnBackPressedCallback (or Compose BackHandler / PredictiveBackHandler) instead of deprecated onBackPressed() so predictive back works.');
    }
  }
}

// --- Wave 4: Anti-Slop, Anti-Boxiness & Structural Quality Rules (+11) ---

function enclosingTagInfo(masked, offset) {
  let open = offset;
  while (open > 0 && masked[open] !== '<') open -= 1;
  if (masked[open] !== '<') return null;
  const end = findTagEnd(masked, open + 1);
  if (end < offset) return null;
  const raw = masked.slice(open, end + 1);
  const nameMatch = /^<([A-Za-z][A-Za-z0-9:_-]*)/.exec(raw);
  if (!nameMatch) return null;
  return { name: nameMatch[1], lower: nameMatch[1].toLowerCase(), raw, start: open, end };
}

function blankTagBlocks(input, tagNames) {
  const chars = input.split('');
  const re = new RegExp(`<(?:${tagNames.join('|')})(?=[\\s/>])[^>]*>[\\s\\S]*?<\\/(?:${tagNames.join('|')})\\s*>`, 'gi');
  let m;
  while ((m = re.exec(input))) {
    blankRange(chars, m.index, m.index + m[0].length - 1);
  }
  return chars.join('');
}

const voidHtmlTags = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);
const cardContainerHtmlTags = new Set(['div', 'section', 'article', 'aside', 'li']);
const twRoundedRe = /^(?:[a-z0-9-[\]()]+:)*rounded(?:-(?!none$)[a-z0-9[\].]+)?$/;
const twHairlineBorderRe = /^(?:[a-z0-9-[\]()]+:)*(?:border|border-1|border-\[1px\])$/;
const twAnyCardBorderRe = /^(?:[a-z0-9-[\]()]+:)*(?:border|border-[1248]|border-\[\d+px\])$/;
const twCardShadowRe = /^(?:[a-z0-9-[\]()]+:)*shadow(?:-(?!none$)(?:xs|sm|md|lg|xl|2xl|inner|\[[^\]]+\]))?$/;
const twWideShadowRe = /^(?:[a-z0-9-[\]()]+:)*shadow-(?:lg|xl|2xl)$/;
const cssWideShadowRe = /(?:^|[\s,])(?:-?\d+(?:\.\d+)?(?:px)?\s+){1,2}(?:1[6-9]|[2-9]\d|\d{3,})(?:\.\d+)?px\b/;
const cssOverlaySelectorRe = /(?:dialog|modal|popover|tooltip|dropdown|menu|window|sheet|drawer|toast|banner|bar|tray|overlay|slip)\b/i;
const cssEyebrowSelectorRe = /(?:eyebrow|kicker|overline|section-label|card-label|pretitle|sub-label|eyebrow-label)/i;

function hasCardBoxTokens(tokens) {
  let hasRounded = false;
  let hasBorder = false;
  let hasShadow = false;
  const sigParts = [];
  for (const tok of tokens) {
    if (twRoundedRe.test(tok.value)) { hasRounded = true; sigParts.push(tok.value); }
    else if (twAnyCardBorderRe.test(tok.value)) { hasBorder = true; sigParts.push(tok.value); }
    else if (twCardShadowRe.test(tok.value)) { hasShadow = true; sigParts.push(tok.value); }
  }
  if (!hasRounded || !hasBorder || !hasShadow) return null;
  return sigParts.sort().join(' ');
}

function isCardComponentName(name) {
  return /^(?:[A-Z][A-Za-z0-9_]*)?(?:Card|Panel)$/.test(name);
}

function findParenEnd(text, open) {
  let depth = 1, quote = '';
  for (let i = open + 1; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth += 1;
    else if (c === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function scanNativeBoxSoup(masked, text, ext, add) {
  // 1. Jetpack Compose (.kt): nested Card / ElevatedCard / OutlinedCard
  if (ext === '.kt') {
    const re = /\b(?:Elevated|Outlined)?Card\b/g;
    let m;
    while ((m = re.exec(masked))) {
      let pos = m.index + m[0].length;
      while (pos < masked.length && /\s/.test(masked[pos])) pos += 1;
      if (masked[pos] === '(') {
        const closeParen = findParenEnd(masked, pos);
        if (closeParen < 0) continue;
        pos = closeParen + 1;
        while (pos < masked.length && /\s/.test(masked[pos])) pos += 1;
      }
      if (masked[pos] !== '{') continue;
      const closeBrace = findBraceEnd(masked, pos);
      if (closeBrace < 0) continue;
      const inner = masked.slice(pos + 1, closeBrace);
      const innerCard = /\b(?:Elevated|Outlined)?Card\s*(?:\(|\{)/.exec(inner);
      if (innerCard) {
        add('nested-card-box-soup', 'P2', 2, lineOf(text, pos + 1 + innerCard.index),
          `Compose ${innerCard[0].trim()} nested inside ${m[0]}`,
          'Use spacing, Divider/HorizontalDivider hairlines, or surface color hierarchy instead of nesting Compose Card containers.');
        re.lastIndex = closeBrace + 1;
      }
    }
    return;
  }

  // 2. Flutter (.dart): nested Card(...)
  if (ext === '.dart') {
    const re = /\bCard\s*\(/g;
    let m;
    while ((m = re.exec(masked))) {
      const openParen = m.index + m[0].length - 1;
      const closeParen = findParenEnd(masked, openParen);
      if (closeParen < 0) continue;
      const inner = masked.slice(openParen + 1, closeParen);
      const innerCard = /\bCard\s*\(/.exec(inner);
      if (innerCard) {
        add('nested-card-box-soup', 'P2', 2, lineOf(text, openParen + 1 + innerCard.index),
          'Flutter Card() nested inside Card()',
          'Use Padding, Divider hairlines, or tonal surface shifts instead of nesting Flutter Card widgets inside another Card.');
        re.lastIndex = closeParen + 1;
      }
    }
    return;
  }

  // 3. SwiftUI (.swift): nested GroupBox { ... GroupBox { ... } }
  if (ext === '.swift') {
    const re = /\bGroupBox\b/g;
    let m;
    while ((m = re.exec(masked))) {
      let pos = m.index + m[0].length;
      while (pos < masked.length && /\s/.test(masked[pos])) pos += 1;
      if (masked[pos] === '(') {
        const closeParen = findParenEnd(masked, pos);
        if (closeParen < 0) continue;
        pos = closeParen + 1;
        while (pos < masked.length && /\s/.test(masked[pos])) pos += 1;
      }
      if (masked[pos] !== '{') continue;
      const closeBrace = findBraceEnd(masked, pos);
      if (closeBrace < 0) continue;
      const inner = masked.slice(pos + 1, closeBrace);
      const innerBox = /\bGroupBox\s*(?:\(|\{)/.exec(inner);
      if (innerBox) {
        add('nested-card-box-soup', 'P2', 2, lineOf(text, pos + 1 + innerBox.index),
          'SwiftUI GroupBox nested inside GroupBox',
          'Use List/Form sections, Divider rules, or spacing instead of nesting SwiftUI GroupBox containers.');
        re.lastIndex = closeBrace + 1;
      }
    }
    return;
  }

  // 4. XAML / WinUI / WPF / Avalonia / MAUI (.xaml, .axaml): nested <Border CornerRadius="...">
  if (ext === '.xaml' || ext === '.axaml') {
    const stack = [];
    let cardDepth = 0;
    const tagRe = /<(\/?)Border(?=[\s/>])/g;
    let m;
    while ((m = tagRe.exec(masked))) {
      const isClose = m[1] === '/';
      const end = findTagEnd(masked, m.index + m[0].length);
      if (end < 0) continue;
      const raw = masked.slice(m.index, end + 1);
      tagRe.lastIndex = end + 1;
      if (isClose) {
        const popped = stack.pop();
        if (popped?.isCard) cardDepth = Math.max(0, cardDepth - 1);
        continue;
      }
      const selfClosing = /\/\s*>$/.test(raw);
      const isCard = /\bCornerRadius\s*=/.test(raw);
      if (isCard && cardDepth > 0) {
        add('nested-card-box-soup', 'P2', 2, lineOf(text, m.index), 'XAML <Border CornerRadius=...> nested inside bordered card',
          'Use spacing, Grid column/row rules, or surface tint shifts instead of nesting rounded XAML Border boxes.');
      }
      if (!selfClosing) {
        stack.push({ isCard });
        if (isCard) cardDepth += 1;
      }
    }
    return;
  }

  // 5. Python Streamlit (.py): nested or 4+ repeated st.container(border=True)
  if (ext === '.py') {
    const lines = masked.split(/\r?\n/);
    const indentStack = [];
    const borderHits = [];
    lines.forEach((line, idx) => {
      if (!line.trim()) return;
      const indent = line.match(/^(\s*)/)[1].length;
      while (indentStack.length > 0 && indent <= indentStack[indentStack.length - 1]) {
        indentStack.pop();
      }
      if (/\bst\.container\s*\([^)]*\bborder\s*=\s*True\b/.test(line)) {
        borderHits.push(idx + 1);
        if (indentStack.length > 0 && /^\s*with\s+/.test(line)) {
          add('nested-card-box-soup', 'P2', 2, idx + 1, 'nested st.container(border=True)',
            'Use whitespace, st.divider(), or columns instead of nesting bordered st.container boxes in Streamlit.');
        }
        if (/^\s*with\s+/.test(line)) indentStack.push(indent);
      }
    });
    if (borderHits.length >= 4) {
      add('nested-card-box-soup', 'P2', 2, borderHits[0], `${borderHits.length} bordered st.container(border=True) boxes in one view`,
        'Group metrics with typography, st.divider(), and columns instead of wrapping 4+ sections in bordered Streamlit containers.');
    }
    return;
  }

  // 6. Rust Ratatui (.rs): 4+ bordered blocks in a single TUI view (box-wall soup)
  if (ext === '.rs') {
    const hits = [...masked.matchAll(/\bBlock::bordered\s*\(\s*\)|\bBorders::ALL\b/g)];
    if (hits.length >= 4) {
      add('nested-card-box-soup', 'P2', 2, lineOf(text, hits[0].index), `${hits.length} full-border Ratatui Block frames in one view`,
        'Use whitespace, single hairline borders (Borders::TOP / BOTTOM), or one outer frame instead of wrapping 4+ TUI panes in full box borders.');
    }
  }
}

function scanNestedCardBoxSoup(masked, text, ext, add) {
  if (cssExts.has(ext) || ext === '.json' || ext === '.xml') return;
  if (['.kt', '.dart', '.swift', '.xaml', '.axaml', '.py', '.rs'].includes(ext)) {
    scanNativeBoxSoup(masked, text, ext, add);
    return;
  }
  const stripped = blankTagBlocks(masked, ['script', 'style']);
  const stack = [];
  let cardDepth = 0;
  const boxCardGroups = new Map();
  const tagRe = /<(\/?)([A-Za-z][A-Za-z0-9:_-]*)(?=[\s/>])/g;
  let m;
  while ((m = tagRe.exec(stripped))) {
    const isClose = m[1] === '/';
    const name = m[2];
    const lower = name.toLowerCase();
    const end = findTagEnd(stripped, m.index + m[0].length);
    if (end < 0) continue;
    const raw = stripped.slice(m.index, end + 1);
    tagRe.lastIndex = end + 1;

    if (isClose) {
      for (let i = stack.length - 1; i >= Math.max(0, stack.length - 8); i -= 1) {
        if (stack[i].name === name) {
          const popped = stack.splice(i);
          for (const frame of popped) {
            if (frame.isCard) cardDepth -= 1;
          }
          break;
        }
      }
      continue;
    }

    const selfClosing = /\/\s*>$/.test(raw) || voidHtmlTags.has(lower);
    const isCardComp = isCardComponentName(name);
    let boxSig = null;
    if (cardContainerHtmlTags.has(lower)) {
      for (const block of extractClassBlocks(raw)) {
        const sig = hasCardBoxTokens(block.tokens);
        if (sig) { boxSig = sig; break; }
      }
    }
    const isCard = isCardComp || Boolean(boxSig);
    if (boxSig) {
      if (!boxCardGroups.has(boxSig)) boxCardGroups.set(boxSig, []);
      boxCardGroups.get(boxSig).push(lineOf(text, m.index));
    }
    if (isCard && cardDepth > 0) {
      add('nested-card-box-soup', 'P2', 2, lineOf(text, m.index), `<${name}> nested inside card/panel container`,
        'Use open spacing, typographic hierarchy, or hairline dividers instead of nesting card/panel boxes inside another card.');
    }
    if (!selfClosing) {
      stack.push({ name, isCard });
      if (isCard) cardDepth += 1;
    }
  }

  for (const [sig, hitLines] of boxCardGroups.entries()) {
    if (hitLines.length >= 4) {
      add('nested-card-box-soup', 'P2', 2, hitLines[0], `${hitLines.length} repeated bordered/rounded/shadowed cards (${sig})`,
        'Use open editorial lists, rows, or subtle surface shifts instead of repeating 4+ identical bordered, rounded, and shadowed card boxes in one view.');
      break;
    }
  }
}

function scanSparkleCliche(masked, text, ext, add) {
  if (cssExts.has(ext) || ext === '.json' || ext === '.xml') return;
  const re = /\u2728|<Sparkles(?=[\s/>])|\bSparklesIcon\b|\b(?:i-)?lucide-sparkles\b|\bsystemName\s*:\s*"(?:sparkles|wand\.and\.stars)"|\bIcons\.(?:Default|Filled|Outlined|Rounded|Sharp)\.AutoAwesome\b|\bIcons\.auto_awesome\b/g;
  let m;
  while ((m = re.exec(masked))) {
    add('sparkle-ai-cliche', 'P2', 2, lineOf(text, m.index), m[0],
      'Use a domain-specific icon, concrete action verb, or semantic status badge instead of the ✨ / Sparkles / AutoAwesome AI cliché.');
  }
}

const notThisThatPatterns = [
  /\bStop\s+[a-z]+ing\b[^\n]{0,40}\bStart\s+[a-z]+ing\b/i,
  /\bNot\s+just\s+a\b/i,
  /\bIt(?:'|\u2019)s\s+not\s+[^.!?\n]{2,35}(?:\u2014|--|,)\s*it(?:'|\u2019)s\b/i,
  /\bEverything\s+you\s+need\s+to\b/i,
  /\bBuilt\s+for\s+modern\s+teams\b/i,
];

function scanNotThisThatCopy(maskedLines, ext, add) {
  if (cssExts.has(ext) || ext === '.json' || ext === '.xml') return;
  maskedLines.forEach((line, idx) => {
    for (const re of notThisThatPatterns) {
      const m = re.exec(line);
      if (m) {
        add('not-this-that-ai-copy', 'P2', 2, idx + 1, m[0],
          'Write direct, domain-specific copy stating concrete product facts and outcomes instead of formulaic LLM marketing templates.');
        break;
      }
    }
  });
}

function scanGlassBlurOverload(masked, text, ext, add) {
  if (ext === '.json' || ext === '.xml') return;
  let re;
  let label = 'backdrop-blur layers';
  if (ext === '.swift') {
    re = /\.(?:ultraThinMaterial|thinMaterial)\b|\.blur\s*\(\s*radius\s*:\s*(?!0(?:\.0+)?\s*\))/g;
    label = 'SwiftUI material/blur layers';
  } else if (ext === '.dart') {
    re = /\bBackdropFilter\s*\(/g;
    label = 'Flutter BackdropFilter blur layers';
  } else if (ext === '.kt') {
    re = /\.blur\s*\(\s*(?!0(?:\.0+)?\.dp)/g;
    label = 'Compose blur layers';
  } else if (ext === '.xaml' || ext === '.axaml') {
    re = /<(?:AcrylicBrush|BlurEffect)\b/g;
    label = 'XAML Acrylic/Blur layers';
  } else {
    re = /(?<![a-zA-Z0-9_-])backdrop-blur(?:-(?!none\b)[a-z0-9[\].]+)?(?![a-zA-Z0-9_-])|(?<!-webkit-)backdrop-filter\s*:\s*blur\s*\(\s*(?!0(?:\.0+)?(?:px|rem|em)?\s*\))/gi;
  }
  const hits = [];
  let m;
  while ((m = re.exec(masked))) {
    hits.push(m.index);
  }
  if (hits.length >= 4) {
    add('glass-blur-overload', 'P2', 2, lineOf(text, hits[0]), `${hits.length} ${label} in one file`,
      'Reserve blur/material frosting for 1-2 translucent chrome layers (e.g., navigation bar or modal scrim) instead of blurring every card and panel.');
  }
}

function scanBounceElasticCurves(masked, text, ext, add) {
  if (ext === '.json' || ext === '.xml') return;
  const bezierRe = /\bcubic-bezier\(\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*\)/gi;
  let m;
  while ((m = bezierRe.exec(masked))) {
    const y1 = Number.parseFloat(m[2]);
    const y2 = Number.parseFloat(m[4]);
    if ((Number.isFinite(y1) && (y1 < -0.05 || y1 > 1.05))
        || (Number.isFinite(y2) && (y2 < -0.05 || y2 > 1.05))) {
      add('bounce-elastic-easing', 'P2', 2, lineOf(text, m.index), m[0],
        'Use crisp ease-out deceleration (e.g., cubic-bezier(0.2, 0, 0, 1)) instead of overshooting bounce or elastic easing curves.');
    }
  }
  if (ext === '.dart') {
    const re = /\bCurves\.(?:bounce|elastic)(?:In|Out|InOut)\b/g;
    while ((m = re.exec(masked))) {
      add('bounce-elastic-easing', 'P2', 2, lineOf(text, m.index), m[0],
        'Use Curves.easeOutCubic or Curves.fastOutSlowIn instead of bouncy/elastic Curves on UI controls.');
    }
  } else if (ext === '.swift') {
    const re = /\.spring\s*\([^)]*(?:dampingFraction\s*:\s*0?\.[0-4]\d*|bounce\s*:\s*0?\.[5-9]\d*)[^)]*\)/g;
    while ((m = re.exec(masked))) {
      add('bounce-elastic-easing', 'P2', 2, lineOf(text, m.index), m[0],
        'Use crisp critically-damped or gentle SwiftUI motion (.snappy(extraBounce: 0) or dampingFraction >= 0.8) instead of high-bounce springs.');
    }
  } else if (ext === '.kt') {
    const re = /\bSpring\.DampingRatioHighBouncy\b/g;
    while ((m = re.exec(masked))) {
      add('bounce-elastic-easing', 'P2', 2, lineOf(text, m.index), m[0],
        'Use Spring.DampingRatioNoBouncy or tween(easing = FastOutSlowInEasing) instead of DampingRatioHighBouncy.');
    }
  } else if (ext === '.gd') {
    const re = /\bTween\.TRANS_(?:BOUNCE|ELASTIC)\b/g;
    while ((m = re.exec(masked))) {
      add('bounce-elastic-easing', 'P2', 2, lineOf(text, m.index), m[0],
        'Use Tween.TRANS_CUBIC or Tween.TRANS_QUART with EASE_OUT for crisp UI transitions instead of TRANS_BOUNCE/TRANS_ELASTIC.');
    }
  }
}

function scanStreamlitUnsafeHtml(masked, text, ext, add) {
  if (ext !== '.py') return;
  const re = /\bst\.(?:markdown|write|html)\s*\(/g;
  let m;
  while ((m = re.exec(masked))) {
    const openParen = m.index + m[0].length - 1;
    const closeParen = findParenEnd(masked, openParen);
    if (closeParen < 0) continue;
    const callBody = masked.slice(openParen + 1, closeParen);
    if (!/\bunsafe_allow_html\s*=\s*True\b/.test(callBody)) continue;
    const hasDynamicInterp = /(?:^|[,(\s])f["']|\.format\s*\(|\s%\s|["']\s*\+|\+\s*["']/.test(callBody);
    const hasSanitizer = /\b(?:html\.escape|escape|bleach\.clean|nh3\.clean)\s*\(/.test(callBody);
    if (hasDynamicInterp && !hasSanitizer) {
      add('streamlit-unsafe-html-interpolation', 'P1', 4, lineOf(text, m.index), 'st.*(..., unsafe_allow_html=True) with unescaped dynamic interpolation',
        'Escape dynamic values with html.escape() or use native Streamlit widgets/st.text() instead of interpolating strings into unsafe_allow_html=True.');
    }
  }
}

function scanTuiAnsiWithoutNoColor(masked, text, ext, add) {
  const cliExts = new Set(['.py', '.go', '.rs', '.js', '.ts', '.mjs', '.cjs', '.rb']);
  if (!cliExts.has(ext)) return;
  if (/\b(?:NO_COLOR|FORCE_COLOR|isatty|isTTY|IsTerminal|stripAnsi)\b/.test(masked)) return;
  const re = /\b(?:print|println!|eprintln!|fmt\.Print(?:ln|f)?|console\.(?:log|warn|error)|(?:process\.)?std(?:out|err)\.write|puts)\s*\([^)\n]*(?:\\x1b\[|\\u001b\[|\\033\[|\\e\[)/g;
  const m = re.exec(masked);
  if (m) {
    add('tui-ansi-without-nocolor', 'P2', 2, lineOf(text, m.index), m[0].replace(/\s+/g, ' '),
      'Respect NO_COLOR and non-TTY detection (isatty / isTTY / IsTerminal) before emitting raw ANSI escape codes to stdout/stderr.');
  }
}

function scanQtFixedPixelFont(masked, text, ext, add) {
  if (!['.py', '.cpp', '.hpp', '.h', '.qml', '.qss'].includes(ext)) return;
  const re = /\.setPixelSize\s*\(|\bfont\.pixelSize\s*:/g;
  let m;
  while ((m = re.exec(masked))) {
    add('qt-fixed-pixel-font', 'P2', 2, lineOf(text, m.index), m[0].trim(),
      'Use setPointSize() / font.pointSize instead of fixed pixelSize so OS DPI and accessibility text scaling apply in Qt/QML.');
  }
}

function scanHeadingLevelSkip(masked, text, ext, add) {
  const headingExts = new Set([
    '.html', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.mdx', '.razor', '.heex', '.php', '.erb', '.templ', '.twig',
  ]);
  if (!headingExts.has(ext)) return;
  const isJsx = ext === '.jsx' || ext === '.tsx';
  const stripped = blankTagBlocks(masked, ['script', 'style']);
  const boundaryRe = /\n(?:export\s+(?:default\s+)?)?(?:function\s+[A-Z][A-Za-z0-9_]*|const\s+[A-Z][A-Za-z0-9_]*\s*(?::[^=]+)?=\s*(?:\(|function))/g;
  const boundaries = [0];
  if (isJsx) {
    let bm;
    while ((bm = boundaryRe.exec(stripped))) boundaries.push(bm.index);
  }
  boundaries.push(stripped.length);

  const headingRe = isJsx ? /<h([1-6])(?=[\s/>])/g : /<h([1-6])(?=[\s/>])/gi;
  for (let b = 0; b < boundaries.length - 1; b += 1) {
    const start = boundaries[b];
    const end = boundaries[b + 1];
    const chunk = stripped.slice(start, end);
    let prevLevel = null;
    headingRe.lastIndex = 0;
    let m;
    while ((m = headingRe.exec(chunk))) {
      const absIndex = start + m.index;
      const beforeChar = absIndex > 0 ? stripped[absIndex - 1] : '';
      if (beforeChar === '"' || beforeChar === "'" || beforeChar === '`') continue;
      const level = Number(m[1]);
      if (prevLevel !== null && level > prevLevel + 1) {
        add('heading-level-skip', 'P1', 4, lineOf(text, absIndex), `<h${prevLevel}> followed directly by <h${level}>`,
          `Use <h${prevLevel + 1}> (styled with CSS for visual size) instead of skipping from <h${prevLevel}> to <h${level}> so document outline stays sequential.`);
      }
      prevLevel = level;
    }
  }
}

function scanAllCapsParagraphs(masked, text, ext, add) {
  if (cssExts.has(ext) || ext === '.json' || ext === '.xml') return;
  const stripped = blankTagBlocks(masked, ['script', 'style']);
  const pRe = /<p(?=[\s/>])/gi;
  let m;
  while ((m = pRe.exec(stripped))) {
    const end = findTagEnd(stripped, m.index + m[0].length);
    if (end < 0) continue;
    const raw = stripped.slice(m.index, end + 1);
    pRe.lastIndex = end + 1;
    const blocks = extractClassBlocks(raw);
    const hasUppercaseClass = blocks.some((b) => b.tokens.some((tok) => /^(?:[a-z0-9-[\]()]+:)*uppercase$/.test(tok.value)));
    const hasUppercaseStyle = /\btext-transform\s*:\s*uppercase\b|\btextTransform\s*:\s*['"]uppercase['"]/i.test(raw);
    if (!hasUppercaseClass && !hasUppercaseStyle) continue;

    const hasTinyLabelClass = blocks.some((b) => b.tokens.some((tok) =>
      /^(?:[a-z0-9-[\]()]+:)*(?:text-xs|text-\[0\.[567]\d*rem\]|text-\[1[0-2]px\]|font-pixel)$/.test(tok.value)));
    const closeIdx = stripped.toLowerCase().indexOf('</p>', end + 1);
    const inner = closeIdx > end ? stripped.slice(end + 1, closeIdx) : '';
    const plainInner = inner.replace(/<[^>]+>/g, ' ').replace(/\{[^{}]*\}/g, ' ').replace(/\s+/g, ' ').trim();
    const hasSentence = /[.!?]\s+\S/.test(plainInner);

    if (!hasTinyLabelClass || plainInner.length >= 90 || hasSentence) {
      add('justified-or-allcaps-prose', 'P2', 2, lineOf(text, m.index), '<p> with uppercase prose styling',
        'Use sentence-case body typography instead of setting entire paragraphs in uppercase, which hurts scanning and reading speed.');
    }
  }
}

function scanEmDashOveruse(masked, text, ext, add) {
  if (cssExts.has(ext) || ['.json', '.xml', '.md', '.mdx'].includes(ext)) return;
  const stripped = blankTagBlocks(masked, ['head', 'script', 'style', 'pre', 'code']);
  const re = /\S[ \t]*(?:\u2014|&mdash;|&#8212;|&#x2014;)[ \t]*\S/gi;
  const hits = [];
  let m;
  while ((m = re.exec(stripped))) {
    hits.push(m.index);
  }
  if (hits.length < 4) return;
  const visibleWords = stripped
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{[^{}]*\}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9\p{L}]/u.test(w)).length;
  const perThousand = visibleWords > 0 ? (hits.length / visibleWords) * 1000 : 1000;
  if (hits.length >= 8 || perThousand >= 8) {
    add('em-dash-overuse', 'P3', 1, lineOf(text, hits[0]), `${hits.length} inline em dashes (—) in rendered UI copy`,
      'Use periods, colons, parentheses, or tighter phrasing instead of repeating em dashes (—) across UI copy.');
  }
}

function scanFakeOsWindowChrome(masked, text, ext, add) {
  if (ext === '.json' || ext === '.xml') return;
  const redMatch = /#ff5f5[67]\b|#ed6a5e\b|rgb\(\s*255\s*,\s*95\s*,\s*8[67]\s*\)/i.exec(masked);
  if (!redMatch) return;
  const yellowMatch = /#f(?:f|e)(?:bd|bc)2e\b|#f4bf4f\b|rgb\(\s*25[45]\s*,\s*18[89]\s*,\s*46\s*\)/i.exec(masked);
  if (!yellowMatch) return;
  const greenMatch = /#2(?:7c93f|8c840)\b|#61c554\b|rgb\(\s*(?:39\s*,\s*201\s*,\s*63|40\s*,\s*200\s*,\s*64)\s*\)/i.exec(masked);
  if (!greenMatch) return;
  const firstIdx = Math.min(redMatch.index, yellowMatch.index, greenMatch.index);
  add('fake-os-window-chrome', 'P2', 2, lineOf(text, firstIdx), `${redMatch[0]} / ${yellowMatch[0]} / ${greenMatch[0]}`,
    'Remove decorative macOS traffic-light window dots leaked from mockups unless intentionally rendering an explicit code-window showcase (or waive with a scoped reason).');
}

const loremPlaceholderRe = /\blorem\s+ipsum\b|\bdolor\s+sit\s+amet\b|\bconsectetur\s+adipiscing\b|\bsed\s+do\s+eiusmod\s+tempor\b|\but\s+labore\s+et\s+dolore\b|\bquis\s+nostrud\s+exercitation\b/i;

function scanPlaceholderLoremGibberish(maskedLines, ext, add) {
  if (cssExts.has(ext) || ext === '.json' || ext === '.xml') return;
  maskedLines.forEach((line, idx) => {
    const m = loremPlaceholderRe.exec(line);
    if (m) {
      add('placeholder-lorem-gibberish', 'P1', 4, idx + 1, m[0],
        'Replace Lorem ipsum / Latin placeholder copy with real domain copy or an explicit labeled placeholder state.');
    }
  });
}

const absSoupSkipExts = new Set(['.json', '.xml', '.typ', '.tex', '.gd', '.tscn', '.tres', '.uxml', '.uss']);
const absSoupSkipFileRe = /(?:canvas|chart|graph|map|diagram|game|sprite|scene|hud|whiteboard|stage)/i;
const absSoupPseudoOrSmallOverlayRe = /::?(?:before|after|backdrop|marker)\b|\b(?:tooltip|popover|dropdown|badge|thumb|knob|switch|indicator|cutout|notch|caret|sr-only|visually-hidden)\b/i;

function isHardcodedCoordValue(rawValue, allowBareNumber = false) {
  const val = cleanValue(String(rawValue || '')).replace(/^['"]|['"]$/g, '').trim();
  if (!val || val === 'auto' || val === 'inherit' || val === 'initial' || val === 'unset') return false;
  if (/^(?:var|calc|min|max|clamp)\s*\(/i.test(val)) return false;
  const pxMatch = /^(-?\d+(?:\.\d+)?)(px|pt)$/i.exec(val);
  if (pxMatch) return Math.abs(Number.parseFloat(pxMatch[1])) >= 20;
  const pctMatch = /^(-?\d+(?:\.\d+)?)%$/.exec(val);
  if (pctMatch) {
    const pct = Math.abs(Number.parseFloat(pctMatch[1]));
    return pct > 0 && pct !== 50 && pct !== 100;
  }
  if (allowBareNumber && /^-?\d+(?:\.\d+)?$/.test(val) && Math.abs(Number.parseFloat(val)) >= 20) return true;
  return false;
}

function collectNativeAbsoluteLayoutHits(file, masked, text, ext, absHitLines) {
  if (absSoupSkipExts.has(ext) || absSoupSkipFileRe.test(path.basename(file))) return;
  let m;
  if (ext === '.swift') {
    const posRe = /\.position\s*\(\s*x\s*:\s*(-?\d+(?:\.\d+)?)\s*,\s*y\s*:\s*(-?\d+(?:\.\d+)?)\s*\)/g;
    while ((m = posRe.exec(masked))) {
      if (Math.abs(Number.parseFloat(m[1])) >= 20 || Math.abs(Number.parseFloat(m[2])) >= 20) absHitLines.add(lineOf(text, m.index));
    }
    const offRe = /\.offset\s*\(\s*(?:x\s*:\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*y\s*:\s*(-?\d+(?:\.\d+)?))?|y\s*:\s*(-?\d+(?:\.\d+)?))\s*\)/g;
    while ((m = offRe.exec(masked))) {
      const vals = [m[1], m[2], m[3]].filter(Boolean).map((v) => Math.abs(Number.parseFloat(v)));
      if (vals.some((v) => v >= 20)) absHitLines.add(lineOf(text, m.index));
    }
  } else if (ext === '.dart') {
    const positionedRe = /\bPositioned\s*\([^)]{0,200}\b(?:left|top|right|bottom)\s*:\s*(-?\d+(?:\.\d+)?)/g;
    while ((m = positionedRe.exec(masked))) {
      if (Math.abs(Number.parseFloat(m[1])) >= 20) absHitLines.add(lineOf(text, m.index));
    }
  } else if (ext === '.xaml' || ext === '.axaml') {
    const xamlCanvasRe = /\bCanvas\.(?:Left|Top)\s*=\s*"(-?\d+(?:\.\d+)?)"/g;
    while ((m = xamlCanvasRe.exec(masked))) {
      if (Math.abs(Number.parseFloat(m[1])) >= 20) absHitLines.add(lineOf(text, m.index));
    }
  } else if (ext === '.qml') {
    const qmlXYRe = /\bx\s*:\s*(-?\d+(?:\.\d+)?)\s*[;\r\n]+\s*y\s*:\s*(-?\d+(?:\.\d+)?)\b/g;
    while ((m = qmlXYRe.exec(masked))) {
      if (Math.abs(Number.parseFloat(m[1])) >= 20 || Math.abs(Number.parseFloat(m[2])) >= 20) absHitLines.add(lineOf(text, m.index));
    }
  } else if (['.js', '.jsx', '.ts', '.tsx'].includes(ext)) {
    const rnObjRe = /\{[^{}]{0,260}\bposition\s*:\s*['"]absolute['"][^{}]{0,260}\}/g;
    while ((m = rnObjRe.exec(masked))) {
      const coord = /\b(?:top|left|right|bottom)\s*:\s*(['"]?-?\d+(?:\.\d+)?(?:px|pt|%)?['"]?)/.exec(m[0]);
      if (coord && isHardcodedCoordValue(coord[1], true)) {
        absHitLines.add(lineOf(text, m.index));
      }
    }
  }
}

function scanFile(file, root) {
  const text = fs.readFileSync(file, 'utf8');
  const ext = path.extname(file);
  const masked = maskSourceComments(text, ext);
  const lines = text.split(/\r?\n/);
  const maskedLines = masked.split(/\r?\n/);
  const findings = [];
  const seenRules = new Set();
  const add = (rule, severity, weight, line, match, fix) => {
    const key = `${rule}:${line}`;
    if (seenRules.has(key)) return;
    seenRules.add(key);
    findings.push({ rule, severity, weight, file: path.relative(root, file), line, match: match.trim().slice(0, 160), fix });
  };

  if (ext === '.json') {
    scanTauriSecurityConfig(file, text, ext, add);
    return findings;
  }

  // Pre-comment-mask anti-laziness check for unfinished TODO/FIXME/ellipsis stubs.
  scanTodoStubs(lines, ext, add);
  scanAndroidGuards(masked, text, ext, add);
  if (ext === '.xml') return findings;

  scanSwiftUiFixedFont(masked, text, ext, add);
  scanRnFontScaling(masked, text, ext, add);
  scanElectronWebPreferences(masked, text, ext, add);
  scanImportantSprawl(file, text, add);
  scanImeEnterGuard(masked, text, ext, add);
  scanMv3RemoteCode(file, masked, text, ext, add);
  scanBfcacheUnload(masked, text, ext, add);
  scanNestedCardBoxSoup(masked, text, ext, add);
  scanSparkleCliche(masked, text, ext, add);
  scanNotThisThatCopy(maskedLines, ext, add);
  scanGlassBlurOverload(masked, text, ext, add);
  scanBounceElasticCurves(masked, text, ext, add);
  scanHeadingLevelSkip(masked, text, ext, add);
  scanAllCapsParagraphs(masked, text, ext, add);
  scanEmDashOveruse(masked, text, ext, add);
  scanFakeOsWindowChrome(masked, text, ext, add);
  scanPlaceholderLoremGibberish(maskedLines, ext, add);
  scanStreamlitUnsafeHtml(masked, text, ext, add);
  scanTuiAnsiWithoutNoColor(masked, text, ext, add);
  scanQtFixedPixelFont(masked, text, ext, add);

  const hasHyphensAuto = /\bhyphens\s*:\s*auto\b|\bhyphens-auto\b/i.test(masked);
  const eyebrowHits = [];
  const absHitLines = new Set();
  const allowAbsSoupScan = !absSoupSkipExts.has(ext) && !absSoupSkipFileRe.test(path.basename(file));
  if (allowAbsSoupScan) {
    collectNativeAbsoluteLayoutHits(file, masked, text, ext, absHitLines);
  }

  // Focus scan is heuristic; live keyboard testing remains authoritative.
  let cssMotionMatch = null;
  for (const segment of cssSegments(file, text)) {
    const maskedSegment = { text: maskCssComments(segment.text), offset: segment.offset };
    if (!cssMotionMatch) {
      const m = /@keyframes\b|(?<![a-zA-Z0-9_-])(?:animation(?:-name)?|transition(?:-property)?)\s*:\s*(?!none\b)/i.exec(maskedSegment.text);
      if (m) cssMotionMatch = { index: segment.offset + m.index, text: m[0].replace(/:\s*$/, '') };
    }
    scanRules(maskedSegment, segment.offset, maskedSegment.text, (selectorText, decls, location, contexts) => {
      const lastFirst = [...decls].reverse();
      const declaration = (property) => lastFirst.find((decl) => property.test(decl.prop));
      if (allowAbsSoupScan && !absSoupPseudoOrSmallOverlayRe.test(selectorText)) {
        const posDecl = declaration(/^position$/);
        if (posDecl && cleanValue(posDecl.value) === 'absolute') {
          const hasHardCoord = ['top', 'left', 'right', 'bottom'].some((p) => {
            const d = declaration(new RegExp(`^${p}$`));
            return d && isHardcodedCoordValue(d.value, false);
          });
          if (hasHardCoord) absHitLines.add(lineOf(text, location.bodyIndex + posDecl.offset));
        }
      }
      if (!location.inDesktopMedia && selectorTargetsEditableField(selectorText)) {
        const fontSize = declaration(/^font-size$/);
        if (fontSize && isSub16pxFontSize(fontSize.value)) {
          add('mobile-input-zoom-risk', 'P1', 4, lineOf(text, location.bodyIndex + fontSize.offset),
            `${selectorText} { font-size: ${fontSize.value} }`,
            'Use font-size >= 16px (or max(16px, 1em)) on mobile inputs to prevent iOS Safari auto-zoom without setting maximum-scale=1.');
        }
      }
      const clip = declaration(/^(?:-webkit-)?background-clip$/);
      const background = declaration(/^background(?:-image)?$/);
      const color = declaration(/^(?:color|-webkit-text-fill-color)$/);
      if (clip && cleanValue(clip.value) === 'text' && background && /gradient\(/i.test(background.value)
          && color && cleanValue(color.value) === 'transparent') {
        add('gradient-text-treatment','P3',1,lineOf(text,location.bodyIndex + clip.offset),selectorText,
          'Check that decorative gradient text fits the direction and remains legible.');
      }
      const rail = declaration(/^border-(?:left|right|inline-start|inline-end)$/);
      const radius = declaration(/^border-radius$/);
      const railTokens = rail ? splitValueTokens(cleanValue(rail.value)) : [];
      if (radius && /^\d*\.?\d+(?:px|em|rem|%)(?:\s|$)/.test(cleanValue(radius.value))
          && Number.parseFloat(radius.value) > 0 && rail && visibleBorder(rail.value)
          && railTokens.some((token) => /^\d+(?:\.\d+)?px$/.test(token) && Number.parseFloat(token) >= 4)
          && /\.(?:\w+-)?(?:card|tile|panel)\b/i.test(selectorText)) {
        add('rounded-accent-rail','P3',1,lineOf(text,location.bodyIndex + rail.offset),selectorText,
          'Check whether the thick edge communicates a status or is repeated decoration.');
      }
      // CSS eyebrow-label-spam collector
      const textTransform = declaration(/^text-transform$/);
      const letterSpacing = declaration(/^letter-spacing$/);
      if (textTransform && cleanValue(textTransform.value) === 'uppercase') {
        const lsVal = letterSpacing ? cleanValue(letterSpacing.value) : '';
        const lsNum = Number.parseFloat(lsVal);
        const wideTracking = Number.isFinite(lsNum) && (
          (/(?:em|rem)$/i.test(lsVal) && lsNum >= 0.08)
          || (/px$/i.test(lsVal) && lsNum >= 1)
        );
        if (wideTracking && cssEyebrowSelectorRe.test(selectorText)) {
          eyebrowHits.push(lineOf(text, location.bodyIndex + textTransform.offset));
        }
        const proseSelector = /(?:^|[\s>+~])(?:p|body|\.prose|\.body(?:-copy|-text)?|\.paragraph|\.description)\b/i.test(selectorText)
          && !/(?:eyebrow|kicker|label|badge|tag|pill|meta|code|stamp|caption)/i.test(selectorText);
        const fsDecl = declaration(/^font-size$/);
        const tinyFs = fsDecl && /^(?:1[0-2](?:\.\d+)?px|0\.[567]\d*rem)$/.test(cleanValue(fsDecl.value));
        if (proseSelector && !tinyFs) {
          add('justified-or-allcaps-prose', 'P2', 2, lineOf(text, location.bodyIndex + textTransform.offset),
            `${selectorText} { text-transform: uppercase }`,
            'Use sentence-case typography for body prose instead of text-transform: uppercase on paragraphs.');
        }
      }
      // CSS justified text without hyphens: auto
      const textAlign = declaration(/^text-align$/);
      if (!hasHyphensAuto && textAlign && cleanValue(textAlign.value) === 'justify') {
        add('justified-or-allcaps-prose', 'P2', 2, lineOf(text, location.bodyIndex + textAlign.offset),
          `${selectorText} { text-align: justify }`,
          'Use left/start-aligned prose (or pair text-align: justify with hyphens: auto and lang) instead of unhyphenated justified text.');
      }
      // CSS hairline-border-plus-wide-shadow (skip floating overlays/windows/modals)
      const borderDecl = declaration(/^border$/);
      const borderWidthDecl = declaration(/^border-width$/);
      const shadowDecl = declaration(/^box-shadow$/);
      const has1pxBorder = (borderDecl && /\b1px\b/.test(cleanValue(borderDecl.value)) && visibleBorder(borderDecl.value))
        || (borderWidthDecl && cleanValue(borderWidthDecl.value) === '1px');
      if (has1pxBorder && shadowDecl && cssWideShadowRe.test(cleanValue(shadowDecl.value))
          && !cssOverlaySelectorRe.test(selectorText)) {
        add('hairline-border-plus-wide-shadow', 'P2', 2, lineOf(text, location.bodyIndex + shadowDecl.offset),
          `${selectorText}: 1px border + wide box-shadow`,
          'Choose one depth cue — either a crisp 1px border or a restrained elevation shadow — instead of stacking a 1px hairline border with a wide soft shadow.');
      }
      const outline = analyzeOutline(decls);
      if (!outline.removal || visibleReplacement(decls, outline)) return;
      for (const context of contexts) {
        if (!context.relevant) continue;
        add('outline-removed','P0',5,lineOf(text,location.bodyIndex + outline.removal.offset),`${outline.removal.prop}: ${outline.removal.value}`,'Restore a visible keyboard focus indicator.');
      }
    });
  }

  let twMotionMatch = null;
  if (!cssExts.has(ext)) {
    const bounceTargets = new Set(['button', 'dialog', 'div', 'section', 'article', 'aside', 'a']);
    for (const block of extractClassBlocks(masked)) {
      const removal = block.tokens.find((tok) => twOutlineRemoveRe.test(tok.value));
      if (removal && !block.tokens.some((tok) => twFocusReplaceRe.test(tok.value))) {
        add('outline-removed', 'P0', 5, lineOf(text, removal.offset), removal.value, 'Restore a visible keyboard focus indicator.');
      }
      const tagInfo = enclosingTagInfo(masked, block.offset);
      for (const tok of block.tokens) {
        if (twTransitionAllRe.test(tok.value)) {
          add('transition-all', 'P2', 2, lineOf(text, tok.offset), tok.value, 'Animate only intentional properties with semantic durations/easing.');
        }
        if (!twMotionMatch && twAnimateUtilityRe.test(tok.value)) {
          twMotionMatch = { index: tok.offset, text: tok.value };
        }
        if (!hasHyphensAuto && /^(?:[a-z0-9-[\]()]+:)*text-justify$/.test(tok.value)) {
          add('justified-or-allcaps-prose', 'P2', 2, lineOf(text, tok.offset), tok.value,
            'Use left/start-aligned text (or add hyphens-auto with a declared lang) instead of unhyphenated text-justify.');
        }
        if (/^(?:[a-z0-9-[\]()]+:)*animate-bounce$/.test(tok.value)) {
          const isTarget = tagInfo && (bounceTargets.has(tagInfo.lower)
            || /(?:Button|Dialog|Modal|Card|Drawer|Sheet|Popover)$/.test(tagInfo.name));
          if (isTarget) {
            add('bounce-elastic-easing', 'P2', 2, lineOf(text, tok.offset), `<${tagInfo.name}> ${tok.value}`,
              'Use crisp ease-out deceleration (e.g., transition-transform duration-150 ease-out) instead of animate-bounce on buttons, cards, or dialogs.');
          }
        }
        if (/^(?:[a-z0-9-[\]()]+:)*animate-ping$/.test(tok.value)) {
          const ctxStart = Math.max(0, tok.offset - 220);
          const ctxEnd = Math.min(text.length, tok.offset + 140);
          const surrounding = `${tagInfo?.raw || ''}\n${text.slice(ctxStart, ctxEnd)}`;
          const isExplicitLive = /\bdata-live\b|\baria-live\b|\brole\s*=\s*["']status["']|(?:\/\/|\/\*|<!--)[^\n*]*\b(?:live|recording|streaming|heartbeat|on[- ]air)\b/i.test(surrounding);
          if (!isExplicitLive) {
            add('decorative-pulsing-dot', 'P2', 2, lineOf(text, tok.offset), tok.value,
              'Use a calm static status dot with clear text instead of decorative animate-ping pulsing dots (reserve animate-ping only for genuine live/recording indicators marked with data-live).');
          }
        }
      }
      // Tailwind eyebrow-label-spam collector
      const hasUpper = block.tokens.some((tok) => /^(?:[a-z0-9-[\]()]+:)*uppercase$/.test(tok.value));
      const hasWideTrack = block.tokens.some((tok) => /^(?:[a-z0-9-[\]()]+:)*tracking-(?:wide|wider|widest)$/.test(tok.value));
      const hasTinySize = block.tokens.some((tok) => /^(?:[a-z0-9-[\]()]+:)*(?:text-xs|text-\[1[0-2]px\])$/.test(tok.value));
      if (hasUpper && hasWideTrack && hasTinySize) {
        eyebrowHits.push(lineOf(text, block.offset));
      }
      // Tailwind hairline-border-plus-wide-shadow
      const hairlineTok = block.tokens.find((tok) => twHairlineBorderRe.test(tok.value));
      const wideShadowTok = block.tokens.find((tok) => twWideShadowRe.test(tok.value));
      const isOverlayTag = tagInfo && (tagInfo.lower === 'dialog'
        || /\brole\s*=\s*["'](?:dialog|alertdialog|menu|listbox|tooltip)["']/i.test(tagInfo.raw));
      if (hairlineTok && wideShadowTok && !isOverlayTag) {
        add('hairline-border-plus-wide-shadow', 'P2', 2, lineOf(text, wideShadowTok.offset),
          `${hairlineTok.value} ${wideShadowTok.value}`,
          'Choose one depth cue — either a crisp 1px hairline border or a restrained elevation shadow — instead of stacking border with shadow-lg/xl/2xl.');
      }
      const clipTok = block.tokens.find((tok) => /^(?:[a-z0-9-[\]()]+:)*bg-clip-text$/i.test(tok.value));
      const transparentTok = block.tokens.find((tok) => /^(?:[a-z0-9-[\]()]+:)*text-transparent$/i.test(tok.value));
      const gradTok = block.tokens.find((tok) => /^(?:[a-z0-9-[\]()]+:)*bg-(?:gradient|linear)-to-/i.test(tok.value));
      if (clipTok && transparentTok && gradTok) {
        add('gradient-text-treatment', 'P3', 1, lineOf(text, clipTok.offset), `${gradTok.value} ${clipTok.value} ${transparentTok.value}`,
          'Check that decorative gradient text fits the direction and remains legible.');
      }
      if (allowAbsSoupScan) {
        const absTok = block.tokens.find((tok) => /^(?:[a-z0-9-[\]()]+:)*absolute$/.test(tok.value));
        const coordTok = block.tokens.find((tok) => {
          const cm = /^(?:[a-z0-9-[\]()]+:)*-?(?:top|left|right|bottom)-\[(-?\d+(?:\.\d+)?)px\]$/.exec(tok.value);
          return Boolean(cm && Math.abs(Number.parseFloat(cm[1])) >= 20);
        });
        if (absTok && coordTok) {
          absHitLines.add(lineOf(text, absTok.offset));
        }
      }
    }

    const { htmlStyles, jsxStyles } = extractInlineStyleBlocks(masked);
    const inspectInlineDecls = (decls, baseOffset, attrStart, allowBareCoord = false) => {
      const lastFirst = [...decls].reverse();
      const declaration = (property) => lastFirst.find((decl) => property.test(decl.prop));
      if (allowAbsSoupScan) {
        const posDecl = declaration(/^position$/);
        if (posDecl && cleanValue(posDecl.value).replace(/^['"]|['"]$/g, '') === 'absolute') {
          const hasHardCoord = ['top', 'left', 'right', 'bottom'].some((p) => {
            const d = declaration(new RegExp(`^${p}$`));
            return d && isHardcodedCoordValue(d.value, allowBareCoord);
          });
          if (hasHardCoord) absHitLines.add(lineOf(text, baseOffset + posDecl.offset));
        }
      }
      const clip = declaration(/^(?:-webkit-)?background-clip$/);
      const background = declaration(/^background(?:-image)?$/);
      const color = declaration(/^(?:color|-webkit-text-fill-color)$/);
      if (clip && cleanValue(clip.value) === 'text' && background && /gradient\(/i.test(background.value)
          && color && cleanValue(color.value) === 'transparent') {
        add('gradient-text-treatment', 'P3', 1, lineOf(text, baseOffset + clip.offset), 'inline style gradient text',
          'Check that decorative gradient text fits the direction and remains legible.');
      }
      const trans = declaration(/^transition$/);
      if (trans && /^all\b/.test(cleanValue(trans.value))) {
        add('transition-all', 'P2', 2, lineOf(text, baseOffset + trans.offset), `transition: ${trans.value}`,
          'Animate only intentional properties with semantic durations/easing.');
      }
      const textAlign = declaration(/^text-align$/);
      if (!hasHyphensAuto && textAlign && cleanValue(textAlign.value) === 'justify') {
        add('justified-or-allcaps-prose', 'P2', 2, lineOf(text, baseOffset + textAlign.offset), `text-align: ${textAlign.value}`,
          'Use left/start-aligned prose (or pair with hyphens: auto and lang) instead of unhyphenated justified text.');
      }
      const borderDecl = declaration(/^border$/);
      const shadowDecl = declaration(/^box-shadow$/);
      if (borderDecl && /\b1px\b/.test(cleanValue(borderDecl.value)) && visibleBorder(borderDecl.value)
          && shadowDecl && cssWideShadowRe.test(cleanValue(shadowDecl.value))) {
        add('hairline-border-plus-wide-shadow', 'P2', 2, lineOf(text, baseOffset + shadowDecl.offset), 'inline 1px border + wide box-shadow',
          'Choose one depth cue — either a crisp 1px hairline border or a restrained elevation shadow — instead of combining both.');
      }
      const outline = analyzeOutline(decls);
      if (outline.removal && !visibleReplacement(decls, outline) && !enclosingTagHasFocusClass(masked, attrStart)) {
        add('outline-removed', 'P0', 5, lineOf(text, baseOffset + outline.removal.offset),
          `${outline.removal.prop}: ${outline.removal.value}`, 'Restore a visible keyboard focus indicator.');
      }
    };
    for (const styleBlock of htmlStyles) {
      inspectInlineDecls(declarations(styleBlock.body), styleBlock.offset, styleBlock.attrStart, false);
    }
    for (const styleBlock of jsxStyles) {
      inspectInlineDecls(jsxStyleDecls(styleBlock.body), styleBlock.offset, styleBlock.attrStart, true);
    }

    scanPlaceholderLabels(masked, add);
    scanEmptyHandlers(masked, text, add);
    scanInteractiveMarkupGuards(masked, text, add);
  }

  if (eyebrowHits.length >= 4) {
    add('eyebrow-label-spam', 'P3', 1, Math.min(...eyebrowHits), `${eyebrowHits.length} tracked tiny uppercase eyebrow labels`,
      'Use clear typographic scale, spacing, and hierarchy instead of repeating tracked tiny uppercase eyebrow labels across every section.');
  }

  if (absHitLines.size >= 4) {
    const firstAbsLine = Math.min(...absHitLines);
    add('absolute-layout-soup', 'P1', 4, firstAbsLine, `${absHitLines.size} hardcoded coordinate-positioned blocks in one file`,
      'Replace hardcoded absolute/coordinate positioning with semantic layout primitives (CSS Grid/Flexbox, SwiftUI VStack/HStack/Grid, Flutter Column/Row/Flex, XAML Grid/StackPanel, or QML RowLayout/ColumnLayout); reserve absolute overlays for 1-3 intentional badges/popovers.');
  }

  const hasThrottledRepaint = ext === '.rs' && /\brequest_repaint_after\b/.test(masked);

  lines.forEach((line, i) => {
    const n = i + 1;
    const maskedLine = maskedLines[i] ?? line;
    const fontMatch = /font-family\s*:\s*([^;}\n]+)/i.exec(maskedLine) || /fontFamily\s*:\s*['"]([^'"]+)['"]/.exec(maskedLine);
    if (fontMatch && isDefaultFontOnly(fontMatch[1])) add('default-font-only','P2',2,n,line,'Choose type by voice/platform and provide deliberate fallbacks.');
    if (/transition\s*:\s*['"]?all\b/.test(maskedLine)) add('transition-all','P2',2,n,line,'Animate only intentional properties with semantic durations/easing.');
    if (/(user-scalable\s*=\s*["']?no|maximum-scale\s*=\s*["']?1(?:\.0)?\b)/i.test(maskedLine)) add('zoom-disabled','P0',5,n,line,'Do not disable pinch zoom or text scaling.');
    if (/\btabindex\s*=\s*(?:["']\s*[1-9]\d*\s*["']|\{\s*[1-9]\d*\s*\})/i.test(maskedLine)) add('positive-tabindex','P1',3,n,line,'Use natural DOM order or tabindex="0" / "-1" instead of positive tabindex values.');
    if (/\p{Extended_Pictographic}/u.test(maskedLine) && /icon|button|nav|<span/i.test(maskedLine)) add('emoji-as-icon','P2',2,n,line,'Use a coherent icon system or text instead of structural emoji.');
    if (!cssExts.has(ext) && hasGenericCopy(maskedLine)) add('generic-copy','P2',2,n,line,'Replace template copy with concrete user/domain language.');
    if (/rounded-2xl/.test(maskedLine)) add('rounded-2xl-repetition','P3',1,n,line,'Use semantic radius variation rather than uniform rounded-2xl.');
    if (/shadow-(lg|xl|2xl)/.test(maskedLine)) add('uniform-shadow','P3',1,n,line,'Use elevation/shadow only where material semantics require it.');
    if (/\bdocument\.execCommand\s*\(/.test(maskedLine)) {
      add('lazy-diy-antipattern', 'P2', 2, n, line, 'Replace deprecated document.execCommand() with a maintained rich-text editor or explicit selection/clipboard API.');
    }
    if (ext === '.py' && /\b(?:import\s+(?:tkinter|customtkinter)\b|from\s+(?:tkinter|customtkinter)\s+import\b)/.test(maskedLine)) {
      add('lazy-diy-antipattern', 'P2', 2, n, line, 'Avoid defaulting to Tkinter/CustomTkinter for polished desktop UI; prefer PySide6/Qt, GTK4, or a modern native toolkit unless Tkinter is an explicit constraint.');
    }
    if (ext === '.kt' && /\bfontSize\s*=\s*\d+(?:\.\d+)?\.dp\b/.test(maskedLine)) {
      add('compose-dp-font-size', 'P1', 4, n, line, 'Use .sp instead of .dp for Compose fontSize so Android system font scaling applies.');
    }
    if (ext === '.dart' && /\b(?:TextScaler\.noScaling|textScaleFactor\s*:\s*1(?:\.0)?)\b/.test(maskedLine)) {
      add('flutter-text-scaling-locked', 'P0', 5, n, line, 'Do not lock Flutter text scaling; preserve MediaQuery textScaler for accessibility.');
    }
    if (ext === '.rs' && !hasThrottledRepaint && /\.request_repaint\s*\(\s*\)/.test(maskedLine)) {
      add('egui-unconditional-repaint', 'P2', 2, n, line, 'Use request_repaint_after(...) or event-driven updates instead of unconditional request_repaint() to avoid pegging CPU/GPU.');
    }
  });

  const rounded = (masked.match(/rounded-2xl/g) || []).length;
  if (rounded < 3) for (const f of findings.filter((f) => f.rule === 'rounded-2xl-repetition')) f.drop = true;
  const shadows = (masked.match(/shadow-(lg|xl|2xl)/g) || []).length;
  if (shadows < 3) for (const f of findings.filter((f) => f.rule === 'uniform-shadow')) f.drop = true;

  if (/gradient/i.test(masked) && /(purple|violet|indigo|blue|#[0-9a-f]{3,8})/i.test(masked) && /(purple|violet|indigo)/i.test(masked) && /(blue|cyan)/i.test(masked)) add('purple-blue-gradient','P2',2,lineOf(text,/gradient/i.exec(masked)?.index || 0),'gradient definition','Use a color posture derived from subject/material rather than the default AI gradient.');
  const paste = /paste[\s\S]{0,160}preventDefault|preventDefault[\s\S]{0,160}paste/i.exec(masked);
  if (paste) add('paste-blocked','P0',5,lineOf(text,paste.index),paste[0],'Never block paste; it harms password managers, accessibility, and recovery.');
  let motion = cssMotionMatch || twMotionMatch;
  if (!motion && !cssExts.has(ext)) {
    const inlineMotion = /@keyframes\b|(?<![a-zA-Z0-9_-])(?:animation(?:-name)?|transition(?:-property)?)\s*:\s*(?!none\b|['"]none['"]|string\b|boolean\b|number\b)/i.exec(masked);
    if (inlineMotion) motion = { index: inlineMotion.index, text: inlineMotion[0].replace(/:\s*$/, '') };
  }
  if (!motion && !cssExts.has(ext)) {
    const jsMotion = /\bgsap\.(?:to|from|fromTo)\s*\(|\bwhileInView\s*=|<motion\.[a-zA-Z0-9_]+/.exec(masked);
    if (jsMotion) motion = { index: jsMotion.index, text: jsMotion[0] };
  }
  if (!motion && ext === '.swift') {
    const swiftMotion = /\.animation\s*\(|\bwithAnimation\b/.exec(masked);
    if (swiftMotion) motion = { index: swiftMotion.index, text: swiftMotion[0] };
  }
  if (!motion && ext === '.kt') {
    const ktMotion = /\banimate(?:Float|Color|Dp)AsState\s*\(/.exec(masked);
    if (ktMotion) motion = { index: ktMotion.index, text: ktMotion[0] };
  }
  if (!motion && ext === '.dart') {
    const dartMotion = /\bAnimationController\s*\(/.exec(masked);
    if (dartMotion) motion = { index: dartMotion.index, text: dartMotion[0] };
  }
  if (motion && !/prefers-reduced-motion|reduceMotion|accessibilityReduceMotion|motion-reduce:|useReducedMotion|disableAnimations|ANIMATOR_DURATION_SCALE|QT_NO_ANIMATION|SH_Widget_Animation_Duration|gtk-enable-animations|AnimationsEnabled|ClientAreaAnimation/i.test(masked)) {
    add('missing-reduced-motion','P1',4,lineOf(text,motion.index),motion.text,'Provide a reduced-motion path when animation or transitions exist.');
  }
  const colorLiterals = [
    ...masked.matchAll(/#[0-9a-fA-F]{3,8}\b|\bColor\(\s*0x[0-9a-fA-F]{6,8}\s*\)|\bColor32::from_rgb(?:a_(?:unmultiplied|premultiplied))?\s*\(|\bColor\.FromA?Rgb\s*\(/g),
  ];
  const tokenRefs = (
    masked.match(/var\(|token|theme\.|Theme\.of\b|MaterialTheme\.colorScheme|Color\(\s*["']|Color\.accentColor\b|\{(?:Static|Dynamic|Theme)Resource\b|@define-color\b|\bPalette\.|\$(?:primary|surface|accent|background)\b|semantic/gi) || []
  ).length;
  if (colorLiterals.length >= 6 && colorLiterals.length > tokenRefs * 2) {
    add('hardcoded-color-literals', 'P2', 2, lineOf(text, colorLiterals[0].index), `${colorLiterals.length} hardcoded color literals`, 'Move recurring colors into semantic tokens and verify contrast roles.');
  }
  const heroIndex = masked.search(/hero|text-center|items-center|justify-center|mx-auto/i);
  const ctaCount = (masked.match(/<button|<a\b|get started|learn more/gi) || []).length;
  if (heroIndex >= 0 && ctaCount >= 2 && /(hero|text-center)/i.test(masked)) add('centered-hero-two-ctas','P3',1,lineOf(text,heroIndex),'centered hero with repeated calls to action','Question the centered hero/two-CTA template; choose composition from the user decision.');
  return findings.filter((f) => !f.drop);
}

function applyWaivers(findings, file) {
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(items)) throw new Error('waivers must be an array of {rule, file, line, reason}');
  const byFinding = new Map();
  for (const item of items) {
    if (!item || !brandRules.has(item.rule) || typeof item.file !== 'string' || !item.file.trim()
        || !Number.isInteger(item.line) || item.line < 1 || typeof item.reason !== 'string' || !item.reason.trim()) {
      throw new Error('waivers require an advisory brand rule, exact file and line, and a nonempty reason');
    }
    const key = JSON.stringify([item.rule, item.file.replace(/\\/g, '/'), item.line]);
    if (byFinding.has(key)) throw new Error(`duplicate waiver: ${key}`);
    byFinding.set(key, item);
  }
  const waived = [];
  const active = findings.filter((finding) => {
    const key = JSON.stringify([finding.rule, finding.file.replace(/\\/g, '/'), finding.line]);
    const item = byFinding.get(key);
    if (!item) return true;
    waived.push({ ...finding, label: 'waived', reason: item.reason.trim() });
    byFinding.delete(key);
    return false;
  });
  return { active, waived, unusedWaivers: Array.from(byFinding.values()) };
}

const severityRank = { P0: 0, P1: 1, P2: 2, P3: 3 };
const failOnThreshold = { p0: 0, p1: 1, p2: 2, any: 3 };

try {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { console.log(help()); process.exit(0); }
  const json = args.includes('--json');
  let dir, waivers, failOn;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--json') continue;
    if (argument === '--waivers' && !waivers && args[index + 1] && !args[index + 1].startsWith('-')) waivers = args[++index];
    else if (argument === '--fail-on' && !failOn && args[index + 1] && !args[index + 1].startsWith('-')) failOn = args[++index].toLowerCase();
    else if (argument.startsWith('--fail-on=') && !failOn) failOn = argument.slice('--fail-on='.length).toLowerCase();
    else if (!dir && !argument.startsWith('-')) dir = argument;
    else throw new Error(`unexpected argument: ${argument}`);
  }
  if (failOn !== undefined && !Object.hasOwn(failOnThreshold, failOn)) {
    throw new Error(`invalid --fail-on value '${failOn}'; expected one of p0, p1, p2, any`);
  }
  if (!dir || !fs.existsSync(dir)) throw new Error('provide an existing file or directory to scan');
  const input = path.resolve(dir);
  const stat = fs.statSync(input);
  const root = stat.isDirectory() ? input : path.dirname(input);
  const files = stat.isDirectory() ? walk(input) : [input];
  const detected = files.flatMap((file) => scanFile(file, root));
  const { active: findings, ...waiverReport } = waivers ? applyWaivers(detected, waivers) : { active: detected };
  const score = findings.reduce((sum, f) => sum + f.weight, 0);
  const output = { score, disclaimer, findings, ...waiverReport };
  if (json) console.log(JSON.stringify(output, null, 2));
  else {
    console.log(`slop-scan score: ${score}`);
    for (const f of findings) console.log(`${f.severity} ${f.file}:${f.line} ${f.rule} (+${f.weight}) — ${f.match}\n  fix: ${f.fix}`);
    for (const f of waiverReport.waived ?? []) console.log(`waived ${f.file}:${f.line} ${f.rule} — ${f.reason}`);
    for (const f of waiverReport.unusedWaivers ?? []) console.log(`unused waiver ${f.file}:${f.line} ${f.rule}`);
    console.log(`disclaimer: ${disclaimer}`);
  }
  if (failOn !== undefined) {
    const threshold = failOnThreshold[failOn];
    if (findings.some((f) => (severityRank[f.severity] ?? 3) <= threshold)) {
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(`slop-scan: ${error.message}`);
  process.exit(1);
}
