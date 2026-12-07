#!/usr/bin/env node
/**
 * Pixelcraft Layout Shift (CLS) Recorder & Comparator (zero-dependency, Node >= 18).
 *
 * Loads routes with cache disabled under throttled network conditions (Slow 4G / 3G)
 * across mobile and desktop viewports, observes LayoutShift entries via
 * PerformanceObserver, optionally flashes red outlines around shifting elements in
 * recorded video, and compares before/after CLS reports.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

function help() {
  return `Usage:
  node check-cls.mjs <url-file-or-dir> [options]
  node check-cls.mjs --compare <before.json> <after.json> [--json]

Measures Cumulative Layout Shift (CLS) on mobile and desktop viewports under
throttled network (cache disabled), identifies exact shifting DOM selectors,
and compares before/after reports. Playwright is optional (exits 2 if absent).

Options:
  --routes LIST          Comma-separated route paths (default: /)
  --widths LIST          Viewport WxH list (default: 390x844,1440x900)
  --network PRESET       slow4g | 3g | none (default: slow4g)
  --settle-ms N          Extra observation window after load in ms (default: 2500)
  --click SELECTOR       Optional CSS selector(s) to click after load to capture
                         post-interaction layout shifts (repeatable)
  --threshold N          Max acceptable CLS score (default: 0.10)
  --out DIR              Output directory for cls-report.json & videos (default: visual-qa-cls)
  --record-video         Record WebM video with red outlines flashing on shifted elements
  --fail-on-cls          Exit 1 if any route/viewport exceeds --threshold
  --compare A B          Compare two cls-report.json files (no browser needed; exits 1 on regression)
  --project DIR          Dependency resolution root for Playwright (default: cwd)
  --root DIR             Static server root for local targets
  --executable-path FILE Explicit Chrome/Chromium binary
  --timeout MS           Navigation timeout in ms (default: 30000)
  --json                 Print machine-readable JSON output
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
    routes: ['/'],
    widths: '390x844,1440x900',
    network: 'slow4g',
    settleMs: 2500,
    clicks: [],
    threshold: 0.1,
    out: 'visual-qa-cls',
    recordVideo: false,
    failOnCls: false,
    compare: null,
    project: process.cwd(),
    root: null,
    executablePath: null,
    timeout: 30000,
    json: false,
    help: false,
  };
  const positional = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--help' || a === '-h') options.help = true;
    else if (a === '--record-video') options.recordVideo = true;
    else if (a === '--fail-on-cls') options.failOnCls = true;
    else if (a === '--json') options.json = true;
    else if (a === '--compare') {
      const aPath = optionValue(args, i, '--compare');
      const bPath = args[i + 2];
      if (!bPath || bPath.startsWith('-')) throw new Error('--compare requires two JSON file paths');
      options.compare = [aPath, bPath];
      i += 2;
    }
    else if (a === '--routes') { options.routes = optionValue(args, i, '--routes').split(',').map((s) => s.trim()).filter(Boolean); i += 1; }
    else if (a.startsWith('--routes=')) options.routes = inlineValue(a, '--routes=', '--routes').split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--widths') { options.widths = optionValue(args, i, '--widths'); i += 1; }
    else if (a.startsWith('--widths=')) options.widths = inlineValue(a, '--widths=', '--widths');
    else if (a === '--network') { options.network = optionValue(args, i, '--network'); i += 1; }
    else if (a.startsWith('--network=')) options.network = inlineValue(a, '--network=', '--network');
    else if (a === '--settle-ms') { options.settleMs = Number(optionValue(args, i, '--settle-ms')); i += 1; }
    else if (a.startsWith('--settle-ms=')) options.settleMs = Number(inlineValue(a, '--settle-ms=', '--settle-ms'));
    else if (a === '--click') { options.clicks.push(optionValue(args, i, '--click')); i += 1; }
    else if (a.startsWith('--click=')) options.clicks.push(inlineValue(a, '--click=', '--click'));
    else if (a === '--threshold') { options.threshold = Number(optionValue(args, i, '--threshold')); i += 1; }
    else if (a.startsWith('--threshold=')) options.threshold = Number(inlineValue(a, '--threshold=', '--threshold'));
    else if (a === '--out') { options.out = optionValue(args, i, '--out'); i += 1; }
    else if (a.startsWith('--out=')) options.out = inlineValue(a, '--out=', '--out');
    else if (a === '--project') { options.project = optionValue(args, i, '--project'); i += 1; }
    else if (a.startsWith('--project=')) options.project = inlineValue(a, '--project=', '--project');
    else if (a === '--root') { options.root = optionValue(args, i, '--root'); i += 1; }
    else if (a.startsWith('--root=')) options.root = inlineValue(a, '--root=', '--root');
    else if (a === '--executable-path') { options.executablePath = optionValue(args, i, '--executable-path'); i += 1; }
    else if (a.startsWith('--executable-path=')) options.executablePath = inlineValue(a, '--executable-path=', '--executable-path');
    else if (a === '--timeout') { options.timeout = Number(optionValue(args, i, '--timeout')); i += 1; }
    else if (a.startsWith('--timeout=')) options.timeout = Number(inlineValue(a, '--timeout=', '--timeout'));
    else if (a.startsWith('-')) throw new Error(`Unknown option: ${a}`);
    else positional.push(a);
  }
  if (!options.help) {
    if (!['slow4g', '3g', 'none'].includes(options.network)) {
      throw new Error("--network must be 'slow4g', '3g', or 'none'");
    }
    if (!Number.isFinite(options.settleMs) || options.settleMs < 0) {
      throw new Error('--settle-ms must be a non-negative number');
    }
    if (!Number.isFinite(options.threshold) || options.threshold < 0) {
      throw new Error('--threshold must be a non-negative number');
    }
    if (!Number.isFinite(options.timeout) || options.timeout <= 0) {
      throw new Error('--timeout must be a positive number');
    }
  }
  return { options, target: positional[0] ?? null };
}

function parseWidths(str) {
  return str.split(',').map((part) => {
    const m = /^(\d{3,5})x(\d{3,5})$/.exec(part.trim());
    if (!m) throw new Error(`Invalid width '${part}'; expected WIDTHxHEIGHT`);
    return { width: Number(m[1]), height: Number(m[2]), key: `${m[1]}x${m[2]}` };
  });
}

function runCompare(beforePath, afterPath, asJson) {
  if (!fs.existsSync(beforePath)) throw new Error(`Before report not found: ${beforePath}`);
  if (!fs.existsSync(afterPath)) throw new Error(`After report not found: ${afterPath}`);
  const before = JSON.parse(fs.readFileSync(beforePath, 'utf8'));
  const after = JSON.parse(fs.readFileSync(afterPath, 'utf8'));
  const beforeMap = new Map((before.runs || []).map((r) => [`${r.route}@${r.viewport}`, r.cls]));
  const deltas = [];
  let regressed = false;

  for (const r of (after.runs || [])) {
    const id = `${r.route}@${r.viewport}`;
    const prev = beforeMap.has(id) ? beforeMap.get(id) : null;
    const delta = prev === null ? null : Number((r.cls - prev).toFixed(4));
    let status = 'new';
    if (delta !== null) {
      if (delta > 0.005) { status = 'regressed'; regressed = true; }
      else if (delta < -0.005) status = 'improved';
      else status = 'unchanged';
    }
    deltas.push({ id, beforeCls: prev, afterCls: r.cls, delta, status });
  }

  const out = { evidence: 'rendered', regressed, comparisons: deltas };
  if (asJson) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(`CLS Compare: ${deltas.length} route/viewport pair(s) — ${regressed ? 'REGRESSED' : 'CLEAN'}`);
    for (const d of deltas) {
      console.log(`  [${d.status.toUpperCase()}] ${d.id}: ${d.beforeCls ?? 'n/a'} -> ${d.afterCls} (${d.delta === null ? 'new' : (d.delta >= 0 ? `+${d.delta}` : d.delta)})`);
    }
  }
  if (regressed) process.exit(1);
}

const NETWORK_PRESETS = {
  slow4g: { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8, uploadThroughput: (750 * 1024 * 0.9) / 8 },
  '3g': { offline: false, latency: 2000, downloadThroughput: (500 * 1024 * 0.8) / 8, uploadThroughput: (500 * 1024 * 0.8) / 8 },
};

function loadPlaywright(projectDir) {
  const req = createRequire(path.resolve(projectDir, 'package.json'));
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      const mod = req(pkg);
      if (mod?.chromium) return { chromium: mod.chromium, pkg };
    } catch {
      // try next
    }
  }
  return null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function startLocalServer(targetPath, rootOverride) {
  const abs = path.resolve(targetPath);
  const stat = fs.statSync(abs);
  const rootDir = rootOverride ? path.resolve(rootOverride) : (stat.isDirectory() ? abs : path.dirname(abs));
  const entryRel = stat.isDirectory() ? 'index.html' : path.relative(rootDir, abs).split(path.sep).join('/');
  const server = http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0];
    let decoded;
    try { decoded = decodeURIComponent(rawPath); } catch { res.writeHead(400); res.end('Bad Request'); return; }
    const rel = decoded === '/' ? `/${entryRel}` : decoded;
    const segments = rel.split('/').filter(Boolean);
    if (segments.some((s) => s === '..' || s.startsWith('.'))) { res.writeHead(403); res.end('Forbidden'); return; }
    let resolved = path.resolve(rootDir, ...segments);
    if (!resolved.startsWith(rootDir)) { res.writeHead(403); res.end('Forbidden'); return; }
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) resolved = path.join(resolved, 'index.html');
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) { res.writeHead(404); res.end('Not Found'); return; }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(resolved).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function main() {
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
  if (options.compare) {
    try {
      runCompare(options.compare[0], options.compare[1], options.json);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
    return;
  }
  if (!target) {
    console.error('Error: missing <url-file-or-dir>. Run with --help for usage.');
    process.exit(1);
  }
  let widths;
  try {
    widths = parseWidths(options.widths);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  const pw = loadPlaywright(options.project);
  if (!pw) {
    console.error(
      'Playwright is not installed in the target project. CLS measurement is not-checked.\n' +
      'Install it when browser verification is desired:\n  npm install --save-dev playwright-core'
    );
    process.exit(2);
  }

  let localServer = null;
  let baseUrl = target.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(target)) {
    if (!fs.existsSync(target)) {
      console.error(`Error: local target not found: ${target}`);
      process.exit(1);
    }
    localServer = await startLocalServer(target, options.root);
    baseUrl = localServer.baseUrl;
  }

  fs.mkdirSync(options.out, { recursive: true });
  const browser = await pw.chromium.launch({
    headless: true,
    ...(options.executablePath ? { executablePath: options.executablePath } : {}),
  });

  const runs = [];
  try {
    for (const vp of widths) {
      for (const route of options.routes) {
        const ctxOpts = { viewport: { width: vp.width, height: vp.height } };
        if (options.recordVideo) {
          ctxOpts.recordVideo = { dir: path.join(options.out, 'videos'), size: { width: vp.width, height: vp.height } };
        }
        const context = await browser.newContext(ctxOpts);
        const page = await context.newPage();

        // Inject LayoutShift PerformanceObserver before any page script runs.
        await page.addInitScript((outline) => {
          window.__pcShifts = [];
          window.__pcPhase = 'load';
          const describe = (node) => {
            if (!node) return '(removed)';
            let el = node.nodeType === 1 ? node : node.parentElement;
            if (!el) return node.nodeName;
            const parts = [];
            for (let k = 0; el && k < 3; k += 1, el = el.parentElement) {
              let s = el.tagName.toLowerCase();
              if (el.id) s += `#${el.id}`;
              const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
              if (cls.length) s += `.${cls.join('.')}`;
              parts.unshift(s);
              if (el === document.body) break;
            }
            return parts.join(' > ');
          };
          const flash = (r) => {
            if (!outline || !r || !document.documentElement) return;
            const box = document.createElement('div');
            box.style.cssText =
              `position:fixed;left:${Math.round(r.x)}px;top:${Math.round(r.y)}px;width:${Math.round(r.width)}px;height:${Math.round(r.height)}px;` +
              'outline:3px solid #ff2d2d;background:rgba(255,45,45,.15);pointer-events:none;z-index:2147483647;transition:opacity .4s .5s';
            document.documentElement.appendChild(box);
            requestAnimationFrame(() => requestAnimationFrame(() => { box.style.opacity = '0'; }));
            setTimeout(() => box.remove(), 1200);
          };
          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (entry.hadRecentInput) continue;
                const sources = (entry.sources || []).map((src) => {
                  const curr = src.currentRect ? { x: Math.round(src.currentRect.x), y: Math.round(src.currentRect.y), w: Math.round(src.currentRect.width), h: Math.round(src.currentRect.height) } : null;
                  const prev = src.previousRect ? { x: Math.round(src.previousRect.x), y: Math.round(src.previousRect.y), w: Math.round(src.previousRect.width), h: Math.round(src.previousRect.height) } : null;
                  flash(curr);
                  return { element: describe(src.node), from: prev, to: curr };
                });
                window.__pcShifts.push({
                  tMs: Math.round(entry.startTime),
                  phase: window.__pcPhase,
                  value: Number(entry.value.toFixed(4)),
                  sources,
                });
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch {
            // Browser lacks layout-shift observer
          }
        }, options.recordVideo);

        // Disable cache and apply CDP network throttling
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        if (options.network !== 'none' && NETWORK_PRESETS[options.network]) {
          await cdp.send('Network.emulateNetworkConditions', NETWORK_PRESETS[options.network]);
        }

        const url = route.startsWith('http') ? route : `${baseUrl}${route.startsWith('/') ? route : `/${route}`}`;
        await page.goto(url, { waitUntil: 'load', timeout: options.timeout });
        if (options.settleMs > 0) await page.waitForTimeout(options.settleMs);

        // Optional post-interaction phase: click each requested selector and watch for delayed shifts (>500ms after input)
        for (const sel of options.clicks) {
          await page.evaluate((s) => { window.__pcPhase = `interaction:${s}`; }, sel);
          const loc = page.locator(sel).first();
          if (await loc.count() > 0) {
            await loc.click({ timeout: Math.min(options.timeout, 5000) }).catch(() => {});
            await page.waitForTimeout(900);
          }
        }

        const shifts = await page.evaluate(() => window.__pcShifts || []);
        const cls = Number(shifts.reduce((sum, s) => sum + s.value, 0).toFixed(4));
        runs.push({
          route,
          viewport: vp.key,
          network: options.network,
          cls,
          pass: cls <= options.threshold,
          shiftCount: shifts.length,
          shifts,
        });
        await context.close();
      }
    }
  } finally {
    await browser.close();
    if (localServer) localServer.server.close();
  }

  const failedRuns = runs.filter((r) => !r.pass);
  const report = {
    evidence: 'rendered',
    network: options.network,
    threshold: options.threshold,
    pass: failedRuns.length === 0,
    runs,
  };
  const outFile = path.join(options.out, 'cls-report.json');
  fs.writeFileSync(outFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`check-cls [rendered]: ${runs.length} run(s) (${options.network}) -> ${outFile}`);
    for (const r of runs) {
      console.log(`  [${r.pass ? 'PASS' : 'FAIL'}] ${r.route} @ ${r.viewport}: CLS=${r.cls} (${r.shiftCount} shift event(s))`);
    }
  }
  if (options.failOnCls && failedRuns.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
