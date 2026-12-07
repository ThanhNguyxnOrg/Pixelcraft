#!/usr/bin/env node
/**
 * Pixelcraft scroll-motion verification harness (zero-dependency, Node >= 18).
 *
 * Framework-agnostic per-act scroll sampler and defect detector:
 * works with vanilla HTML, React/Next, Vue, Svelte, Astro, GSAP ScrollTrigger,
 * Motion, Lenis, CSS Scroll-Driven Animations, or custom fixed-stage worlds.
 *
 * Detects:
 *  - dead-scroll: consecutive positions inside an act with no visible state or pixel change
 *  - frozen-clip: scrubbed <video> whose currentTime never advances across an act
 *  - cue-never-peaks: headings/cues that remain translucent and never reach opacity ~1
 *  - composited-contrast: WCAG 2.2 & APCA Lc measured against the actual composited
 *    background frame (video + sibling scrims + gradients) underneath visible copy
 *
 * Also stitches a labeled contact sheet (sheet.png) for human/multimodal inspection.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

function help() {
  return `Usage: node shoot-scroll.mjs <url-file-or-directory> [options]

Framework-agnostic scroll-motion QA harness. Captures per-act scroll frames,
stitches a labeled contact sheet (sheet.png), and audits dead scroll, frozen
scrub clips, cues that never peak, and composited-frame WCAG 2.2 + APCA contrast.

Playwright (playwright or playwright-core) is optional and resolved from
--project (default: current directory). Exits 2 when Playwright is absent.

Options:
  --out DIR              Output directory for frames, sheet.png, and scroll-report.json
                         (default: visual-qa-scroll)
  --per-act N            Scroll sample positions per act/section (default: 6, range: 2..20)
  --act-selector CSS     Custom selector for acts/chapters (default: auto-detect
                         [data-act], [data-sc-act], [data-section], main > section, section[id])
  --width PX             Viewport width in CSS px (default: 1440)
  --height PX            Viewport height in CSS px (default: 900)
  --reduced-motion       Emulate prefers-reduced-motion: reduce
  --project DIR          Dependency resolution root for Playwright (default: cwd)
  --root DIR             Static server root for local targets (default: target dir)
  --executable-path FILE Explicit Chrome/Chromium executable (overrides auto-detect)
  --timeout MS           Navigation timeout in ms (default: 30000)
  --wait-ms MS           Post-scroll settle budget in ms (default: 450)
  --fail-on-defect       Exit 1 if any scroll-motion defect is detected
  --help                 Show this help`;
}

function optionValue(args, index, name) {
  const value = args[index + 1];
  if (value === undefined || value === '') throw new Error(`${name} requires a value`);
  return value;
}

function inlineValue(arg, prefix, name) {
  const value = arg.slice(prefix.length);
  if (value === '') throw new Error(`${name} requires a value`);
  return value;
}

function parse(args) {
  const options = {
    out: 'visual-qa-scroll',
    perAct: 6,
    actSelector: null,
    width: 1440,
    height: 900,
    reducedMotion: false,
    project: process.cwd(),
    root: null,
    executablePath: null,
    timeout: 30000,
    waitMs: 450,
    failOnDefect: false,
    help: false,
  };
  const positional = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--reduced-motion') options.reducedMotion = true;
    else if (arg === '--fail-on-defect') options.failOnDefect = true;
    else if (arg === '--out') { options.out = optionValue(args, i, '--out'); i += 1; }
    else if (arg.startsWith('--out=')) options.out = inlineValue(arg, '--out=', '--out');
    else if (arg === '--per-act') { options.perAct = Number(optionValue(args, i, '--per-act')); i += 1; }
    else if (arg.startsWith('--per-act=')) options.perAct = Number(inlineValue(arg, '--per-act=', '--per-act'));
    else if (arg === '--act-selector') { options.actSelector = optionValue(args, i, '--act-selector'); i += 1; }
    else if (arg.startsWith('--act-selector=')) options.actSelector = inlineValue(arg, '--act-selector=', '--act-selector');
    else if (arg === '--width') { options.width = Number(optionValue(args, i, '--width')); i += 1; }
    else if (arg.startsWith('--width=')) options.width = Number(inlineValue(arg, '--width=', '--width'));
    else if (arg === '--height') { options.height = Number(optionValue(args, i, '--height')); i += 1; }
    else if (arg.startsWith('--height=')) options.height = Number(inlineValue(arg, '--height=', '--height'));
    else if (arg === '--project') { options.project = optionValue(args, i, '--project'); i += 1; }
    else if (arg.startsWith('--project=')) options.project = inlineValue(arg, '--project=', '--project');
    else if (arg === '--root') { options.root = optionValue(args, i, '--root'); i += 1; }
    else if (arg.startsWith('--root=')) options.root = inlineValue(arg, '--root=', '--root');
    else if (arg === '--executable-path') { options.executablePath = optionValue(args, i, '--executable-path'); i += 1; }
    else if (arg.startsWith('--executable-path=')) options.executablePath = inlineValue(arg, '--executable-path=', '--executable-path');
    else if (arg === '--timeout') { options.timeout = Number(optionValue(args, i, '--timeout')); i += 1; }
    else if (arg.startsWith('--timeout=')) options.timeout = Number(inlineValue(arg, '--timeout=', '--timeout'));
    else if (arg === '--wait-ms') { options.waitMs = Number(optionValue(args, i, '--wait-ms')); i += 1; }
    else if (arg.startsWith('--wait-ms=')) options.waitMs = Number(inlineValue(arg, '--wait-ms=', '--wait-ms'));
    else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
    else positional.push(arg);
  }
  if (!options.help) {
    if (!Number.isInteger(options.perAct) || options.perAct < 2 || options.perAct > 20) {
      throw new Error('--per-act must be an integer between 2 and 20');
    }
    if (!Number.isInteger(options.width) || options.width < 240) {
      throw new Error('--width must be an integer >= 240');
    }
    if (!Number.isInteger(options.height) || options.height < 240) {
      throw new Error('--height must be an integer >= 240');
    }
    if (!Number.isFinite(options.timeout) || options.timeout <= 0) {
      throw new Error('--timeout must be a positive number');
    }
    if (!Number.isFinite(options.waitMs) || options.waitMs < 0) {
      throw new Error('--wait-ms must be a non-negative number');
    }
  }
  return { options, target: positional[0] ?? null };
}

function findInstalledChrome(explicit) {
  if (explicit) {
    if (!fs.existsSync(explicit)) throw new Error(`--executable-path not found: ${explicit}`);
    return { path: explicit, isInstalled: true };
  }
  const candidates = [
    process.env.PIXELCRAFT_CHROME,
    // Linux
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/microsoft-edge',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    // macOS
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    // Windows
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  ].filter(Boolean);

  for (const cand of candidates) {
    if (fs.existsSync(cand)) return { path: cand, isInstalled: true };
  }
  return { path: null, isInstalled: false };
}

function loadPlaywright(projectDir) {
  const anchor = path.resolve(projectDir, 'package.json');
  const req = createRequire(anchor);
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      const mod = req(pkg);
      if (mod?.chromium) return { chromium: mod.chromium, pkg };
    } catch {
      // Try next package name
    }
  }
  return null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function startLocalServer(targetPath, rootOverride) {
  const absTarget = path.resolve(targetPath);
  const stat = fs.statSync(absTarget);
  const rootDir = rootOverride ? path.resolve(rootOverride) : (stat.isDirectory() ? absTarget : path.dirname(absTarget));
  const entryRel = stat.isDirectory() ? 'index.html' : path.relative(rootDir, absTarget).split(path.sep).join('/');

  const server = http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0];
    let decoded;
    try {
      decoded = decodeURIComponent(rawPath);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }
    const rel = decoded === '/' ? `/${entryRel}` : decoded;
    const segments = rel.split('/').filter(Boolean);
    if (segments.some((s) => s === '..' || s.startsWith('.'))) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    const filePath = path.resolve(rootDir, ...segments);
    if (!filePath.startsWith(rootDir)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let resolved = filePath;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
      resolved = path.join(resolved, 'index.html');
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const total = fs.statSync(resolved).size;
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (m) {
        const start = m[1] ? Number(m[1]) : 0;
        const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
        res.writeHead(206, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
        });
        fs.createReadStream(resolved, { start, end }).pipe(res);
        return;
      }
    }
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
      'Content-Length': total,
    });
    fs.createReadStream(resolved).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/${entryRel}` });
    });
  });
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
}

async function run() {
  let parsed;
  try {
    parsed = parse(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
  const { options, target } = parsed;
  if (options.help) {
    console.log(help());
    process.exit(0);
  }
  if (!target) {
    console.error('Error: missing <url-file-or-directory>. Run with --help for usage.');
    process.exit(1);
  }

  const pw = loadPlaywright(options.project);
  if (!pw) {
    console.error(
      'Playwright is not installed in the target project. Scroll capture is not-checked.\n' +
      'Install it when browser verification is desired:\n  npm install --save-dev playwright-core'
    );
    process.exit(2);
  }

  let localServer = null;
  let targetUrl = target;
  if (!/^https?:\/\//i.test(target)) {
    if (!fs.existsSync(target)) {
      console.error(`Error: local target not found: ${target}`);
      process.exit(1);
    }
    localServer = await startLocalServer(target, options.root);
    targetUrl = localServer.url;
  }

  let chromeInfo;
  try {
    chromeInfo = findInstalledChrome(options.executablePath);
  } catch (err) {
    if (localServer) localServer.server.close();
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  fs.mkdirSync(options.out, { recursive: true });
  const framesDir = path.join(options.out, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });

  const launchOpts = { headless: true };
  if (chromeInfo.path) launchOpts.executablePath = chromeInfo.path;

  const browser = await pw.chromium.launch(launchOpts);
  try {
    const context = await browser.newContext({
      viewport: { width: options.width, height: options.height },
      deviceScaleFactor: 1,
      reducedMotion: options.reducedMotion ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();

    // Prevent native cursor lock/capture in headless automation environments.
    await page.addInitScript(() => {
      Element.prototype.requestPointerLock = () =>
        Promise.reject(new Error('Pointer lock disabled during visual QA'));
      Element.prototype.setPointerCapture = () => {};
      Element.prototype.releasePointerCapture = () => {};
      Document.prototype.exitPointerLock = () => {};
    });

    const consoleErrors = [];
    const failedRequests = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    page.on('requestfailed', (r) => failedRequests.push(`${r.failure()?.errorText || 'failed'} ${r.url()}`));

    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: options.timeout });
    await page.evaluate(() => document.fonts?.ready?.catch(() => {}));
    await page.waitForTimeout(Math.max(150, options.waitMs));

    // Discover acts/chapters in a framework-agnostic way.
    const actPlan = await page.evaluate(({ selector, perAct }) => {
      const vh = window.innerHeight;
      const docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      const maxScroll = Math.max(0, docHeight - vh);
      const defaultSel = '[data-act], [data-sc-act], [data-section], main > section, section[id]';
      const nodes = Array.from(document.querySelectorAll(selector || defaultSel))
        .filter((el) => el.getBoundingClientRect().height >= 80);

      if (nodes.length > 0) {
        return {
          docHeight,
          maxScroll,
          source: selector ? 'custom-selector' : 'auto-detected-sections',
          acts: nodes.map((el, idx) => {
            const rect = el.getBoundingClientRect();
            const top = Math.max(0, Math.round(rect.top + window.scrollY));
            const height = Math.round(rect.height);
            const label =
              el.getAttribute('data-act') ||
              el.getAttribute('data-sc-act') ||
              el.getAttribute('data-section') ||
              el.id ||
              `act-${idx + 1}`;
            const authoredSilence = el.hasAttribute('data-authored-silence');
            const spanEnd = Math.min(maxScroll, Math.max(top, top + height - vh));
            const positions = [];
            for (let s = 0; s < perAct; s += 1) {
              const t = perAct === 1 ? 0 : s / (perAct - 1);
              positions.push(Math.round(top + (spanEnd - top) * t));
            }
            return { index: idx, label, top, height, authoredSilence, positions };
          }),
        };
      }

      // Fallback: divide scroll height into bands.
      const bandCount = Math.max(1, Math.min(8, Math.ceil(docHeight / Math.max(vh, 1))));
      const acts = [];
      for (let b = 0; b < bandCount; b += 1) {
        const start = Math.round((maxScroll * b) / bandCount);
        const end = Math.round((maxScroll * (b + 1)) / bandCount);
        const positions = [];
        for (let s = 0; s < perAct; s += 1) {
          const t = perAct === 1 ? 0 : s / (perAct - 1);
          positions.push(Math.round(start + (end - start) * t));
        }
        acts.push({ index: b, label: `band-${b + 1}`, top: start, height: end - start + vh, authoredSilence: false, positions });
      }
      return { docHeight, maxScroll, source: 'viewport-bands-fallback', acts };
    }, { selector: options.actSelector, perAct: options.perAct });

    const findings = [];
    const cuePeakMap = new Map();
    const sheetFrames = [];
    const actReports = [];

    for (const act of actPlan.acts) {
      const samples = [];
      const videoTimesByIndex = new Map();
      let prevStateSig = null;
      let prevImgHash = null;
      let deadScrollRuns = 0;

      for (let s = 0; s < act.positions.length; s += 1) {
        const y = act.positions[s];
        await page.evaluate((scrollY) => window.scrollTo({ top: scrollY, behavior: 'instant' }), y);
        await page.evaluate(async (settleMs) => {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const vids = Array.from(document.querySelectorAll('video')).filter((v) => {
            const r = v.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
          });
          await Promise.all(vids.map((v) => new Promise((resolve) => {
            if (!v.seeking) return resolve();
            const timer = setTimeout(resolve, settleMs);
            v.addEventListener('seeked', () => { clearTimeout(timer); resolve(); }, { once: true });
          })));
        }, options.waitMs);
        if (options.waitMs > 0) await page.waitForTimeout(Math.min(options.waitMs, 250));

        const frameName = `a${String(act.index + 1).padStart(2, '0')}_s${String(s + 1).padStart(2, '0')}.png`;
        const framePath = path.join(framesDir, frameName);
        const frameBuf = await page.screenshot({ path: framePath });
        const imgHash = sha256(frameBuf);

        const state = await page.evaluate(() => {
          const vh = window.innerHeight;
          const vw = window.innerWidth;
          const videos = Array.from(document.querySelectorAll('video')).map((v, idx) => {
            const r = v.getBoundingClientRect();
            const visible = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && getComputedStyle(v).visibility !== 'hidden';
            return {
              index: idx,
              visible,
              currentTime: Number(v.currentTime.toFixed(3)),
              duration: Number.isFinite(v.duration) ? Number(v.duration.toFixed(3)) : null,
              readyState: v.readyState,
            };
          });
          const cues = Array.from(document.querySelectorAll('h1, h2, h3, [data-cue], [data-sc-cue]')).map((el, idx) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            const opacity = Number(parseFloat(cs.opacity).toFixed(3));
            const inView = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
            const key = el.id ? `#${el.id}` : `${el.tagName.toLowerCase()}[${idx}]:${(el.textContent || '').trim().slice(0, 28)}`;
            return {
              key,
              inView,
              opacity,
              color: cs.color,
              fontSize: parseFloat(cs.fontSize) || 16,
              fontWeight: parseInt(cs.fontWeight, 10) || 400,
              box: {
                x: Math.max(0, Math.round(r.left)),
                y: Math.max(0, Math.round(r.top)),
                w: Math.max(0, Math.round(Math.min(vw, r.right) - Math.max(0, r.left))),
                h: Math.max(0, Math.round(Math.min(vh, r.bottom) - Math.max(0, r.top))),
              },
              transform: cs.transform,
            };
          });
          const verifyStates = Array.from(document.querySelectorAll('[data-verify-state]'))
            .map((el) => el.getAttribute('data-verify-state'));
          return { scrollY: Math.round(window.scrollY), videos, cues, verifyStates };
        });

        // Track cue peak opacities
        for (const cue of state.cues) {
          if (!cue.inView) continue;
          const prev = cuePeakMap.get(cue.key) || { maxOpacity: 0, seenTranslucent: false, act: act.label };
          prev.maxOpacity = Math.max(prev.maxOpacity, cue.opacity);
          if (cue.opacity > 0.02 && cue.opacity < 0.98) prev.seenTranslucent = true;
          cuePeakMap.set(cue.key, prev);
        }

        // Track visible video times
        for (const v of state.videos) {
          if (!v.visible) continue;
          if (!videoTimesByIndex.has(v.index)) videoTimesByIndex.set(v.index, new Set());
          videoTimesByIndex.get(v.index).add(v.currentTime);
        }

        // Composited-frame contrast check on visible cues at this scroll position
        const visibleCues = state.cues.filter((c) => c.inView && c.opacity >= 0.5 && c.box.w >= 16 && c.box.h >= 12);
        let contrastIssues = [];
        if (visibleCues.length > 0) {
          await page.evaluate(() => {
            document.documentElement.setAttribute('data-pc-hide-text', '1');
            let style = document.getElementById('__pc_contrast_hide');
            if (!style) {
              style = document.createElement('style');
              style.id = '__pc_contrast_hide';
              style.textContent =
                'html[data-pc-hide-text="1"] h1, html[data-pc-hide-text="1"] h2, html[data-pc-hide-text="1"] h3, ' +
                'html[data-pc-hide-text="1"] [data-cue], html[data-pc-hide-text="1"] [data-sc-cue] { color: transparent !important; text-shadow: none !important; }';
              document.head.appendChild(style);
            }
          });
          const bgBuf = await page.screenshot();
          await page.evaluate(() => {
            document.documentElement.removeAttribute('data-pc-hide-text');
          });
          const bgB64 = bgBuf.toString('base64');
          contrastIssues = await page.evaluate(async ({ b64, cues }) => {
            const bin = atob(b64);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
            const blob = new Blob([arr], { type: 'image/png' });
            const bmp = await createImageBitmap(blob);
            const canvas = document.createElement('canvas');
            canvas.width = bmp.width;
            canvas.height = bmp.height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(bmp, 0, 0);

            const lin = (c) => {
              const s = c / 255;
              return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            };
            const relLum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
            const wcag = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
            const apcaY = (r, g, b) =>
              0.2126729 * ((r / 255) ** 2.4) + 0.7151522 * ((g / 255) ** 2.4) + 0.0721750 * ((b / 255) ** 2.4);
            const apcaLc = (fg, bg) => {
              let yt = apcaY(fg[0], fg[1], fg[2]);
              let yb = apcaY(bg[0], bg[1], bg[2]);
              yt = yt > 0.022 ? yt : yt + (0.022 - yt) ** 1.414;
              yb = yb > 0.022 ? yb : yb + (0.022 - yb) ** 1.414;
              if (Math.abs(yb - yt) < 0.0005) return 0;
              if (yb > yt) {
                const sapc = (yb ** 0.56 - yt ** 0.57) * 1.14;
                return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
              }
              const sapc = (yb ** 0.65 - yt ** 0.62) * 1.14;
              return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
            };
            const parseRgb = (css) => {
              const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css || '');
              return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [255, 255, 255];
            };

            const issues = [];
            for (const c of cues) {
              const fg = parseRgb(c.color);
              const fgLum = relLum(fg[0], fg[1], fg[2]);
              const stepX = Math.max(4, Math.floor(c.box.w / 8));
              const stepY = Math.max(4, Math.floor(c.box.h / 4));
              let minRatio = 21;
              let worstLc = 108;
              for (let py = c.box.y; py < c.box.y + c.box.h; py += stepY) {
                for (let px = c.box.x; px < c.box.x + c.box.w; px += stepX) {
                  const d = ctx.getImageData(px, py, 1, 1).data;
                  const ratio = wcag(fgLum, relLum(d[0], d[1], d[2]));
                  if (ratio < minRatio) {
                    minRatio = ratio;
                    worstLc = Math.abs(apcaLc(fg, [d[0], d[1], d[2]]));
                  }
                }
              }
              const isLarge = c.fontSize >= 24 || (c.fontSize >= 18.66 && c.fontWeight >= 700);
              const minRequired = isLarge ? 3.0 : 4.5;
              if (minRatio < minRequired) {
                issues.push({
                  element: c.key,
                  minWcag: Number(minRatio.toFixed(2)),
                  requiredWcag: minRequired,
                  apcaLc: Number(worstLc.toFixed(1)),
                });
              }
            }
            return issues;
          }, { b64: bgB64, cues: visibleCues });

          for (const ci of contrastIssues) {
            findings.push({
              type: 'composited-contrast',
              act: act.label,
              scrollY: y,
              frame: frameName,
              ...ci,
            });
          }
        }

        const stateSig = JSON.stringify({
          v: state.videos.filter((v) => v.visible).map((v) => v.currentTime),
          c: state.cues.filter((c) => c.inView).map((c) => [c.key, c.opacity, c.transform]),
          vs: state.verifyStates,
        });
        if (prevStateSig !== null && stateSig === prevStateSig && imgHash === prevImgHash && !act.authoredSilence) {
          deadScrollRuns += 1;
        }
        prevStateSig = stateSig;
        prevImgHash = imgHash;

        const progressPct = act.positions.length > 1 ? Math.round((s / (act.positions.length - 1)) * 100) : 0;
        const vidTime = state.videos.find((v) => v.visible)?.currentTime ?? null;
        samples.push({ step: s + 1, progressPct, scrollY: y, frame: frameName, imgHash, vidTime, contrastIssues });
        sheetFrames.push({
          label: `${act.label} · ${progressPct}% · y=${y}${vidTime !== null ? ` · t=${vidTime}s` : ''}`,
          b64: frameBuf.toString('base64'),
        });
      }

      if (deadScrollRuns >= Math.max(2, Math.floor(act.positions.length / 2))) {
        findings.push({
          type: 'dead-scroll',
          act: act.label,
          consecutiveUnchanged: deadScrollRuns,
          note: 'Consecutive scroll samples produced no visible state or pixel change (add data-authored-silence if intentional).',
        });
      }

      if (!options.reducedMotion && !act.authoredSilence) {
        for (const [vIdx, times] of videoTimesByIndex.entries()) {
          if (times.size <= 1 && act.positions.length >= 2) {
            findings.push({
              type: 'frozen-clip',
              act: act.label,
              videoIndex: vIdx,
              stuckAtTime: Array.from(times)[0] ?? 0,
              note: 'Visible <video> currentTime never advanced across this act.',
            });
          }
        }
      }

      actReports.push({
        label: act.label,
        top: act.top,
        height: act.height,
        authoredSilence: act.authoredSilence,
        samples,
      });
    }

    for (const [key, info] of cuePeakMap.entries()) {
      if (info.seenTranslucent && info.maxOpacity < 0.98) {
        findings.push({
          type: 'cue-never-peaks',
          act: info.act,
          element: key,
          maxOpacity: info.maxOpacity,
          note: 'Copy/cue element remained translucent across all sampled scroll positions and never reached opacity 1.',
        });
      }
    }

    // Stitch contact sheet (sheet.png) inside a blank page canvas (zero Node image deps).
    const sheetPath = path.join(options.out, 'sheet.png');
    if (sheetFrames.length > 0) {
      const sheetPage = await context.newPage();
      const sheetB64 = await sheetPage.evaluate(async ({ frames, cols }) => {
        const thumbW = 360;
        const thumbH = 225;
        const labelH = 24;
        const gap = 8;
        const rows = Math.ceil(frames.length / cols);
        const canvas = document.createElement('canvas');
        canvas.width = cols * thumbW + (cols + 1) * gap;
        canvas.height = rows * (thumbH + labelH) + (rows + 1) * gap;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0d1015';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';

        for (let i = 0; i < frames.length; i += 1) {
          const f = frames[i];
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = gap + col * (thumbW + gap);
          const y = gap + row * (thumbH + labelH + gap);
          const bin = atob(f.b64);
          const arr = new Uint8Array(bin.length);
          for (let j = 0; j < bin.length; j += 1) arr[j] = bin.charCodeAt(j);
          const bmp = await createImageBitmap(new Blob([arr], { type: 'image/png' }));
          ctx.drawImage(bmp, x, y, thumbW, thumbH);
          ctx.fillStyle = '#181e27';
          ctx.fillRect(x, y + thumbH, thumbW, labelH);
          ctx.fillStyle = '#e5ebf2';
          ctx.fillText(f.label.slice(0, 48), x + 8, y + thumbH + 16);
        }
        return canvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
      }, { frames: sheetFrames, cols: Math.min(options.perAct, 6) });
      fs.writeFileSync(sheetPath, Buffer.from(sheetB64, 'base64'));
      await sheetPage.close();
    }

    const report = {
      evidence: 'rendered',
      target: targetUrl,
      viewport: { width: options.width, height: options.height },
      reducedMotion: options.reducedMotion,
      playwrightPackage: pw.pkg,
      browserExecutable: chromeInfo.path || 'playwright-bundled-chromium',
      codecWarning: !chromeInfo.isInstalled
        ? 'Bundled Chromium may lack H.264 decode; pass --executable-path or set PIXELCRAFT_CHROME for scrubbed MP4 verification.'
        : null,
      actDiscovery: actPlan.source,
      docHeight: actPlan.docHeight,
      contactSheet: sheetFrames.length > 0 ? path.relative(options.out, sheetPath) : null,
      consoleErrors,
      failedRequests,
      summary: {
        actsSampled: actReports.length,
        framesCaptured: sheetFrames.length,
        findingsCount: findings.length,
        byType: findings.reduce((acc, f) => {
          acc[f.type] = (acc[f.type] || 0) + 1;
          return acc;
        }, {}),
      },
      findings,
      acts: actReports,
    };

    const reportPath = path.join(options.out, 'scroll-report.json');
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(
      `Captured ${sheetFrames.length} scroll frames across ${actReports.length} act(s) -> ${reportPath}` +
      (findings.length ? ` (${findings.length} finding(s))` : ' (0 findings)')
    );
    if (options.failOnDefect && findings.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    if (localServer) localServer.server.close();
  }
}

run().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
