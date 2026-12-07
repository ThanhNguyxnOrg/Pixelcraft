#!/usr/bin/env node
// palette-forge.mjs — universal 360° OKLCH color-grading & theme-token generator (Node >= 18).
const HELP = `palette-forge.mjs — Build a perceptually hue-shifted OKLCH palette, 4-tier ink hierarchy,
split-toned light/dark theme tokens, and eased optical gradients for ANY color.

Usage:
  node palette-forge.mjs --accent <#hex|oklch(L C H)> [options]

Options:
  --accent <color>          Brand accent as #rrggbb or oklch(L C H) (required)
  --tint <0-0.03>           Chroma of tinted neutrals (default 0.012; 0.008 for achromatic)
  --hue-shift <dark,light>  Override perceptual hue-shift degrees for shadows,highlights
  --split-tone <shH,hiH>    Override shadow/highlight hues directly (e.g. 255,72)
  --stops <n>               Eased gradient stops (default 11, range 5-15)
  --curve <name>            Gradient easing: ease-in-out | ease-out | linear (default ease-in-out)
  --json                    Emit JSON instead of CSS
  --help                    Show this help

Perceptual 360° defaults automatically shift each hue sector along real optical light physics
(e.g. orange → gold highlight / espresso shadow; green → lime highlight / pine-teal shadow;
blue → cyan highlight / indigo shadow; yellow → cream highlight / ochre shadow; achromatic →
split-toned cool shadow + warm bone highlight). Evidence: static; verify rendered pixels with
shoot-scroll.mjs.`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h') || args.length === 0) {
  console.log(HELP);
  process.exit(args.length === 0 ? 1 : 0);
}
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : def;
};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const normHue = (h) => ((h % 360) + 360) % 360;
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function oklchToLinear(L, C, H) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb) => rgb.every((v) => v >= -0.0001 && v <= 1.0001);
function fit(L, C, H) {
  let c = Math.max(0, C);
  while (c > 0 && !inGamut(oklchToLinear(L, c, H))) c -= 0.002;
  return Math.max(0, c);
}
function toHex(L, C, H) {
  const rgb = oklchToLinear(L, fit(L, C, H), H).map((v) =>
    Math.round(clamp(toGam(clamp(v, 0, 1)), 0, 1) * 255)
  );
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function hexToOklch(hex) {
  const n = hex.replace('#', '');
  const f = n.length === 3 ? [...n].map((c) => c + c).join('') : n;
  const [r, g, b] = [0, 2, 4].map((i) => toLin(parseInt(f.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(a, bb), H: normHue((Math.atan2(bb, a) * 180) / Math.PI) };
}
function parseColor(s) {
  const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/i.exec(s.trim());
  if (m) return { L: +m[1], C: +m[2], H: normHue(+m[3]) };
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s.trim())) return hexToOklch(s.trim());
  return null;
}
function luminance(hex) {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => toLin(parseInt(n.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function ease(t, name) {
  if (name === 'linear') return t;
  if (name === 'ease-out') return 1 - (1 - t) ** 3;
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
function lerpHue(h0, h1, t) {
  const d = ((h1 - h0 + 540) % 360) - 180;
  return normHue(h0 + d * t);
}

// Perceptual 360° hue-shift physics: returns [shadowDeltaDeg, highlightDeltaDeg, sectorName]
function sectorHueShift(H) {
  if (H < 30) return [-14, 18, 'crimson-red'];      // shadow → wine, highlight → coral/peach
  if (H < 70) return [-18, 16, 'orange-amber'];     // shadow → oxblood/espresso, highlight → gold/peach
  if (H < 115) return [-20, 6, 'yellow-gold'];      // shadow → rich ochre/amber (avoid muddy olive), highlight → warm cream
  if (H < 175) return [22, -16, 'emerald-green'];   // shadow → deep pine/teal, highlight → sunlit lime-mint
  if (H < 225) return [24, -12, 'teal-cyan'];       // shadow → abyssal cobalt, highlight → ice-aqua
  if (H < 275) return [16, -22, 'cobalt-blue'];     // shadow → deep ultramarine/indigo, highlight → luminous cyan-sky
  if (H < 325) return [-16, 14, 'indigo-violet'];   // shadow → midnight indigo, highlight → orchid-lavender
  return [-16, 20, 'magenta-rose'];                 // shadow → deep plum, highlight → warm blush-coral
}

const accent = parseColor(opt('--accent', ''));
if (!accent) {
  console.error('error: --accent must be #hex or oklch(L C H)');
  process.exit(1);
}
const isNoir = accent.C < 0.03;
const defaultTint = isNoir ? 0.008 : 0.012;
const tint = clamp(parseFloat(opt('--tint', String(defaultTint))) || defaultTint, 0, 0.03);
const stopsN = clamp(parseInt(opt('--stops', '11'), 10) || 11, 5, 15);
const curve = opt('--curve', 'ease-in-out');
const [autoDark, autoLight, sector] = isNoir ? [0, 0, 'noir-achromatic'] : sectorHueShift(accent.H);
const hueShiftOpt = opt('--hue-shift', '');
const [dDark, dLight] = hueShiftOpt
  ? hueShiftOpt.split(',').map((v) => parseFloat(v) || 0)
  : [autoDark, autoLight];
const splitOpt = opt('--split-tone', '');
const baseH = isNoir ? 255 : accent.H;
const [shadowH, highlightH] = splitOpt
  ? splitOpt.split(',').map((v) => normHue(parseFloat(v) || 0))
  : isNoir
    ? [255, 72] // default achromatic split-tone: cool titanium shadow + warm bone highlight
    : [normHue(baseH + dDark), normHue(baseH + dLight)];

// 11-step hue-shifted ramp with asymmetric chroma curve
const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const lights = [0.975, 0.94, 0.88, 0.81, 0.73, 0.65, 0.56, 0.47, 0.38, 0.28, 0.18];
const chromaWeights = [0.16, 0.28, 0.48, 0.68, 0.88, 1.0, 1.04, 0.96, 0.84, 0.68, 0.5];
const effectiveC = isNoir ? Math.max(accent.C, 0.014) : accent.C;

const ramp = steps.map((s, i) => {
  const t = i / (steps.length - 1); // 0 = light (50), 1 = dark (950)
  const H = lerpHue(highlightH, shadowH, t);
  const rawC = effectiveC * chromaWeights[i];
  const C = +fit(lights[i], rawC, H).toFixed(3);
  return { step: s, L: lights[i], C, H: +H.toFixed(1), hex: toHex(lights[i], C, H) };
});

// Full 4-tier theme & ink tokens for both Light and Dark modes
const nCol = (L, H, c = tint) => ({ L, C: +fit(L, c, H).toFixed(3), H: +H.toFixed(1), hex: toHex(L, c, H) });
const light = {
  surface: nCol(0.978, highlightH, tint * 0.75),
  raised: nCol(0.994, highlightH, tint * 0.4),
  sunken: nCol(0.942, highlightH, tint * 0.95),
  inkDisplayTop: nCol(0.16, shadowH, tint * 1.1),
  inkDisplayBot: nCol(0.32, shadowH, tint * 1.0),
  ink: nCol(0.19, shadowH, tint * 1.1),
  body: nCol(0.31, shadowH, tint * 0.9),
  muted: nCol(0.47, shadowH, tint * 0.85),
  border: nCol(0.87, shadowH, tint * 0.9),
};
const dark = {
  surface: nCol(0.135, shadowH, tint),
  raised: nCol(0.195, shadowH, tint * 1.15),
  sunken: nCol(0.095, shadowH, tint * 0.9),
  inkDisplayTop: nCol(0.97, highlightH, tint * 0.65),
  inkDisplayBot: nCol(0.76, highlightH, tint * 0.75),
  ink: nCol(0.945, highlightH, tint * 0.7),
  body: nCol(0.81, highlightH, tint * 0.65),
  muted: nCol(0.62, highlightH, tint * 0.65),
  border: nCol(0.28, shadowH, tint * 1.1),
};

// Auto-contrast CTA button fill + ink: pick nearest ramp step guaranteeing >= 4.5:1 WCAG AA
const pickOnInk = (bgHex) => {
  const cDark = contrast(bgHex, light.ink.hex);
  const cLight = contrast(bgHex, dark.ink.hex);
  return cDark >= cLight ? { hex: light.ink.hex, ratio: +cDark.toFixed(2) } : { hex: dark.ink.hex, ratio: +cLight.toFixed(2) };
};
const pickCtaStep = (candidates) => {
  for (const idx of candidates) {
    const pick = pickOnInk(ramp[idx].hex);
    if (pick.ratio >= 4.5) return { bg: ramp[idx].hex, ink: pick.hex, contrast: pick.ratio };
  }
  const fallback = ramp[candidates[0]].hex;
  const pick = pickOnInk(fallback);
  return { bg: fallback, ink: pick.hex, contrast: pick.ratio };
};
const cta = {
  light: isNoir ? { bg: light.ink.hex, ink: pickOnInk(light.ink.hex).hex, contrast: pickOnInk(light.ink.hex).ratio } : pickCtaStep([6, 7, 5, 8]),
  dark: isNoir ? { bg: dark.ink.hex, ink: pickOnInk(dark.ink.hex).hex, contrast: pickOnInk(dark.ink.hex).ratio } : pickCtaStep([4, 3, 5, 2]),
};

// Sanzo Wada 2% unexpected tension accent per 360° hue sector (breaks AI monochrome tunnel)
const tensionHues = {
  'crimson-red': [128, 'botanical-olive'],
  'magenta-rose': [128, 'botanical-olive'],
  'orange-amber': [256, 'prussian-cobalt'],
  'yellow-gold': [24, 'vermilion-carmine'],
  'emerald-green': [36, 'burnt-terracotta'],
  'teal-cyan': [68, 'warm-saffron'],
  'cobalt-blue': [38, 'burnt-terracotta'],
  'indigo-violet': [112, 'citrine-olive'],
  'noir-achromatic': [26, 'vermilion-signal'],
};
const [tHue, tName] = tensionHues[sector] || [26, 'vermilion-signal'];
const tLightHex = toHex(0.42, 0.11, tHue);
const tDarkHex = toHex(0.74, 0.12, tHue);
const tension = {
  name: tName,
  hue: tHue,
  light: { bg: tLightHex, ink: pickOnInk(tLightHex).hex, contrast: pickOnInk(tLightHex).ratio },
  dark: { bg: tDarkHex, ink: pickOnInk(tDarkHex).hex, contrast: pickOnInk(tDarkHex).ratio },
};

// Eased gradient journey + eased radial key-light & chromatic shadow
const journey = Array.from({ length: stopsN }, (_, i) => {
  const t = i / (stopsN - 1);
  const e = ease(t, curve);
  const L = isNoir ? 0.1 + 0.26 * e : 0.13 + 0.83 * e;
  const H = lerpHue(shadowH, highlightH, e);
  const peak = Math.sin(Math.PI * Math.pow(e, 0.85));
  const C = isNoir ? tint * (0.7 + 0.9 * peak) : accent.C * clamp(0.24 + 0.86 * peak, 0.2, 1.05);
  return {
    pos: Math.round(t * 100),
    L: +L.toFixed(3),
    C: +fit(L, C, H).toFixed(3),
    H: +H.toFixed(1),
    hex: toHex(L, C, H),
  };
});
const gradient = `linear-gradient(in oklch to top, ${journey.map((j) => `${j.hex} ${j.pos}%`).join(', ')})`;

const glowStops = Array.from({ length: 8 }, (_, i) => {
  const t = i / 7;
  const alpha = +(1 - ease(t, 'ease-out')).toFixed(3);
  const L = isNoir ? 0.42 - 0.22 * t : clamp(accent.L + 0.18 * (1 - t), 0.25, 0.88);
  const H = lerpHue(highlightH, shadowH, t);
  const C = isNoir ? tint * 1.6 * (1 - t * 0.5) : fit(L, accent.C * (0.95 - 0.35 * t), H);
  return `oklch(${L.toFixed(3)} ${C.toFixed(3)} ${H.toFixed(1)} / ${(alpha * (isNoir ? 0.42 : 0.85)).toFixed(3)}) ${Math.round(t * 72)}%`;
});
const radialGlow = `radial-gradient(110% 85% at 50% 105%, ${glowStops.join(', ')})`;

const shadowColor = `oklch(0.12 ${Math.min(0.04, tint * 2.5).toFixed(3)} ${shadowH.toFixed(1)})`;
const chromaticShadow = `0 0 0 1px oklch(1 0 0 / 0.08), 0 2px 4px -1px color-mix(in oklch, ${shadowColor} 35%, transparent), 0 18px 40px -10px color-mix(in oklch, ${shadowColor} 55%, transparent)`;

const checks = [
  ['light ink on light surface', contrast(light.ink.hex, light.surface.hex), 4.5],
  ['light body on light surface', contrast(light.body.hex, light.surface.hex), 4.5],
  ['light muted on light surface', contrast(light.muted.hex, light.surface.hex), 4.5],
  ['dark ink on dark surface', contrast(dark.ink.hex, dark.surface.hex), 4.5],
  ['dark body on dark surface', contrast(dark.body.hex, dark.surface.hex), 4.5],
  ['dark muted on dark surface', contrast(dark.muted.hex, dark.surface.hex), 4.5],
  ['light CTA ink on CTA fill', cta.light.contrast, 4.5],
  ['dark CTA ink on CTA fill', cta.dark.contrast, 4.5],
];
for (const idx of [0, Math.floor(journey.length / 2), journey.length - 1]) {
  const j = journey[idx];
  const best = Math.max(contrast(light.ink.hex, j.hex), contrast(dark.ink.hex, j.hex));
  checks.push([`best ink on journey stop ${j.pos}%`, best, 4.5]);
}
const results = checks.map(([name, ratio, min]) => ({ name, ratio: +ratio.toFixed(2), min, pass: ratio >= min }));

if (args.includes('--json')) {
  console.log(
    JSON.stringify(
      {
        mode: isNoir ? 'noir-split-tone' : 'chromatic-hue-shift',
        sector,
        accent,
        splitTone: { shadowH: +shadowH.toFixed(1), highlightH: +highlightH.toFixed(1) },
        ramp,
        light,
        dark,
        cta,
        tension,
        journey,
        gradient,
        radialGlow,
        chromaticShadow,
        checks: results,
        evidence: 'static',
      },
      null,
      2
    )
  );
} else {
  const lines = [
    `:root { /* sector: ${sector} · shadowH=${shadowH.toFixed(1)}° highlightH=${highlightH.toFixed(1)}° · tension: ${tName} */`,
  ];
  for (const r of ramp) lines.push(`  --accent-${r.step}: oklch(${r.L} ${r.C} ${r.H}); /* ${r.hex} */`);
  lines.push(`  --surface-sunken: light-dark(${light.sunken.hex}, ${dark.sunken.hex});`);
  lines.push(`  --surface: light-dark(${light.surface.hex}, ${dark.surface.hex});`);
  lines.push(`  --raised: light-dark(${light.raised.hex}, ${dark.raised.hex});`);
  lines.push(`  --ink-display-top: light-dark(${light.inkDisplayTop.hex}, ${dark.inkDisplayTop.hex});`);
  lines.push(`  --ink-display-bot: light-dark(${light.inkDisplayBot.hex}, ${dark.inkDisplayBot.hex});`);
  lines.push(`  --ink: light-dark(${light.ink.hex}, ${dark.ink.hex});`);
  lines.push(`  --ink-body: light-dark(${light.body.hex}, ${dark.body.hex});`);
  lines.push(`  --muted: light-dark(${light.muted.hex}, ${dark.muted.hex});`);
  lines.push(`  --border: light-dark(${light.border.hex}, ${dark.border.hex});`);
  lines.push(`  --cta-bg: light-dark(${cta.light.bg}, ${cta.dark.bg});`);
  lines.push(`  --cta-ink: light-dark(${cta.light.ink}, ${cta.dark.ink});`);
  lines.push(`  --tension: light-dark(${tension.light.bg}, ${tension.dark.bg});`);
  lines.push(`  --tension-ink: light-dark(${tension.light.ink}, ${tension.dark.ink});`);
  lines.push(`  --journey: ${gradient};`);
  lines.push(`  --glow-eased: ${radialGlow};`);
  lines.push(`  --shadow-chromatic: ${chromaticShadow};`, '}', '', '/* WCAG 2.2 checks (evidence: static) */');
  for (const r of results) lines.push(`/* ${r.pass ? 'PASS' : 'FAIL'} ${r.ratio}:1 (min ${r.min}) ${r.name} */`);
  console.log(lines.join('\n'));
}
process.exit(results.some((r) => !r.pass) ? 2 : 0);
