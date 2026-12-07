#!/usr/bin/env node
/**
 * check-deck-diagram.mjs — Zero-dependency static auditor for:
 *   1. Fixed-stage HTML presentation decks (1920x1080 invariants, CSS traps, density)
 *   2. Inline SVG / HTML technical diagrams (viewBox, a11y, 9-node density, focal accent cap, font-size floor)
 *
 * Node >= 18, zero external dependencies.
 */

import fs from 'node:fs';
import path from 'node:path';

function printHelp() {
  console.log(`check-deck-diagram.mjs — Static auditor for HTML slide decks and SVG/HTML technical diagrams

Usage:
  node check-deck-diagram.mjs <file.html|file.svg> [options]

Options:
  --mode <auto|deck|diagram>  Audit mode (default: auto)
  --max-nodes <n>             Max semantic diagram nodes before warning (default: 9)
  --max-focal <n>             Max focal-accent nodes in a diagram (default: 2)
  --max-bullets <n>           Max <li> items per slide before warning (default: 8)
  --min-font-px <n>           Minimum readable SVG text size in px (default: 10)
  --render                    Run optional Playwright bounding-box text collision check on SVGs
  --fail-on <error|warn>      Exit non-zero on severity threshold (default: error)
  --json                      Output machine-readable JSON report
  --help, -h                  Show this help message

Exit codes:
  0  Passed (no findings at or above --fail-on threshold)
  1  Failed (findings at or above --fail-on threshold)
  2  Invalid arguments, unreadable file, or missing Playwright when --render is passed`);
}

function parseArgs(argv) {
  const opts = {
    file: null,
    mode: 'auto',
    maxNodes: 9,
    maxFocal: 2,
    maxBullets: 8,
    minFontPx: 10,
    render: false,
    failOn: 'error',
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--render') {
      opts.render = true;
    } else if (arg === '--mode' && argv[i + 1]) {
      opts.mode = argv[++i];
    } else if (arg === '--max-nodes' && argv[i + 1]) {
      opts.maxNodes = Number(argv[++i]);
    } else if (arg === '--max-focal' && argv[i + 1]) {
      opts.maxFocal = Number(argv[++i]);
    } else if (arg === '--max-bullets' && argv[i + 1]) {
      opts.maxBullets = Number(argv[++i]);
    } else if (arg === '--min-font-px' && argv[i + 1]) {
      opts.minFontPx = Number(argv[++i]);
    } else if (arg === '--fail-on' && argv[i + 1]) {
      opts.failOn = argv[++i];
    } else if (!arg.startsWith('-') && !opts.file) {
      opts.file = arg;
    } else {
      return { error: `Unknown or incomplete argument: ${arg}` };
    }
  }
  return opts;
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function extractBlocks(source, tagName) {
  const lower = source.toLowerCase();
  const openToken = `<${tagName}`;
  const closeToken = `</${tagName}>`;
  const blocks = [];
  let cursor = 0;

  while (cursor < lower.length) {
    const start = lower.indexOf(openToken, cursor);
    if (start === -1) break;
    const nextChar = lower[start + openToken.length];
    if (nextChar && !/[\s>/]/.test(nextChar)) {
      cursor = start + openToken.length;
      continue;
    }
    const openEnd = lower.indexOf('>', start);
    if (openEnd === -1) break;
    const close = lower.indexOf(closeToken, openEnd + 1);
    if (close === -1) break;
    blocks.push({
      start,
      line: lineNumberAt(source, start),
      openTag: source.slice(start, openEnd + 1),
      inner: source.slice(openEnd + 1, close),
      full: source.slice(start, close + closeToken.length),
    });
    cursor = close + closeToken.length;
  }
  return blocks;
}

function detectMode(filePath, content, requestedMode) {
  if (requestedMode === 'deck' || requestedMode === 'diagram') return requestedMode;
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.svg') return 'diagram';
  const hasSlideSignal =
    /class=["'][^"']*\bslide\b/i.test(content) ||
    /data-slide/i.test(content) ||
    /1920\s*px/i.test(content);
  const hasSvgSignal = /<svg[\s>]/i.test(content);
  if (hasSlideSignal && !hasSvgSignal) return 'deck';
  if (hasSvgSignal && !hasSlideSignal) return 'diagram';
  if (hasSlideSignal) return 'deck';
  return 'diagram';
}

function auditDeck(content, opts) {
  const findings = [];
  const styles = extractBlocks(content, 'style');
  const cssText = styles.map((s) => s.inner).join('\n');

  // 1. Negated CSS math function trap: -clamp(, -min(, -max(
  const negatedFnRe = /(^|[\s:(,])-(clamp|min|max)\s*\(/gi;
  let m;
  while ((m = negatedFnRe.exec(content)) !== null) {
    findings.push({
      severity: 'error',
      rule: 'deck-negated-css-fn',
      line: lineNumberAt(content, m.index),
      message: `Invalid negated CSS function "-${m[2]}(...)" is silently ignored by browsers; use "calc(-1 * ${m[2]}(...))".`,
    });
  }

  // 2. Slide switching via display: none (vulnerable to .slide-content { display: flex })
  if (/\.slide[^{]*\{[^}]*display\s*:\s*none/i.test(cssText)) {
    const idx = content.search(/\.slide[^{]*\{[^}]*display\s*:\s*none/i);
    findings.push({
      severity: 'warn',
      rule: 'deck-display-none-switch',
      line: idx >= 0 ? lineNumberAt(content, idx) : 1,
      message: 'Slide switching uses "display: none"; prefer "visibility: hidden; opacity: 0; pointer-events: none" so layout classes cannot override it.',
    });
  }

  // 3. Fixed 16:9 stage check (1920x1080 or explicit aspect-ratio: 16 / 9)
  const hasFixedStage =
    (/1920/.test(content) && /1080/.test(content)) ||
    /aspect-ratio\s*:\s*16\s*\/\s*9/i.test(cssText);
  if (!hasFixedStage) {
    findings.push({
      severity: 'warn',
      rule: 'deck-missing-16-9-stage',
      line: 1,
      message: 'No fixed 1920x1080 stage or 16/9 aspect-ratio invariant detected; slides should scale uniformly rather than reflowing.',
    });
  }

  // 4. prefers-reduced-motion support
  if (!/prefers-reduced-motion/i.test(content)) {
    findings.push({
      severity: 'warn',
      rule: 'deck-missing-reduced-motion',
      line: 1,
      message: 'Missing "@media (prefers-reduced-motion: reduce)" fallback for slide transitions.',
    });
  }

  // 5. Per-slide bullet density check
  const slideBlocks = extractBlocks(content, 'section').filter((b) =>
    /\bslide\b|data-slide/i.test(b.openTag)
  );
  for (let i = 0; i < slideBlocks.length; i += 1) {
    const slide = slideBlocks[i];
    const bullets = (slide.inner.match(/<li[\s>]/gi) || []).length;
    if (bullets > opts.maxBullets) {
      findings.push({
        severity: 'warn',
        rule: 'deck-slide-bullet-overload',
        line: slide.line,
        message: `Slide #${i + 1} has ${bullets} list items (budget <= ${opts.maxBullets}); split into continuation slides instead of shrinking type.`,
      });
    }
  }

  return {
    mode: 'deck',
    metrics: {
      slidesDetected: slideBlocks.length,
      styleBlocks: styles.length,
    },
    findings,
  };
}

function auditDiagram(content, opts) {
  const findings = [];
  const svgs = extractBlocks(content, 'svg');

  if (svgs.length === 0) {
    findings.push({
      severity: 'error',
      rule: 'diagram-no-svg',
      line: 1,
      message: 'No inline <svg> element found in diagram file.',
    });
    return { mode: 'diagram', metrics: { svgCount: 0 }, findings };
  }

  let totalNodes = 0;
  let totalFocal = 0;

  for (let i = 0; i < svgs.length; i += 1) {
    const svg = svgs[i];
    const label = `SVG #${i + 1}`;

    // 1. viewBox required for deterministic scaling
    if (!/\bviewBox\s*=/i.test(svg.openTag)) {
      findings.push({
        severity: 'error',
        rule: 'diagram-missing-viewbox',
        line: svg.line,
        message: `${label} is missing a "viewBox" attribute; diagrams must scale cleanly without clipping.`,
      });
    }

    // 2. Accessibility: <title> or aria-label / aria-labelledby
    const hasAccessibleName =
      /<title[\s>]/i.test(svg.inner) ||
      /\baria-label(ledby)?\s*=/i.test(svg.openTag);
    if (!hasAccessibleName) {
      findings.push({
        severity: 'error',
        rule: 'diagram-missing-a11y-name',
        line: svg.line,
        message: `${label} lacks an accessible name; add <title> or aria-label (with role="img").`,
      });
    }

    // 3. Semantic node density (data-node / class="node" / <g ... class="...node...">)
    const explicitNodes = (
      svg.inner.match(/(?:data-node\b|class=["'][^"']*\bnode\b)/gi) || []
    ).length;
    totalNodes += explicitNodes;
    if (explicitNodes > opts.maxNodes) {
      findings.push({
        severity: 'warn',
        rule: 'diagram-node-overload',
        line: svg.line,
        message: `${label} declares ${explicitNodes} semantic nodes (recommended <= ${opts.maxNodes}); consider splitting into two diagrams.`,
      });
    }

    // 4. Focal accent budget (data-focal / class="...focal...")
    const focalNodes = (
      svg.inner.match(/(?:data-focal\b|class=["'][^"']*\bfocal\b)/gi) || []
    ).length;
    totalFocal += focalNodes;
    if (focalNodes > opts.maxFocal) {
      findings.push({
        severity: 'warn',
        rule: 'diagram-focal-overuse',
        line: svg.line,
        message: `${label} highlights ${focalNodes} focal nodes (budget <= ${opts.maxFocal}); excessive accent erases editorial hierarchy.`,
      });
    }

    // 5. Tiny unreadable SVG font-size (< minFontPx)
    const fontSizeRe = /font-size\s*(?:=\s*["']|:\s*)(\d+(?:\.\d+)?)(?:px)?/gi;
    let fm;
    while ((fm = fontSizeRe.exec(svg.inner)) !== null) {
      const size = Number(fm[1]);
      if (Number.isFinite(size) && size > 0 && size < opts.minFontPx) {
        findings.push({
          severity: 'warn',
          rule: 'diagram-tiny-text',
          line: lineNumberAt(content, svg.start + fm.index),
          message: `${label} uses font-size ${size}px (< ${opts.minFontPx}px floor); enlarge container or split diagram instead of shrinking labels.`,
        });
      }
    }

    // 6. Static SVG visibility guard: trapped opacity="0" / opacity: 0 / visibility: hidden
    const hiddenRe = /(?:opacity\s*(?:=\s*["']0(?:\.0+)?["']|:\s*0(?:\.0+)?(?:\s*;|\s*"|\s*\}))|visibility\s*(?:=\s*["']hidden["']|:\s*hidden))/gi;
    let hm;
    while ((hm = hiddenRe.exec(svg.inner)) !== null) {
      findings.push({
        severity: 'error',
        rule: 'diagram-hidden-static-opacity',
        line: lineNumberAt(content, svg.start + hm.index),
        message: `${label} contains an element hidden in static DOM ("opacity: 0" or "visibility: hidden"); static diagrams must default to visible without requiring JS/animation.`,
      });
    }

    // 7. Duplicate (x, y) origin overlap risk for <rect> and <text>
    const seenCoords = new Map();
    const coordTagRe = /<(rect|text)\b([^>]*?)>/gi;
    let cm;
    while ((cm = coordTagRe.exec(svg.inner)) !== null) {
      const tag = cm[1].toLowerCase();
      const attrs = cm[2];
      const xm = /\bx\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i.exec(attrs);
      const ym = /\by\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i.exec(attrs);
      if (!xm || !ym) continue;
      const key = `${tag}:${xm[1]},${ym[1]}`;
      if (seenCoords.has(key)) {
        findings.push({
          severity: 'warn',
          rule: 'diagram-overlap-risk',
          line: lineNumberAt(content, svg.start + cm.index),
          message: `${label} has multiple <${tag}> elements at identical origin (${xm[1]}, ${ym[1]}); verify labels/boxes do not overlap.`,
        });
      } else {
        seenCoords.set(key, true);
      }
    }
  }

  return {
    mode: 'diagram',
    metrics: {
      svgCount: svgs.length,
      semanticNodes: totalNodes,
      focalNodes: totalFocal,
    },
    findings,
  };
}

async function auditRenderedSvgCollisions(filePath) {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    return {
      unavailable: true,
      error: 'Playwright is not installed; install playwright to use --render or omit --render for static-only checks.',
    };
  }
  const absPath = path.resolve(filePath);
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`file://${absPath}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const collisions = await page.evaluate(() => {
      const hits = [];
      const svgs = Array.from(document.querySelectorAll('svg'));
      svgs.forEach((svg, svgIdx) => {
        const texts = Array.from(svg.querySelectorAll('text'))
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { text: (el.textContent || '').trim().slice(0, 40), r };
          })
          .filter((item) => item.text && item.r.width > 1 && item.r.height > 1);
        for (let i = 0; i < texts.length; i += 1) {
          for (let j = i + 1; j < texts.length; j += 1) {
            const a = texts[i].r;
            const b = texts[j].r;
            const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ox >= 2 && oy >= 2) {
              hits.push({
                svgIndex: svgIdx + 1,
                a: texts[i].text,
                b: texts[j].text,
                overlapPx: `${Math.round(ox)}x${Math.round(oy)}`,
              });
            }
          }
        }
      });
      return hits;
    });
    return { unavailable: false, collisions };
  } finally {
    await browser.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.error) {
    console.error(`Error: ${opts.error}`);
    process.exit(2);
  }
  if (opts.help) {
    printHelp();
    process.exit(0);
  }
  if (!opts.file) {
    console.error('Error: missing input file. Run with --help for usage.');
    process.exit(2);
  }

  let content;
  try {
    content = fs.readFileSync(opts.file, 'utf8');
  } catch (err) {
    console.error(`Error reading ${opts.file}: ${err.message}`);
    process.exit(2);
  }

  const mode = detectMode(opts.file, content, opts.mode);
  const result = mode === 'deck' ? auditDeck(content, opts) : auditDiagram(content, opts);
  let evidence = 'static';

  if (opts.render && result.mode === 'diagram') {
    const rendered = await auditRenderedSvgCollisions(opts.file);
    if (rendered.unavailable) {
      console.error(`Error: ${rendered.error}`);
      process.exit(2);
    }
    evidence = 'rendered';
    result.metrics.renderedTextCollisions = rendered.collisions.length;
    for (const c of rendered.collisions) {
      result.findings.push({
        severity: 'error',
        rule: 'diagram-rendered-text-collision',
        line: 1,
        message: `SVG #${c.svgIndex} rendered text collision (${c.overlapPx}px) between "${c.a}" and "${c.b}".`,
      });
    }
  }

  const errors = result.findings.filter((f) => f.severity === 'error').length;
  const warnings = result.findings.filter((f) => f.severity === 'warn').length;
  const failed = opts.failOn === 'warn' ? errors + warnings > 0 : errors > 0;

  const report = {
    file: opts.file,
    evidence,
    mode: result.mode,
    status: failed ? 'FAIL' : 'PASS',
    errors,
    warnings,
    metrics: result.metrics,
    findings: result.findings,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `[check-deck-diagram] ${report.status} (${report.mode}, ${evidence}) — ${errors} error(s), ${warnings} warning(s) in ${opts.file}`
    );
    for (const f of report.findings) {
      console.log(`  [${f.severity.toUpperCase()}] L${f.line} ${f.rule}: ${f.message}`);
    }
  }

  process.exit(failed ? 1 : 0);
}

main();
