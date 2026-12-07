#!/usr/bin/env node
// palette-forge.mjs — zero-dependency single-accent palette generator (Node >= 18).
const HELP = `palette-forge.mjs — Build a one-accent OKLCH palette with hue-tinted neutrals and a gradient journey.

Usage:
  node palette-forge.mjs --accent <#hex|oklch(L C H)> [options]

Options:
  --accent <color>     Brand accent as #rrggbb or oklch(L C H) (required)
  --tint <0-0.03>      Chroma of tinted neutrals (default 0.012)
  --stops <n>          Gradient stops for the journey (default 5)
  --journey <a,b>      Hue drift in degrees across the journey, e.g. -25,+10 (default -20,+8)
  --json               Emit JSON instead of CSS
  --help               Show this help

Output: 11-step accent ramp (50-950), tinted light/dark surface+ink, gradient CSS using
"in oklch" interpolation, and WCAG 2.2 contrast of ink/surface and ink over every gradient
stop (static evidence only; verify rendered pixels with shoot-scroll.mjs).`;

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

// Reduce chroma until the colour fits sRGB (keeps L and H).
function fit(L, C, H) {
  let c = C;
  while (c > 0 && !inGamut(oklchToLinear(L, c, H))) c -= 0.002;
  return Math.max(0, c);
}
function toHex(L, C, H) {
  const rgb = oklchToLinear(L, fit(L, C, H), H).map((v) => Math.round(clamp(toGam(clamp(v, 0, 1)), 0, 1) * 255));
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
  return { L, C: Math.hypot(a, bb), H: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
}
function parseColor(s) {
  const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/i.exec(s.trim());
  if (m) return { L: +m[1], C: +m[2], H: +m[3] };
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

const accent = parseColor(opt('--accent', ''));
if (!accent) {
  console.error('error: --accent must be #hex or oklch(L C H)');
  process.exit(1);
}
const tint = clamp(parseFloat(opt('--tint', '0.012')) || 0.012, 0, 0.03);
const stopsN = clamp(parseInt(opt('--stops', '5'), 10) || 5, 3, 9);
const [d0, d1] = opt('--journey', '-20,8').split(',').map((v) => parseFloat(v));
const H = accent.H;

const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const lights = [0.975, 0.94, 0.88, 0.81, 0.73, 0.65, 0.57, 0.48, 0.4, 0.31, 0.22];
const ramp = steps.map((s, i) => {
  const edge = Math.min(i, steps.length - 1 - i);
  const c = accent.C * clamp(0.35 + edge * 0.2, 0.35, 1);
  return { step: s, L: lights[i], C: +fit(lights[i], c, H).toFixed(3), hex: toHex(lights[i], c, H) };
});

const neutral = (L) => ({ L, C: tint, hex: toHex(L, tint, H) });
const light = { surface: neutral(0.975), raised: neutral(0.995), ink: neutral(0.2), muted: neutral(0.45) };
const dark = { surface: neutral(0.17), raised: neutral(0.22), ink: neutral(0.95), muted: neutral(0.72) };

const journey = Array.from({ length: stopsN }, (_, i) => {
  const t = i / (stopsN - 1);
  const L = 0.14 + (0.97 - 0.14) * (t < 0.5 ? t * 1.1 : 0.55 + (t - 0.5) * 0.9);
  const hue = (H + d0 + (d1 - d0) * t + 360) % 360;
  const peak = 1 - Math.abs(t - 0.5) * 1.1;
  const c = accent.C * clamp(0.25 + peak * 0.9, 0.2, 1.05);
  return { t: +t.toFixed(2), L: +clamp(L, 0, 1).toFixed(3), hue: +hue.toFixed(1), hex: toHex(L, c, hue) };
});
const gradient = `linear-gradient(in oklch to top, ${journey.map((j) => `${j.hex} ${Math.round(j.t * 100)}%`).join(', ')})`;

const checks = [
  ['light ink on light surface', contrast(light.ink.hex, light.surface.hex), 4.5],
  ['light muted on light surface', contrast(light.muted.hex, light.surface.hex), 4.5],
  ['dark ink on dark surface', contrast(dark.ink.hex, dark.surface.hex), 4.5],
  ['dark muted on dark surface', contrast(dark.muted.hex, dark.surface.hex), 4.5],
  ['accent-600 on light surface', contrast(ramp[6].hex, light.surface.hex), 3],
];
for (const j of journey) {
  const best = Math.max(contrast(light.ink.hex, j.hex), contrast(dark.ink.hex, j.hex));
  checks.push([`best ink on journey stop ${Math.round(j.t * 100)}%`, best, 4.5]);
}
const results = checks.map(([name, ratio, min]) => ({ name, ratio: +ratio.toFixed(2), min, pass: ratio >= min }));

if (args.includes('--json')) {
  console.log(JSON.stringify({ accent, ramp, light, dark, journey, gradient, checks: results, evidence: 'static' }, null, 2));
} else {
  const lines = [':root {'];
  for (const r of ramp) lines.push(`  --accent-${r.step}: oklch(${r.L} ${r.C} ${H.toFixed(1)}); /* ${r.hex} */`);
  lines.push(`  --surface: light-dark(${light.surface.hex}, ${dark.surface.hex});`);
  lines.push(`  --raised: light-dark(${light.raised.hex}, ${dark.raised.hex});`);
  lines.push(`  --ink: light-dark(${light.ink.hex}, ${dark.ink.hex});`);
  lines.push(`  --muted: light-dark(${light.muted.hex}, ${dark.muted.hex});`);
  lines.push(`  --journey: ${gradient};`, '}', '', '/* WCAG 2.2 checks (evidence: static) */');
  for (const r of results) lines.push(`/* ${r.pass ? 'PASS' : 'FAIL'} ${r.ratio}:1 (min ${r.min}) ${r.name} */`);
  console.log(lines.join('\n'));
}
process.exit(results.some((r) => !r.pass) ? 2 : 0);
