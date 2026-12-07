#!/usr/bin/env node
/**
 * Pixelcraft Comp-to-Build Pixel Diff Engine (zero-dependency, Node >= 18).
 *
 * Decodes PNG files purely with node:zlib (RGB, RGBA, Grayscale, Grayscale+Alpha,
 * Indexed PLTE, all 5 PNG scanline filters) and scores region-by-region fidelity
 * between an approved comp/mockup PNG and a rendered build PNG.
 *
 * Classifies each region as:
 *   match        — faithful placement, tone, and ink density
 *   drift        — present but shifted in size, spacing, or color
 *   contradicted — active pixels diverge substantially from the comp
 *   missing      — comp has visual ink/detail; build region is blank/uniform (hard veto)
 *   invented-ink — comp region is calm/uniform; build added unrequested chrome/boxes
 *
 * Optionally emits a visual diff heatmap PNG (--out-diff) encoded purely via node:zlib.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function help() {
  return `Usage: node comp-diff.mjs --comp <comp.png> --build <build.png> [options]

Zero-dependency pixel fidelity checker comparing an approved comp/mockup PNG
against a rendered build screenshot PNG, scored region-by-region.

Options:
  --comp FILE         Approved comp/mockup PNG (required)
  --build FILE        Rendered build screenshot PNG (required)
  --regions FILE      Optional JSON array of { id, kind?, x, y, w, h }
                      (normalized 0..1 fractions OR pixel coordinates)
  --grid CxR          Auto-grid when --regions is omitted (default: 3x3)
  --threshold N       Minimum overall similarity % to pass (default: 72)
  --out-diff FILE     Optional path to write a visual diff heatmap PNG
  --json              Print machine-readable JSON report
  --help              Show this help`;
}

function optionValue(args, i, name) {
  const val = args[i + 1];
  if (val === undefined || val === '') throw new Error(`${name} requires a value`);
  return val;
}

function inlineValue(arg, prefix, name) {
  const val = arg.slice(prefix.length);
  if (val === '') throw new Error(`${name} requires a value`);
  return val;
}

function parse(args) {
  const options = {
    comp: null,
    build: null,
    regions: null,
    grid: '3x3',
    threshold: 72,
    outDiff: null,
    json: false,
    help: false,
  };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--help' || a === '-h') options.help = true;
    else if (a === '--json') options.json = true;
    else if (a === '--comp') { options.comp = optionValue(args, i, '--comp'); i += 1; }
    else if (a.startsWith('--comp=')) options.comp = inlineValue(a, '--comp=', '--comp');
    else if (a === '--build') { options.build = optionValue(args, i, '--build'); i += 1; }
    else if (a.startsWith('--build=')) options.build = inlineValue(a, '--build=', '--build');
    else if (a === '--regions') { options.regions = optionValue(args, i, '--regions'); i += 1; }
    else if (a.startsWith('--regions=')) options.regions = inlineValue(a, '--regions=', '--regions');
    else if (a === '--grid') { options.grid = optionValue(args, i, '--grid'); i += 1; }
    else if (a.startsWith('--grid=')) options.grid = inlineValue(a, '--grid=', '--grid');
    else if (a === '--threshold') { options.threshold = Number(optionValue(args, i, '--threshold')); i += 1; }
    else if (a.startsWith('--threshold=')) options.threshold = Number(inlineValue(a, '--threshold=', '--threshold'));
    else if (a === '--out-diff') { options.outDiff = optionValue(args, i, '--out-diff'); i += 1; }
    else if (a.startsWith('--out-diff=')) options.outDiff = inlineValue(a, '--out-diff=', '--out-diff');
    else throw new Error(`Unknown option: ${a}`);
  }
  if (!options.help) {
    if (!/^\d+x\d+$/.test(options.grid)) throw new Error('--grid must match CxR (e.g. 3x3)');
    if (!Number.isFinite(options.threshold) || options.threshold < 1 || options.threshold > 100) {
      throw new Error('--threshold must be a number between 1 and 100');
    }
  }
  return options;
}

// --- Pure-Node PNG decoder (8-bit non-interlaced: Gray, RGB, PLTE, GrayA, RGBA) ---
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i += 1) {
    if (buf[i] !== sig[i]) throw new Error(`Not a valid PNG file: ${filePath}`);
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  const idatChunks = [];

  let offset = 8;
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd > buf.length) break;

    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      interlace = buf[dataStart + 12];
      if (bitDepth !== 8) throw new Error(`Unsupported PNG bit depth ${bitDepth} in ${filePath} (expected 8)`);
      if (interlace !== 0) throw new Error(`Interlaced PNGs are not supported: ${filePath}`);
    } else if (type === 'PLTE') {
      palette = buf.subarray(dataStart, dataEnd);
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  const bppMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = bppMap[colorType];
  if (!bpp) throw new Error(`Unsupported PNG color type ${colorType} in ${filePath}`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const recon = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const val = raw[rowStart + x];
      const a = x >= bpp ? recon[outStart + x - bpp] : 0;
      const b = y > 0 ? recon[outStart - stride + x] : 0;
      const c = x >= bpp && y > 0 ? recon[outStart - stride + x - bpp] : 0;
      let out;
      if (filter === 0) out = val;
      else if (filter === 1) out = (val + a) & 0xff;
      else if (filter === 2) out = (val + b) & 0xff;
      else if (filter === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) out = (val + paeth(a, b, c)) & 0xff;
      else throw new Error(`Unknown PNG filter ${filter} in ${filePath}`);
      recon[outStart + x] = out;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    const o = i * 4;
    if (colorType === 6) {
      rgba[o] = recon[i * 4];
      rgba[o + 1] = recon[i * 4 + 1];
      rgba[o + 2] = recon[i * 4 + 2];
      rgba[o + 3] = recon[i * 4 + 3];
    } else if (colorType === 2) {
      rgba[o] = recon[i * 3];
      rgba[o + 1] = recon[i * 3 + 1];
      rgba[o + 2] = recon[i * 3 + 2];
      rgba[o + 3] = 255;
    } else if (colorType === 0) {
      const v = recon[i];
      rgba[o] = v; rgba[o + 1] = v; rgba[o + 2] = v; rgba[o + 3] = 255;
    } else if (colorType === 4) {
      const v = recon[i * 2];
      rgba[o] = v; rgba[o + 1] = v; rgba[o + 2] = v; rgba[o + 3] = recon[i * 2 + 1];
    } else if (colorType === 3) {
      const idx = recon[i] * 3;
      rgba[o] = palette ? palette[idx] : 0;
      rgba[o + 1] = palette ? palette[idx + 1] : 0;
      rgba[o + 2] = palette ? palette[idx + 2] : 0;
      rgba[o + 3] = 255;
    }
  }
  return { width, height, rgba };
}

// --- Pure-Node PNG encoder (RGBA, filter 0) for diff heatmap ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const tBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tBuf, data])), 0);
  return Buffer.concat([len, tBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4)
      .copy(raw, y * (width * 4 + 1) + 1);
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function sampleRgba(img, u, v) {
  const x = Math.min(img.width - 1, Math.max(0, Math.floor(u * img.width)));
  const y = Math.min(img.height - 1, Math.max(0, Math.floor(v * img.height)));
  const o = (y * img.width + x) * 4;
  return [img.rgba[o], img.rgba[o + 1], img.rgba[o + 2], img.rgba[o + 3]];
}

function lum(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolveRegions(options, compW, compH) {
  if (options.regions) {
    const raw = JSON.parse(fs.readFileSync(options.regions, 'utf8'));
    const list = Array.isArray(raw) ? raw : raw.regions;
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error('--regions file must contain a non-empty array of region objects');
    }
    return list.map((r, idx) => {
      const norm = r.x <= 1 && r.y <= 1 && r.w <= 1 && r.h <= 1;
      return {
        id: r.id || `region-${idx + 1}`,
        kind: r.kind || 'region',
        x0: norm ? r.x : r.x / compW,
        y0: norm ? r.y : r.y / compH,
        x1: norm ? r.x + r.w : (r.x + r.w) / compW,
        y1: norm ? r.y + r.h : (r.y + r.h) / compH,
      };
    });
  }
  const [cols, rows] = options.grid.split('x').map(Number);
  const out = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      out.push({
        id: `r${r + 1}c${c + 1}`,
        kind: 'grid',
        x0: c / cols,
        y0: r / rows,
        x1: (c + 1) / cols,
        y1: (r + 1) / rows,
      });
    }
  }
  return out;
}

function evaluateRegion(comp, build, reg) {
  const sampleCols = Math.max(16, Math.min(96, Math.round((reg.x1 - reg.x0) * comp.width)));
  const sampleRows = Math.max(16, Math.min(96, Math.round((reg.y1 - reg.y0) * comp.height)));
  let totalSim = 0;
  let compLumSum = 0;
  let compLumSq = 0;
  let buildLumSum = 0;
  let buildLumSq = 0;
  let count = 0;

  for (let sy = 0; sy < sampleRows; sy += 1) {
    const v = reg.y0 + ((sy + 0.5) / sampleRows) * (reg.y1 - reg.y0);
    for (let sx = 0; sx < sampleCols; sx += 1) {
      const u = reg.x0 + ((sx + 0.5) / sampleCols) * (reg.x1 - reg.x0);
      const cp = sampleRgba(comp, u, v);
      const bp = sampleRgba(build, u, v);
      const dist = (Math.abs(cp[0] - bp[0]) + Math.abs(cp[1] - bp[1]) + Math.abs(cp[2] - bp[2])) / (3 * 255);
      totalSim += 1 - dist;
      const cl = lum(cp[0], cp[1], cp[2]);
      const bl = lum(bp[0], bp[1], bp[2]);
      compLumSum += cl;
      compLumSq += cl * cl;
      buildLumSum += bl;
      buildLumSq += bl * bl;
      count += 1;
    }
  }

  const similarityPct = Number(((totalSim / Math.max(1, count)) * 100).toFixed(2));
  const compStd = Math.sqrt(Math.max(0, compLumSq / count - (compLumSum / count) ** 2));
  const buildStd = Math.sqrt(Math.max(0, buildLumSq / count - (buildLumSum / count) ** 2));

  let verdict = 'match';
  let hardVeto = false;
  if (compStd >= 18 && buildStd < 4.5 && similarityPct < 88) {
    verdict = 'missing';
    hardVeto = true;
  } else if (compStd < 4.5 && buildStd >= 18 && similarityPct < 88) {
    verdict = 'invented-ink';
    hardVeto = true;
  } else if (similarityPct < 55) {
    verdict = 'contradicted';
    hardVeto = true;
  } else if (similarityPct < 78) {
    verdict = 'drift';
  }

  return {
    id: reg.id,
    kind: reg.kind,
    similarityPct,
    compDetailStd: Number(compStd.toFixed(1)),
    buildDetailStd: Number(buildStd.toFixed(1)),
    verdict,
    hardVeto,
  };
}

function writeHeatmap(comp, build, outPath) {
  const w = comp.width;
  const h = comp.height;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x += 1) {
      const u = (x + 0.5) / w;
      const cp = sampleRgba(comp, u, v);
      const bp = sampleRgba(build, u, v);
      const diff = (Math.abs(cp[0] - bp[0]) + Math.abs(cp[1] - bp[1]) + Math.abs(cp[2] - bp[2])) / 3;
      const o = (y * w + x) * 4;
      if (diff > 24) {
        out[o] = 235;
        out[o + 1] = Math.max(0, Math.round(90 - diff * 0.35));
        out[o + 2] = 140;
        out[o + 3] = 255;
      } else {
        const g = Math.round(lum(bp[0], bp[1], bp[2]) * 0.45);
        out[o] = g;
        out[o + 1] = g;
        out[o + 2] = g;
        out[o + 3] = 255;
      }
    }
  }
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, encodePng(w, h, out));
}

function main() {
  let options;
  try {
    options = parse(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
  if (options.help) {
    console.log(help());
    process.exit(0);
  }
  if (!options.comp || !options.build) {
    console.error('Error: both --comp <comp.png> and --build <build.png> are required. Run with --help for usage.');
    process.exit(1);
  }
  if (!fs.existsSync(options.comp)) {
    console.error(`Error: comp image not found: ${options.comp}`);
    process.exit(1);
  }
  if (!fs.existsSync(options.build)) {
    console.error(`Error: build image not found: ${options.build}`);
    process.exit(1);
  }

  let comp;
  let build;
  let regions;
  try {
    comp = decodePng(options.comp);
    build = decodePng(options.build);
    regions = resolveRegions(options, comp.width, comp.height);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  const results = regions.map((r) => evaluateRegion(comp, build, r));
  const overallSimilarityPct = Number(
    (results.reduce((sum, r) => sum + r.similarityPct, 0) / Math.max(1, results.length)).toFixed(2)
  );
  const vetoes = results.filter((r) => r.hardVeto);
  const pass = overallSimilarityPct >= options.threshold && vetoes.length === 0;

  if (options.outDiff) {
    writeHeatmap(comp, build, options.outDiff);
  }

  const report = {
    evidence: 'rendered',
    comp: { path: options.comp, width: comp.width, height: comp.height },
    build: { path: options.build, width: build.width, height: build.height },
    thresholdPct: options.threshold,
    overallSimilarityPct,
    hardVetoCount: vetoes.length,
    pass,
    dispositionHint: pass ? 'ship' : vetoes.length >= Math.ceil(results.length / 2) ? 'rebuild' : 'fix',
    diffHeatmap: options.outDiff || null,
    regions: results,
  };

  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `comp-diff [rendered]: overall=${overallSimilarityPct}% (threshold=${options.threshold}%), ` +
      `vetoes=${vetoes.length}, verdict=${pass ? 'PASS' : 'FAIL'} (suggested disposition: ${report.dispositionHint})`
    );
    for (const r of results) {
      if (r.verdict !== 'match') {
        console.log(`  [${r.verdict.toUpperCase()}] ${r.id} (${r.kind}): ${r.similarityPct}% (compStd=${r.compDetailStd}, buildStd=${r.buildDetailStd})`);
      }
    }
  }

  if (!pass) process.exit(1);
}

main();
