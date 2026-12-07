#!/usr/bin/env node
/**
 * Pixelcraft scrub-ready media encoder (zero-dependency, Node >= 18).
 *
 * Encodes video clips specifically for frame-accurate scroll scrubbing (dense GOP,
 * audio stripped, yuv420p, +faststart) or extracts WebP/AVIF image sequences for
 * canvas-driven scrubbers. Automatically rejects stripped ffmpeg builds (< 200 filters).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function help() {
  return `Usage:
  node encode-scrub.mjs --doctor [--json]
  node encode-scrub.mjs <input-video> <output-path-or-dir> [options]

Cross-platform scrub-media encoder. Produces dense-GOP MP4 clips (fast reverse
and random seek under the wheel) or numbered WebP/AVIF frame sequences for
canvas scrubbers. Rejects stripped ffmpeg builds (< 200 filters).

Options:
  --doctor               Check ffmpeg (>200 filters), ffprobe, and WebP/AVIF support
  --mode MODE            desktop | mobile | both (default: desktop)
                         desktop: 1080p, GOP 8, CRF 20
                         mobile:  720p,  GOP 4, CRF 24
  --crf N                Override CRF integer (e.g. 22-24 for grain-heavy footage)
  --sequence             Extract numbered frames instead of MP4 (output is a directory)
  --fps N                Frame rate for --sequence (default: 24)
  --format FMT           webp | avif | jpg for --sequence (default: webp)
  --quality N            Quality 1..100 for --sequence (default: 82)
  --ffmpeg FILE          Explicit full ffmpeg binary (overrides PIXELCRAFT_FFMPEG)
  --json                 Print machine-readable JSON summary
  --help                 Show this help`;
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
    doctor: false,
    mode: 'desktop',
    crf: null,
    sequence: false,
    fps: 24,
    format: 'webp',
    quality: 82,
    ffmpeg: null,
    json: false,
    help: false,
  };
  const positional = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--help' || a === '-h') options.help = true;
    else if (a === '--doctor') options.doctor = true;
    else if (a === '--sequence') options.sequence = true;
    else if (a === '--json') options.json = true;
    else if (a === '--mode') { options.mode = optionValue(args, i, '--mode'); i += 1; }
    else if (a.startsWith('--mode=')) options.mode = inlineValue(a, '--mode=', '--mode');
    else if (a === '--crf') { options.crf = Number(optionValue(args, i, '--crf')); i += 1; }
    else if (a.startsWith('--crf=')) options.crf = Number(inlineValue(a, '--crf=', '--crf'));
    else if (a === '--fps') { options.fps = Number(optionValue(args, i, '--fps')); i += 1; }
    else if (a.startsWith('--fps=')) options.fps = Number(inlineValue(a, '--fps=', '--fps'));
    else if (a === '--format') { options.format = optionValue(args, i, '--format').toLowerCase(); i += 1; }
    else if (a.startsWith('--format=')) options.format = inlineValue(a, '--format=', '--format').toLowerCase();
    else if (a === '--quality') { options.quality = Number(optionValue(args, i, '--quality')); i += 1; }
    else if (a.startsWith('--quality=')) options.quality = Number(inlineValue(a, '--quality=', '--quality'));
    else if (a === '--ffmpeg') { options.ffmpeg = optionValue(args, i, '--ffmpeg'); i += 1; }
    else if (a.startsWith('--ffmpeg=')) options.ffmpeg = inlineValue(a, '--ffmpeg=', '--ffmpeg');
    else if (a.startsWith('-')) throw new Error(`Unknown option: ${a}`);
    else positional.push(a);
  }
  if (!options.help) {
    if (!['desktop', 'mobile', 'both'].includes(options.mode)) {
      throw new Error("--mode must be 'desktop', 'mobile', or 'both'");
    }
    if (options.crf !== null && (!Number.isInteger(options.crf) || options.crf < 0 || options.crf > 51)) {
      throw new Error('--crf must be an integer between 0 and 51');
    }
    if (!Number.isFinite(options.fps) || options.fps <= 0 || options.fps > 120) {
      throw new Error('--fps must be a number between 1 and 120');
    }
    if (!['webp', 'avif', 'jpg'].includes(options.format)) {
      throw new Error("--format must be 'webp', 'avif', or 'jpg'");
    }
    if (!Number.isInteger(options.quality) || options.quality < 1 || options.quality > 100) {
      throw new Error('--quality must be an integer between 1 and 100');
    }
  }
  return { options, input: positional[0] ?? null, output: positional[1] ?? null };
}

function probeFfmpeg(bin) {
  const res = spawnSync(bin, ['-hide_banner', '-filters'], { encoding: 'utf8', timeout: 8000 });
  if (res.status !== 0 || !res.stdout) return null;
  const filterCount = res.stdout.split('\n').filter((l) => /^\s*[T.][S.][C.]\s+\S+/.test(l)).length;
  const enc = spawnSync(bin, ['-hide_banner', '-encoders'], { encoding: 'utf8', timeout: 8000 });
  const encoders = enc.stdout || '';
  return {
    bin,
    filterCount,
    isFullBuild: filterCount > 200,
    hasLibx264: /\blibx264\b/.test(encoders),
    hasWebp: /\blibwebp\b/.test(encoders),
    hasAvif: /\blibsvtav1\b|\blibaom-av1\b/.test(encoders),
  };
}

function findFullFfmpeg(explicit) {
  const pathCandidates = [];
  if (explicit) pathCandidates.push(explicit);
  if (process.env.PIXELCRAFT_FFMPEG) pathCandidates.push(process.env.PIXELCRAFT_FFMPEG);
  pathCandidates.push(
    'ffmpeg',
    '/usr/local/bin/ffmpeg',
    '/opt/homebrew/bin/ffmpeg',
    '/usr/bin/ffmpeg',
    '/snap/bin/ffmpeg',
  );
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    pathCandidates.push(path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'));
  }

  let strippedFallback = null;
  for (const cand of pathCandidates) {
    if (cand !== 'ffmpeg' && !fs.existsSync(cand)) continue;
    const info = probeFfmpeg(cand);
    if (!info) continue;
    if (info.isFullBuild) return info;
    if (!strippedFallback) strippedFallback = info;
  }
  return strippedFallback;
}

function findFfprobe(ffmpegBin) {
  if (ffmpegBin && ffmpegBin !== 'ffmpeg') {
    const sibling = path.join(path.dirname(ffmpegBin), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
    if (fs.existsSync(sibling)) return sibling;
  }
  const probe = spawnSync('ffprobe', ['-version'], { encoding: 'utf8', timeout: 5000 });
  return probe.status === 0 ? 'ffprobe' : null;
}

function probeDuration(ffprobeBin, filePath) {
  if (!ffprobeBin) return null;
  const r = spawnSync(
    ffprobeBin,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath],
    { encoding: 'utf8', timeout: 8000 },
  );
  const n = Number.parseFloat((r.stdout || '').trim());
  return Number.isFinite(n) ? Number(n.toFixed(3)) : null;
}

function encodeVariant(ffmpegBin, ffprobeBin, input, outPath, variant, crfOverride) {
  const isMobile = variant === 'mobile';
  const scale = isMobile ? 'scale=-2:720' : 'scale=-2:1080';
  const gop = isMobile ? 4 : 8;
  const crf = crfOverride ?? (isMobile ? 24 : 20);
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  const args = [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', input,
    '-an',
    '-vf', `${scale}:flags=lanczos,format=yuv420p`,
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow',
    '-crf', String(crf),
    '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0',
    '-movflags', '+faststart',
    outPath,
  ];
  const res = spawnSync(ffmpegBin, args, { encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed (${variant}): ${res.stderr || res.stdout || 'unknown error'}`);
  }
  const stat = fs.statSync(outPath);
  return {
    variant,
    output: outPath,
    sizeBytes: stat.size,
    durationSec: probeDuration(ffprobeBin, outPath),
    gop,
    crf,
    audioStripped: true,
    faststart: true,
  };
}

function encodeSequence(ffmpegBin, input, outDir, options) {
  const isMobile = options.mode === 'mobile';
  const scale = isMobile ? 'scale=-2:720' : 'scale=-2:1080';
  fs.mkdirSync(outDir, { recursive: true });
  const pattern = path.join(outDir, `%04d.${options.format}`);
  const codecArgs =
    options.format === 'webp'
      ? ['-c:v', 'libwebp', '-q:v', String(options.quality)]
      : options.format === 'avif'
        ? ['-c:v', 'libsvtav1', '-crf', String(Math.max(18, 63 - Math.round(options.quality * 0.45)))]
        : ['-q:v', String(Math.max(2, Math.round((100 - options.quality) / 3)))];

  const args = [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', input,
    '-an',
    '-vf', `fps=${options.fps},${scale}:flags=lanczos`,
    ...codecArgs,
    pattern,
  ];
  const res = spawnSync(ffmpegBin, args, { encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`ffmpeg sequence export failed: ${res.stderr || res.stdout || 'unknown error'}`);
  }
  const frames = fs.readdirSync(outDir).filter((f) => f.endsWith(`.${options.format}`)).sort();
  const manifest = {
    evidence: 'static',
    mode: options.mode,
    format: options.format,
    fps: options.fps,
    frameCount: frames.length,
    template: `{i}.${options.format}`,
    firstFrame: frames[0] ?? null,
    lastFrame: frames[frames.length - 1] ?? null,
  };
  fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

function main() {
  let parsed;
  try {
    parsed = parse(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
  const { options, input, output } = parsed;
  if (options.help) {
    console.log(help());
    process.exit(0);
  }

  const ff = findFullFfmpeg(options.ffmpeg);
  const ffprobe = findFfprobe(ff?.bin);

  if (options.doctor) {
    const diag = {
      node: process.version,
      platform: process.platform,
      ffmpeg: ff,
      ffprobe,
      ok: Boolean(ff?.isFullBuild && ff?.hasLibx264),
    };
    if (options.json) {
      console.log(JSON.stringify(diag, null, 2));
    } else {
      console.log(`Node:    ${diag.node} (${diag.platform})`);
      console.log(`ffmpeg:  ${ff ? `${ff.bin} (${ff.filterCount} filters, full=${ff.isFullBuild}, x264=${ff.hasLibx264}, webp=${ff.hasWebp})` : 'NOT FOUND'}`);
      console.log(`ffprobe: ${ffprobe || 'NOT FOUND'}`);
    }
    process.exit(diag.ok ? 0 : 1);
  }

  if (!input || !output) {
    console.error('Error: requires <input-video> and <output-path-or-dir>. Run with --help for usage.');
    process.exit(1);
  }
  if (!fs.existsSync(input)) {
    console.error(`Error: input video not found: ${input}`);
    process.exit(1);
  }
  if (!ff || !ff.isFullBuild) {
    console.error(
      ff
        ? `Error: found stripped ffmpeg (${ff.bin}, only ${ff.filterCount} filters). Install a full build or set PIXELCRAFT_FFMPEG.`
        : 'Error: no full ffmpeg binary found. Install ffmpeg or set PIXELCRAFT_FFMPEG.'
    );
    process.exit(1);
  }

  try {
    if (options.sequence) {
      const manifest = encodeSequence(ff.bin, input, output, options);
      if (options.json) console.log(JSON.stringify(manifest, null, 2));
      else console.log(`Extracted ${manifest.frameCount} ${manifest.format} frames @ ${manifest.fps}fps -> ${output}`);
      return;
    }

    const results = [];
    if (options.mode === 'both') {
      const ext = path.extname(output) || '.mp4';
      const base = output.slice(0, output.length - ext.length);
      results.push(encodeVariant(ff.bin, ffprobe, input, `${base}${ext}`, 'desktop', options.crf));
      results.push(encodeVariant(ff.bin, ffprobe, input, `${base}-mobile${ext}`, 'mobile', options.crf));
    } else {
      results.push(encodeVariant(ff.bin, ffprobe, input, output, options.mode, options.crf));
    }
    if (options.json) {
      console.log(JSON.stringify({ evidence: 'static', outputs: results }, null, 2));
    } else {
      for (const r of results) {
        console.log(`${r.output}  ${Math.round(r.sizeBytes / 1024)}KB  ${r.durationSec ?? '?'}s  gop=${r.gop}  crf=${r.crf}`);
      }
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();
