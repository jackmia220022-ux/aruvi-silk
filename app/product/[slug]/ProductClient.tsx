"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { Modal, SafeImg, Stars, WishButton } from "@/lib/ui";

type View = { kind: "model" | "hanger" | "detail" | "back"; label: string };
const VIEWS: View[] = [
  { kind: "model", label: "On the muse" },
  { kind: "hanger", label: "On the hanger" },
  { kind: "detail", label: "Weave detail" },
  { kind: "back", label: "Back & pallu" },
];

export default function ProductClient({ slug }: { slug: string }) {
  const { allProducts, products, fmt, addToBag, setOverlay, showToast, admin, mediaUrl, mediaAlt, logEvent } = useStore();
  const p = allProducts.find(x => x.slug === slug);
  const [view, setView] = useState(0);
  const [size, setSize] = useState("38");
  const [qty, setQty] = useState(1);
  const [lightbox, setLightbox] = useState(false);
  const drag = useRef<number | null>(null);
  useEffect(() => { logEvent("view", slug); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const related = useMemo(() => {
    if (!p) return [];
    const same = products.filter(x => x.slug !== p.slug && (x.category === p.category || x.mood === p.mood));
    const rest = products.filter(x => x.slug !== p.slug && !same.includes(x));
    return [...same, ...rest].slice(0, 4);
  }, [p, products]);

  if (!p) return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="display text-5xl font-black text-[#641220]">That silk is not on the rail.</h1>
      <Link href="/#rack" className="mt-7 inline-flex min-h-12 items-center rounded-full bg-[#8f1016] px-7 font-bold text-[#f7efe0]">Back to the rack</Link>
    </main>
  );

  const variant = p.sizes.find(s => s.label === size) ?? p.sizes[2];
  const soldOut = variant.stock <= 0;
  const low = !soldOut && variant.stock <= admin.settings.lowStock;
  const srcOf = (kind: View["kind"]) => mediaUrl(p.slug, kind, p[kind]);
  const altOf = (kind: View["kind"], label: string) => mediaAlt(p.slug, kind, `${p.name} — ${label.toLowerCase()}`);
  const fallbackOf = (kind: View["kind"]) => (kind === "model" ? p.hanger : kind === "hanger" ? p.model : kind === "back" ? p.detail : p.hanger);
  const step = (d: number) => setView(v => (v + d + VIEWS.length) % VIEWS.length);
  const buyNow = () => { addToBag(p.slug, size, qty); setOverlay("checkout"); };

  return (
    <main id="main" className="paisley paisley-dark relative overflow-hidden" style={{ background: `linear-gradient(180deg, ${p.soft}26, #fbf6ea 520px)` }}>
      <div className="relative mx-auto max-w-[1400px] px-4 pb-20 pt-8 sm:px-8">
        <nav aria-label="Breadcrumb" className="text-sm font-semibold text-[#5c4038]">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="inline-flex min-h-11 items-center hover:text-[#8f1016]">Home</Link></li>
            <li aria-hidden="true" className="text-[#c9a227]">❦</li>
            <li><Link href="/#rack" className="inline-flex min-h-11 items-center hover:text-[#8f1016]">The Rack</Link></li>
            <li aria-hidden="true" className="text-[#c9a227]">❦</li>
            <li aria-current="page" className="text-[#641220]">{p.name}</li>
          </ol>
        </nav>

        <div className="mt-4 grid gap-10 lg:grid-cols-2">
          {/* gallery */}
          <div>
            <div className="relative touch-pan-y select-none" tabIndex={0} role="region"
              aria-label={`${p.name} gallery, ${VIEWS[view].label}, image ${view + 1} of ${VIEWS.length}. Arrow keys change image.`}
              onKeyDown={e => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
              onPointerDown={e => { if (!(e.target as HTMLElement).closest("button")) drag.current = e.clientX; }}
              onPointerUp={e => { if (drag.current === null) return; const dx = e.clientX - drag.current; drag.current = null; if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1); }}>
              <button type="button" onClick={() => setLightbox(true)} aria-label={`Zoom ${VIEWS[view].label} photo of ${p.name}`} className="arch temple-frame block w-full overflow-hidden shadow-2xl shadow-[#641220]/25">
                <SafeImg key={VIEWS[view].kind} src={srcOf(VIEWS[view].kind)} fallback={fallbackOf(VIEWS[view].kind)} colour={p.colour}
                  alt={altOf(VIEWS[view].kind, VIEWS[view].label)} className="fade-in aspect-[3/4] w-full object-cover object-top" eager />
              </button>
              <span className="mono absolute left-5 top-6 rounded-full bg-[#2e0810]/75 px-3.5 py-1.5 text-[#f3d27a] backdrop-blur">{view + 1}/{VIEWS.length} · {VIEWS[view].label}</span>
              <span className="mono absolute bottom-5 right-5 rounded-full bg-[#fbf6ea]/90 px-3.5 py-1.5 text-[#641220]">Tap to zoom</span>
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#2e0810]/55 text-xl text-[#f7efe0] backdrop-blur hover:bg-[#2e0810]/80">←</button>
              <button type="button" aria-label="Next photo" onClick={() => step(1)} className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#2e0810]/55 text-xl text-[#f7efe0] backdrop-blur hover:bg-[#2e0810]/80">→</button>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-3" role="tablist" aria-label="Gallery views">
              {VIEWS.map((v, i) => (
                <button key={v.kind} type="button" role="tab" aria-selected={i === view} aria-label={v.label} onClick={() => setView(i)}
                  className={`arch-sm overflow-hidden transition ${i === view ? "ring-[3px] ring-[#c1272d] ring-offset-2 ring-offset-[#fbf6ea]" : "opacity-75 hover:opacity-100"}`}>
                  <SafeImg src={srcOf(v.kind)} fallback={fallbackOf(v.kind)} colour={p.colour} alt="" className="aspect-[3/4] w-full object-cover" />
                  <span className="sr-only">{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* details */}
          <div>
            <div className="flex flex-wrap gap-2">
              {p.tags.map(t => <span key={t} className="mono rounded-full border border-[#c9a227] px-3.5 py-1.5 text-[#641220]">{t}</span>)}
            </div>
            <h1 className="display mt-4 text-5xl font-black leading-[1.0] text-[#641220] sm:text-6xl">{p.name}</h1>
            <p className="mt-3 text-lg text-[#5c4038]">{p.tagline}.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Stars rating={p.rating} />
              <span className="text-sm text-[#5c4038]">{p.reviews} reviews</span>
              <span className="mono text-[#8a6d3b]">Silk {p.num} of 12</span>
            </div>
            <p className="mt-5 text-4xl font-black text-[#8f1016]">{fmt(variant.price)}</p>
            <p className="mt-1 text-sm text-[#5c4038]">Blouse piece included · free shipping over {fmt(admin.settings.freeShip)}</p>
            <p className="mt-5 leading-relaxed text-[#46302a]">{p.description}</p>

            <div className="mt-7">
              <h2 className="mono text-[#8a6d3b]">Colour worlds — tap another silk</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {products.map(x => (
                  <Link key={x.slug} href={`/product/${x.slug}/`} title={x.name} aria-label={`${x.name}${x.slug === p.slug ? " (this silk)" : ""}`}
                    aria-current={x.slug === p.slug || undefined}
                    className={`h-11 w-11 rounded-full border-2 transition ${x.slug === p.slug ? "scale-110 border-[#c1272d]" : "border-[#e4d5b8] hover:border-[#c9a227]"}`}
                    style={{ background: `linear-gradient(135deg, ${x.soft}, ${x.colour} 65%)` }} />
                ))}
              </div>
            </div>

            <fieldset className="mt-7">
              <legend className="mono text-[#8a6d3b]">Blouse size</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.sizes.map(s => (
                  <button key={s.label} type="button" aria-pressed={size === s.label}
                    aria-label={`Blouse size ${s.label}${s.stock <= 0 ? ", sold out" : `, ${s.stock} in stock, SKU ${s.sku}`}`}
                    onClick={() => { setSize(s.label); setQty(1); }}
                    className={`min-h-13 min-w-16 rounded-2xl border px-3 py-2 font-bold transition ${size === s.label ? "border-[#641220] bg-[#641220] text-[#f7efe0]" : "border-[#e4d5b8] bg-white text-[#641220] hover:border-[#c9a227]"} ${s.stock <= 0 ? "line-through opacity-60" : ""}`}>
                    {s.label}
                    <span className={`block text-[11px] font-semibold ${size === s.label ? "text-[#f3d27a]" : "text-[#8a6d3b]"}`}>{s.stock <= 0 ? "sold out" : `${s.stock} left`}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-sm" role="status">
                {soldOut ? <span className="font-bold text-[#8f1016]">Blouse {size} is sold out — join the whisper list below.</span>
                  : low ? <span className="font-bold text-[#8f1016]">Only {variant.stock} left in blouse {size} · SKU {variant.sku}</span>
                  : <span className="text-[#5c4038]">{variant.stock} in stock · SKU {variant.sku}</span>}
              </p>
            </fieldset>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-[#e4d5b8] bg-white" aria-label="Quantity">
                <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty(q => Math.max(1, q - 1))} className="grid h-12 w-11 place-items-center rounded-full text-lg disabled:opacity-35">−</button>
                <span className="min-w-8 text-center font-black" aria-live="polite">{qty}</span>
                <button type="button" aria-label="Increase quantity" disabled={soldOut || qty >= variant.stock} onClick={() => setQty(q => Math.min(variant.stock, q + 1))} className="grid h-12 w-11 place-items-center rounded-full text-lg disabled:opacity-35">+</button>
              </div>
              <WishButton slug={p.slug} name={p.name} className="h-12 w-12" />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {soldOut ? (
                <button type="button" onClick={() => { logEvent("notify", `${p.slug} ${size}`); showToast(`We'll whisper when ${p.name} blouse ${size} returns (demo).`); }}
                  className="min-h-13 rounded-full border-2 border-[#8f1016] py-3 font-black text-[#8f1016] sm:col-span-2">Notify me when back</button>
              ) : (
                <>
                  <button type="button" onClick={() => addToBag(p.slug, size, qty)} className="min-h-13 rounded-full bg-[#641220] py-3 font-black text-[#f7efe0] hover:bg-[#8f1016]">Add to bag · {fmt(variant.price * qty)}</button>
                  <button type="button" onClick={buyNow} className="min-h-13 rounded-full bg-[#c1272d] py-3 font-black text-white hover:bg-[#8f1016]">Buy now (demo)</button>
                </>
              )}
            </div>

            <ul className="mt-8 grid grid-cols-3 gap-3 text-center">
              {[["⛟", "Shipping", `Free over ${fmt(admin.settings.freeShip)}`], ["↩", "Returns", "14 days, unworn"], ["❦", "Made", "Handwoven, Kanchipuram"]].map(([icon, title, note]) => (
                <li key={title} className="rounded-3xl border border-[#e4d5b8] bg-white/70 px-3 py-5">
                  <span className="text-2xl text-[#8f1016]" aria-hidden="true">{icon}</span>
                  <span className="mt-1 block font-black text-[#641220]">{title}</span>
                  <span className="mt-0.5 block text-xs text-[#5c4038]">{note}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 divide-y divide-[#e4d5b8] rounded-[26px] border border-[#e4d5b8] bg-white/60">
              {[
                ["The weave", `${p.fullIngredients} Ingredients of the drape: ${p.ingredients.join(" · ")}.`],
                ["Drape & care", p.howTo],
                ["Shipping & returns", `Dispatched folded in muslin within 3 working days. Shipping ${fmt(admin.settings.shipFee)}, free over ${fmt(admin.settings.freeShip)}. 14-day returns on unworn silks with the blouse piece unstitched. Demo storefront — no real orders.`],
              ].map(([title, body], i) => (
                <details key={title} open={i === 0} className="group">
                  <summary className="flex min-h-13 items-center justify-between px-6 py-4 font-black text-[#641220]">
                    {title}<span className="acc-icon text-xl text-[#8f1016]" aria-hidden="true">+</span>
                  </summary>
                  <p className="px-6 pb-5 leading-relaxed text-[#46302a]">{body}</p>
                </details>
              ))}
            </div>
          </div>
        </div>

        {/* related */}
        <section aria-label="Related sarees" className="mt-20">
          <h2 className="display text-center text-4xl font-black text-[#641220] sm:text-5xl">More from the rail</h2>
          <div className="temple-trim temple-trim-thin mx-auto mt-5 w-44" aria-hidden="true" />
          <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {related.map(x => (
              <article key={x.slug} className="group">
                <div className="card-img relative overflow-hidden rounded-[22px] border border-[#e4d5b8] bg-white">
                  <Link href={`/product/${x.slug}/`} aria-label={`View ${x.name}`} className="block">
                    <SafeImg src={x.hanger} fallback={x.model} colour={x.colour} alt={`${x.name} on the hanger`} className="aspect-[3/4] w-full object-cover" />
                  </Link>
                  <WishButton slug={x.slug} name={x.name} className="absolute right-3 top-3" />
                  <button type="button" onClick={() => setOverlay(`quick:${x.slug}`)} className="absolute inset-x-3 bottom-3 min-h-11 rounded-full bg-[#fbf6ea]/92 font-bold text-[#641220] opacity-0 shadow backdrop-blur transition group-hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100">Quick view</button>
                </div>
                <h3 className="display mt-3 text-lg font-bold leading-tight"><Link href={`/product/${x.slug}/`} className="hover:text-[#8f1016]">{x.name}</Link></h3>
                <p className="text-sm text-[#5c4038]">{x.category} · {x.mood}</p>
                <p className="mt-1 font-black text-[#641220]">{fmt(x.sizes[2].price)}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      {lightbox && (
        <Modal title={`${p.name} photo zoom`} onClose={() => setLightbox(false)} wide dark>
          <div className="relative">
            <SafeImg key={VIEWS[view].kind} src={srcOf(VIEWS[view].kind)} fallback={fallbackOf(VIEWS[view].kind)} colour={p.colour}
              alt={altOf(VIEWS[view].kind, VIEWS[view].label)} className="fade-in max-h-[86svh] w-full object-contain" eager />
            <button type="button" data-autofocus aria-label="Close zoom" onClick={() => setLightbox(false)} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-[#2e0810]/75 text-xl text-[#f7efe0]">✕</button>
            <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#2e0810]/65 text-xl text-[#f7efe0]">←</button>
            <button type="button" aria-label="Next photo" onClick={() => step(1)} className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#2e0810]/65 text-xl text-[#f7efe0]">→</button>
            <p className="mono absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2e0810]/80 px-4 py-2 text-[#f3d27a]">{VIEWS[view].label} · {view + 1}/{VIEWS.length}</p>
          </div>
        </Modal>
      )}
    </main>
  );
}
