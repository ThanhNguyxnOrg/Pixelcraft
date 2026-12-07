#!/usr/bin/env node
/**
 * Pixelcraft DESIGN.md Exporter (zero-dependency, Node >= 18)
 *
 * Exports DTCG 2025.10 tokens (.pixelcraft/tokens.json) and an optional
 * committed direction card (.pixelcraft/direction.md) into a portable root
 * DESIGN.md readable by any coding or design agent (Claude Code, Codex,
 * Cursor, Google Stitch, etc.).
 */

import fs from 'node:fs';
import path from 'node:path';

function usage() {
  console.log(`Pixelcraft DESIGN.md Exporter (zero-dependency)

Usage:
  node export-design-md.mjs --tokens <path> [--direction <path>] [--out <path>] [--name <title>]
  node export-design-md.mjs --help

Options:
  --tokens <path>      DTCG tokens JSON file (default: .pixelcraft/tokens.json)
  --direction <path>   Optional committed direction card (default: .pixelcraft/direction.md if present)
  --out <path>         Output file path (default: stdout, or pass DESIGN.md to write)
  --name <title>       Project / design-system title (default: inferred from direction or folder name)`);
}

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      flags.help = true;
    } else if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    }
  }
  return flags;
}

function flattenTokens(obj, prefix = [], inheritedType = null, out = []) {
  if (!obj || typeof obj !== 'object') return out;
  const groupType = obj.$type || inheritedType;
  if (Object.prototype.hasOwnProperty.call(obj, '$value')) {
    out.push({
      path: prefix.join('.'),
      type: groupType || 'unknown',
      value: obj.$value,
      description: obj.$description || '',
      deprecated: Boolean(obj.$deprecated),
    });
    return out;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$') && k !== '$root') continue;
    const nextPrefix = k === '$root' ? prefix : [...prefix, k];
    flattenTokens(v, nextPrefix, groupType, out);
  }
  return out;
}

function formatValue(val) {
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  if (Array.isArray(val)) return val.map(formatValue).join(', ');
  if (val && typeof val === 'object') {
    if ('value' in val && 'unit' in val) return `${val.value}${val.unit}`;
    if ('hex' in val) return String(val.hex);
    return JSON.stringify(val);
  }
  return '';
}

function extractSection(md, heading) {
  if (!md) return '';
  const re = new RegExp(`^##\\s+${heading}[^\\r\\n]*\\r?\\n([\\s\\S]*?)(?=^##\\s+|$)`, 'im');
  const m = re.exec(md);
  return m ? m[1].trim() : '';
}

function escapeCell(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ');
}

function renderTable(rows) {
  if (!rows.length) return '_None defined in token source._';
  const lines = ['| Token | Value | Role / Notes |', '|---|---|---|'];
  for (const r of rows) {
    const dep = r.deprecated ? ' *(deprecated)*' : '';
    const notes = escapeCell(r.description || '') + dep;
    lines.push(`| \`${escapeCell(r.path)}\` | \`${escapeCell(formatValue(r.value))}\` | ${notes || '—'} |`);
  }
  return lines.join('\n');
}

const flags = parseArgs(process.argv.slice(2));
if (flags.help) {
  usage();
  process.exit(0);
}

const tokensPath = path.resolve(String(flags.tokens || '.pixelcraft/tokens.json'));
if (!fs.existsSync(tokensPath)) {
  console.error(`Tokens file not found: ${tokensPath}`);
  process.exit(1);
}

const tokensJson = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
const flat = flattenTokens(tokensJson);

const dirPath = flags.direction
  ? path.resolve(String(flags.direction))
  : path.resolve('.pixelcraft/direction.md');
const directionMd = fs.existsSync(dirPath) ? fs.readFileSync(dirPath, 'utf8') : '';

const titleMatch = /^#\s+Direction:\s*(.+)$/m.exec(directionMd);
const systemName = String(flags.name || (titleMatch ? titleMatch[1].trim() : path.basename(process.cwd())));

const byCategory = (pred) => flat.filter((t) => pred(t));
const colors = byCategory((t) => t.type === 'color' || t.path.startsWith('color.'));
const typography = byCategory((t) =>
  ['fontFamily', 'fontWeight', 'typography'].includes(t.type)
  || /^(font|type|typography)\./i.test(t.path),
);
const spacing = byCategory((t) =>
  /^(space|spacing|gap|gutter|layout|measure|container)\./i.test(t.path),
);
const radii = byCategory((t) => /^(radius|radii|borderRadius|shape)\./i.test(t.path));
const elevation = byCategory((t) =>
  t.type === 'shadow' || /^(shadow|elevation|z|blur)\./i.test(t.path),
);
const motion = byCategory((t) =>
  ['duration', 'cubicBezier', 'transition'].includes(t.type)
  || /^(motion|duration|ease|easing)\./i.test(t.path),
);

const containment = extractSection(directionMd, 'Containment strategy');
const taboos = extractSection(directionMd, 'Positive-paired project taboos');
const conceptLine = (/^\*\*Concept:\*\*\s*(.+)$/m.exec(directionMd) || [])[1] || '';

const md = [
  `# DESIGN.md — ${systemName}`,
  '',
  '> Generated from DTCG tokens by Pixelcraft (`export-design-md.mjs`). Keep this file aligned with `.pixelcraft/tokens.json` and `.pixelcraft/direction.md`.',
  '',
  '## Overview',
  '',
  conceptLine
    ? `${conceptLine}`
    : 'Portable design-system specification for coding and design agents. Honor semantic roles and accessibility floors over raw visual literals.',
  '',
  '## Colors',
  '',
  renderTable(colors),
  '',
  '## Typography',
  '',
  renderTable(typography),
  '',
  '## Layout & Spacing',
  '',
  renderTable(spacing),
  '',
  ...(containment ? ['### Containment Strategy', '', containment, ''] : []),
  '## Elevation & Depth',
  '',
  renderTable(elevation),
  '',
  '## Shapes & Radius',
  '',
  renderTable(radii),
  '',
  '## Motion',
  '',
  renderTable(motion),
  '',
  "## Do's and Don'ts",
  '',
  taboos || '- Do consume semantic tokens (`color.surface`, `color.ink`, `color.action.primary`) instead of scattering raw hex or pixel literals.\n- Do preserve WCAG 2.2 AA contrast, visible keyboard focus, and `prefers-reduced-motion` fallbacks across every state.',
  '',
].join('\n');

if (flags.out) {
  const outPath = path.resolve(String(flags.out));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, md, 'utf8');
  console.log(`Wrote ${outPath} (${flat.length} tokens)`);
} else {
  process.stdout.write(md);
}
