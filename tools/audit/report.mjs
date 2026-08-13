/**
 * Renders an audit result as a self-contained HTML report.
 *
 * Two output shapes:
 *   standalone - a complete document, for sending to a client or printing to PDF
 *   fragment   - body content plus <title>, for publishing as a hosted Artifact
 */

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const SEVERITY = {
  fail: { label: 'Critical', token: 'critical' },
  warn: { label: 'Needs work', token: 'warn' },
  pass: { label: 'Clear', token: 'pass' },
  na: { label: 'Not assessed', token: 'muted' },
};

const CSS = `
:root {
  --paper: #E7EBF0;
  --card: #F8FAFC;
  --ink: #141A22;
  --ink-soft: #4E5A68;
  --rule: #C4CEDA;
  --accent: #1D4E89;
  --accent-soft: #DCE6F2;
  --critical: #A3271F;
  --warn: #A9721A;
  --pass: #2E7D52;
  --muted: #6B7787;
  --shadow: 0 1px 2px rgba(20, 26, 34, 0.06);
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
    --critical: #E4796C;
    --warn: #D3A03E;
    --pass: #5DBE89;
    --muted: #7D8B9C;
    --shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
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
  --critical: #E4796C;
  --warn: #D3A03E;
  --pass: #5DBE89;
  --muted: #7D8B9C;
  --shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--body);
  font-size: 16px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

.sheet {
  max-width: 60rem;
  margin: 0 auto;
  padding: 3rem 1.5rem 5rem;
  display: flex;
  flex-direction: column;
  gap: 3.5rem;
}

.eyebrow {
  font-family: var(--mono);
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0;
}

/* ---------------------------------------------------------------- masthead */
.masthead {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  border-bottom: 2px solid var(--ink);
  padding-bottom: 1.75rem;
}

.masthead h1 {
  font-family: var(--display);
  font-weight: 600;
  font-size: clamp(2rem, 5vw, 3rem);
  line-height: 1.08;
  letter-spacing: -0.02em;
  margin: 0;
  text-wrap: balance;
}

.masthead .subject {
  font-family: var(--mono);
  font-size: 0.95rem;
  color: var(--accent);
  word-break: break-all;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 2rem;
  font-size: 0.85rem;
  color: var(--ink-soft);
}
.meta-row span strong {
  color: var(--ink);
  font-weight: 600;
}

/* ------------------------------------------------------------------- score */
.verdict {
  display: grid;
  grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
  gap: 2.5rem;
  align-items: start;
}
@media (max-width: 40rem) {
  .verdict { grid-template-columns: 1fr; gap: 2rem; }
}

.score-block {
  background: var(--card);
  border: 1px solid var(--rule);
  box-shadow: var(--shadow);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.score-value {
  font-family: var(--display);
  font-size: 4.5rem;
  line-height: 0.95;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
}
.score-value small {
  font-size: 1.4rem;
  color: var(--muted);
  letter-spacing: 0;
}
.score-grade { font-weight: 600; font-size: 1.05rem; }
.score-tally {
  font-family: var(--mono);
  font-size: 0.78rem;
  color: var(--ink-soft);
  margin-top: 0.5rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--rule);
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.bars { display: flex; flex-direction: column; gap: 1.1rem; }
.bar-row { display: flex; flex-direction: column; gap: 0.35rem; }
.bar-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  font-size: 0.9rem;
}
.bar-head b { font-weight: 600; }
.bar-head em {
  font-style: normal;
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-soft);
}
.bar-track {
  height: 7px;
  background: var(--rule);
  overflow: hidden;
}
.bar-fill { height: 100%; background: var(--accent); }
.bar-fill[data-band="low"] { background: var(--critical); }
.bar-fill[data-band="mid"] { background: var(--warn); }
.bar-fill[data-band="high"] { background: var(--pass); }
.bar-note { font-size: 0.8rem; color: var(--muted); }

/* ---------------------------------------------------------------- priority */
.section-head {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 1.75rem;
}
.section-head h2 {
  font-family: var(--display);
  font-size: 1.75rem;
  font-weight: 600;
  letter-spacing: -0.015em;
  margin: 0;
}
.section-head p { margin: 0; color: var(--ink-soft); max-width: 62ch; }

.queue { list-style: none; margin: 0; padding: 0; counter-reset: step; display: flex; flex-direction: column; }
.queue li {
  counter-increment: step;
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  gap: 1.25rem;
  padding: 1.1rem 0;
  border-top: 1px solid var(--rule);
  align-items: baseline;
}
.queue li:last-child { border-bottom: 1px solid var(--rule); }
.queue li::before {
  content: counter(step);
  font-family: var(--mono);
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
  color: var(--accent);
  font-weight: 600;
}
.queue b { font-weight: 600; display: block; }
.queue span { color: var(--ink-soft); font-size: 0.92rem; }

/* ---------------------------------------------------------------- findings */
.finding {
  display: grid;
  grid-template-columns: 9rem minmax(0, 1fr);
  gap: 1.5rem;
  padding: 1.75rem 0;
  border-top: 1px solid var(--rule);
}
.finding:last-child { border-bottom: 1px solid var(--rule); }
@media (max-width: 44rem) {
  .finding { grid-template-columns: 1fr; gap: 0.85rem; }
}

.finding-margin { display: flex; flex-direction: column; gap: 0.5rem; align-items: flex-start; }
.finding-id {
  font-family: var(--mono);
  font-size: 0.78rem;
  letter-spacing: 0.06em;
  color: var(--muted);
}
.chip {
  font-family: var(--mono);
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 0.2rem 0.5rem;
  border: 1px solid currentColor;
  font-weight: 600;
}
.chip[data-token="critical"] { color: var(--critical); }
.chip[data-token="warn"] { color: var(--warn); }
.chip[data-token="pass"] { color: var(--pass); }
.chip[data-token="muted"] { color: var(--muted); }

.finding-body { display: flex; flex-direction: column; gap: 0.85rem; min-width: 0; }
.finding-body h3 {
  font-family: var(--display);
  font-size: 1.3rem;
  font-weight: 600;
  margin: 0;
  line-height: 1.25;
  text-wrap: balance;
}
.finding-body p { margin: 0; max-width: 68ch; }

.evidence {
  font-family: var(--mono);
  font-size: 0.82rem;
  line-height: 1.55;
  background: var(--accent-soft);
  border-left: 2px solid var(--accent);
  padding: 0.7rem 0.9rem;
  overflow-x: auto;
  color: var(--ink);
}

.labelled { display: flex; flex-direction: column; gap: 0.2rem; }
.labelled .k {
  font-family: var(--mono);
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
}

/* ----------------------------------------------------------------- closing */
.note {
  background: var(--card);
  border: 1px solid var(--rule);
  padding: 1.5rem;
  font-size: 0.9rem;
  color: var(--ink-soft);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.note h2 {
  font-family: var(--display);
  font-size: 1.15rem;
  margin: 0;
  color: var(--ink);
  font-weight: 600;
}
.note p { margin: 0; max-width: 70ch; }
.note ul { margin: 0; padding-left: 1.1rem; display: flex; flex-direction: column; gap: 0.3rem; }

.model-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
.model-table td { padding: 0.5rem 0; border-bottom: 1px solid var(--rule); }
.model-table td:last-child {
  text-align: right;
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.model-table tr:last-child td { border-bottom: none; font-size: 1.05rem; }

footer {
  border-top: 2px solid var(--ink);
  padding-top: 1.25rem;
  font-size: 0.82rem;
  color: var(--muted);
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  justify-content: space-between;
}

a { color: var(--accent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

@media print {
  body { background: #fff; color: #000; }
  .sheet { padding: 0; max-width: none; gap: 2rem; }
  .finding { break-inside: avoid; }
  .score-block, .note { box-shadow: none; }
}
`;

function band(score) {
  if (score === null) return 'mid';
  if (score < 50) return 'low';
  if (score < 80) return 'mid';
  return 'high';
}

function grade(score) {
  if (score >= 85) return 'Strong. Refine at the margins.';
  if (score >= 70) return 'Solid foundation, clear gaps.';
  if (score >= 50) return 'Leaking revenue in several places.';
  return 'Losing most of the traffic it earns.';
}

function renderFinding(r) {
  const sev = SEVERITY[r.status];
  return `
      <article class="finding">
        <div class="finding-margin">
          <span class="finding-id">${esc(r.id)}</span>
          <span class="chip" data-token="${sev.token}">${sev.label}</span>
          <span class="finding-id">Weight ${r.weight}/5</span>
        </div>
        <div class="finding-body">
          <h3>${esc(r.title)}</h3>
          <div class="evidence">${esc(r.evidence)}</div>
          <div class="labelled">
            <span class="k">Why it costs money</span>
            <p>${esc(r.why)}</p>
          </div>
          ${
            r.status === 'pass'
              ? ''
              : `<div class="labelled">
            <span class="k">What to do</span>
            <p>${esc(r.fix)}</p>
          </div>`
          }
        </div>
      </article>`;
}

function renderModel(model) {
  if (!model) return '';
  return `
    <section>
      <div class="section-head">
        <p class="eyebrow">Sizing the gap</p>
        <h2>What the fixes are plausibly worth</h2>
        <p>This is a model, not a measurement. It takes the traffic and order figures you supplied and applies a
          conservative conversion improvement to the issues found above. Treat it as an order-of-magnitude estimate
          for prioritisation, and replace it with your real numbers after the first month.</p>
      </div>
      <table class="model-table">
        <tbody>
          <tr><td>Monthly sessions (supplied)</td><td>${model.sessions.toLocaleString()}</td></tr>
          <tr><td>Current conversion rate (supplied)</td><td>${model.cvr}%</td></tr>
          <tr><td>Average order value (supplied)</td><td>$${model.aov.toLocaleString()}</td></tr>
          <tr><td>Current monthly revenue</td><td>$${Math.round(model.current).toLocaleString()}</td></tr>
          <tr><td>Modelled uplift from closing critical findings</td><td>+${model.upliftPct}%</td></tr>
          <tr><td>Monthly revenue currently forgone</td><td>$${Math.round(model.gap).toLocaleString()}</td></tr>
        </tbody>
      </table>
    </section>`;
}

export function renderReport(audit, { fragment = false, model = null, preparedBy = 'ALL DAY Studio' } = {}) {
  const { subject, generatedAt, score, counts, byCategory, results } = audit;

  const criticals = results.filter((r) => r.status === 'fail').sort((a, b) => b.weight - a.weight);
  const warnings = results.filter((r) => r.status === 'warn').sort((a, b) => b.weight - a.weight);
  const clear = results.filter((r) => r.status === 'pass');
  const skipped = results.filter((r) => r.status === 'na');

  const priority = [...criticals, ...warnings].slice(0, 6);

  const title = `Storefront Audit — ${subject.label}`;

  const bars = byCategory
    .map(
      (c) => `
        <div class="bar-row">
          <div class="bar-head"><b>${esc(c.label)}</b><em>${c.score === null ? 'n/a' : `${c.score}/100`}</em></div>
          <div class="bar-track"><div class="bar-fill" data-band="${band(c.score)}" style="width:${c.score ?? 0}%"></div></div>
          <div class="bar-note">${esc(c.blurb)}</div>
        </div>`,
    )
    .join('');

  const body = `
    <div class="sheet">
      <header class="masthead">
        <p class="eyebrow">Conversion &amp; technical audit</p>
        <h1>${esc(subject.name)}</h1>
        <div class="subject">${esc(subject.label)}</div>
        <div class="meta-row">
          <span>Prepared by <strong>${esc(preparedBy)}</strong></span>
          <span>Date <strong>${esc(generatedAt)}</strong></span>
          <span>Checks run <strong>${results.length}</strong></span>
        </div>
      </header>

      <section class="verdict">
        <div class="score-block">
          <p class="eyebrow">Storefront score</p>
          <div class="score-value">${score}<small>/100</small></div>
          <div class="score-grade">${esc(grade(score))}</div>
          <div class="score-tally">
            <span>${counts.fail} critical</span>
            <span>${counts.warn} need work</span>
            <span>${counts.pass} clear</span>
            ${counts.na ? `<span>${counts.na} not assessed</span>` : ''}
          </div>
        </div>
        <div class="bars">${bars}</div>
      </section>

      ${
        priority.length
          ? `<section>
        <div class="section-head">
          <p class="eyebrow">Do these first</p>
          <h2>The order of work</h2>
          <p>Ranked by weight — how much each item typically moves revenue — then by severity. The sequence matters:
            each of these is worth more than everything below it, so work top down rather than picking the easy ones.</p>
        </div>
        <ol class="queue">
          ${priority
            .map(
              (r) => `<li><div><b>${esc(r.title)}</b><span>${esc(r.fix)}</span></div></li>`,
            )
            .join('\n          ')}
        </ol>
      </section>`
          : ''
      }

      ${renderModel(model)}

      ${
        criticals.length
          ? `<section>
        <div class="section-head">
          <p class="eyebrow">${criticals.length} finding${criticals.length === 1 ? '' : 's'}</p>
          <h2>Critical</h2>
          <p>Absent or broken, and each one costs money every day it stays that way.</p>
        </div>
        ${criticals.map(renderFinding).join('')}
      </section>`
          : ''
      }

      ${
        warnings.length
          ? `<section>
        <div class="section-head">
          <p class="eyebrow">${warnings.length} finding${warnings.length === 1 ? '' : 's'}</p>
          <h2>Needs work</h2>
          <p>Present but underdone. Cheaper to fix than the critical list, and worth doing once that list is clear.</p>
        </div>
        ${warnings.map(renderFinding).join('')}
      </section>`
          : ''
      }

      ${
        clear.length
          ? `<section>
        <div class="section-head">
          <p class="eyebrow">${clear.length} finding${clear.length === 1 ? '' : 's'}</p>
          <h2>Already clear</h2>
          <p>Recorded so you know what not to touch, and so the next audit can tell improvement from regression.</p>
        </div>
        ${clear.map(renderFinding).join('')}
      </section>`
          : ''
      }

      <section class="note">
        <h2>Method and limits</h2>
        <p>Every finding above was produced by inspecting the HTML, CSS, and asset sizes the server returns for the
          audited page — the same thing a search crawler and a first-time visitor on a phone receive.</p>
        <ul>
          <li>Content that appears only after client-side JavaScript runs is not visible to this audit, so a
            single-page-app storefront will under-report. Findings marked <em>Not assessed</em> are where the source
            gave no basis for a judgement${skipped.length ? ` (${skipped.length} this run)` : ''}.</li>
          <li>The score is weighted, not a simple pass rate. Weights reflect how often each issue is the binding
            constraint on a small store, and are editorial judgement rather than a measurement of this site.</li>
          <li>One page was audited. Product, cart, and checkout pages carry their own issues and are worth a
            separate pass.</li>
        </ul>
      </section>

      <footer>
        <span>${esc(title)}</span>
        <span>${esc(generatedAt)} · ${results.length} checks · score ${score}/100</span>
      </footer>
    </div>`;

  if (fragment) {
    return `<title>${esc(title)}</title>\n<style>${CSS}</style>\n${body}`;
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${CSS}</style>
</head>
<body>
${body}
</body>
</html>
`;
}
