#!/usr/bin/env node
/**
 * Pixelcraft Direction Dealer (zero-dependency, Node >= 18)
 *
 * Breaks LLM visual monotony by deterministically dealing genuinely distinct
 * structural + aesthetic combinations filtered by business kind and cleared
 * against local or cross-project history (PIXELCRAFT_HISTORY or .pixelcraft/history.json).
 */

import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const KINDS = ['software', 'gaming', 'hardware', 'product', 'service', 'place', 'editorial', 'creative'];
const MODES = ['Persuade', 'Operate', 'Read', 'Experience', 'Play', 'Communicate'];
const JOBS = ['visit', 'buy', 'book', 'try', 'subscribe', 'hire', 'join', 'read', 'operate', 'listen'];

const GRAMMARS_BY_KIND = {
  software: ['live-surface', 'chaptered-editorial', 'asymmetric-workbench', 'filmic-one-shot'],
  gaming: ['continuous-world', 'filmic-one-shot', 'key-art-showcase', 'chaptered-editorial'],
  hardware: ['object-led-cutaway', 'continuous-world', 'chaptered-editorial', 'filmic-one-shot'],
  product: ['object-led-cutaway', 'editorial-lookbook', 'chaptered-editorial', 'gallery-index'],
  service: ['chaptered-editorial', 'dossier-ledger', 'editorial-lookbook', 'conversation-letter'],
  place: ['photo-chapters', 'editorial-lookbook', 'poster-broadsheet', 'conversation-letter'],
  editorial: ['chaptered-editorial', 'marginalia-essay', 'gallery-index', 'poster-broadsheet'],
  creative: ['gallery-index', 'continuous-world', 'poster-broadsheet', 'asymmetric-workbench'],
};

const WORLDS_BY_KIND = {
  software: ['crisp-light-instrument', 'graphite-pro-studio', 'cobalt-paper-spec', 'high-contrast-swiss', 'warm-stone-utility'],
  gaming: ['cinematic-deep-atmosphere', 'high-contrast-arcade-pop', 'tactile-print-manual', 'obsidian-signal'],
  hardware: ['anodized-industrial', 'gallery-white-specimen', 'dark-studio-lighting', 'swiss-technical-poster'],
  product: ['gallery-white-specimen', 'tactile-analog-print', 'playful-saturated-pop', 'botanical-paper-flat', 'monochrome-editorial'],
  service: ['editorial-ink-on-paper', 'warm-architectural-stone', 'high-contrast-swiss', 'quiet-navy-dossier'],
  place: ['sunlit-photo-flat', 'tactile-analog-print', 'warm-plaster-editorial', 'botanical-paper-flat', 'poster-color-block'],
  editorial: ['editorial-ink-on-paper', 'high-contrast-swiss', 'marginalia-bookplate', 'poster-color-block'],
  creative: ['playful-saturated-pop', 'high-contrast-swiss', 'cinematic-deep-atmosphere', 'tactile-analog-print', 'gallery-white-specimen'],
};

const CONTAINMENT_MODES = [
  'mode-1-open-canvas',
  'mode-2-hairline-index',
  'mode-3-tonal-field',
  'mode-4-asymmetric-specimen',
  'mode-5-selective-bounded',
];

const HEADING_PLACEMENTS = [
  'left-margin-marginalia',
  'hanging-display-top',
  'bottom-anchored-over-field',
  'overlapping-media-edge',
  'sticky-chapter-rail',
  'inline-prose-emergence',
  'centered-title-page',
];

const BODY_COMPOSITIONS = [
  'single-column-measure',
  'two-column-asymmetric',
  'marginalia-sidenotes',
  'full-bleed-with-margin-reset',
  'asymmetric-2-1-3-grid',
  'three-column-reference',
];

const DIVIDER_LANGUAGES = [
  'negative-space-only',
  'bleed-color-block',
  'hairline-varied-weight',
  'typographic-ornament-mark',
  'double-rule-chapter',
];

const BUTTON_VOICES = [
  'solid-primary-single',
  'outlined-crisp',
  'unstyled-underlined-link',
  'oversized-solid-anchor',
  'typographic-weight-only',
  'inline-form-as-cta',
];

const CHROME_POSTURES = [
  'edge-aligned-wordmark-one-cta',
  'margin-folio-chapter-index',
  'real-app-chrome-sidebar-or-tabs',
  'masthead-title-no-sticky-bar',
  'minimal-bottom-dock',
];

const EXCLUDABLE_TROPES = [
  'centered-eyebrow-h1-two-ctas',
  'three-equal-icon-feature-cards',
  'broadsheet-0px-hairline-everywhere',
  'cream-serif-terracotta-palette',
  'numbered-01-02-03-non-sequence',
  'single-italic-accent-word-in-headline',
  'arrow-glyph-appended-to-every-button',
  'middle-dot-meta-chains',
  'dark-neon-glow-hero',
  'fake-stats-strip-before-proof',
];

const GRAMMAR_FORBIDS = {
  'live-surface': ['marketing-wordmark-cta-hero', 'full-bleed-stock-backdrop', 'oversized-display-slogan-over-app'],
  'chaptered-editorial': ['continuous-background-gradient-drift', 'pinned-crossfade-type-wall', 'magnetic-cta-island'],
  'asymmetric-workbench': ['centered-three-card-feature-grid', 'full-bleed-cinematic-flythrough'],
  'filmic-one-shot': ['visible-01-06-chapter-counters', 'multi-entry-jump-nav', 'tool-chrome-overlays'],
  'continuous-world': ['stacked-pinned-act-seams', 'mid-flight-video-src-swap', 'simultaneous-dual-opacity-crossfade'],
  'key-art-showcase': ['generic-saas-card-wall', 'unthemed-system-modal-chrome'],
  'object-led-cutaway': ['flat-unlayered-poster-hero', 'decorative-badges-without-specs'],
  'editorial-lookbook': ['dense-dashboard-widgets', 'uniform-card-grid-every-band'],
  'gallery-index': ['forced-linear-scroll-lock', 'giant-marketing-hero-hiding-index'],
  'dossier-ledger': ['full-bleed-parallax-spectacle', 'neon-glow-accent-cards'],
  'conversation-letter': ['multi-column-feature-matrices', 'sticky-marketing-bar'],
  'photo-chapters': ['text-baked-into-images', 'uniform-centered-copy-every-chapter'],
  'poster-broadsheet': ['soft-glassmorphism-cards', 'subtle-gradient-blobs'],
  'marginalia-essay': ['full-bleed-video-hero', 'floating-cta-banners'],
};

function usage() {
  console.log(`Pixelcraft Direction Dealer (zero-dependency)

Usage:
  node deal-direction.mjs deal [options]
  node deal-direction.mjs check --grammar <g> --world <w> --containment <c> --heading <h> --divider <d> [--history <path>]
  node deal-direction.mjs --help

Deal options:
  --kind <kind>        Business kind: ${KINDS.join(' | ')} (default: software)
  --mode <mode>        Surface mode: ${MODES.join(' | ')} (default: Persuade)
  --job <job>          Visitor job: ${JOBS.join(' | ')} (optional)
  --history <path>     History JSON path (default: $PIXELCRAFT_HISTORY or .pixelcraft/history.json)
  --n <count>          Number of contrasting directions to deal (default: 3, max: 5)
  --seed <hex>         Deterministic seed (default: random)
  --record             Append the first dealt direction to history JSON
  --json               Emit machine-readable JSON

Cross-project anti-monotony:
  Set PIXELCRAFT_HISTORY=~/.pixelcraft-global-history.json to share recent
  fingerprints across separate project folders so 10 builds produce 10 distinct designs.`);
}

function parseArgs(argv) {
  const flags = {};
  const positional = [];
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
    } else {
      positional.push(a);
    }
  }
  return { cmd: positional[0] || 'deal', flags };
}

function makeRng(seedStr) {
  let state = createHash('sha256').update(seedStr).digest();
  let offset = 0;
  return () => {
    if (offset + 4 > state.length) {
      state = createHash('sha256').update(state).digest();
      offset = 0;
    }
    const val = state.readUInt32BE(offset);
    offset += 4;
    return val / 0x100000000;
  };
}

function readHistory(filePath) {
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (raw && Array.isArray(raw.entries)) return raw;
  } catch {
    // Missing or unreadable history starts fresh.
  }
  return { version: 1, entries: [] };
}

function writeHistory(filePath, data) {
  const abs = path.resolve(filePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function recentValues(entries, key, windowSize = 3) {
  return new Set(
    entries
      .slice(-windowSize)
      .map((e) => e?.axes?.[key] ?? e?.[key])
      .filter(Boolean),
  );
}

function pickFrom(pool, avoidSet, usedInBatch, rng) {
  const fresh = pool.filter((item) => !avoidSet.has(item) && !usedInBatch.has(item));
  const candidates = fresh.length
    ? fresh
    : pool.filter((item) => !usedInBatch.has(item));
  const finalPool = candidates.length ? candidates : pool;
  return finalPool[Math.floor(rng() * finalPool.length)];
}

function fingerprintOf(axes) {
  const canonical = [
    axes.grammar,
    axes.aestheticWorld,
    axes.containmentMode,
    axes.headingPlacement,
    axes.bodyComposition,
    axes.dividerLanguage,
    axes.buttonVoice,
  ].join('|');
  return createHash('sha256').update(canonical).digest('hex').slice(0, 10);
}

function runDeal(flags) {
  const kind = String(flags.kind || 'software').toLowerCase();
  if (!KINDS.includes(kind)) {
    console.error(`Unknown --kind "${kind}". Valid: ${KINDS.join(', ')}`);
    process.exit(1);
  }
  const mode = String(flags.mode || 'Persuade');
  const job = flags.job ? String(flags.job).toLowerCase() : null;
  const count = Math.min(5, Math.max(1, Number.parseInt(String(flags.n || '3'), 10) || 3));
  const seed = String(flags.seed || randomBytes(6).toString('hex'));
  const historyPath = String(flags.history || process.env.PIXELCRAFT_HISTORY || '.pixelcraft/history.json');
  const history = readHistory(historyPath);
  const rng = makeRng(`${seed}:${kind}:${mode}:${job || ''}`);

  const recentGrammar = recentValues(history.entries, 'grammar', 3);
  const recentWorld = recentValues(history.entries, 'aestheticWorld', 3);
  const recentContainment = recentValues(history.entries, 'containmentMode', 2);
  const recentHeading = recentValues(history.entries, 'headingPlacement', 3);
  const recentBody = recentValues(history.entries, 'bodyComposition', 3);
  const recentDivider = recentValues(history.entries, 'dividerLanguage', 3);
  const recentButton = recentValues(history.entries, 'buttonVoice', 3);

  const used = {
    grammar: new Set(),
    world: new Set(),
    containment: new Set(),
    heading: new Set(),
    body: new Set(),
    divider: new Set(),
    button: new Set(),
    chrome: new Set(),
  };

  const grammarPool = GRAMMARS_BY_KIND[kind];
  const worldPool = WORLDS_BY_KIND[kind];
  const chromePool = ['software', 'gaming', 'hardware'].includes(kind)
    ? CHROME_POSTURES
    : CHROME_POSTURES.filter((c) => c !== 'real-app-chrome-sidebar-or-tabs');
  const deals = [];

  for (let i = 0; i < count; i += 1) {
    const grammar = pickFrom(grammarPool, recentGrammar, used.grammar, rng);
    const aestheticWorld = pickFrom(worldPool, recentWorld, used.world, rng);
    const containmentMode = pickFrom(CONTAINMENT_MODES, recentContainment, used.containment, rng);
    const headingPlacement = pickFrom(HEADING_PLACEMENTS, recentHeading, used.heading, rng);
    const bodyComposition = pickFrom(BODY_COMPOSITIONS, recentBody, used.body, rng);
    const dividerLanguage = pickFrom(DIVIDER_LANGUAGES, recentDivider, used.divider, rng);
    const buttonVoice = pickFrom(BUTTON_VOICES, recentButton, used.button, rng);
    const chromePosture = pickFrom(chromePool, new Set(), used.chrome, rng);

    used.grammar.add(grammar);
    used.world.add(aestheticWorld);
    used.containment.add(containmentMode);
    used.heading.add(headingPlacement);
    used.body.add(bodyComposition);
    used.divider.add(dividerLanguage);
    used.button.add(buttonVoice);
    used.chrome.add(chromePosture);

    const eligibleTropes = EXCLUDABLE_TROPES.filter((t) => {
      if (t === 'broadsheet-0px-hairline-everywhere' && (grammar === 'poster-broadsheet' || containmentMode === 'mode-2-hairline-index')) {
        return false;
      }
      return true;
    });
    const tropeSet = new Set();
    const excludedTropes = [
      pickFrom(eligibleTropes, new Set(), tropeSet, rng),
    ];
    tropeSet.add(excludedTropes[0]);
    excludedTropes.push(pickFrom(eligibleTropes, new Set(), tropeSet, rng));

    const axes = {
      grammar,
      aestheticWorld,
      containmentMode,
      headingPlacement,
      bodyComposition,
      dividerLanguage,
      buttonVoice,
      chromePosture,
    };

    const grammarForbids = GRAMMAR_FORBIDS[grammar] || [];

    deals.push({
      option: i + 1,
      kind,
      mode,
      ...(job ? { job } : {}),
      axes,
      grammarForbids,
      excludedTropes,
      fingerprint: fingerprintOf(axes),
    });
  }

  if (flags.record && deals.length > 0) {
    const chosen = deals[0];
    history.entries.push({
      date: new Date().toISOString().slice(0, 10),
      kind: chosen.kind,
      mode: chosen.mode,
      ...(chosen.job ? { job: chosen.job } : {}),
      direction: `${chosen.axes.grammar}--${chosen.axes.aestheticWorld}`,
      axes: chosen.axes,
      fingerprint: chosen.fingerprint,
      selected: true,
    });
    writeHistory(historyPath, history);
  }

  if (flags.json) {
    console.log(JSON.stringify({ seed, historyPath, priorEntries: history.entries.length, deals }, null, 2));
    return;
  }

  console.log(`Pixelcraft Direction Deal (seed=${seed}, kind=${kind}, mode=${mode}, prior=${history.entries.length})`);
  for (const d of deals) {
    console.log(`\nOption ${d.option} [${d.fingerprint}]`);
    console.log(`  Grammar:      ${d.axes.grammar}`);
    if (d.grammarForbids.length) {
      console.log(`  Forbids:      ${d.grammarForbids.join(', ')}`);
    }
    console.log(`  World:        ${d.axes.aestheticWorld}`);
    console.log(`  Containment:  ${d.axes.containmentMode}`);
    console.log(`  Heading:      ${d.axes.headingPlacement}`);
    console.log(`  Body:         ${d.axes.bodyComposition}`);
    console.log(`  Divider:      ${d.axes.dividerLanguage}`);
    console.log(`  Button voice: ${d.axes.buttonVoice}`);
    console.log(`  Chrome:       ${d.axes.chromePosture}`);
    console.log(`  Exclude:      ${d.excludedTropes.join(', ')}`);
  }
  console.log(`\nMirror test: would a neighboring brief in "${kind}" get this exact combo? If yes, swap one structural axis.`);
}

function runCheck(flags) {
  const historyPath = String(flags.history || process.env.PIXELCRAFT_HISTORY || '.pixelcraft/history.json');
  const history = readHistory(historyPath);
  const candidate = {
    grammar: flags.grammar || '',
    aestheticWorld: flags.world || '',
    containmentMode: flags.containment || '',
    headingPlacement: flags.heading || '',
    dividerLanguage: flags.divider || '',
  };
  const keys = Object.keys(candidate).filter((k) => candidate[k]);
  if (keys.length < 3) {
    console.error('check requires at least 3 axes (--grammar, --world, --containment, --heading, --divider).');
    process.exit(1);
  }
  const recent = history.entries.slice(-5);
  const collisions = [];
  for (const entry of recent) {
    const matched = keys.filter((k) => (entry?.axes?.[k] ?? entry?.[k]) === candidate[k]);
    if (matched.length >= 3) {
      collisions.push({ date: entry.date, direction: entry.direction, matched });
    }
  }
  if (collisions.length > 0) {
    console.log(`REPEAT COLLISION (${collisions.length}): candidate overlaps >= 3 axes with recent history.`);
    for (const c of collisions) {
      console.log(`  - ${c.date || 'unknown'} ${c.direction || ''}: ${c.matched.join(', ')}`);
    }
    process.exit(1);
  }
  console.log(`OK: candidate clears recent ${recent.length} history entries (max overlap < 3 axes).`);
}

const { cmd, flags } = parseArgs(process.argv.slice(2));
if (flags.help || cmd === 'help') {
  usage();
  process.exit(0);
}
if (cmd === 'deal') {
  runDeal(flags);
} else if (cmd === 'check') {
  runCheck(flags);
} else {
  console.error(`Unknown command "${cmd}". Run with --help for usage.`);
  process.exit(1);
}
