#!/usr/bin/env node
/**
 * extract-design-md.mjs — Zero-dependency bidirectional code -> DESIGN.md extractor.
 * Mechanically scans a repository's stylesheets, Tailwind configs, and DTCG tokens.json
 * to generate a grounded starter DESIGN.md with file citations (never guesses from memory).
 *
 * Node >= 18, zero external dependencies.
 */

import fs from 'node:fs';
import path from 'node:path';

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.svelte-kit',
  'coverage',
  '.turbo',
  '.cache',
  'out',
  'vendor',
]);

const STYLE_EXTS = new Set(['.css', '.scss', '.sass', '.less', '.pcss']);

function printHelp() {
  console.log(`extract-design-md.mjs — Mechanically extract a starter DESIGN.md from local code

Usage:
  node extract-design-md.mjs [rootDir] [options]

Options:
  --out <file>    Write extracted DESIGN.md to a file (default: stdout)
  --max-files <n> Maximum style/token files to scan (default: 200)
  --json          Output machine-readable JSON instead of Markdown
  --help, -h      Show this help message

Exit codes:
  0  Extraction succeeded
  2  Invalid arguments or unreadable directory`);
}

function parseArgs(argv) {
  const opts = {
    rootDir: '.',
    out: null,
    maxFiles: 200,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (arg === '--max-files' && argv[i + 1]) opts.maxFiles = Number(argv[++i]);
    else if (!arg.startsWith('-') && opts.rootDir === '.') opts.rootDir = arg;
    else return { error: `Unknown or incomplete argument: ${arg}` };
  }
  return opts;
}

function walkFiles(dir, maxFiles, results = []) {
  if (results.length >= maxFiles) return results;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    if (results.length >= maxFiles) break;
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, maxFiles, results);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      const base = entry.name.toLowerCase();
      if (
        STYLE_EXTS.has(ext) ||
        base === 'tokens.json' ||
        base.startsWith('tailwind.config.')
      ) {
        results.push(full);
      }
    }
  }
  return results;
}

function inc(map, key, amount = 1) {
  const k = key.trim();
  if (!k) return;
  map.set(k, (map.get(k) || 0) + amount);
}

function topEntries(map, limit = 12) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

function collectDtcgTokens(obj, prefix, colors, fonts, radii, spacing) {
  if (!obj || typeof obj !== 'object') return;
  if ('$value' in obj) {
    const val = String(obj.$value);
    const type = String(obj.$type || '').toLowerCase();
    const name = prefix.join('.');
    if (type === 'color' || /^#([0-9a-f]{3,8})$/i.test(val) || /^(oklch|rgb|hsl)\(/i.test(val)) {
      inc(colors, `${val} (${name})`, 3);
    } else if (type === 'fontfamily' || /font/i.test(name)) {
      inc(fonts, val, 3);
    } else if (/radius/i.test(name)) {
      inc(radii, `${name}: ${val}`, 2);
    } else if (/space|spacing|gap/i.test(name)) {
      inc(spacing, `${name}: ${val}`, 2);
    }
    return;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$')) continue;
    collectDtcgTokens(v, [...prefix, k], colors, fonts, radii, spacing);
  }
}

function extract(rootDir, maxFiles) {
  const absRoot = path.resolve(rootDir);
  const files = walkFiles(absRoot, maxFiles);
  const colors = new Map();
  const fonts = new Map();
  const radii = new Map();
  const spacing = new Map();
  const customProps = new Map();
  const darkSignals = new Set();
  const sources = [];

  for (const file of files) {
    const rel = path.relative(absRoot, file).replace(/\\/g, '/');
    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    sources.push(rel);

    if (path.basename(file).toLowerCase() === 'tokens.json') {
      try {
        collectDtcgTokens(JSON.parse(text), [], colors, fonts, radii, spacing);
      } catch {
        // ignore invalid JSON
      }
      continue;
    }

    // Colors: hex, oklch(), hsl(), rgb()
    const colorRe = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|(?:oklch|rgb|rgba|hsl|hsla)\([^)]+\)/g;
    let m;
    while ((m = colorRe.exec(text)) !== null) {
      inc(colors, m[0].toLowerCase());
    }

    // Font families
    const fontRe = /font-family\s*:\s*([^;}\n]+)/gi;
    while ((m = fontRe.exec(text)) !== null) {
      inc(fonts, m[1].trim());
    }

    // Custom properties (--color-*, --font-*, --radius-*, --space-*)
    const propRe = /(--[a-z0-9_-]+)\s*:\s*([^;}\n]+)/gi;
    while ((m = propRe.exec(text)) !== null) {
      const name = m[1];
      const val = m[2].trim();
      if (!customProps.has(name)) customProps.set(name, { value: val, file: rel });
      if (/radius/i.test(name)) inc(radii, `${name}: ${val}`);
      if (/space|spacing|gap/i.test(name)) inc(spacing, `${name}: ${val}`);
      if (/font/i.test(name) && !/size|weight|height/i.test(name)) inc(fonts, `${name}: ${val}`);
    }

    // Dark-mode hooks
    if (/prefers-color-scheme\s*:\s*dark/i.test(text)) darkSignals.add(`prefers-color-scheme: dark (${rel})`);
    if (/\.dark\b|\[data-theme=["']dark["']\]/i.test(text)) darkSignals.add(`class/attr dark mode (${rel})`);
  }

  return {
    evidence: 'static',
    root: absRoot,
    filesScanned: sources.length,
    sources: sources.slice(0, 30),
    palette: topEntries(colors, 12).map(([value, count]) => ({ value, count })),
    typography: topEntries(fonts, 8).map(([value, count]) => ({ value, count })),
    radii: topEntries(radii, 8).map(([value, count]) => ({ value, count })),
    spacing: topEntries(spacing, 8).map(([value, count]) => ({ value, count })),
    customPropertyCount: customProps.size,
    darkMode: Array.from(darkSignals),
  };
}

function toMarkdown(data) {
  const lines = [
    '# DESIGN.md (Extracted Starter)',
    '',
    `> **Evidence:** \`static\` — mechanically extracted from ${data.filesScanned} file(s) in \`${path.basename(data.root)}\`. Review and refine semantic roles before locking.`,
    '',
    '## 1. Sources scanned',
    ...(data.sources.length ? data.sources.map((s) => `- \`${s}\``) : ['- *(no stylesheets or tokens.json found)*']),
    '',
    '## 2. Color palette (by frequency)',
    ...(data.palette.length
      ? ['| Color literal / token | Occurrences |', '| --- | --- |', ...data.palette.map((c) => `| \`${c.value}\` | ${c.count} |`)]
      : ['- *(none detected)*']),
    '',
    '## 3. Typography',
    ...(data.typography.length ? data.typography.map((f) => `- \`${f.value}\` (${f.count}×)`) : ['- *(none detected)*']),
    '',
    '## 4. Radius & spacing tokens',
    ...(data.radii.length ? data.radii.map((r) => `- Radius: \`${r.value}\``) : ['- Radius: *(none detected)*']),
    ...(data.spacing.length ? data.spacing.map((s) => `- Spacing: \`${s.value}\``) : ['- Spacing: *(none detected)*']),
    '',
    '## 5. Theme modes',
    ...(data.darkMode.length ? data.darkMode.map((d) => `- ${d}`) : ['- *(no explicit dark-mode selector detected)*']),
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.error) {
    console.error(`Error: ${opts.error}`);
    process.exit(2);
  }
  if (opts.help) {
    printHelp();
    process.exit(0);
  }
  if (!fs.existsSync(opts.rootDir)) {
    console.error(`Error: directory not found: ${opts.rootDir}`);
    process.exit(2);
  }
  const data = extract(opts.rootDir, opts.maxFiles);
  const output = opts.json ? `${JSON.stringify(data, null, 2)}\n` : toMarkdown(data);
  if (opts.out) {
    fs.writeFileSync(opts.out, output, 'utf8');
    console.log(`Wrote ${opts.out} (${data.filesScanned} files scanned, evidence: static)`);
  } else {
    process.stdout.write(output);
  }
}

main();
