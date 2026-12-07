#!/usr/bin/env node
// palette-forge.mjs — zero-dependency OKLCH color-grading & palette generator (Node >= 18).
const HELP = `palette-forge.mjs — Build a hue-shifted OKLCH palette, split-toned neutrals, and eased optical gradients.

Usage:
  node palette-forge.mjs --accent <#hex|oklch(L C H)> [options]

Options:
  --accent <color>          Brand accent as #rrggbb or oklch(L C H) (required)
  --tint <0-0.03>           Chroma of tinted neutrals (default 0.012; 0.008 for achromatic/noir)
  --hue-shift <dark,light>  Hue shift in degrees for shadows,highlights (default -16,14)
  --split-tone <shH,hiH>    Override shadow/highlight hues for temperature contrast (e.g. 255,68)
  --stops <n>               Eased gradient stops (default 11, range 5-15)
  --curve <name>            Gradient easing: ease-in-out | ease-out | linear (default ease-in-out)
  --json                    Emit JSON instead of CSS
  --help                    Show this help

Output: 11-step hue-shifted ramp (50-950), split-toned light/dark surfaces & inks,
eased "in oklch" linear & radial glow gradients, chromatic shadow tokens, and WCAG 2.2
contrast checks (evidence: static; verify rendered pixels with shoot-scroll.mjs).`;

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
  let d = ((h1 - h0 + 540) % 360) - 180;
  return normHue(h0 + d * t);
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
const [dDark, dLight] = opt('--hue-shift', '-16,14').split(',').map((v) => parseFloat(v) || 0);
const splitOpt = opt('--split-tone', '');
const baseH = isNoir ? 255 : accent.H;
const [shadowH, highlightH] = splitOpt
  ? splitOpt.split(',').map((v) => normHue(parseFloat(v) || 0))
  : isNoir
    ? [255, 72] // obsidian default: cool titanium shadows + warm bone highlights
    : [normHue(baseH + dDark), normHue(baseH + dLight)];

// 11-step hue-shifted ramp with asymmetric chroma curve (rich mid-shadows, luminous highlights)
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

// Split-toned neutrals: light surfaces lean toward highlightH, dark surfaces lean toward shadowH
const nCol = (L, H, c = tint) => ({ L, C: +fit(L, c, H).toFixed(3), H: +H.toFixed(1), hex: toHex(L, c, H) });
const light = {
  surface: nCol(0.975, highlightH, tint * 0.85),
  raised: nCol(0.992, highlightH, tint * 0.5),
  ink: nCol(0.19, shadowH, tint * 1.1),
  muted: nCol(0.45, shadowH, tint),
};
const dark = {
  surface: nCol(0.145, shadowH, tint),
  raised: nCol(0.205, shadowH, tint * 1.15),
  ink: nCol(0.955, highlightH, tint * 0.75),
  muted: nCol(0.72, highlightH, tint * 0.65),
};

// Eased gradient journey + eased radial key-light & core-bloom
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

// Eased radial glow (eliminates linear-falloff hard oval edge)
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
  ['light muted on light surface', contrast(light.muted.hex, light.surface.hex), 4.5],
  ['dark ink on dark surface', contrast(dark.ink.hex, dark.surface.hex), 4.5],
  ['dark muted on dark surface', contrast(dark.muted.hex, dark.surface.hex), 4.5],
  ['accent-600 on light surface', contrast(ramp[6].hex, light.surface.hex), 3],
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
        accent,
        splitTone: { shadowH: +shadowH.toFixed(1), highlightH: +highlightH.toFixed(1) },
        ramp,
        light,
        dark,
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
    `:root { /* mode: ${isNoir ? 'noir-split-tone' : 'chromatic-hue-shift'} · shadowH=${shadowH.toFixed(1)}° highlightH=${highlightH.toFixed(1)}° */`,
  ];
  for (const r of ramp) lines.push(`  --accent-${r.step}: oklch(${r.L} ${r.C} ${r.H}); /* ${r.hex} */`);
  lines.push(`  --surface: light-dark(${light.surface.hex}, ${dark.surface.hex});`);
  lines.push(`  --raised: light-dark(${light.raised.hex}, ${dark.raised.hex});`);
  lines.push(`  --ink: light-dark(${light.ink.hex}, ${dark.ink.hex});`);
  lines.push(`  --muted: light-dark(${light.muted.hex}, ${dark.muted.hex});`);
  lines.push(`  --journey: ${gradient};`);
  lines.push(`  --glow-eased: ${radialGlow};`);
  lines.push(`  --shadow-chromatic: ${chromaticShadow};`, '}', '', '/* WCAG 2.2 checks (evidence: static) */');
  for (const r of results) lines.push(`/* ${r.pass ? 'PASS' : 'FAIL'} ${r.ratio}:1 (min ${r.min}) ${r.name} */`);
  console.log(lines.join('\n'));
}
process.exit(results.some((r) => !r.pass) ? 2 : 0);
