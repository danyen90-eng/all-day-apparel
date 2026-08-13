/**
 * Fix guides — the content substance behind the published site.
 *
 * Each entry maps to a check ID in `checks.mjs`, so the audit tool and the
 * content library share one source of truth: when the audit flags DSC-04, it
 * links to the DSC-04 guide, which sells the product that fixes DSC-04.
 *
 * Only checks with an entry here get published. This is deliberate. A generator
 * that emitted a page for all thirty checks would produce thin, near-duplicate
 * pages, which is the exact pattern search engines filter out — it would cost
 * rankings rather than earn them. Depth per page is the strategy; volume is not.
 *
 * The `faq` arrays are also the source for the support knowledge base, so every
 * question a buyer emails gets answered once, in public, where it earns traffic.
 */

export const PLATFORMS = {
  shopify: 'Shopify',
  woocommerce: 'WooCommerce',
  html: 'Custom HTML',
};

export const GUIDES = {
  // ---------------------------------------------------------------------------
  'DSC-04': {
    slug: 'add-product-schema-to-shopify',
    title: 'How to add Product schema to a Shopify store',
    intent: 'shopify product schema json-ld',
    blurb:
      'Product structured data is what puts your price, availability, and star rating directly into Google search results. Here is the markup, where it goes, and how to verify it.',
    problem:
      'Your products appear in search as a plain blue link while competitors show price, stock status, and a star rating underneath theirs. Those extra lines are called rich results, and they are driven entirely by structured data in your page source. Without it you are competing for the same click with a fraction of the surface area.',
    stakes:
      'Rich results do not improve your ranking position directly, but they consistently improve click-through rate from the position you already hold. They are also a hard prerequisite for free Google Shopping listings, which means missing schema closes a zero-cost acquisition channel entirely.',
    platforms: {
      shopify: {
        steps: [
          'From your admin, open Online Store → Themes → ⋯ → Edit code.',
          'Open the product template — usually sections/main-product.liquid, or templates/product.liquid on older themes.',
          'Paste the block below at the very end of the file, outside any other tag.',
          'Save, then open a product page and view source to confirm the JSON renders with real values.',
        ],
        filename: 'sections/main-product.liquid',
        lang: 'liquid',
        code: `<script type="application/ld+json">
{
  "@context": "https://schema.org/",
  "@type": "Product",
  "name": {{ product.title | json }},
  "description": {{ product.description | strip_html | truncate: 300 | json }},
  "sku": {{ product.selected_or_first_available_variant.sku | json }},
  "brand": {
    "@type": "Brand",
    "name": {{ product.vendor | json }}
  },
  "image": [
    {%- for image in product.images limit: 5 -%}
      {{ image | image_url: width: 1200 | prepend: 'https:' | json }}
      {%- unless forloop.last -%},{%- endunless -%}
    {%- endfor -%}
  ],
  "offers": {
    "@type": "Offer",
    "url": {{ shop.url | append: product.url | json }},
    "priceCurrency": {{ cart.currency.iso_code | json }},
    "price": {{ product.selected_or_first_available_variant.price | divided_by: 100.0 | json }},
    "availability": "https://schema.org/{% if product.available %}InStock{% else %}OutOfStock{% endif %}"
  }
}
</script>`,
        verify:
          'Paste the product URL into Google’s Rich Results Test. It should report a valid Product with no errors. Warnings about missing aggregateRating are expected until you have reviews.',
      },
      woocommerce: {
        steps: [
          'WooCommerce emits Product schema automatically — check before you add anything.',
          'View source on a product page and search for "@type":"Product".',
          'If it is missing, an SEO plugin is usually suppressing or replacing it. Reconcile the two rather than emitting both.',
          'Only add the snippet below if no schema is present at all.',
        ],
        filename: 'functions.php',
        lang: 'php',
        code: `add_action( 'wp_footer', function () {
    if ( ! is_product() ) {
        return;
    }
    $product = wc_get_product( get_the_ID() );

    $schema = [
        '@context'    => 'https://schema.org/',
        '@type'       => 'Product',
        'name'        => $product->get_name(),
        'description' => wp_strip_all_tags( $product->get_short_description() ),
        'sku'         => $product->get_sku(),
        'image'       => wp_get_attachment_url( $product->get_image_id() ),
        'offers'      => [
            '@type'         => 'Offer',
            'url'           => get_permalink(),
            'priceCurrency' => get_woocommerce_currency(),
            'price'         => $product->get_price(),
            'availability'  => $product->is_in_stock()
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
        ],
    ];

    printf(
        '<script type="application/ld+json">%s</script>',
        wp_json_encode( $schema )
    );
} );`,
        verify: 'Confirm exactly one Product block renders per page. Duplicates are worse than none.',
      },
      html: {
        steps: [
          'Add one JSON-LD script per product page, inside <head> or at the end of <body>.',
          'Populate it from your product data at build time — never hand-maintain it, because it will drift from the visible price and that is what triggers a manual penalty.',
        ],
        filename: 'product.html',
        lang: 'html',
        code: `<script type="application/ld+json">
{
  "@context": "https://schema.org/",
  "@type": "Product",
  "name": "Everyday Heavyweight Tee",
  "description": "240gsm cotton tee cut for daily wear.",
  "sku": "ADT-001-BLK-M",
  "brand": { "@type": "Brand", "name": "ALL DAY" },
  "image": ["https://example.com/assets/tee-front.webp"],
  "offers": {
    "@type": "Offer",
    "url": "https://example.com/products/everyday-tee",
    "priceCurrency": "AUD",
    "price": "65.00",
    "availability": "https://schema.org/InStock"
  }
}
</script>`,
        verify: 'Run the page through the Rich Results Test after every price change.',
      },
    },
    pitfalls: [
      'The price in your schema must match the price on the page. A mismatch is a policy violation, not a technicality, and it can cost you rich results across the whole domain.',
      'Emit one Product block per page. Themes and SEO plugins both like to add their own, and two conflicting blocks is a common cause of silent rich-result loss.',
      'Never mark up a rating you did not collect. Fabricated aggregateRating is the single fastest way to earn a structured data manual action.',
    ],
    faq: [
      {
        q: 'How long until rich results appear in Google?',
        a: 'Typically a few days to three weeks after the page is recrawled. You can request indexing for a single URL in Search Console to speed up the first one, but the rest happen on Google’s own schedule and cannot be forced.',
      },
      {
        q: 'My schema is valid but no rich result shows. Why?',
        a: 'Valid markup makes a page eligible, not guaranteed. Google decides per query whether to show the enhancement. Eligibility is the part you control; display is not.',
      },
      {
        q: 'Do I need schema on collection pages too?',
        a: 'Product schema belongs on product pages. Collection pages benefit from BreadcrumbList instead. Marking a collection page up as a single Product is incorrect and will be flagged.',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  'DSC-03': {
    slug: 'open-graph-tags-for-ecommerce',
    title: 'Why your store link looks broken when shared, and how to fix it',
    intent: 'shopify open graph tags link preview',
    blurb:
      'Without Open Graph tags, every link you paste into Instagram, WhatsApp, or Slack renders as a bare grey URL. Here is the markup that turns it into a proper preview card.',
    problem:
      'You paste your store link into a DM and it arrives as raw text with no image, no title, and no description. Every share is a lost impression, and on a brand that sells through social, sharing is the main distribution channel you have.',
    stakes:
      'This is the cheapest fix on the entire audit. It is fifteen minutes of work, it affects every link anyone ever shares of your store, and the difference is a grey URL versus a full-width product photograph with your brand name on it.',
    platforms: {
      shopify: {
        steps: [
          'Open Online Store → Themes → Edit code → layout/theme.liquid.',
          'Paste the block inside <head>, before the closing </head> tag.',
          'Upload a default share image under Theme settings, so non-product pages get a card too.',
          'Test with a real paste into the channel you actually use.',
        ],
        filename: 'layout/theme.liquid',
        lang: 'liquid',
        code: `<meta property="og:site_name" content="{{ shop.name }}">
<meta property="og:url" content="{{ shop.url }}{{ request.path }}">
<meta property="og:title" content="{{ page_title | escape }}">
<meta property="og:description" content="{{ page_description | default: shop.description | escape }}">
<meta property="og:type" content="{% if template contains 'product' %}product{% else %}website{% endif %}">

{%- if template contains 'product' and product.featured_image -%}
  <meta property="og:image" content="https:{{ product.featured_image | image_url: width: 1200 }}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="{{ 1200 | divided_by: product.featured_image.aspect_ratio | round }}">
{%- elsif settings.share_image -%}
  <meta property="og:image" content="https:{{ settings.share_image | image_url: width: 1200 }}">
{%- endif -%}

<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{{ page_title | escape }}">
<meta name="twitter:description" content="{{ page_description | default: shop.description | escape }}">`,
        verify:
          'Use Facebook’s Sharing Debugger and paste a link into a real Slack or WhatsApp thread. Platforms cache aggressively — the debugger has a re-scrape button, and you will need it.',
      },
      woocommerce: {
        steps: [
          'Most WordPress SEO plugins emit Open Graph tags, but the feature is often switched off by default.',
          'Check Yoast → Social, or Rank Math → Titles & Meta → Social, before writing any code.',
          'Only add the snippet below if no plugin is handling it, and never run both.',
        ],
        filename: 'functions.php',
        lang: 'php',
        code: `add_action( 'wp_head', function () {
    if ( ! is_product() ) {
        return;
    }
    $product = wc_get_product( get_the_ID() );
    $image   = wp_get_attachment_image_src( $product->get_image_id(), 'large' );

    printf( '<meta property="og:type" content="product">' );
    printf( '<meta property="og:title" content="%s">', esc_attr( $product->get_name() ) );
    printf( '<meta property="og:url" content="%s">', esc_url( get_permalink() ) );
    printf(
        '<meta property="og:description" content="%s">',
        esc_attr( wp_strip_all_tags( $product->get_short_description() ) )
    );
    if ( $image ) {
        printf( '<meta property="og:image" content="%s">', esc_url( $image[0] ) );
    }
    printf( '<meta name="twitter:card" content="summary_large_image">' );
} );`,
        verify: 'Confirm only one set of og: tags renders. Duplicates make platforms pick arbitrarily.',
      },
      html: {
        steps: [
          'Add the tags to <head> on every page.',
          'Use an absolute URL for og:image. Relative paths are ignored by every major platform.',
        ],
        filename: 'index.html',
        lang: 'html',
        code: `<meta property="og:site_name" content="ALL DAY">
<meta property="og:type" content="website">
<meta property="og:url" content="https://example.com/">
<meta property="og:title" content="ALL DAY — training essentials built for daily wear">
<meta property="og:description" content="Heavyweight basics cut for people who show up. Free shipping over $100 AUD.">
<meta property="og:image" content="https://example.com/assets/share-card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`,
        verify: 'Paste the live URL into a private Slack channel. What you see there is what customers see.',
      },
    },
    pitfalls: [
      'og:image must be an absolute URL on HTTPS. A relative path silently produces no card at all.',
      '1200×630 is the safe size. Images under 200×200 are rejected outright, and unusual aspect ratios get cropped in ways you did not choose.',
      'Platforms cache previews for weeks. After fixing the tags you must force a re-scrape, or you will conclude the fix failed when it did not.',
    ],
    faq: [
      {
        q: 'I added the tags but the old preview still shows.',
        a: 'That is the platform cache, not your markup. Facebook’s Sharing Debugger has a "Scrape Again" button; LinkedIn has a Post Inspector. WhatsApp caches for around seven days with no manual flush, so append a query string to test.',
      },
      {
        q: 'Do I need Twitter tags if I do not use Twitter?',
        a: 'Yes, because several other apps read twitter:card as a fallback. It is four lines and it costs nothing.',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  'SPD-06': {
    slug: 'shopify-webp-images',
    title: 'Serving WebP images on Shopify without breaking your theme',
    intent: 'shopify webp images convert',
    blurb:
      'Shopify’s CDN already serves WebP automatically — but only if your theme asks for images the right way. Most slow stores are slow because their theme bypasses it.',
    problem:
      'Your product photography is the heaviest thing on the page, and it is shipping as full-size JPEG or PNG. On a phone over cellular data this is the difference between a page that loads and a visitor who leaves.',
    stakes:
      'WebP typically cuts image weight by 25–50% at visually identical quality. On a photography-led apparel store, images are effectively the entire page weight, so this one change often halves load time.',
    platforms: {
      shopify: {
        steps: [
          'You almost certainly do not need to convert anything by hand. Shopify’s CDN negotiates WebP automatically based on the browser’s Accept header.',
          'It only does this for images requested through the image_url filter. Hardcoded /cdn/shop/files/… URLs and CSS background images bypass it entirely.',
          'Find every hardcoded image path in your theme and route it through the filter instead.',
          'Add explicit width and height so the browser reserves space before the file arrives.',
        ],
        filename: 'snippets/product-card.liquid',
        lang: 'liquid',
        code: `{%- comment -%} Bypasses the CDN — ships the original file at full size {%- endcomment -%}
<img src="/cdn/shop/files/tee-front.jpg" alt="Everyday tee">

{%- comment -%} Uses the CDN — negotiates WebP, resizes, and serves responsively {%- endcomment -%}
<img
  src="{{ product.featured_image | image_url: width: 800 }}"
  srcset="{{ product.featured_image | image_url: width: 400 }} 400w,
          {{ product.featured_image | image_url: width: 800 }} 800w,
          {{ product.featured_image | image_url: width: 1200 }} 1200w"
  sizes="(min-width: 750px) 50vw, 100vw"
  width="800"
  height="{{ 800 | divided_by: product.featured_image.aspect_ratio | round }}"
  alt="{{ product.featured_image.alt | escape }}"
  loading="lazy">`,
        verify:
          'Open DevTools → Network → Img, reload, and check the Type column. It should read webp on Chrome. If it reads jpeg, that image is bypassing the CDN.',
      },
      woocommerce: {
        steps: [
          'WordPress does not convert to WebP on its own. Use an image optimisation plugin, or convert at upload.',
          'Serve with a <picture> element so browsers without WebP support still get a working image.',
        ],
        filename: 'template-parts/product-image.php',
        lang: 'html',
        code: `<picture>
  <source srcset="/wp-content/uploads/tee-front.webp" type="image/webp">
  <img src="/wp-content/uploads/tee-front.jpg"
       width="800" height="1000"
       alt="Everyday heavyweight tee, front view"
       loading="lazy">
</picture>`,
        verify: 'Confirm the WebP variant is actually being served, not just generated and sitting unused on disk.',
      },
      html: {
        steps: [
          'Convert your library once with a build step, and keep the original as a fallback.',
          'cwebp ships with libwebp and handles a whole directory in one pass.',
        ],
        filename: 'convert.sh',
        lang: 'bash',
        code: `#!/usr/bin/env bash
# Convert every JPEG and PNG in assets/ to WebP at quality 80,
# keeping the originals as <picture> fallbacks.
set -euo pipefail

for file in assets/*.{jpg,jpeg,png}; do
  [ -e "$file" ] || continue
  cwebp -q 80 "$file" -o "\${file%.*}.webp"
  printf '%s -> %s\\n' "$file" "\${file%.*}.webp"
done`,
        verify: 'Compare directory sizes before and after. A 40% reduction is normal for photography.',
      },
    },
    pitfalls: [
      'Quality 80 is the sweet spot for photography. Above 90 the file barely shrinks; below 70 compression artefacts show on flat colour, which is exactly what apparel product shots are made of.',
      'Converting to WebP does not help if you still serve a 3000px image into a 400px slot. Resize first, then convert — otherwise you have optimised the wrong dimension.',
      'On Shopify, CSS background images never get CDN format negotiation. Move anything above the fold into a real <img> tag so it can be optimised and preloaded.',
    ],
    faq: [
      {
        q: 'Does WebP hurt image quality?',
        a: 'Not at quality 80 for photographic content — the difference is not visible at normal viewing sizes. Flat graphics and text-heavy images are the exception, and those should usually be SVG anyway.',
      },
      {
        q: 'Do I need AVIF as well?',
        a: 'Not yet. AVIF compresses better but encodes slowly and support is thinner. WebP captures most of the benefit at a fraction of the complexity.',
      },
      {
        q: 'Shopify says it serves WebP automatically. Why is my store still shipping JPEGs?',
        a: 'Because automatic negotiation only applies to images requested through the image_url filter. Hardcoded CDN paths and CSS backgrounds bypass it, and that is what most slow themes are full of.',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  'SPD-03': {
    slug: 'lazy-loading-product-images',
    title: 'Lazy loading product images without hurting your largest paint',
    intent: 'lazy load images shopify loading lazy',
    blurb:
      'Lazy loading everything is a common mistake that makes your most important image load later. Here is the rule that actually works.',
    problem:
      'Without lazy loading, the browser downloads every photograph on the page before the visitor has scrolled to any of them. A thirty-product collection page downloads thirty images to show six.',
    stakes:
      'On a collection page this is usually the single largest speed win available, and it is one HTML attribute. The catch is that applying it to the hero image makes your Largest Contentful Paint worse, not better — which is why so many stores apply it and see no improvement.',
    platforms: {
      shopify: {
        steps: [
          'Add loading="lazy" to every image below the fold.',
          'Leave the hero and the first row of product cards eager, and preload the hero.',
          'In a Liquid loop, use forloop.index to switch behaviour on the first few items.',
        ],
        filename: 'sections/collection-grid.liquid',
        lang: 'liquid',
        code: `{%- for product in collection.products -%}
  <img
    src="{{ product.featured_image | image_url: width: 600 }}"
    width="600"
    height="{{ 600 | divided_by: product.featured_image.aspect_ratio | round }}"
    alt="{{ product.featured_image.alt | escape }}"
    {%- comment -%}
      The first row is above the fold on most viewports. Lazy-loading it
      delays the largest paint instead of improving it.
    {%- endcomment -%}
    loading="{% if forloop.index <= 3 %}eager{% else %}lazy{% endif %}"
    {% if forloop.index <= 3 %}fetchpriority="high"{% endif %}>
{%- endfor -%}`,
        verify:
          'Run PageSpeed Insights on the collection page. The LCP element should be a first-row product image, and it should not be lazy-loaded.',
      },
      woocommerce: {
        steps: [
          'WordPress adds loading="lazy" automatically to most images since 5.5.',
          'The problem is that it applies it to the hero too. Exclude above-the-fold images explicitly.',
        ],
        filename: 'functions.php',
        lang: 'php',
        code: `// WordPress lazy-loads the first image by default, which delays LCP.
// Skip lazy loading on the first image rendered in the main content.
add_filter( 'wp_img_tag_add_loading_attr', function ( $value, $image, $context ) {
    static $seen = 0;

    if ( 'the_content' === $context && 0 === $seen++ ) {
        return false;
    }

    return $value;
}, 10, 3 );`,
        verify: 'View source and confirm the hero image has no loading attribute.',
      },
      html: {
        steps: [
          'Add loading="lazy" to every image except those visible on first paint.',
          'Preload the hero so it starts downloading before the CSS finishes parsing.',
        ],
        filename: 'index.html',
        lang: 'html',
        code: `<!-- In <head>: start the hero download immediately -->
<link rel="preload" as="image" href="/assets/hero.webp" fetchpriority="high">

<!-- Hero: eager, high priority, never lazy -->
<img src="/assets/hero.webp" width="1600" height="900"
     alt="Two athletes in ALL DAY training kit" fetchpriority="high">

<!-- Everything below the fold -->
<img src="/assets/tee-front.webp" width="600" height="750"
     alt="Everyday heavyweight tee, front view" loading="lazy">`,
        verify: 'In DevTools → Network, the hero should be among the first requests, not among the last.',
      },
    },
    pitfalls: [
      'Never lazy-load the hero. It is almost always the Largest Contentful Paint element, and lazy-loading it directly worsens the metric you are trying to improve.',
      'Lazy loading without width and height attributes trades one problem for another: images pop in and shove the layout around as they arrive.',
      'A JavaScript lazy-loading library is no longer necessary. The native attribute is supported everywhere that matters and does not block rendering.',
    ],
    faq: [
      {
        q: 'Should I lazy-load everything to be safe?',
        a: 'No. Lazy-loading above-the-fold images delays the largest paint and makes your Core Web Vitals worse. The rule is: everything below the fold, nothing above it.',
      },
      {
        q: 'Do I still need a lazy loading app or plugin?',
        a: 'No. Native loading="lazy" is supported by every current browser, needs no JavaScript, and cannot block rendering the way a library can.',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  'TRS-01': {
    slug: 'get-first-product-reviews',
    title: 'How to get your first product reviews when you have no customers',
    intent: 'how to get product reviews new store',
    blurb:
      'Social proof is the highest-weighted item on the audit and the hardest to fake honestly. Here is how to get real reviews from a standing start.',
    problem:
      'For an unknown brand, other customers are the only credible witness you have. A store with no reviews asks every visitor to be the first person ever to trust it, which is a much bigger ask than the price tag suggests.',
    stakes:
      'Reviews are the highest-weighted single check in the audit. They compound with everything else: paid traffic converts better against them, and review content itself earns long-tail search traffic you did not write.',
    platforms: {
      shopify: {
        steps: [
          'Install a review app — Judge.me and Loox both have workable free tiers. Do not build this yourself.',
          'Turn on automatic post-purchase review requests, timed for a few days after estimated delivery rather than after dispatch.',
          'Import any reviews you already have from Instagram comments or emails, with the reviewer’s permission.',
          'Surface star ratings on the product grid, not only on the product page — the grid is where the decision to click is made.',
          'Offer a small incentive for photo reviews. Photographs from real customers outperform text by a wide margin on apparel.',
        ],
        filename: 'snippets/product-card.liquid',
        lang: 'liquid',
        code: `{%- comment -%}
  Judge.me exposes a preview badge for collection grids. Rendering it on the
  card matters more than the product page: the grid is where the click decision
  happens, and a card with no rating loses to one that has one.
{%- endcomment -%}
<div class="product-card">
  <a href="{{ product.url }}">
    <img src="{{ product.featured_image | image_url: width: 600 }}"
         width="600"
         height="{{ 600 | divided_by: product.featured_image.aspect_ratio | round }}"
         alt="{{ product.featured_image.alt | escape }}"
         loading="lazy">
    <h3>{{ product.title }}</h3>
    {% render 'judgeme_widgets', widget_type: 'judgeme_preview_badge', product: product %}
    <span class="price">{{ product.price | money }}</span>
  </a>
</div>`,
        verify: 'Check that the badge renders on collection pages, and that products with zero reviews degrade gracefully rather than showing an empty box.',
      },
      woocommerce: {
        steps: [
          'Reviews are built in — enable them under WooCommerce → Settings → Products.',
          'Turn on verified-owner labels, which materially increase how much weight a reader gives a review.',
          'Add a follow-up email through an automation plugin, sent a few days after delivery.',
        ],
        filename: 'functions.php',
        lang: 'php',
        code: `// Show the star rating on shop and category listings, not just product pages.
add_action( 'woocommerce_after_shop_loop_item_title', function () {
    global $product;

    if ( $product && $product->get_review_count() > 0 ) {
        woocommerce_template_loop_rating();
    }
}, 5 );`,
        verify: 'Confirm ratings appear on the shop archive page.',
      },
      html: {
        steps: [
          'Collect reviews by email until the volume justifies a platform.',
          'Publish them as real content with the reviewer’s first name and the item purchased.',
          'Mark them up with Review schema so they can appear in search results.',
        ],
        filename: 'product.html',
        lang: 'html',
        code: `<section class="reviews">
  <h2>What people say</h2>
  <article>
    <p class="rating" aria-label="5 out of 5 stars">★★★★★</p>
    <blockquote>
      Held its shape after twenty washes. First tee I have owned that still
      looks right after a season of training.
    </blockquote>
    <cite>Marcus T. — Everyday Heavyweight Tee, size L</cite>
  </article>
</section>`,
        verify: 'Only add aggregateRating schema once you have genuinely collected the ratings it claims.',
      },
    },
    pitfalls: [
      'Never write your own reviews or buy them. Beyond the legal exposure in most markets, fabricated reviews read as fabricated and cost more trust than the empty state did.',
      'Do not hide negative reviews. A perfect five-star average reads as filtered; a 4.6 with a couple of honest three-star reviews reads as real and converts better.',
      'Ask after delivery, not after dispatch. A request that arrives before the parcel does gets ignored, and you only get one.',
    ],
    faq: [
      {
        q: 'How many reviews before it makes a difference?',
        a: 'The jump from zero to any is the largest one. Five genuine reviews on a product does most of the work; the returns diminish quickly after about twenty.',
      },
      {
        q: 'Can I show reviews from Instagram?',
        a: 'Yes, with the person’s permission, and label them accurately as social comments rather than verified purchases. Do not fold them into a verified-purchase star average.',
      },
      {
        q: 'Is it worth paying for a review app on a new store?',
        a: 'Not initially. The free tiers of Judge.me and Loox cover you well past your first hundred orders. Upgrade when the automation saves you real time, not before.',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  'CNV-05': {
    slug: 'apparel-size-guide-that-reduces-returns',
    title: 'Building an apparel size guide that actually reduces returns',
    intent: 'apparel size guide reduce returns ecommerce',
    blurb:
      'Missing fit information suppresses first orders and inflates returns on the orders you do get. You pay for it twice. Here is what a size guide needs to contain.',
    problem:
      'Clothing bought online cannot be tried on, so every purchase is a bet on fit. A size chart with only S/M/L and no measurements does not settle that bet — it just moves the uncertainty to after checkout, where it costs you a return instead of a sale.',
    stakes:
      'Fit is the leading cause of apparel returns. A return costs you the outbound shipping, the return shipping, the handling, and often the resale value of the item. Reducing the return rate by a few points frequently beats a comparable increase in conversion rate on net margin.',
    platforms: {
      shopify: {
        steps: [
          'Measure real garments flat, in centimetres, across chest, length, and sleeve. Do not copy a supplier chart you have not verified.',
          'Publish the measurements as a real HTML table, not an image — an image cannot be read by screen readers, cannot be translated, and cannot be found by search.',
          'Link the guide directly beside the size selector, not buried in the footer.',
          'Add a fit note on every product: what the model is wearing and their height.',
        ],
        filename: 'snippets/size-guide.liquid',
        lang: 'liquid',
        code: `<details class="size-guide">
  <summary>Size guide &amp; fit</summary>

  <p class="fit-note">
    Model is 183cm and wears a size M. Cut for a regular fit —
    size up for a relaxed drape.
  </p>

  <table>
    <caption>Garment measurements, laid flat, in centimetres</caption>
    <thead>
      <tr><th scope="col">Size</th><th scope="col">Chest</th><th scope="col">Length</th><th scope="col">Sleeve</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">S</th><td>50</td><td>70</td><td>20</td></tr>
      <tr><th scope="row">M</th><td>53</td><td>72</td><td>21</td></tr>
      <tr><th scope="row">L</th><td>56</td><td>74</td><td>22</td></tr>
      <tr><th scope="row">XL</th><td>59</td><td>76</td><td>23</td></tr>
    </tbody>
  </table>
</details>`,
        verify:
          'Open a product page on a phone. The size guide must be reachable without leaving the page or losing the selected variant.',
      },
      woocommerce: {
        steps: [
          'Add the guide as a product tab so it sits alongside the description rather than below the fold.',
          'Use per-category tables — a hoodie chart on a tee is worse than no chart.',
        ],
        filename: 'functions.php',
        lang: 'php',
        code: `add_filter( 'woocommerce_product_tabs', function ( $tabs ) {
    $tabs['size_guide'] = [
        'title'    => __( 'Size guide', 'woocommerce' ),
        'priority' => 15,
        'callback' => function () {
            wc_get_template( 'single-product/size-guide.php' );
        },
    ];

    return $tabs;
} );`,
        verify: 'Confirm the tab appears on apparel products and is suppressed on accessories.',
      },
      html: {
        steps: [
          'Publish one size guide page per garment type and link it from every relevant product.',
          'Include a "how to measure" section — most customers do not know how to measure a chest correctly.',
        ],
        filename: 'size-guide.html',
        lang: 'html',
        code: `<h2>How to measure</h2>
<ol>
  <li><strong>Chest.</strong> Lay a shirt you already own flat. Measure armpit
      to armpit and compare to the chest column below.</li>
  <li><strong>Length.</strong> Measure from the highest point of the shoulder
      straight down to the hem.</li>
</ol>
<p>Between two sizes? Our cuts run true to size. Size up for a relaxed fit.</p>`,
        verify: 'Ask three people to use the guide and pick a size. If any hesitate, the instructions are not specific enough.',
      },
    },
    pitfalls: [
      'Publish garment measurements, not body measurements, and say which they are. "Chest 53cm" is meaningless without stating that it is the garment laid flat.',
      'A size chart as a JPEG cannot be read by screen readers, cannot be translated, and cannot be indexed. Use a real table.',
      'Do not reuse one chart across every garment. A relaxed hoodie and a fitted tee measured the same way will not fit the same way.',
    ],
    faq: [
      {
        q: 'Should the size guide open in a modal or a new page?',
        a: 'Inline or modal. Sending the customer to a separate page risks losing the variant they had selected, and on mobile they frequently do not come back.',
      },
      {
        q: 'How much does a good size guide reduce returns?',
        a: 'It varies widely by category and how bad the starting point was, so treat any specific figure you read with suspicion. Measure your own return rate for a month before and after, and let your own numbers answer it.',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  'MSR-01': {
    slug: 'ga4-ecommerce-tracking-shopify',
    title: 'Setting up GA4 ecommerce tracking on Shopify that survives checkout',
    intent: 'ga4 shopify ecommerce tracking setup',
    blurb:
      'Shopify will not let you edit checkout, which is exactly where purchase events fire. Customer Events is the supported route, and most broken setups are broken because they skipped it.',
    problem:
      'Without working analytics, every other decision is guesswork. You cannot tell a good week from a lucky one, you cannot tell which product page is leaking, and you cannot prove any fix worked.',
    stakes:
      'This is the check that makes every other check measurable. Fix it first, because a month of traffic without tracking is a month you can never analyse retrospectively.',
    platforms: {
      shopify: {
        steps: [
          'Install the official Google & YouTube channel app — it wires up the base GA4 tag and the product feed.',
          'For custom events, use Settings → Customer events → Add custom pixel. Do not paste tracking code into theme.liquid: it will not fire on checkout, which is where purchases happen.',
          'Add the pixel below, then place a real test order.',
          'Confirm in GA4 → Reports → Realtime that the purchase event arrives with a value attached.',
        ],
        filename: 'Settings → Customer events → Custom pixel',
        lang: 'javascript',
        code: `// Shopify custom pixels run in a sandbox with an \`analytics\` object.
// This is the only place checkout events are observable.
analytics.subscribe('checkout_completed', (event) => {
  const checkout = event.data.checkout;

  gtag('event', 'purchase', {
    transaction_id: checkout.order.id,
    value: checkout.totalPrice.amount,
    currency: checkout.currencyCode,
    items: checkout.lineItems.map((line) => ({
      item_id: line.variant.sku,
      item_name: line.title,
      price: line.variant.price.amount,
      quantity: line.quantity,
    })),
  });
});

analytics.subscribe('product_added_to_cart', (event) => {
  const line = event.data.cartLine;

  gtag('event', 'add_to_cart', {
    currency: line.cost.totalAmount.currencyCode,
    value: line.cost.totalAmount.amount,
    items: [{ item_id: line.merchandise.sku, item_name: line.merchandise.product.title }],
  });
});`,
        verify:
          'Place a real test order and refund it. GA4 Realtime should show purchase with a non-zero value within about thirty seconds. If value is missing, the currency or amount path is wrong.',
      },
      woocommerce: {
        steps: [
          'Use a maintained GA4 integration plugin rather than hand-rolling the datalayer.',
          'Verify the purchase event fires on the order-received page, including for offline payment methods.',
        ],
        filename: 'functions.php',
        lang: 'php',
        code: `add_action( 'woocommerce_thankyou', function ( $order_id ) {
    $order = wc_get_order( $order_id );

    if ( ! $order || $order->get_meta( '_ga4_tracked' ) ) {
        return; // Guard against the thank-you page being reloaded.
    }

    $items = [];
    foreach ( $order->get_items() as $item ) {
        $product = $item->get_product();
        $items[] = [
            'item_id'   => $product ? $product->get_sku() : '',
            'item_name' => $item->get_name(),
            'quantity'  => $item->get_quantity(),
            'price'     => $order->get_item_total( $item ),
        ];
    }

    $payload = [
        'transaction_id' => $order->get_order_number(),
        'value'          => (float) $order->get_total(),
        'currency'       => $order->get_currency(),
        'items'          => $items,
    ];

    printf(
        '<script>gtag("event","purchase",%s);</script>',
        wp_json_encode( $payload )
    );

    $order->update_meta_data( '_ga4_tracked', 1 );
    $order->save();
}, 10, 1 );`,
        verify: 'Reload the thank-you page and confirm the event does not fire twice.',
      },
      html: {
        steps: [
          'Load the GA4 tag once in <head>.',
          'Fire purchase from your own order confirmation page, with a guard against double counting on reload.',
        ],
        filename: 'confirmation.html',
        lang: 'html',
        code: `<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXX');

  // Guard: a customer refreshing this page must not double-count the order.
  if (!sessionStorage.getItem('purchase_sent')) {
    gtag('event', 'purchase', {
      transaction_id: 'ORD-1042',
      value: 130.00,
      currency: 'AUD',
      items: [{ item_id: 'ADT-001-BLK-M', item_name: 'Everyday Tee', quantity: 2, price: 65.00 }]
    });
    sessionStorage.setItem('purchase_sent', '1');
  }
</script>`,
        verify: 'Compare GA4 revenue against your payment processor weekly. A gap above about 5% means events are being lost.',
      },
    },
    pitfalls: [
      'Tracking code pasted into theme.liquid does not run on Shopify checkout. This is the single most common reason a store shows traffic but no purchases in GA4.',
      'Send value and currency on every purchase event. Without them GA4 records the conversion but no revenue, and every downstream report is useless.',
      'Filter your own traffic and test orders out, or your conversion rate will read high and your decisions will follow it in the wrong direction.',
    ],
    faq: [
      {
        q: 'GA4 shows sessions but no purchases. What is wrong?',
        a: 'Almost always that the purchase event is only in theme code, which never executes on Shopify’s checkout. Move it to a custom pixel under Settings → Customer events.',
      },
      {
        q: 'GA4 revenue does not match Shopify. Why?',
        a: 'Some gap is normal — ad blockers, consent refusals, and cross-device journeys all cost events. Above roughly 10% points at a real implementation bug, most often double-firing or a missing currency field.',
      },
      {
        q: 'Do I need Google Tag Manager?',
        a: 'Not for a single store. GTM adds a layer worth having once you run many tags across several properties; before that it is one more place for the setup to break.',
      },
    ],
  },
};

export const GUIDE_IDS = Object.keys(GUIDES);
