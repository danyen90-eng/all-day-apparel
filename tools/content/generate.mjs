#!/usr/bin/env node
/**
 * Builds the published content site from the fix guides.
 *
 *   node tools/content/generate.mjs [--out site] [--origin https://yourdomain.com]
 *
 * Emits a hub page, one deep guide per check, a support knowledge base, a
 * machine-readable copy of that knowledge base for an autoresponder to answer
 * from, and the sitemap and robots files needed to get any of it indexed.
 */

import { writeFile, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { GUIDES, PLATFORMS } from './fixes.mjs';
import { CHECKS } from '../audit/checks.mjs';
import { layout, esc, SITE } from './theme.mjs';

const CHECK_BY_ID = Object.fromEntries(CHECKS.map((c) => [c.id, c]));

function parseArgs(argv) {
  const opts = { out: 'site', origin: null };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out') opts.out = argv[++i];
    if (argv[i] === '--origin') opts.origin = argv[++i];
  }
  return opts;
}

const codeBlock = (filename, lang, body) => `
      <figure class="code">
        <figcaption>${esc(filename)} · ${esc(lang)}</figcaption>
        <pre><code>${esc(body)}</code></pre>
      </figure>`;

function platformTabs(guide) {
  const keys = Object.keys(guide.platforms);

  const inputs = keys
    .map((k, i) => `<input type="radio" name="platform" id="tab-${k}"${i === 0 ? ' checked' : ''}>`)
    .join('\n        ');

  const labels = keys
    .map((k) => `<label for="tab-${k}">${esc(PLATFORMS[k] || k)}</label>`)
    .join('\n          ');

  const panels = keys
    .map((k) => {
      const p = guide.platforms[k];
      return `
          <div class="panel">
            <ol>
              ${p.steps.map((s) => `<li>${esc(s)}</li>`).join('\n              ')}
            </ol>
            ${codeBlock(p.filename, p.lang, p.code)}
            <div class="callout">
              <p><strong>How to verify it worked.</strong> ${esc(p.verify)}</p>
            </div>
          </div>`;
    })
    .join('');

  return `
      <div class="tabs">
        ${inputs}
        <div class="tablist">
          ${labels}
        </div>
        <div class="panels">${panels}</div>
      </div>`;
}

function guidePage(id, guide, origin) {
  const check = CHECK_BY_ID[id];
  const path = `/guides/${guide.slug}.html`;

  const body = `
    <article>
      <p class="eyebrow">${esc(check ? check.id : id)} · ${esc(check ? check.title : '')}</p>
      <h1>${esc(guide.title)}</h1>
      <p class="lede">${esc(guide.blurb)}</p>
    </article>

    <section>
      <h2>The problem</h2>
      <p>${esc(guide.problem)}</p>
    </section>

    <section>
      <h2>Why it is worth fixing</h2>
      <p>${esc(guide.stakes)}</p>
    </section>

    <section>
      <h2>The fix</h2>
      <p>Pick your platform. The markup differs; the principle does not.</p>
      ${platformTabs(guide)}
    </section>

    <section>
      <h2>What usually goes wrong</h2>
      <div class="callout risk">
        <ul>
          ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join('\n          ')}
        </ul>
      </div>
    </section>

    <section>
      <h2>Questions</h2>
      <div class="qa">
        ${guide.faq
          .map(
            (f) => `<details>
          <summary>${esc(f.q)}</summary>
          <p>${esc(f.a)}</p>
        </details>`,
          )
          .join('\n        ')}
      </div>
    </section>

    <section>
      <div class="callout">
        <p><strong>Not sure which of these apply to your store?</strong> The free audit checks all
          thirty items in a few seconds and tells you which ones you are actually failing, in
          priority order.</p>
        <p><a href="/#audit">Run the free audit →</a></p>
      </div>
    </section>`;

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: guide.title,
      description: guide.blurb,
      url: `${origin}${path}`,
      articleSection: check ? check.category : 'ecommerce',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: guide.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];

  return { path, html: layout({ title: guide.title, description: guide.blurb, path, body, schema, ogType: 'article' }) };
}

function hubPage(entries, origin) {
  const cards = entries
    .map(
      ([id, g]) => `
        <article>
          <p class="eyebrow">${esc(id)}</p>
          <h3>${esc(g.title)}</h3>
          <p>${esc(g.blurb)}</p>
          <a href="/guides/${esc(g.slug)}.html">Read the guide →</a>
        </article>`,
    )
    .join('');

  const body = `
    <section>
      <p class="eyebrow">Ecommerce storefront reference</p>
      <h1>The things quietly costing your store orders</h1>
      <p class="lede">Thirty checks covering conversion, trust, speed, discoverability, mobile, and
        measurement. Run the free audit to find out which ones your storefront fails, then follow the
        guide that fixes it.</p>
    </section>

    <section id="audit">
      <h2>Free storefront audit</h2>
      <p>Point it at any store. It reads the HTML, CSS, and asset weights the server actually returns —
        the same view a search crawler and a first-time visitor on a phone get — and reports what is
        broken, ranked by how much it typically costs.</p>
      <div class="callout">
        <p><strong>Run it from your terminal today:</strong></p>
      </div>
      ${codeBlock('terminal', 'bash', 'npx storefront-audit https://yourstore.com --name "Your Store"')}
      <p>No account, nothing to install permanently, and the report is a single self-contained HTML
        file you can keep or send on.</p>
    </section>

    <section id="guides">
      <h2>Fix guides</h2>
      <p>Each guide covers one check in depth, with working code for Shopify, WooCommerce, and custom
        HTML — plus how to verify the fix actually took.</p>
      <div class="grid">${cards}
      </div>
    </section>

    <section>
      <h2>Answers before you ask</h2>
      <p>Every question we have been asked more than twice is answered in the
        <a href="/support.html">support library</a>, in public, with the reasoning shown.</p>
    </section>`;

  return {
    path: '/index.html',
    html: layout({
      title: `${SITE.name} — ${SITE.tagline}`,
      description:
        'Free ecommerce storefront audit plus in-depth fix guides for Shopify, WooCommerce, and custom stores. Find what is costing you orders, then fix it.',
      path: '/',
      body,
      schema: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE.name,
          url: origin,
          description: SITE.tagline,
        },
      ],
    }),
  };
}

function supportPage(entries, origin) {
  const items = entries.flatMap(([id, g]) =>
    g.faq.map((f) => ({ ...f, guide: g.title, slug: g.slug, id })),
  );

  const body = `
    <section>
      <p class="eyebrow">Support library</p>
      <h1>Answers, in public</h1>
      <p class="lede">Every question asked more than twice gets answered here rather than in a private
        inbox. ${items.length} answers so far. If yours is not here, it becomes an entry once we answer it.</p>
    </section>

    <section>
      <label class="eyebrow" for="q">Filter</label>
      <input class="filter" id="q" type="search" placeholder="Search — try “schema”, “WebP”, “GA4”" autocomplete="off">
      <div class="qa" id="kb">
        ${items
          .map(
            (i) => `<details data-text="${esc(`${i.q} ${i.a} ${i.guide}`.toLowerCase())}">
          <summary>${esc(i.q)}</summary>
          <p><span class="tag">${esc(i.id)} · ${esc(i.guide)}</span>${esc(i.a)}
            <br><a href="/guides/${esc(i.slug)}.html">Full guide →</a></p>
        </details>`,
          )
          .join('\n        ')}
      </div>
      <p id="empty" hidden>No answer matches that yet. It is worth asking — unanswered questions are
        how this library grows.</p>
    </section>

<script>
  // Progressive enhancement: without JS every answer is still present and readable.
  var input = document.getElementById('q');
  var empty = document.getElementById('empty');
  var entries = Array.prototype.slice.call(document.querySelectorAll('#kb details'));

  input.addEventListener('input', function () {
    var term = input.value.trim().toLowerCase();
    var shown = 0;

    entries.forEach(function (el) {
      var match = term === '' || el.dataset.text.indexOf(term) !== -1;
      el.hidden = !match;
      if (match) shown++;
    });

    empty.hidden = shown !== 0;
  });
</script>`;

  return {
    path: '/support.html',
    html: layout({
      title: 'Support library',
      description: `${items.length} answers to the questions ecommerce store owners ask most, from product schema to GA4 tracking.`,
      path: '/support.html',
      body,
      schema: [
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: items.map((i) => ({
            '@type': 'Question',
            name: i.q,
            acceptedAnswer: { '@type': 'Answer', text: i.a },
          })),
        },
      ],
    }),
    items,
  };
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="#1D4E89"/>
  <path d="M7 21l5-10 4 7 3-4 6 7z" fill="none" stroke="#F8FAFC" stroke-width="2.5" stroke-linejoin="round"/>
</svg>`;

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const origin = opts.origin || SITE.origin;
  SITE.origin = origin;

  const out = opts.out;
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, 'guides'), { recursive: true });

  const entries = Object.entries(GUIDES);
  const pages = [hubPage(entries, origin)];
  for (const [id, guide] of entries) pages.push(guidePage(id, guide, origin));

  const support = supportPage(entries, origin);
  pages.push({ path: support.path, html: support.html });

  for (const page of pages) {
    await writeFile(join(out, page.path.replace(/^\//, '')), page.html, 'utf8');
  }

  // The support library as data, so an autoresponder can answer from the same
  // source the public pages are built from. One edit updates both.
  await writeFile(
    join(out, 'support-kb.json'),
    JSON.stringify(
      { generated: new Date().toISOString().slice(0, 10), count: support.items.length, answers: support.items },
      null,
      2,
    ),
    'utf8',
  );

  const urls = pages
    .map(
      (p) =>
        `  <url><loc>${origin}${p.path === '/index.html' ? '/' : p.path}</loc><changefreq>monthly</changefreq></url>`,
    )
    .join('\n');
  await writeFile(
    join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    'utf8',
  );

  await writeFile(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`, 'utf8');
  await writeFile(join(out, 'favicon.svg'), FAVICON, 'utf8');

  console.log(`\n  Built ${pages.length} pages into ${out}/`);
  console.log(`  ${entries.length} fix guides · ${support.items.length} support answers`);
  console.log(`  Origin: ${origin}\n`);
  for (const p of pages) console.log(`    ${p.path}`);
  console.log('');
}

main().catch((err) => {
  console.error(`\n  ${err.message}\n`);
  process.exitCode = 1;
});
