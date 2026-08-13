/**
 * The audit ruleset.
 *
 * Each check returns one of:
 *   pass  - the storefront does this well
 *   warn  - present but weak, or partially done
 *   fail  - absent, and it costs money
 *   na    - can't be judged from the source we have
 *
 * `weight` is how much the check moves the score, 1 (nice to have) to 5
 * (routinely worth double-digit percentages of revenue). Weights are judgement
 * calls informed by how often each issue is the binding constraint on a small
 * DTC store, not measurements from this specific site.
 */

const KB = 1024;

const anyOf = (haystack, needles) => needles.filter((n) => haystack.includes(n));
const pct = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

export const CATEGORIES = {
  conversion: { label: 'Conversion', blurb: 'Whether a ready-to-buy visitor can actually complete the job.' },
  trust: { label: 'Trust', blurb: 'Whether a stranger believes the order will arrive and be fixable if wrong.' },
  speed: { label: 'Speed', blurb: 'Whether the page arrives before the visitor gives up.' },
  discovery: { label: 'Discoverability', blurb: 'Whether search engines and shared links represent the store correctly.' },
  mobile: { label: 'Mobile', blurb: 'Whether the majority of traffic gets a usable experience.' },
  measurement: { label: 'Measurement', blurb: 'Whether spend can be attributed to revenue at all.' },
};

export const CHECKS = [
  // ---------------------------------------------------------------- conversion
  {
    id: 'CNV-01',
    category: 'conversion',
    weight: 5,
    title: 'A buying action appears above the fold',
    why: 'Visitors who arrive ready to buy should never have to scroll to find the way in. On a paid-traffic landing page this single element routinely separates a 1% conversion rate from a 2.5% one.',
    fix: 'Put an explicit “Shop” or “Add to bag” control inside the hero, above the fold on a 667px-tall phone screen. Make it a real button, not a text link buried in a paragraph.',
    run(doc) {
      const hits = anyOf(doc.aboveFold, ['add to bag', 'add to cart', 'shop now', 'buy now', 'shop the', '>shop<']);
      if (hits.length) return { status: 'pass', evidence: `Found buying language in the opening markup: ${hits.join(', ')}.` };
      const soft = anyOf(doc.aboveFold, ['shop', 'collection']);
      if (soft.length) return { status: 'warn', evidence: 'Only generic navigation wording ("shop") appears early — no distinct call to action in the hero.' };
      return { status: 'fail', evidence: 'No buying action detected in the first screen of markup.' };
    },
  },
  {
    id: 'CNV-02',
    category: 'conversion',
    weight: 4,
    title: 'The hero states what is sold, not just the brand name',
    why: 'A first-time visitor from an ad has about three seconds to work out what the store sells. A headline that only repeats the brand name spends that budget saying nothing.',
    fix: 'Rewrite the H1 so it names the product category and the buyer. “For Those Who Show Up” is a slogan; “Training essentials built for daily wear” is a slogan that also answers the question.',
    run(doc) {
      const h1 = doc.headings.h1 || [];
      if (h1.length === 0) return { status: 'fail', evidence: 'No H1 element found.' };
      const text = h1[0];
      const words = text.split(/\s+/).filter(Boolean);
      const concrete = /\b(tee|tees|shirt|hoodie|apparel|clothing|wear|gear|pants|shorts|cap|jacket|kit|essentials)\b/i.test(text);
      if (concrete) return { status: 'pass', evidence: `H1 names the category: “${text}”.` };
      if (words.length >= 4) return { status: 'warn', evidence: `H1 is evocative but not concrete: “${text}”. Nothing states what is for sale.` };
      return { status: 'fail', evidence: `H1 is too thin to orient a new visitor: “${text}”.` };
    },
  },
  {
    id: 'CNV-03',
    category: 'conversion',
    weight: 4,
    title: 'Email capture exists',
    why: 'Around 97% of first-time visitors leave without buying. An email address is the only asset that lets you reach them again without paying for the click twice.',
    fix: 'Add a single-field email capture with a concrete reason to subscribe (early access to drops, or a first-order discount). Wire it to a real list, not a console log.',
    run(doc) {
      if (/type\s*=\s*["']?email/i.test(doc.html)) return { status: 'pass', evidence: 'A dedicated email input is present on the page.' };
      const hits = anyOf(doc.lower, ['subscribe', 'sign up', 'newsletter', 'join the list']);
      if (hits.length) return { status: 'warn', evidence: `Signup language is present (${hits.join(', ')}) but no email input field was found.` };
      return { status: 'fail', evidence: 'No email capture field or signup prompt found.' };
    },
  },
  {
    id: 'CNV-04',
    category: 'conversion',
    weight: 3,
    title: 'Shipping cost is addressed before checkout',
    why: 'Unexpected shipping cost is the single most cited reason for cart abandonment. Stating the threshold early converts it from a nasty surprise into a reason to add another item.',
    fix: 'Keep the free-shipping threshold in the announcement bar and repeat it on the product page near the add-to-cart control.',
    run(doc) {
      if (/free shipping|free delivery/i.test(doc.lower)) {
        const threshold = doc.html.match(/free (?:shipping|delivery)[^<.]{0,40}?(\$\s?\d+)/i);
        return {
          status: 'pass',
          evidence: threshold ? `Free shipping offered with a stated threshold (${threshold[1]}).` : 'Free shipping is mentioned.',
        };
      }
      if (/shipping|delivery/i.test(doc.lower)) return { status: 'warn', evidence: 'Shipping is mentioned but no offer or threshold is stated up front.' };
      return { status: 'fail', evidence: 'No shipping information anywhere on the page.' };
    },
  },
  {
    id: 'CNV-05',
    category: 'conversion',
    weight: 3,
    title: 'Sizing and fit guidance is available',
    why: 'Apparel lives and dies on fit confidence. Missing size guidance suppresses first orders and inflates the return rate on the orders you do get — you pay twice.',
    fix: 'Publish a size chart with real garment measurements, plus a line on how the model wears it (“180cm, wearing M”). Link it directly beside the size selector.',
    run(doc) {
      const hits = anyOf(doc.lower, ['size guide', 'size chart', 'sizing', 'fit guide', 'true to size', 'model wears']);
      if (hits.length) return { status: 'pass', evidence: `Fit guidance present: ${hits.join(', ')}.` };
      if (doc.lower.includes('size')) return { status: 'warn', evidence: 'Sizes appear as options, but no size guide or fit description was found.' };
      return { status: 'fail', evidence: 'No sizing or fit information found.' };
    },
  },
  {
    id: 'CNV-06',
    category: 'conversion',
    weight: 4,
    title: 'Prices are visible on product listings',
    why: 'A grid without prices forces a click to answer the first question every shopper has. Each extra click sheds buyers who were merely curious.',
    fix: 'Show price on every product card in the grid, including sale and compare-at pricing where relevant.',
    run(doc) {
      const prices = doc.text.match(/[$€£]\s?\d+(?:[.,]\d{2})?/g) || [];
      if (prices.length >= 3) return { status: 'pass', evidence: `${prices.length} price values rendered in page text (e.g. ${prices.slice(0, 3).join(', ')}).` };
      if (prices.length > 0) return { status: 'warn', evidence: `Only ${prices.length} price value(s) found — most product cards appear to be missing a price.` };
      return { status: 'fail', evidence: 'No prices found anywhere in the page text.' };
    },
  },
  {
    id: 'CNV-07',
    category: 'conversion',
    weight: 2,
    title: 'Cart state is visible',
    why: 'A persistent cart indicator reassures shoppers that items were actually added, and gives them a reliable route to checkout from any page.',
    fix: 'Keep a cart or bag control with a live item count in the header on every page.',
    run(doc) {
      if (/\b(cart|bag|basket)\b/i.test(doc.head + doc.aboveFold)) return { status: 'pass', evidence: 'A cart or bag control is present in the header region.' };
      return { status: 'fail', evidence: 'No cart affordance found in the header.' };
    },
  },

  // --------------------------------------------------------------------- trust
  {
    id: 'TRS-01',
    category: 'trust',
    weight: 5,
    title: 'Social proof appears on the page',
    why: 'For an unknown brand, other customers are the only credible witness. Stores adding visible review content commonly see conversion lift in the tens of percent, and it compounds with paid traffic.',
    fix: 'Install a review app, seed it by emailing past customers, and surface star ratings on both the product grid and the product page. Photo reviews outperform text.',
    run(doc) {
      const hits = anyOf(doc.lower, ['review', 'rating', 'testimonial', '★', 'stars', 'trustpilot', 'verified buyer']);
      if (hits.length >= 2) return { status: 'pass', evidence: `Social proof signals present: ${hits.join(', ')}.` };
      if (hits.length === 1) return { status: 'warn', evidence: `Only a single weak social-proof signal found (${hits[0]}).` };
      return { status: 'fail', evidence: 'No reviews, ratings, or testimonials found anywhere on the page.' };
    },
  },
  {
    id: 'TRS-02',
    category: 'trust',
    weight: 4,
    title: 'Returns and exchanges are stated',
    why: 'A clear returns policy removes the main perceived risk of buying clothing sight-unseen. Hiding it does not reduce returns; it reduces orders.',
    fix: 'Write a plain-language returns policy, link it in the footer, and state the headline version (“30-day returns”) near the add-to-cart button.',
    run(doc) {
      const hits = anyOf(doc.lower, ['return', 'exchange', 'refund']);
      if (hits.length) return { status: 'pass', evidence: `Returns language present: ${hits.join(', ')}.` };
      return { status: 'fail', evidence: 'No returns, exchange, or refund policy referenced.' };
    },
  },
  {
    id: 'TRS-03',
    category: 'trust',
    weight: 3,
    title: 'There is a way to reach a human',
    why: 'A contact route is both a trust signal and a support channel. Its absence reads as a store that intends to be unreachable after payment.',
    fix: 'Add a contact page, a support email address, and an FAQ covering shipping times, sizing, and returns.',
    run(doc) {
      const hits = anyOf(doc.lower, ['contact', 'mailto:', 'faq', 'support@', 'help']);
      if (hits.length) return { status: 'pass', evidence: `Contact routes present: ${hits.join(', ')}.` };
      return { status: 'fail', evidence: 'No contact page, support address, or FAQ found.' };
    },
  },
  {
    id: 'TRS-04',
    category: 'trust',
    weight: 3,
    title: 'Accepted payment methods are shown',
    why: 'Familiar payment marks lower perceived risk, and instalment options lift average order value on apparel priced above $80 — which is most of a premium range.',
    fix: 'Show payment and instalment marks in the footer and near checkout. In Australia, Afterpay and Zip carry real weight with the under-35 buyer.',
    run(doc) {
      const hits = anyOf(doc.lower, ['afterpay', 'klarna', 'zip pay', 'zippay', 'paypal', 'apple pay', 'google pay', 'visa', 'mastercard', 'amex', 'shop pay']);
      if (hits.length >= 2) return { status: 'pass', evidence: `Payment signals present: ${hits.join(', ')}.` };
      if (hits.length === 1) return { status: 'warn', evidence: `Only one payment signal found (${hits[0]}).` };
      return { status: 'fail', evidence: 'No payment method or instalment provider marks found.' };
    },
  },
  {
    id: 'TRS-05',
    category: 'trust',
    weight: 2,
    title: 'A quality or satisfaction guarantee is made',
    why: 'An explicit guarantee transfers risk from the buyer to the brand, which is exactly the trade a premium price needs to justify.',
    fix: 'Make one specific, honourable promise — “wear it for 30 days, send it back if it does not hold up” — and put it on the product page.',
    run(doc) {
      const hits = anyOf(doc.lower, ['guarantee', 'warranty', 'money back', 'satisfaction']);
      if (hits.length) return { status: 'pass', evidence: `Guarantee language present: ${hits.join(', ')}.` };
      return { status: 'fail', evidence: 'No guarantee or satisfaction promise found.' };
    },
  },

  // --------------------------------------------------------------------- speed
  {
    id: 'SPD-01',
    category: 'speed',
    weight: 5,
    title: 'Total page weight is within budget',
    why: 'Mobile shoppers on cellular data abandon pages that take more than about three seconds. Weight is the input you actually control.',
    fix: 'Target under 1.5MB for the full landing page. Compress images, serve WebP or AVIF, and stop shipping full-resolution photography to phone screens.',
    run(doc) {
      const known = [...doc.assetSizes.values()].reduce((a, b) => a + b, 0);
      const total = doc.bytes + known;
      const mb = (total / (KB * KB)).toFixed(2);
      if (total === doc.bytes && doc.assetSizes.size === 0) {
        return { status: 'na', evidence: 'Asset sizes could not be measured for this target, so total weight is unknown.' };
      }
      if (total <= 1.5 * KB * KB) return { status: 'pass', evidence: `Measured page weight is ${mb}MB across the document and ${doc.assetSizes.size} referenced assets.` };
      if (total <= 4 * KB * KB) return { status: 'warn', evidence: `Measured page weight is ${mb}MB — above the 1.5MB budget for a mobile-first storefront.` };
      return { status: 'fail', evidence: `Measured page weight is ${mb}MB across ${doc.assetSizes.size} assets, several times a reasonable mobile budget.` };
    },
  },
  {
    id: 'SPD-02',
    category: 'speed',
    weight: 5,
    title: 'No single oversized image',
    why: 'One uncompressed hero photograph can outweigh every other asset combined, and it is usually the very thing blocking the first meaningful paint.',
    fix: 'Resize to the largest dimension actually displayed, export at 80% quality WebP, and serve responsive variants with srcset.',
    run(doc) {
      const heavy = [...doc.assetSizes.entries()].filter(([, size]) => size > 500 * KB).sort((a, b) => b[1] - a[1]);
      if (doc.assetSizes.size === 0) return { status: 'na', evidence: 'No asset sizes available to measure.' };
      if (heavy.length === 0) return { status: 'pass', evidence: 'No referenced asset exceeds 500KB.' };
      const list = heavy.slice(0, 4).map(([p, s]) => `${p} (${Math.round(s / KB)}KB)`).join(', ');
      return {
        status: heavy.length > 2 ? 'fail' : 'warn',
        evidence: `${heavy.length} asset(s) exceed 500KB: ${list}${heavy.length > 4 ? ', …' : ''}.`,
      };
    },
  },
  {
    id: 'SPD-03',
    category: 'speed',
    weight: 3,
    title: 'Below-the-fold images are lazy-loaded',
    why: 'Without lazy loading the browser downloads every photograph on the page before the shopper has scrolled to any of them, delaying the part they can actually see.',
    fix: 'Add loading="lazy" to every image except the hero. The hero should stay eager and, ideally, be preloaded.',
    run(doc) {
      if (doc.images.length < 3) return { status: 'na', evidence: 'Too few images on the page for lazy loading to matter.' };
      const lazy = doc.images.filter((i) => i.lazy).length;
      const coverage = pct(lazy, doc.images.length);
      if (coverage >= 70) return { status: 'pass', evidence: `${lazy} of ${doc.images.length} images (${coverage}%) are lazy-loaded.` };
      if (coverage > 0) return { status: 'warn', evidence: `Only ${lazy} of ${doc.images.length} images (${coverage}%) are lazy-loaded.` };
      return { status: 'fail', evidence: `None of the ${doc.images.length} images use lazy loading — all of them download on first paint.` };
    },
  },
  {
    id: 'SPD-04',
    category: 'speed',
    weight: 3,
    title: 'Images reserve their space',
    why: 'Images without declared dimensions make the page jump as they load. Shoppers tap the wrong thing, and Google penalises the layout shift in search ranking.',
    fix: 'Set explicit width and height attributes (or a CSS aspect-ratio) on every image so the browser reserves the box before the file arrives.',
    run(doc) {
      if (doc.images.length === 0) return { status: 'na', evidence: 'No images found.' };
      const sized = doc.images.filter((i) => i.hasDims).length;
      const coverage = pct(sized, doc.images.length);
      if (coverage >= 80 || /aspect-ratio/i.test(doc.cssLower)) {
        return { status: coverage >= 80 ? 'pass' : 'warn', evidence: coverage >= 80 ? `${coverage}% of images declare width and height.` : `Only ${coverage}% of images declare dimensions, though CSS aspect-ratio is in use, which mitigates it.` };
      }
      return { status: 'fail', evidence: `${sized} of ${doc.images.length} images declare dimensions (${coverage}%), so layout shift is likely.` };
    },
  },
  {
    id: 'SPD-05',
    category: 'speed',
    weight: 3,
    title: 'Scripts do not block rendering',
    why: 'A synchronous script in the head halts parsing until it downloads and executes. On a slow connection that is dead time in front of a blank screen.',
    fix: 'Add defer to your own scripts, and load third-party tags asynchronously or through a tag manager set to fire after load.',
    run(doc) {
      const blocking = doc.scripts.filter((s) => s.src && s.inHead && !s.async && !s.defer && !s.module);
      if (blocking.length === 0) return { status: 'pass', evidence: 'No render-blocking scripts in the document head.' };
      return { status: blocking.length > 2 ? 'fail' : 'warn', evidence: `${blocking.length} render-blocking script(s) in head: ${blocking.map((s) => s.src).join(', ')}.` };
    },
  },
  {
    id: 'SPD-06',
    category: 'speed',
    weight: 3,
    title: 'Images use modern formats',
    why: 'WebP and AVIF typically cut image weight by 25–50% at identical visual quality. On a photography-led apparel site, images are effectively the whole page.',
    fix: 'Re-export the library to WebP with a JPEG fallback via <picture>. On Shopify, append the format parameter to image URLs and let the CDN handle it.',
    run(doc) {
      const srcs = doc.images.map((i) => i.src.toLowerCase()).filter(Boolean);
      if (srcs.length === 0) return { status: 'na', evidence: 'No image sources found.' };
      const modern = srcs.filter((s) => /\.(webp|avif)(\?|$)/.test(s) || s.includes('format=webp')).length;
      const legacy = srcs.filter((s) => /\.(jpe?g|png)(\?|$)/.test(s)).length;
      if (modern >= legacy && modern > 0) return { status: 'pass', evidence: `${modern} of ${srcs.length} images use WebP or AVIF.` };
      if (modern > 0) return { status: 'warn', evidence: `Only ${modern} of ${srcs.length} images use a modern format; ${legacy} still ship as JPEG or PNG.` };
      return { status: 'fail', evidence: `All ${legacy} images ship as JPEG or PNG. No WebP or AVIF in use.` };
    },
  },

  // ----------------------------------------------------------------- discovery
  {
    id: 'DSC-01',
    category: 'discovery',
    weight: 4,
    title: 'The page title is written for search',
    why: 'The title tag is the headline of your search result and the label on every open tab. Too short wastes the slot; too long gets truncated mid-word.',
    fix: 'Write 40–60 characters in the shape “Brand — what you sell | key qualifier”. Lead with the category term people actually search.',
    run(doc) {
      const len = doc.title.length;
      if (len === 0) return { status: 'fail', evidence: 'No title tag found.' };
      if (len >= 30 && len <= 60) return { status: 'pass', evidence: `Title is ${len} characters: “${doc.title}”.` };
      if (len < 30) return { status: 'warn', evidence: `Title is only ${len} characters (“${doc.title}”) — it wastes available search real estate.` };
      return { status: 'warn', evidence: `Title is ${len} characters and will be truncated in search results: “${doc.title}”.` };
    },
  },
  {
    id: 'DSC-02',
    category: 'discovery',
    weight: 4,
    title: 'The meta description sells the click',
    why: 'This is the free ad copy under your search listing. Left empty, Google invents one from whatever text it finds first, which is often your announcement bar.',
    fix: 'Write 120–155 characters that name the product, the buyer, and one differentiator. Treat it as ad copy, because that is what it is.',
    run(doc) {
      const desc = doc.metas.description || '';
      if (!desc) return { status: 'fail', evidence: 'No meta description present.' };
      const len = desc.length;
      if (len >= 70 && len <= 160) return { status: 'pass', evidence: `Meta description is ${len} characters.` };
      if (len < 70) return { status: 'warn', evidence: `Meta description is only ${len} characters: “${desc}”.` };
      return { status: 'warn', evidence: `Meta description is ${len} characters and will be cut off.` };
    },
  },
  {
    id: 'DSC-03',
    category: 'discovery',
    weight: 4,
    title: 'Shared links render a preview card',
    why: 'Without Open Graph tags, every link pasted into Instagram DMs, WhatsApp, or Slack renders as a bare grey URL. On a brand that sells through social, this is the first impression.',
    fix: 'Add og:title, og:description, og:image (1200×630), and twitter:card. Test with a real paste into the channels you actually use.',
    run(doc) {
      const has = ['og:title', 'og:image', 'og:description'].filter((k) => doc.metas[k]);
      if (has.length === 3) return { status: 'pass', evidence: 'Open Graph title, description, and image are all present.' };
      if (has.length > 0) return { status: 'warn', evidence: `Partial Open Graph data — found ${has.join(', ')}, missing the rest.` };
      return { status: 'fail', evidence: 'No Open Graph tags. Shared links will render without a preview image or title.' };
    },
  },
  {
    id: 'DSC-04',
    category: 'discovery',
    weight: 4,
    title: 'Structured data describes the products',
    why: 'Product schema is what puts price and availability directly into search results, and it is a prerequisite for Google Shopping free listings.',
    fix: 'Emit JSON-LD Product schema per item, plus Organization schema sitewide. Validate with Google’s Rich Results Test.',
    run(doc) {
      if (doc.jsonLd.length === 0) return { status: 'fail', evidence: 'No JSON-LD structured data found.' };
      const joined = doc.jsonLd.join(' ');
      const known = ['Product', 'Organization', 'BreadcrumbList', 'WebSite', 'FAQPage', 'TechArticle', 'Article', 'ItemList', 'LocalBusiness'];
      const types = known.filter((t) => joined.includes(`"${t}"`));
      if (types.includes('Product')) return { status: 'pass', evidence: `Structured data present: ${types.join(', ')}.` };
      if (types.length) return { status: 'warn', evidence: `Structured data present (${types.join(', ')}) but no Product schema, so products cannot show price or availability in search.` };
      return { status: 'warn', evidence: `${doc.jsonLd.length} JSON-LD block(s) present but none use a recognised schema type.` };
    },
  },
  {
    id: 'DSC-05',
    category: 'discovery',
    weight: 2,
    title: 'Exactly one H1 per page',
    why: 'Multiple H1s dilute the page’s topic signal and make the document harder to navigate with a screen reader.',
    fix: 'Keep one H1 describing the page, and demote the rest to H2.',
    run(doc) {
      const n = (doc.headings.h1 || []).length;
      if (n === 1) return { status: 'pass', evidence: 'Exactly one H1 on the page.' };
      if (n === 0) return { status: 'fail', evidence: 'No H1 element found.' };
      return { status: 'warn', evidence: `${n} H1 elements found: ${doc.headings.h1.map((h) => `“${h}”`).join(', ')}.` };
    },
  },
  {
    id: 'DSC-06',
    category: 'discovery',
    weight: 3,
    title: 'Images carry alt text',
    why: 'Alt text is how image search finds your products and how a screen-reader user shops at all. In several jurisdictions it is also an accessibility obligation.',
    fix: 'Describe the garment and context for every meaningful image. Leave alt="" only on genuinely decorative images, which is a deliberate choice, not an oversight.',
    run(doc) {
      const meaningful = doc.images.filter((i) => !(i.hasAlt && i.alt === ''));
      if (doc.images.length === 0) return { status: 'na', evidence: 'No images found.' };
      const described = meaningful.filter((i) => i.alt && i.alt.trim().length > 0).length;
      const coverage = pct(described, meaningful.length || 1);
      if (meaningful.length === 0) return { status: 'warn', evidence: 'Every image is marked decorative with an empty alt attribute — unlikely to be correct on a product page.' };
      if (coverage >= 80) return { status: 'pass', evidence: `${described} of ${meaningful.length} non-decorative images have descriptive alt text (${coverage}%).` };
      if (coverage > 0) return { status: 'warn', evidence: `Only ${described} of ${meaningful.length} non-decorative images have alt text (${coverage}%).` };
      return { status: 'fail', evidence: `None of the ${meaningful.length} non-decorative images have alt text.` };
    },
  },
  {
    id: 'DSC-07',
    category: 'discovery',
    weight: 2,
    title: 'A canonical URL is declared',
    why: 'Storefronts generate the same product under many URLs through filters, tags, and campaign parameters. Without a canonical, that ranking strength is split across duplicates.',
    fix: 'Emit a self-referencing canonical link on every page.',
    run(doc) {
      return doc.hasCanonical
        ? { status: 'pass', evidence: 'A canonical link element is present.' }
        : { status: 'fail', evidence: 'No canonical URL declared.' };
    },
  },
  {
    id: 'DSC-08',
    category: 'discovery',
    weight: 1,
    title: 'A favicon is set',
    why: 'Small, but it is the brand’s mark in every open tab and bookmark. Its absence is the visual equivalent of an unfinished sentence.',
    fix: 'Add a favicon in at least 32×32 and 180×180 (apple-touch-icon).',
    run(doc) {
      return doc.hasFavicon
        ? { status: 'pass', evidence: 'A favicon link is declared.' }
        : { status: 'fail', evidence: 'No favicon declared — browser tabs will show a blank document icon.' };
    },
  },

  // -------------------------------------------------------------------- mobile
  {
    id: 'MOB-01',
    category: 'mobile',
    weight: 5,
    title: 'The viewport is configured',
    why: 'Without a viewport meta tag, phones render the page at desktop width and zoom out, making all text unreadable. This is the difference between a mobile site and a broken one.',
    fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.',
    run(doc) {
      const vp = doc.metas.viewport || '';
      if (vp.includes('width=device-width')) return { status: 'pass', evidence: `Viewport configured: ${vp}.` };
      if (vp) return { status: 'warn', evidence: `Viewport tag present but unusual: ${vp}.` };
      return { status: 'fail', evidence: 'No viewport meta tag — the page will render at desktop width on phones.' };
    },
  },
  {
    id: 'MOB-02',
    category: 'mobile',
    weight: 2,
    title: 'Mobile navigation exists',
    why: 'A desktop navigation bar squeezed onto a 390px screen either overflows or shrinks below a tappable size. Most storefront traffic is mobile.',
    fix: 'Provide a dedicated mobile navigation with a menu control at least 44×44px.',
    run(doc) {
      const hits = anyOf(doc.lower, ['menu-toggle', 'mobile-nav', 'hamburger', 'aria-controls', 'drawer']);
      if (hits.length) return { status: 'pass', evidence: `Mobile navigation pattern detected: ${hits.join(', ')}.` };
      return { status: 'warn', evidence: 'No distinct mobile navigation pattern found in the markup.' };
    },
  },
  {
    id: 'MOB-03',
    category: 'mobile',
    weight: 3,
    title: 'The layout is responsive',
    why: 'Fixed pixel widths wider than a phone screen force horizontal scrolling, which reads as broken and buries the buy button off-canvas.',
    fix: 'Replace fixed widths with max-width plus percentage or grid sizing, and confirm with a 390px-wide viewport.',
    run(doc) {
      if (!doc.css.trim()) return { status: 'na', evidence: 'No stylesheet content available to analyse.' };
      const queries = (doc.cssLower.match(/@media[^{]*\(/g) || []).length;
      // Only a bare `width` pins the layout. `max-width` and `min-width` are the
      // responsive patterns themselves, so the lookbehind keeps them out.
      const wideFixed = (doc.cssLower.match(/(?<![a-z-])width:\s*(\d{3,})px/g) || [])
        .map((m) => parseInt(m.match(/(\d+)px/)[1], 10))
        .filter((w) => w > 430);
      if (queries === 0) return { status: 'fail', evidence: 'No media queries found in the stylesheet — the layout does not adapt to screen size.' };
      if (wideFixed.length > 0) return { status: 'warn', evidence: `${queries} media queries present, but ${wideFixed.length} fixed width(s) exceed a phone viewport (largest ${Math.max(...wideFixed)}px).` };
      return { status: 'pass', evidence: `${queries} media queries present with no oversized fixed widths.` };
    },
  },
  {
    id: 'MOB-04',
    category: 'mobile',
    weight: 2,
    title: 'Body text is legible without zooming',
    why: 'Text below about 14px on a phone forces pinch-zoom, and iOS auto-zooms any form field under 16px, which throws the layout sideways mid-checkout.',
    fix: 'Keep body copy at 16px or larger, and never set form inputs below 16px.',
    run(doc) {
      if (!doc.css.trim()) return { status: 'na', evidence: 'No stylesheet content available to analyse.' };
      const tiny = (doc.cssLower.match(/font-size:\s*(\d+(?:\.\d+)?)px/g) || [])
        .map((m) => parseFloat(m.match(/([\d.]+)px/)[1]))
        .filter((s) => s < 13);
      if (tiny.length === 0) return { status: 'pass', evidence: 'No font sizes below 13px declared.' };
      return { status: 'warn', evidence: `${tiny.length} declaration(s) set text below 13px (smallest ${Math.min(...tiny)}px).` };
    },
  },

  // --------------------------------------------------------------- measurement
  {
    id: 'MSR-01',
    category: 'measurement',
    weight: 4,
    title: 'Analytics is installed',
    why: 'Without analytics every other decision on this list is guesswork. You cannot tell a good week from a lucky one, and you cannot prove a fix worked.',
    fix: 'Install one analytics platform properly and confirm ecommerce events fire on add-to-cart and purchase. One working install beats three half-configured ones.',
    run(doc) {
      const hits = anyOf(doc.lower, ['gtag(', 'googletagmanager', 'google-analytics', 'plausible', 'fathom', 'segment.com', 'shopify_analytics', 'analytics.js']);
      if (hits.length) return { status: 'pass', evidence: `Analytics detected: ${hits.join(', ')}.` };
      return { status: 'fail', evidence: 'No analytics platform detected in the page source.' };
    },
  },
  {
    id: 'MSR-02',
    category: 'measurement',
    weight: 3,
    title: 'Advertising pixels are present',
    why: 'Without a pixel, paid social cannot optimise toward buyers or build retargeting audiences. You pay full price for every impression and learn nothing from it.',
    fix: 'Install the Meta and TikTok pixels, verify the domain, and turn on the Conversions API so attribution survives iOS tracking restrictions.',
    run(doc) {
      const hits = anyOf(doc.lower, ['fbq(', 'connect.facebook.net', 'ttq.', 'tiktok analytics', 'googleadservices', 'snaptr(', 'pintrk(']);
      if (hits.length) return { status: 'pass', evidence: `Advertising pixels detected: ${hits.join(', ')}.` };
      return { status: 'warn', evidence: 'No advertising pixels detected. This only matters if you intend to run paid traffic.' };
    },
  },
];

const STATUS_VALUE = { pass: 1, warn: 0.5, fail: 0, na: null };

export function runChecks(doc) {
  const results = CHECKS.map((check) => {
    let outcome;
    try {
      outcome = check.run(doc);
    } catch (err) {
      outcome = { status: 'na', evidence: `Check could not run: ${err.message}` };
    }
    return { ...check, ...outcome };
  });

  const scored = results.filter((r) => STATUS_VALUE[r.status] !== null);
  const earned = scored.reduce((sum, r) => sum + STATUS_VALUE[r.status] * r.weight, 0);
  const possible = scored.reduce((sum, r) => sum + r.weight, 0);

  const byCategory = Object.entries(CATEGORIES).map(([key, meta]) => {
    const items = scored.filter((r) => r.category === key);
    const got = items.reduce((sum, r) => sum + STATUS_VALUE[r.status] * r.weight, 0);
    const max = items.reduce((sum, r) => sum + r.weight, 0);
    return { key, ...meta, score: max ? Math.round((got / max) * 100) : null, count: items.length };
  });

  return {
    results,
    score: possible ? Math.round((earned / possible) * 100) : 0,
    counts: {
      pass: results.filter((r) => r.status === 'pass').length,
      warn: results.filter((r) => r.status === 'warn').length,
      fail: results.filter((r) => r.status === 'fail').length,
      na: results.filter((r) => r.status === 'na').length,
    },
    byCategory,
  };
}
