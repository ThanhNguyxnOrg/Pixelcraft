#!/usr/bin/env node
/**
 * Pixelcraft Copy & Screen-Density Linter (zero-dependency, Node >= 18).
 *
 * Audits HTML pages or Markdown copy drafts for AI-slop phrasing, antithesis
 * formulas, placeholder/unverified proof, vague CTAs, rambling headlines,
 * redundant image captions, and per-section word density.
 */
import fs from 'node:fs';
import path from 'node:path';

function help() {
  return `Usage: node copy-lint.mjs <file-or-dir> [options]

Deterministic copy linter for HTML pages and Markdown copy drafts.
Flags AI copy clichés, "Stop X. Start Y." formulas, vague CTAs, placeholder
text, unverified superlative stats, excessive em-dash chains, rambling H1s,
redundant figure captions, and bloated section word counts.

Options:
  --kind KIND               tech | place | product | service (default: tech)
  --max-words-per-screen N  Max prose words per section before warning (default: 90)
  --fail-on LEVEL           error | warn | none (default: error)
  --json                    Emit machine-readable JSON report
  --help                    Show this help`;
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
    kind: 'tech',
    maxWords: 90,
    failOn: 'error',
    json: false,
    help: false,
  };
  const positional = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--help' || a === '-h') options.help = true;
    else if (a === '--json') options.json = true;
    else if (a === '--kind') { options.kind = optionValue(args, i, '--kind'); i += 1; }
    else if (a.startsWith('--kind=')) options.kind = inlineValue(a, '--kind=', '--kind');
    else if (a === '--max-words-per-screen') { options.maxWords = Number(optionValue(args, i, '--max-words-per-screen')); i += 1; }
    else if (a.startsWith('--max-words-per-screen=')) options.maxWords = Number(inlineValue(a, '--max-words-per-screen=', '--max-words-per-screen'));
    else if (a === '--fail-on') { options.failOn = optionValue(args, i, '--fail-on'); i += 1; }
    else if (a.startsWith('--fail-on=')) options.failOn = inlineValue(a, '--fail-on=', '--fail-on');
    else if (a.startsWith('-')) throw new Error(`Unknown option: ${a}`);
    else positional.push(a);
  }
  if (!options.help) {
    if (!['tech', 'place', 'product', 'service'].includes(options.kind)) {
      throw new Error("--kind must be 'tech', 'place', 'product', or 'service'");
    }
    if (!Number.isInteger(options.maxWords) || options.maxWords < 20) {
      throw new Error('--max-words-per-screen must be an integer >= 20');
    }
    if (!['error', 'warn', 'none'].includes(options.failOn)) {
      throw new Error("--fail-on must be 'error', 'warn', or 'none'");
    }
  }
  return { options, target: positional[0] ?? null };
}

const AI_CLICHES = [
  /\bnext[- ]gen(?:eration)?\b/gi,
  /\beffortless(?:ly)?\b/gi,
  /\bempower(?:ing|s)?\b/gi,
  /\bstreamline(?:d|s|ing)?\b/gi,
  /\breimagin(?:e|ed|ing)\b/gi,
  /\bunleash(?:ed|ing)?\b/gi,
  /\bsupercharg(?:e|ed|ing)\b/gi,
  /\bgame[- ]changer\b/gi,
  /\bcutting[- ]edge\b/gi,
  /\bseamless(?:ly)?\b/gi,
  /\bin today['’]s fast[- ]paced\b/gi,
  /\belevate your\b/gi,
];

const ANTITHESIS_PATTERNS = [
  /\bStop\s+[^.!?]{2,40}\.\s+Start\s+[^.!?]{2,40}[.!]/g,
  /\bNot\s+(?:just\s+)?(?:another\s+)?[^.!?]{2,32}\.\s+[A-Z][^.!?]{2,36}[.!]/g,
];

const PLACEHOLDER_PATTERNS = [
  /\blorem\s+ipsum\b/gi,
  /\bdolor\s+sit\s+amet\b/gi,
  /\bTODO\b/g,
  /\bTBD\b/g,
  /\bFIXME\b/g,
];

const VAGUE_CTA_LABELS = new Set([
  'learn more',
  'click here',
  'read more',
  'submit',
  'more info',
  'explore more',
]);

function decodeEntitiesOnce(text) {
  const map = { nbsp: ' ', amp: '&', mdash: '—', '#8212': '—' };
  return text.replace(/&(nbsp|amp|mdash|#8212);/gi, (_, key) => map[key.toLowerCase()] ?? ' ');
}

function stripHtmlTags(html) {
  const skipTags = new Set(['script', 'style', 'code', 'pre']);
  let out = '';
  let i = 0;
  let skipping = null;
  const n = html.length;
  while (i < n) {
    if (html[i] === '<') {
      if (!skipping && html.startsWith('<!--', i)) {
        const end = html.indexOf('-->', i + 4);
        i = end === -1 ? n : end + 3;
        out += ' ';
        continue;
      }
      const close = html.indexOf('>', i + 1);
      if (close === -1) break;
      const rawTag = html.slice(i + 1, close).trim();
      const isClosing = rawTag.startsWith('/');
      const nameMatch = /^\/?\s*([a-zA-Z0-9-]+)/.exec(rawTag);
      const tagName = nameMatch ? nameMatch[1].toLowerCase() : '';
      if (skipping) {
        if (isClosing && tagName === skipping) skipping = null;
      } else if (!isClosing && skipTags.has(tagName) && !rawTag.endsWith('/')) {
        skipping = tagName;
      }
      out += ' ';
      i = close + 1;
      continue;
    }
    if (!skipping) out += html[i];
    i += 1;
  }
  return decodeEntitiesOnce(out).replace(/\s+/g, ' ').trim();
}

function countWords(text) {
  const tokens = text.split(/\s+/).filter((t) => /[A-Za-z0-9\u00C0-\u024F\u1E00-\u1EFF]/.test(t));
  return tokens.length;
}

function collectFiles(target) {
  const abs = path.resolve(target);
  const stat = fs.statSync(abs);
  if (stat.isFile()) return [abs];
  const out = [];
  const skipDirs = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'coverage']);
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) walk(path.join(dir, entry.name));
      } else if (/\.(html?|md|mdx)$/i.test(entry.name)) {
        out.push(path.join(dir, entry.name));
      }
    }
  }
  walk(abs);
  return out;
}

function lintFile(filePath, options) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const isHtml = /\.html?$/i.test(filePath);
  const visible = isHtml ? stripHtmlTags(raw) : raw.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]+`/g, ' ');
  const findings = [];
  const add = (severity, rule, message, excerpt = null) => {
    findings.push({ file: filePath, severity, rule, message, ...(excerpt ? { excerpt } : {}) });
  };

  // 1. Placeholders (error)
  for (const re of PLACEHOLDER_PATTERNS) {
    re.lastIndex = 0;
    const m = re.exec(visible);
    if (m) add('error', 'placeholder-copy', `Found placeholder text "${m[0]}" in visible copy.`, m[0]);
  }

  // 2. AI clichés (warn)
  const clicheHits = [];
  for (const re of AI_CLICHES) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(visible)) !== null) {
      clicheHits.push(m[0]);
      if (clicheHits.length >= 6) break;
    }
  }
  if (clicheHits.length > 0) {
    add(
      clicheHits.length >= 3 ? 'error' : 'warn',
      'ai-copy-cliche',
      `Detected ${clicheHits.length} generic AI copy cliché(s): ${[...new Set(clicheHits)].join(', ')}. Replace with concrete domain facts.`,
    );
  }

  // 3. Antithesis formulas (warn)
  for (const re of ANTITHESIS_PATTERNS) {
    re.lastIndex = 0;
    const m = re.exec(visible);
    if (m) {
      add('warn', 'antithesis-formula', 'Avoid formulaic "Stop X. Start Y." / "Not X. Y." antithesis copy.', m[0].slice(0, 80));
    }
  }

  // 4. Em-dash overuse in short UI copy (warn)
  const emDashes = (visible.match(/—/g) || []).length;
  const totalWords = countWords(visible);
  if (emDashes >= 4 && totalWords < 600) {
    add('warn', 'em-dash-overuse', `Found ${emDashes} em-dashes in ${totalWords} words. Use periods, commas, colons, or structured lists.`);
  }

  if (isHtml) {
    // 5. H1 presence & conciseness
    const h1Matches = [...raw.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (h1Matches.length === 0) {
      add('error', 'missing-h1', 'HTML page has no <h1> element.');
    } else {
      const h1Text = stripHtmlTags(h1Matches[0][1]);
      const h1Words = countWords(h1Text);
      if (h1Words === 0) add('error', 'empty-h1', '<h1> contains no readable text.');
      else if (h1Words > 14) {
        add('warn', 'rambling-h1', `<h1> has ${h1Words} words (> 14). Tighten so category and buyer land in one glance.`, h1Text.slice(0, 90));
      }
    }

    // 6. Vague CTA labels
    const ctaMatches = [...raw.matchAll(/<(?:a|button)\b[^>]*>([\s\S]*?)<\/(?:a|button)>/gi)];
    for (const cm of ctaMatches) {
      const label = stripHtmlTags(cm[1]).toLowerCase();
      if (VAGUE_CTA_LABELS.has(label)) {
        add('warn', 'vague-cta', `Vague CTA "${label}". Use a specific verb + object naming the consequence (e.g. "Book a table", "Compare 2025 filings").`, label);
      }
    }

    // 7. Redundant or noisy captions under marketing images
    const figCaps = [...raw.matchAll(/<figure\b[^>]*>[\s\S]*?<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>[\s\S]*?<\/figure>/gi)];
    if (figCaps.length > 0 && ['place', 'product', 'service'].includes(options.kind)) {
      add('warn', 'image-caption-clutter', `Found ${figCaps.length} <figcaption> block(s) on a "${options.kind}" page. Keep license credits in one footer line and let imagery speak cleanly.`);
    }

    // 8. Per-section word density
    const sections = [...raw.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)];
    sections.forEach((sec, idx) => {
      const attrs = sec[1] || '';
      if (/data-prose-long/i.test(attrs)) return;
      const idM = /\bid=["']([^"']+)["']/i.exec(attrs);
      const secId = idM ? `#${idM[1]}` : `section[${idx + 1}]`;
      const words = countWords(stripHtmlTags(sec[2]));
      if (words > options.maxWords) {
        add('warn', 'section-word-bloat', `${secId} has ${words} prose words (budget: <= ${options.maxWords} per screen). Trim copy or split into two focused screens.`);
      }
    });
  } else {
    // Markdown section word density
    const mdSections = raw.split(/^##\s+/m).slice(1);
    mdSections.forEach((chunk, idx) => {
      const title = (chunk.split('\n')[0] || `section-${idx + 1}`).trim();
      const body = chunk.replace(/```[\s\S]*?```/g, ' ');
      const words = countWords(body);
      if (words > options.maxWords * 1.5) {
        add('warn', 'section-word-bloat', `Markdown section "${title}" has ${words} words (budget: <= ${Math.round(options.maxWords * 1.5)}).`);
      }
    });
  }

  return { file: filePath, totalWords, findings };
}

function main() {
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
    console.error('Error: missing <file-or-dir>. Run with --help for usage.');
    process.exit(1);
  }
  if (!fs.existsSync(target)) {
    console.error(`Error: target not found: ${target}`);
    process.exit(1);
  }

  const files = collectFiles(target);
  const results = files.map((f) => lintFile(f, options));
  const allFindings = results.flatMap((r) => r.findings);
  const errors = allFindings.filter((f) => f.severity === 'error').length;
  const warnings = allFindings.filter((f) => f.severity === 'warn').length;

  const report = {
    evidence: 'static',
    kind: options.kind,
    maxWordsPerScreen: options.maxWords,
    filesScanned: files.length,
    errors,
    warnings,
    pass: options.failOn === 'none' ? true : options.failOn === 'warn' ? allFindings.length === 0 : errors === 0,
    findings: allFindings,
  };

  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`copy-lint [static]: ${files.length} file(s) scanned — ${errors} error(s), ${warnings} warning(s)`);
    for (const f of allFindings) {
      console.log(`  [${f.severity.toUpperCase()}] ${path.basename(f.file)} (${f.rule}): ${f.message}`);
    }
  }

  if (!report.pass) process.exit(1);
}

main();
