#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const USAGE = `Usage: node direction-seed.mjs [options]

Rolls a fresh, non-repeating creative direction seed for pixelcraft-direction.
Reads .pixelcraft/history.json (when present) to avoid repeating recent axes.

Options:
  --history <path>   Path to history.json (default: .pixelcraft/history.json)
  --seed <string>    Deterministic seed string for reproducible rolls
  --count <n>        Number of contrasting seed combinations (default: 3, max: 5)
  --json             Emit JSON instead of formatted text
  -h, --help         Show this help message
`;

const AXES = {
  composition: [
    'asymmetric-split-stage',
    'full-bleed-poster-stack',
    'single-column-focus-stream',
    'horizontal-reel-sequence',
    'layered-canvas-workbench',
    'modular-tile-board',
    'typographic-broadside',
    'dense-control-matrix',
    'radial-hub-and-spoke',
    'narrative-scroll-chapters',
  ],
  type: [
    'neo-grotesk-display-tight',
    'humanist-sans-warm',
    'geometric-sans-bold',
    'condensed-poster-caps',
    'editorial-serif-display',
    'technical-mono-data',
    'variable-expressive-sans',
    'slab-serif-headline',
    'native-system-clarity',
  ],
  color: [
    'high-chroma-primary-block',
    'cool-slate-signal-amber',
    'deep-obsidian-chromatic-accent',
    'sunlit-neutral-forest',
    'monochrome-ink-one-spot',
    'pastel-tactile-matte',
    'midnight-indigo-ice',
    'warm-sand-mineral-teal',
    'stark-white-cobalt-free',
    'muted-earth-high-contrast',
  ],
  material: [
    'flat-color-planes',
    'soft-tactile-elevated',
    'crisp-hardware-matte',
    'translucent-media-layer',
    'grainy-print-risograph',
    'clean-native-surface',
    'pixel-integer-grid',
    'exposed-structural-border',
  ],
  motion: [
    'snappy-spring-tactile',
    'calm-fade-translate',
    'scroll-scrubbed-stage',
    'stepped-mechanical-snap',
    'physics-drag-and-settle',
    'minimal-instant-clarity',
    'ambient-shader-focal',
  ],
  copy: [
    'plain-direct-verb',
    'playful-concrete',
    'documentary-factual',
    'conversational-short',
    'specification-terse',
    'editorial-narrative',
  ],
};

const OPERATORS = [
  'Domain-Object Transfer (translate a real tool, space, or artifact—not a ledger unless truly about accounting)',
  'Constraint Inversion (remove the #1 annoying convention in this category)',
  'Anti-Reference Extraction (name 3 category clichés and invert their structure)',
  'Real-Material Anchor (build the first screen around the rawest authentic content/photo/data)',
  'Scale Shift (make the smallest useful detail monumental, or compress the dashboard into one clear strip)',
  'Color/Surface Ban (forbid warm cream paper, cobalt blueprint, and black contrast bands for this pitch)',
];

const HOUSE_STYLE_TRAPS = [
  'warm-cream-parchment + cobalt blueprint diagram + uppercase mono kickers + black contrast band + 1px hairline boxes',
  'centered eyebrow + H1 + 2-CTA hero + 3 rounded feature cards with 40x40 tinted icon badges',
  'near-black canvas + indigo/purple/pink mesh gradient + glowing border-beam cards',
  'default zinc starter-kit + floating pill badges + fake +24.5% KPI sparklines',
];

function parseArgs(argv) {
  const opts = { history: '.pixelcraft/history.json', seed: null, count: 3, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--history' && argv[i + 1]) opts.history = argv[++i];
    else if (arg === '--seed' && argv[i + 1]) opts.seed = argv[++i];
    else if (arg === '--count' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(parsed)) opts.count = Math.min(5, Math.max(1, parsed));
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }
  return opts;
}

function makeRng(seedInput) {
  const seedBytes = seedInput
    ? crypto.createHash('sha256').update(seedInput).digest()
    : crypto.randomBytes(32);
  let state = seedBytes.readUInt32LE(0) || 1;
  return {
    label: seedInput || seedBytes.subarray(0, 4).toString('hex'),
    next() {
      // xorshift32
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 0x100000000;
    },
  };
}

function loadRecentAxes(historyPath) {
  const recent = Object.fromEntries(Object.keys(AXES).map((k) => [k, new Set()]));
  const fullPath = path.resolve(process.cwd(), historyPath);
  if (!fs.existsSync(fullPath)) return { recent, entriesRead: 0, path: fullPath };
  try {
    const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    const entries = Array.isArray(raw?.entries) ? raw.entries.slice(-8) : [];
    for (const entry of entries) {
      if (!entry?.axes || typeof entry.axes !== 'object') continue;
      for (const key of Object.keys(AXES)) {
        if (typeof entry.axes[key] === 'string' && entry.axes[key].trim()) {
          recent[key].add(entry.axes[key].trim());
        }
      }
    }
    return { recent, entriesRead: entries.length, path: fullPath };
  } catch {
    return { recent, entriesRead: 0, path: fullPath };
  }
}

function pickDistinct(pool, avoid, usedInBatch, rng) {
  const fresh = pool.filter((item) => !avoid.has(item) && !usedInBatch.has(item));
  const fallback = pool.filter((item) => !usedInBatch.has(item));
  const candidates = fresh.length > 0 ? fresh : fallback.length > 0 ? fallback : pool;
  return candidates[Math.floor(rng.next() * candidates.length)];
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    process.stdout.write(USAGE);
    return;
  }

  const rng = makeRng(opts.seed);
  const history = loadRecentAxes(opts.history);
  const used = Object.fromEntries(Object.keys(AXES).map((k) => [k, new Set()]));
  const seeds = [];

  for (let i = 0; i < opts.count; i++) {
    const combo = {};
    for (const [axis, pool] of Object.entries(AXES)) {
      const choice = pickDistinct(pool, history.recent[axis], used[axis], rng);
      used[axis].add(choice);
      combo[axis] = choice;
    }
    const opPool = [...OPERATORS];
    const op1 = opPool.splice(Math.floor(rng.next() * opPool.length), 1)[0];
    const op2 = opPool[Math.floor(rng.next() * opPool.length)];
    seeds.push({
      id: `seed-${i + 1}`,
      axes: combo,
      operators: [op1, op2],
    });
  }

  const result = {
    seed: rng.label,
    historyEntriesRead: history.entriesRead,
    historyPath: history.path,
    defaultTrapsToNameAndReject: HOUSE_STYLE_TRAPS,
    directions: seeds,
  };

  if (opts.json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }

  const lines = [
    `Pixelcraft direction seed: ${result.seed} (history entries read: ${result.historyEntriesRead})`,
    '',
    'Step 0 — Name the Default (write what your model would lazily output, then depart from it):',
    ...result.defaultTrapsToNameAndReject.map((t) => `  - Trap: ${t}`),
    '',
  ];
  for (const dir of result.directions) {
    lines.push(`[${dir.id}]`);
    for (const [axis, value] of Object.entries(dir.axes)) {
      lines.push(`  ${axis}: ${value}`);
    }
    lines.push(`  operators:`);
    for (const op of dir.operators) {
      lines.push(`    - ${op}`);
    }
    lines.push('');
  }
  process.stdout.write(lines.join('\n'));
}

try {
  main();
} catch (error) {
  process.stderr.write(`${error.message}\n\n${USAGE}`);
  process.exit(1);
}
