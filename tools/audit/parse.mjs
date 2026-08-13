/**
 * Minimal, dependency-free HTML inspection.
 *
 * These are heuristics over raw source. They read what the server sent, which is
 * what a crawler and a first-time visitor on a slow connection also get. Content
 * that only appears after client-side JavaScript runs is invisible here, so a
 * storefront built as a single-page app will under-report. Every consumer of
 * this module is expected to surface that limit to the reader.
 */

const VOID_IMG = /<img\b[^>]*>/gi;
const ATTR = (tag, name) => {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  if (!m) return null;
  return m[2] ?? m[3] ?? m[4] ?? '';
};
const HAS_ATTR = (tag, name) => new RegExp(`\\b${name}\\b`, 'i').test(tag);

function section(html, tagName) {
  const m = html.match(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)</${tagName}>`, 'i'));
  return m ? m[1] : '';
}

function stripToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectMeta(head) {
  const metas = {};
  for (const tag of head.match(/<meta\b[^>]*>/gi) || []) {
    const key = (ATTR(tag, 'name') || ATTR(tag, 'property') || '').toLowerCase();
    if (!key) continue;
    metas[key] = ATTR(tag, 'content') || '';
  }
  return metas;
}

function collectImages(html, assetSizes) {
  const out = [];
  for (const tag of html.match(VOID_IMG) || []) {
    const src = ATTR(tag, 'src') || ATTR(tag, 'data-src') || '';
    out.push({
      tag,
      src,
      alt: ATTR(tag, 'alt'),
      hasAlt: HAS_ATTR(tag, 'alt'),
      lazy: (ATTR(tag, 'loading') || '').toLowerCase() === 'lazy',
      hasDims: HAS_ATTR(tag, 'width') && HAS_ATTR(tag, 'height'),
      bytes: assetSizes.get(normalizeAssetKey(src)) ?? null,
    });
  }
  return out;
}

function collectScripts(html, head) {
  const out = [];
  for (const tag of html.match(/<script\b[^>]*>/gi) || []) {
    out.push({
      src: ATTR(tag, 'src'),
      async: HAS_ATTR(tag, 'async'),
      defer: HAS_ATTR(tag, 'defer'),
      module: (ATTR(tag, 'type') || '').includes('module'),
      inHead: head.includes(tag),
    });
  }
  return out;
}

export function normalizeAssetKey(src) {
  if (!src) return '';
  return src.split('?')[0].split('#')[0].replace(/^\.\//, '').replace(/^\//, '');
}

/**
 * @param {string} html raw document source
 * @param {object} opts
 * @param {string} opts.css concatenated stylesheet text (inline <style> + local links)
 * @param {Map<string, number>} opts.assetSizes normalized asset path -> byte size
 */
export function parseDocument(html, { css = '', assetSizes = new Map() } = {}) {
  const head = section(html, 'head');
  const body = section(html, 'body') || html;
  const inlineStyle = (html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/gi) || [])
    .map((b) => b.replace(/<\/?style[^>]*>/gi, ''))
    .join('\n');

  const headings = {};
  for (let level = 1; level <= 3; level += 1) {
    headings[`h${level}`] = (body.match(new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)</h${level}>`, 'gi')) || [])
      .map((h) => stripToText(h))
      .filter(Boolean);
  }

  return {
    html,
    lower: html.toLowerCase(),
    head,
    body,
    // The first slice of markup is a rough stand-in for what lands above the
    // fold. It is not a render, but ordering in source tracks it closely enough
    // for a triage-grade signal.
    aboveFold: body.slice(0, 12000).toLowerCase(),
    text: stripToText(body),
    css: `${inlineStyle}\n${css}`,
    cssLower: `${inlineStyle}\n${css}`.toLowerCase(),
    title: (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').trim(),
    metas: collectMeta(head),
    images: collectImages(body, assetSizes),
    scripts: collectScripts(html, head),
    headings,
    links: (body.match(/<a\b[^>]*>/gi) || []).map((tag) => ATTR(tag, 'href') || ''),
    hasCanonical: /<link\b[^>]*rel\s*=\s*["']?canonical/i.test(head),
    hasFavicon: /<link\b[^>]*rel\s*=\s*["'][^"']*icon/i.test(head),
    jsonLd: (html.match(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) || []).map((b) =>
      b.replace(/<\/?script[^>]*>/gi, ''),
    ),
    bytes: Buffer.byteLength(html, 'utf8'),
    assetSizes,
  };
}

export const helpers = { stripToText, ATTR, HAS_ATTR };
