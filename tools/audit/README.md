# Storefront Audit

A dependency-free conversion and technical audit for ecommerce storefronts. Point it at a
URL or a local HTML file and it produces a client-ready HTML report: a weighted score, a
prioritised order of work, and a specific fix for every finding.

Thirty checks across six categories — conversion, trust, speed, discoverability, mobile,
and measurement — each carrying a weight from 1 to 5 based on how often that issue is the
binding constraint on a small store.

## Usage

```bash
node tools/audit/audit.mjs <url-or-file> [options]
```

```bash
# Audit a live store
node tools/audit/audit.mjs https://somebrand.com --name "Some Brand"

# Audit a local build
node tools/audit/audit.mjs index.html --name "ALL DAY Apparel"

# Include the revenue model (needs all three figures)
node tools/audit/audit.mjs https://somebrand.com \
  --name "Some Brand" --sessions 8000 --cvr 1.4 --aov 95
```

Or through npm:

```bash
npm run audit -- index.html --name "ALL DAY Apparel"
npm run audit:self          # audits this repo's own homepage
```

### Options

| Option | Effect |
| --- | --- |
| `--out <path>` | Where to write the report. Defaults to `report/<slug>-audit.html`. |
| `--name <string>` | Brand name for the report masthead. |
| `--by <string>` | Who prepared the report. Defaults to `ALL DAY Studio`. |
| `--json <path>` | Also write the raw result as JSON, for diffing between runs. |
| `--fragment` | Emit body-only HTML for publishing as a hosted Artifact. |
| `--sessions <n>` | Monthly sessions. Enables the revenue model. |
| `--cvr <n>` | Current conversion rate, as a percentage. |
| `--aov <n>` | Average order value. |

The process exits `1` when any critical finding is present and `2` on error, so it can gate
a deploy in CI as easily as it can produce a client deliverable.

## How the score works

Each check returns `pass` (full weight), `warn` (half), `fail` (zero), or `na` (excluded
from the score entirely). The score is the weighted percentage earned across every check
that could be assessed, so a store is never penalised for a check the source could not
answer.

Weights are editorial judgement about DTC storefronts in general — they are not measured
from the site being audited, and the report says so.

## What it cannot see

The audit reads the HTML, CSS, and asset sizes the server returns. That is deliberately the
same view a search crawler and a first-time mobile visitor get, which is why it catches
things a browser-based check would paper over.

The cost of that choice: **content rendered only by client-side JavaScript is invisible to
it.** A storefront built as a single-page app will under-report, and findings become
unreliable rather than merely incomplete. Standard Shopify themes render server-side, so
they audit accurately. Check a sample of the findings by hand before sending a report for
any store you have not audited before.

It also audits one page at a time. Product, cart, and checkout pages carry their own issues
and deserve their own pass.

## Layout

| File | Role |
| --- | --- |
| `audit.mjs` | CLI: loads the target, measures assets, orchestrates, writes output. |
| `checks.mjs` | The ruleset. Every check, its weight, its rationale, and its fix. |
| `parse.mjs` | Dependency-free HTML inspection. |
| `report.mjs` | Renders the result as a self-contained HTML report. |
| `PLAYBOOK.md` | How this gets sold. |

## Extending the ruleset

Checks are plain objects in `checks.mjs`. Add one by appending to `CHECKS`:

```js
{
  id: 'CNV-08',
  category: 'conversion',
  weight: 3,
  title: 'Short, declarative statement of the good state',
  why: 'What it costs when this is wrong, in the buyer's terms.',
  fix: 'The specific action, not the principle.',
  run(doc) {
    return doc.lower.includes('bundle')
      ? { status: 'pass', evidence: 'Bundle offers found.' }
      : { status: 'fail', evidence: 'No bundle or cross-sell offers found.' };
  },
}
```

`run` receives the parsed document and returns a status plus the evidence for it. Always
return evidence that quotes or counts something real — the evidence line is what makes a
report credible to a sceptical client, and inventing it is how you lose one.
