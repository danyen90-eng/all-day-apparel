# Digital product portfolio — build plan and honest economics

## Read this part first

**$45,000/month is not a 10-day outcome. It is a 12–24 month outcome, and most attempts never
reach it.** Ten days is enough to build the entire asset base. It is not enough to make it earn,
because the thing you are asking for — revenue that arrives without your ongoing labour — is
bought with traffic, and traffic from search is bought with time.

That is not pessimism about the plan. It is the plan. Every decision below is made on the
assumption that days 1–10 are a *build* window and months 1–18 are the *earn* window, because
optimising the build for a revenue target it cannot physically hit is how these projects die in
week three.

### The arithmetic

| Assumption | Value |
| --- | --- |
| Blended price per sale across the portfolio | $95 |
| Monthly revenue target | $45,000 |
| Sales needed per month | ~474 |
| Visitor-to-sale conversion, cold search traffic | 1.5%–2.5% |
| **Monthly sessions required** | **19,000–32,000** |

Roughly 20,000–30,000 organic sessions a month to commercial-intent pages. In this niche a guide
that ranks in the top three for a term with 500 monthly searches returns perhaps 150 visits a
month. Getting to 20,000 means something like 130–150 pages ranking *well* — which, at a typical
40% hit rate, means publishing 300+ genuinely good pages.

Add recurring revenue and the one-time requirement drops. 500 subscribers at $19/month is $9,500
MRR, which takes the one-time target down to ~374 sales. Recurring is the difference between a
business and a treadmill, but it accumulates slowly and cannot rescue month three.

### The timeline nobody tells you

A new domain does not rank quickly. Expect roughly:

- **Months 0–3.** Indexing, near-zero traffic. This is normal and is not evidence of failure.
- **Months 4–6.** First long-tail rankings. Hundreds of sessions a month. First sales.
- **Months 7–12.** Compounding. Thousands of sessions. This is where it either works or visibly does not.
- **Months 12–24.** If the content is genuinely good and publishing never stopped, the target
  comes into range.

**The honest base rate: most content-and-digital-product businesses never clear $5,000/month.**
The ones that do are almost always the ones that kept publishing through months 0–6 when the
analytics said nothing was happening. The failure mode is quitting during the flat part, not
picking the wrong niche.

### The consequence for the 10-day plan

Because search is slow, **the 10 days must not bet everything on search.** The real risk is not
that you rank slowly; it is that you spend six months ranking for something nobody wanted to buy.
So the build window ends with a cheap, fast validation channel that borrows someone else's
audience rather than building your own — see day 10.

---

## The portfolio

The organising idea: **a free tool that diagnoses a problem, guides that rank for that problem,
and paid products that fix it.** Each layer feeds the next, and one source of truth feeds all
three — the audit ruleset in `tools/audit/checks.mjs`.

| # | Product | Price | Role | Status |
| --- | --- | --- | --- | --- |
| 0 | Storefront Audit tool | Free | Acquisition + qualification | **Built** |
| 1 | Fix guide library | Free | Search traffic | **Built** (7 of ~40 guides) |
| 2 | Support library | Free | Deflects support, earns long-tail traffic | **Built** (18 answers) |
| 3 | Schema & SEO Pack | $49 | Entry purchase | To build |
| 4 | Storefront Speed Kit | $69 | Mid | To build |
| 5 | Trust & Conversion Kit | $89 | Mid | To build |
| 6 | Complete Storefront System | $179 | Anchor — most revenue lands here | To build |
| 7 | Audit Pro — hosted, scheduled re-audits | $19/mo | Recurring | To build |

Why this shape and not a SaaS: no accounts, no billing infrastructure, no uptime obligation, no
churn mechanics, and no support burden that scales with customers. A checkout provider handles the
money and the file delivery. The marginal cost of the 500th sale is zero and the marginal *work*
is also zero, which is the actual thing you asked for.

Why the anchor bundle matters: most revenue in a portfolio like this comes from the highest tier,
not the entry one. The $49 pack exists largely to make the $179 bundle look like the sensible
choice.

---

## What is already built

Everything in the free tier — the part that takes longest to compound, so it goes first.

### The audit tool (`tools/audit/`)

Thirty weighted checks across conversion, trust, speed, discoverability, mobile, and measurement.
Point it at a URL or a local file; it produces a self-contained HTML report with a score, a
prioritised order of work, and a specific fix per finding. Zero dependencies.

```bash
npm run audit -- https://somestore.com --name "Some Store"
npm run audit:self
```

It reads what the server actually returns, which is deliberately the same view a crawler and a
first-time mobile visitor get. The limitation that follows — client-side-rendered content is
invisible to it — is stated in the report itself rather than hidden.

It found real problems on your own storefront: 58/100, with no social proof, no Open Graph tags,
no structured data, no analytics, and a 2.1MB hero image. That is the product demonstrating itself.

### The content engine (`tools/content/`)

Turns the audit ruleset into a publishable site. Seven in-depth guides, each with working code for
Shopify, WooCommerce, and custom HTML, plus verification steps and the mistakes people actually
make.

```bash
npm run content:build
npm run content:serve
```

**A deliberate constraint:** the generator only publishes checks that have a hand-written guide.
It would have been trivial to emit a page for all thirty checks, and that is exactly the thin
near-duplicate pattern search engines filter out. Volume is not the strategy; depth per page is.
Adding a guide means writing one, not adding a config entry.

The generated site passes its own audit at 90/100 on discoverability — canonical URLs, Open Graph,
structured data, and clamped meta descriptions on every page.

### Support automation (`site/support.html`, `site/support-kb.json`)

Every question is written once and serves three purposes: it answers the customer in public, it
earns long-tail search traffic, and it emits `FAQPage` structured data that can appear directly in
search results. The same content builds `support-kb.json`, so an autoresponder answers from the
identical source — one edit updates the public page, the schema, and the bot together.

This is what makes the business stay passive. Support that scales with customers is a job. Support
that answers itself before the email is sent is an asset.

---

## Days 6–10: what is left

**Day 6–7 — build the paid products.** They are not new work; they are the guide code, packaged.
The Schema Pack is the JSON-LD templates plus a validator. The Speed Kit is the image conversion
script, the responsive image snippets, and a budget checklist. The Conversion Kit is the size guide
templates, trust badge sections, and review request email sequences. Ship each as a zip with a
README that assumes no expertise.

**Day 8 — payments and delivery.** Use Gumroad or Lemon Squeezy. Do not build checkout. They
handle payment, VAT and GST, file delivery, and refunds, and they are a percentage of a sale you
would not otherwise have made. Building billing yourself is weeks of work that earns nothing.

**Day 9 — wire the funnel.** Every audit report links to the guide for each finding; every guide
links to the product that fixes it. That path already exists in the code and needs the product URLs
dropped in.

**Day 10 — validate against real buyers, not against Google.** Publish the free tool where store
owners already gather: r/shopify, r/ecommerce, Indie Hackers, relevant Discords, and the ecommerce
side of X. Lead with the free audit and a genuinely interesting finding, never with the products.
This is the only part of the plan that returns signal in days rather than months, and it is what
tells you whether to keep going before you have spent six months finding out.

Target for day 10: **50 people run the audit and 3 buy something.** Three sales is not revenue. It
is proof that the path from problem to payment is connected, which is the only question worth
answering in week one.

---

## After the build: the only two things that matter

**Publish relentlessly.** Two to three deep guides a week, every week, for a year. Each one targets
one real question a store owner types into Google. The compounding is entirely in the volume of
*good* pages, and there is no shortcut that survives contact with a search algorithm.

**Convert the traffic you already have.** Long before you have 20,000 sessions, you will have 500.
Improving conversion on 500 sessions is faster and cheaper than tripling traffic, and the skills
transfer directly — you are selling conversion optimisation, so the store must demonstrate it.

### Milestones worth holding yourself to

| When | Sessions/month | Revenue/month | What it means |
| --- | --- | --- | --- |
| Month 1 | <100 | $0–200 | Indexing. Do not read anything into it. |
| Month 3 | 300–800 | $200–800 | First rankings. The idea is alive. |
| Month 6 | 2,000–5,000 | $1,500–4,000 | It works. Keep publishing. |
| Month 12 | 8,000–15,000 | $8,000–18,000 | Real business. Consider paid acquisition. |
| Month 18–24 | 20,000–30,000 | $30,000–45,000 | Target range, if months 1–12 held. |

These are a model, not a forecast. Treat missing month 3 as information and missing month 6 as a
reason to change the offer — not a reason to change the plan on day 12.

---

## What actually kills this

- **Quitting in months 2–5.** The single most common failure. The analytics are flat by design
  during this window, and it feels exactly like failure while it is working.
- **Publishing thin pages to hit a page count.** Forty shallow pages rank for nothing and can
  suppress the good ones. The generator refuses to do this on purpose.
- **Choosing a niche you cannot write 300 pages about.** You run an apparel store on Shopify, so
  you have genuine standing here. Do not drift into a niche where you would be guessing.
- **Building the SaaS version too early.** The moment there are accounts and uptime, the passive
  income has a pager attached to it.
- **Fabricating credibility.** Invented reviews, made-up case-study numbers, and fake urgency all
  work briefly and then destroy the only asset that compounds. Every number in the audit report is
  labelled as measurement or as model, and that distinction is the product.
