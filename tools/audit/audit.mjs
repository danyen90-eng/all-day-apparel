#!/usr/bin/env node
/**
 * Storefront conversion audit.
 *
 *   node tools/audit/audit.mjs <url-or-file> [options]
 *
 * Options:
 *   --out <path>        write the HTML report here (default report/<slug>.html)
 *   --fragment          emit body-only HTML suitable for publishing as an Artifact
 *   --name <string>     brand name for the report masthead
 *   --json <path>       also write the raw result as JSON
 *   --sessions <n>      monthly sessions, enables the revenue model
 *   --cvr <n>           current conversion rate as a percentage
 *   --aov <n>           average order value
 *   --by <string>       who prepared the report (default "ALL DAY Studio")
 */

import { readFile, writeFile, stat, mkdir } from 'node:fs/promises';
import { dirname, resolve, join, basename } from 'node:path';
import { parseDocument, normalizeAssetKey } from './parse.mjs';
import { runChecks } from './checks.mjs';
import { renderReport } from './report.mjs';

const ASSET_FETCH_LIMIT = 40;
const FETCH_TIMEOUT_MS = 10000;

function parseArgs(argv) {
  const opts = { target: null, out: null, fragment: false, name: null, json: null, by: 'ALL DAY Studio' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      if (!opts.target) opts.target = arg;
      continue;
    }
    const key = arg.slice(2);
    if (key === 'fragment') { opts.fragment = true; continue; }
    const value = argv[++i];
    if (value === undefined) throw new Error(`Option --${key} needs a value.`);
    if (['sessions', 'cvr', 'aov'].includes(key)) opts[key] = Number(value);
    else opts[key] = value;
  }
  if (!opts.target) throw new Error('Give a URL or a path to an HTML file.');
  return opts;
}

const isUrl = (t) => /^https?:\/\//i.test(t);

async function fetchWithTimeout(url, init = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

/** Pull every local asset and stylesheet reference out of the raw source. */
function referencedPaths(html) {
  const out = new Set();
  const patterns = [
    /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi,
    /<source\b[^>]*\bsrcset\s*=\s*["']([^"',]+)/gi,
    /<link\b[^>]*\bhref\s*=\s*["']([^"']+\.css[^"']*)["']/gi,
    /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi,
    /url\(\s*["']?([^"')]+\.(?:png|jpe?g|webp|avif|gif|svg))["']?\s*\)/gi,
  ];
  for (const re of patterns) {
    for (const m of html.matchAll(re)) {
      const ref = m[1].trim();
      if (ref && !ref.startsWith('data:') && !ref.startsWith('#')) out.add(ref);
    }
  }
  return [...out];
}

async function loadLocal(target) {
  const path = resolve(target);
  const html = await readFile(path, 'utf8');
  const base = dirname(path);

  const assetSizes = new Map();
  let css = '';

  // Stylesheets are measured, read, and then scanned in turn: background images
  // declared only in CSS are often the heaviest thing a storefront ships, and
  // they never appear in the HTML.
  const pending = referencedPaths(html).map((ref) => ({ ref, base }));
  const seen = new Set();

  while (pending.length) {
    const { ref, base: refBase } = pending.shift();
    if (isUrl(ref) || ref.startsWith('//')) continue;
    const clean = ref.split('?')[0].split('#')[0];
    const full = join(refBase, clean);
    if (seen.has(full)) continue;
    seen.add(full);

    try {
      const info = await stat(full);
      assetSizes.set(normalizeAssetKey(ref), info.size);
      if (clean.endsWith('.css')) {
        const sheet = await readFile(full, 'utf8');
        css += `\n${sheet}`;
        for (const nested of referencedPaths(sheet)) pending.push({ ref: nested, base: dirname(full) });
      }
    } catch {
      // A reference that does not resolve on disk is worth knowing about, but it
      // is not what this tool measures — skip it rather than failing the run.
    }
  }

  return {
    html,
    css,
    assetSizes,
    subject: { label: target, name: basename(dirname(path)) || basename(path), remote: false },
  };
}

async function loadRemote(target) {
  const res = await fetchWithTimeout(target);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);
  const html = await res.text();
  const origin = new URL(target);

  const assetSizes = new Map();
  let css = '';
  let attempted = 0;
  let failed = 0;

  const measure = async (refs, relativeTo) => {
    const nested = [];
    const results = await Promise.allSettled(
      refs.map(async (ref) => {
        if (ref.startsWith('data:')) return;
        const url = new URL(ref, relativeTo).href;
        const head = await fetchWithTimeout(url, { method: 'HEAD' });
        const len = Number(head.headers.get('content-length'));
        if (Number.isFinite(len) && len > 0) assetSizes.set(normalizeAssetKey(ref), len);
        if (ref.split('?')[0].endsWith('.css')) {
          const sheet = await fetchWithTimeout(url);
          if (sheet.ok) {
            const text = await sheet.text();
            css += `\n${text}`;
            for (const inner of referencedPaths(text)) nested.push({ ref: inner, from: url });
          }
        }
      }),
    );
    attempted += refs.length;
    failed += results.filter((r) => r.status === 'rejected').length;
    return nested;
  };

  const nested = await measure(referencedPaths(html).slice(0, ASSET_FETCH_LIMIT), origin);
  // Background images declared only in CSS are often the heaviest assets on a
  // storefront, and they never appear in the HTML.
  for (const group of Object.values(Object.groupBy(nested, (n) => n.from))) {
    await measure(group.slice(0, ASSET_FETCH_LIMIT).map((n) => n.ref), group[0].from);
  }

  if (failed) console.warn(`  note: ${failed} of ${attempted} assets could not be measured.`);

  return {
    html,
    css,
    assetSizes,
    subject: { label: target, name: origin.hostname.replace(/^www\./, ''), remote: true },
  };
}

function buildModel(audit, opts) {
  if (!opts.sessions || !opts.cvr || !opts.aov) return null;
  const relevant = audit.results.filter(
    (r) => ['conversion', 'trust', 'speed', 'mobile'].includes(r.category) && r.status !== 'na',
  );
  const value = { pass: 1, warn: 0.5, fail: 0 };
  const lost = relevant.reduce((sum, r) => sum + (1 - value[r.status]) * r.weight, 0);
  const max = relevant.reduce((sum, r) => sum + r.weight, 0) || 1;
  // Ceiling of 35%: even a storefront failing everything on this list will not
  // triple its conversion rate from these fixes alone. The multiplier keeps the
  // estimate conservative rather than flattering.
  const upliftPct = Math.round(Math.min(35, (lost / max) * 45));
  const current = opts.sessions * (opts.cvr / 100) * opts.aov;
  return {
    sessions: opts.sessions,
    cvr: opts.cvr,
    aov: opts.aov,
    current,
    upliftPct,
    gap: current * (upliftPct / 100),
  };
}

function printSummary(audit, outPath) {
  const line = '─'.repeat(58);
  console.log(`\n${line}`);
  console.log(`  ${audit.subject.name}  —  ${audit.score}/100`);
  console.log(line);
  for (const c of audit.byCategory) {
    const score = c.score === null ? ' n/a' : String(c.score).padStart(4);
    const filled = c.score === null ? 0 : Math.round(c.score / 5);
    console.log(`  ${c.label.padEnd(17)} ${score}  ${'█'.repeat(filled)}${'·'.repeat(20 - filled)}`);
  }
  console.log(line);
  console.log(`  ${audit.counts.fail} critical · ${audit.counts.warn} need work · ${audit.counts.pass} clear · ${audit.counts.na} not assessed`);

  const top = audit.results.filter((r) => r.status === 'fail').sort((a, b) => b.weight - a.weight).slice(0, 5);
  if (top.length) {
    console.log('\n  Highest-value fixes:');
    top.forEach((r, i) => console.log(`   ${i + 1}. [${r.id}] ${r.title}`));
  }
  console.log(`\n  Report written to ${outPath}\n`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  console.log(`\nAuditing ${opts.target} …`);

  const source = isUrl(opts.target) ? await loadRemote(opts.target) : await loadLocal(opts.target);
  const doc = parseDocument(source.html, { css: source.css, assetSizes: source.assetSizes });
  const checked = runChecks(doc);

  const audit = {
    ...checked,
    subject: { ...source.subject, name: opts.name || source.subject.name },
    generatedAt: new Date().toISOString().slice(0, 10),
  };

  const slug = audit.subject.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'storefront';
  const outPath = opts.out || join('report', `${slug}-audit.html`);
  await mkdir(dirname(resolve(outPath)), { recursive: true });
  await writeFile(
    outPath,
    renderReport(audit, { fragment: opts.fragment, model: buildModel(audit, opts), preparedBy: opts.by }),
    'utf8',
  );

  if (opts.json) {
    await mkdir(dirname(resolve(opts.json)), { recursive: true });
    await writeFile(opts.json, JSON.stringify(audit, null, 2), 'utf8');
  }

  printSummary(audit, outPath);
  process.exitCode = audit.counts.fail > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(`\n  ${err.message}\n`);
  process.exitCode = 2;
});
