# ARUVI — Silk for the woven divine

A demo storefront for handwoven silk sarees from the temple looms of Kanchipuram:
maroon, gold and ivory, paisley motifs and temple-border trim throughout.

**Live:** https://jackmia220022-ux.github.io/aruvi-silk/

## What's inside

- **Hero colour worlds** — 8 hero silks; swatches, swipe/drag, arrows or keyboard
  flood the whole hero with the selected silk's colour around the centre muse.
- **Six Moods** — temple-arch panels (Bridal, Festive, Temple, Evening, Haldi,
  Reception) that expand on hover/focus/tap and filter the rack on click.
- **Try the Look** — 3 styled looks with piece-by-piece add-to-bag (saree, blouse,
  choker, jhumka, bangles, oddiyanam) or the whole look in one tap.
- **The Muse** — a CSS 3D curved-arc carousel of all 12 silks (drag/arrows/keys).
- **Find your forever saree** — a 4-card swipe quiz with a majority-vote match.
- **The Rack** — all 12 sarees on a rail with hangers; filter by colour family,
  weave and occasion, sort by price/name, search; quick-view modal with
  front/back toggle, blouse sizes 34–42, stock/SKU, sold-out notify.
- **Product pages** — `/product/<slug>/` for all 12: model/hanger/detail/back
  gallery with thumbs, swipe, keyboard and lightbox; colour swatches, size
  picker, quantity, Add / Buy now, accordions, related silks.
- **Reels** — film-strip of portrait cards; play opens an animated silk-shimmer
  "motion study" (labelled — not a video).
- **Bridal** — sindoor-red atelier, bridal silks, validated appointment booking
  with a reference code (logged in the demo admin).
- **The Loom** — Kanjivaram / Banarasi / Muga selector with zari, weight and
  loom-hours, linking into the rack's weave filter.
- **Chrome** — search (products + moods + weaves), wishlist drawer, demo
  account, bag drawer with free-shipping progress over ₹25,000 and promo
  validation, demo checkout (order numbers `AR-######`, saved to the demo
  admin), currency switcher ₹ / $ / ৳ (INR base), newsletter validation.
- **Demo admin** at `/admin/` (localStorage CMS: products, stock, promos,
  orders, content, settings, analytics).

## Run it

```bash
npm install
npm run dev          # local dev
GITHUB_PAGES=true NEXT_PUBLIC_BASE_PATH=/aruvi-silk npm run build   # static export to out/
```

Next.js 16.5 + Tailwind CSS 4, static export, GitHub Pages basePath
`/aruvi-silk` via `NEXT_PUBLIC_BASE_PATH`.

## Demo limits — read before believing anything

- **No real payments, orders, accounts or bookings.** Checkout, sign-in,
  newsletter and bridal booking are front-end demos; state lives in this
  browser's localStorage only. Demo promo: `ARUVI10` (10% off).
- **Prices are invented** for the demo (₹18,900–₹48,500), as are ratings,
  reviews, stock counts and craft stats. Saree names are evocative demo copy,
  not a real catalogue.
- Product imagery is AI-generated for this demo; every image has an
  onError fallback chain so a missing file never breaks the layout.
- Reels are animated stills ("motion studies"), not video files.

## Credit

Built from a reference reel concept ("ARUVI" handwoven silk sarees,
Kanchipuram) — layout, colour-world hero, moods, try-the-look, muse arc,
rack and reels recreated as an original implementation. No assets copied.
