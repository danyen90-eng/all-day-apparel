/**
 * Shared visual system for the published content site.
 *
 * Deliberately the same token set as the audit report — the free tool, the
 * report it produces, and the guides it links to are one product family, and
 * they should read as one. The layout treatment differs; the palette does not.
 */

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const SITE = {
  name: 'Storefront Audit',
  tagline: 'Fix guides for ecommerce stores',
  origin: 'https://example.com',
};

export const SITE_CSS = `
:root {
  --paper: #E7EBF0;
  --card: #F8FAFC;
  --ink: #141A22;
  --ink-soft: #4E5A68;
  --rule: #C4CEDA;
  --accent: #1D4E89;
  --accent-soft: #DCE6F2;
  --code-bg: #10161F;
  --code-ink: #D8E2EE;
  --critical: #A3271F;
  --warn: #A9721A;
  --pass: #2E7D52;
  --muted: #6B7787;
  --display: ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
  --body: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --paper: #0F141A;
    --card: #161D26;
    --ink: #E4EBF3;
    --ink-soft: #90A0B2;
    --rule: #28323E;
    --accent: #74A6E8;
    --accent-soft: #17263A;
    --code-bg: #080C12;
    --code-ink: #CBD8E6;
    --critical: #E4796C;
    --warn: #D3A03E;
    --pass: #5DBE89;
    --muted: #7D8B9C;
  }
}

:root[data-theme="dark"] {
  --paper: #0F141A;
  --card: #161D26;
  --ink: #E4EBF3;
  --ink-soft: #90A0B2;
  --rule: #28323E;
  --accent: #74A6E8;
  --accent-soft: #17263A;
  --code-bg: #080C12;
  --code-ink: #CBD8E6;
  --critical: #E4796C;
  --warn: #D3A03E;
  --pass: #5DBE89;
  --muted: #7D8B9C;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--body);
  font-size: 17px;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}

.wrap { max-width: 52rem; margin: 0 auto; padding: 0 1.5rem; }

a { color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: 2px; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.eyebrow {
  font-family: var(--mono);
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0;
}

/* ------------------------------------------------------------------ chrome */
.masthead {
  border-bottom: 1px solid var(--rule);
  background: var(--card);
}
.masthead .wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 2rem;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 1.1rem;
  padding-bottom: 1.1rem;
}
.masthead a.home {
  font-family: var(--display);
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--ink);
  text-decoration: none;
  letter-spacing: -0.01em;
}
.masthead nav { display: flex; gap: 1.5rem; font-size: 0.92rem; }

main { padding: 3.5rem 0 5rem; }
main > .wrap { display: flex; flex-direction: column; gap: 3rem; }

h1 {
  font-family: var(--display);
  font-size: clamp(2rem, 5vw, 2.9rem);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.022em;
  margin: 0;
  text-wrap: balance;
}
h2 {
  font-family: var(--display);
  font-size: 1.6rem;
  font-weight: 600;
  letter-spacing: -0.015em;
  margin: 0 0 0.75rem;
  text-wrap: balance;
}
h3 { font-size: 1.05rem; font-weight: 600; margin: 0 0 0.4rem; }
p { margin: 0 0 1rem; max-width: 68ch; }
p:last-child { margin-bottom: 0; }

.lede { font-size: 1.15rem; color: var(--ink-soft); max-width: 62ch; }

section { display: flex; flex-direction: column; }

/* ------------------------------------------------------------------- lists */
ol, ul { margin: 0 0 1rem; padding-left: 1.3rem; display: flex; flex-direction: column; gap: 0.45rem; }
li { max-width: 66ch; }

.callout {
  background: var(--card);
  border: 1px solid var(--rule);
  border-left: 3px solid var(--accent);
  padding: 1.1rem 1.25rem;
  font-size: 0.95rem;
}
.callout.risk { border-left-color: var(--critical); }
.callout p { margin-bottom: 0.5rem; }
.callout p:last-child { margin-bottom: 0; }

/* -------------------------------------------------------------------- code */
figure.code { margin: 0 0 1.25rem; display: flex; flex-direction: column; }
figure.code figcaption {
  font-family: var(--mono);
  font-size: 0.75rem;
  letter-spacing: 0.05em;
  color: var(--muted);
  background: var(--card);
  border: 1px solid var(--rule);
  border-bottom: none;
  padding: 0.5rem 0.9rem;
}
pre {
  margin: 0;
  background: var(--code-bg);
  color: var(--code-ink);
  padding: 1.1rem;
  overflow-x: auto;
  font-family: var(--mono);
  font-size: 0.83rem;
  line-height: 1.6;
  border: 1px solid var(--rule);
}
code { font-family: var(--mono); font-size: 0.9em; }
p code, li code {
  background: var(--accent-soft);
  padding: 0.1em 0.35em;
  border-radius: 2px;
}

/* ------------------------------------------------------------------- tabs */
.tabs { display: flex; flex-direction: column; gap: 0; }
.tabs input { position: absolute; opacity: 0; pointer-events: none; }
.tablist { display: flex; flex-wrap: wrap; gap: 0; border-bottom: 1px solid var(--rule); }
.tablist label {
  font-family: var(--mono);
  font-size: 0.78rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 0.6rem 1rem;
  cursor: pointer;
  color: var(--muted);
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.tablist label:hover { color: var(--ink); }
.panel { display: none; padding-top: 1.5rem; }

.tabs input:nth-of-type(1):checked ~ .tablist label:nth-of-type(1),
.tabs input:nth-of-type(2):checked ~ .tablist label:nth-of-type(2),
.tabs input:nth-of-type(3):checked ~ .tablist label:nth-of-type(3) {
  color: var(--accent);
  border-bottom-color: var(--accent);
}
.tabs input:nth-of-type(1):checked ~ .panels .panel:nth-of-type(1),
.tabs input:nth-of-type(2):checked ~ .panels .panel:nth-of-type(2),
.tabs input:nth-of-type(3):checked ~ .panels .panel:nth-of-type(3) { display: block; }

/* ------------------------------------------------------------------- cards */
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 1px; background: var(--rule); border: 1px solid var(--rule); }
.grid article { background: var(--card); padding: 1.4rem; display: flex; flex-direction: column; gap: 0.5rem; }
.grid article h3 { font-family: var(--display); font-size: 1.15rem; margin: 0; }
.grid article p { font-size: 0.92rem; color: var(--ink-soft); margin: 0; }
.grid article a { font-size: 0.88rem; margin-top: auto; padding-top: 0.5rem; }

/* --------------------------------------------------------------- questions */
.qa { border-top: 1px solid var(--rule); }
.qa details { border-bottom: 1px solid var(--rule); }
.qa summary {
  cursor: pointer;
  padding: 1rem 0;
  font-weight: 600;
  list-style: none;
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: baseline;
}
.qa summary::-webkit-details-marker { display: none; }
.qa summary::after { content: '+'; font-family: var(--mono); color: var(--accent); font-size: 1.2rem; line-height: 1; }
.qa details[open] summary::after { content: '−'; }
.qa details > p { padding: 0 0 1.1rem; color: var(--ink-soft); }
.qa .tag {
  font-family: var(--mono);
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  display: block;
  margin-bottom: 0.5rem;
}

.filter {
  width: 100%;
  padding: 0.7rem 0.9rem;
  font: inherit;
  font-size: 0.95rem;
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--rule);
  margin-bottom: 1.5rem;
}
.filter::placeholder { color: var(--muted); }

/* ------------------------------------------------------------------ footer */
footer {
  border-top: 1px solid var(--rule);
  background: var(--card);
  padding: 2rem 0;
  font-size: 0.85rem;
  color: var(--muted);
}
footer .wrap { display: flex; flex-wrap: wrap; gap: 0.5rem 2rem; justify-content: space-between; }

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
`;

/**
 * Wraps page content in the site shell.
 * Every page ships its own canonical, Open Graph, and structured data — the
 * site is expected to pass the audit it is built to sell.
 */
/** Trim to the last whole word inside the limit — a description cut mid-word
 *  reads as broken in a search result, which is where this text is seen. */
function clamp(text, limit = 155) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

export function layout({ title, description, path, body, schema = [], ogType = 'website' }) {
  const url = `${SITE.origin}${path}`;
  const desc = clamp(description);
  const schemaBlocks = schema
    .map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`)
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:type" content="${ogType}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(SITE.origin)}/share-card.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<style>${SITE_CSS}</style>
${schemaBlocks}
</head>
<body>
<header class="masthead">
  <div class="wrap">
    <a class="home" href="/">${esc(SITE.name)}</a>
    <nav>
      <a href="/#guides">Guides</a>
      <a href="/support.html">Support</a>
      <a href="/#audit">Free audit</a>
    </nav>
  </div>
</header>
<main>
  <div class="wrap">
${body}
  </div>
</main>
<footer>
  <div class="wrap">
    <span>${esc(SITE.name)} — ${esc(SITE.tagline)}</span>
    <span><a href="/support.html">Support</a> · <a href="/sitemap.xml">Sitemap</a></span>
  </div>
</footer>
</body>
</html>
`;
}
