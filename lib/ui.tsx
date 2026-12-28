"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { basePath, LOOKS, MOODS, WEAVES, type Product, type Promo } from "./data";
import { useStore, type BagLine, type Currency, type Order } from "./store";

/* ---------- image with fallback chain: src -> fallback -> branded placeholder ---------- */
const placeholder = (colour = "#641220", label = "ARUVI") => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='720' height='960'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${colour}'/><stop offset='1' stop-color='#2e0810'/></linearGradient></defs><rect width='720' height='960' fill='url(#g)'/><g fill='none' stroke='#f3d27a' stroke-opacity='.35' stroke-width='3'><path d='M360 210 C470 330 470 520 360 640 C250 520 250 330 360 210 Z'/><path d='M360 300 C430 390 430 510 360 580 C290 510 290 390 360 300 Z'/></g><circle cx='360' cy='470' r='16' fill='#f3d27a' fill-opacity='.7'/><text x='360' y='780' text-anchor='middle' font-family='Georgia,serif' font-size='54' letter-spacing='14' fill='#f3d27a'>${label}</text><g fill='#c9a227'>${Array.from({ length: 12 }, (_, i) => `<path d='M${i * 60} 960 L${i * 60 + 30} 916 L${i * 60 + 60} 960 Z'/>`).join("")}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
const withBase = (src: string) => (src.startsWith("/") && !src.startsWith("//") ? `${basePath}${src}` : src);
/** Prefix a public asset path with the deploy basePath (used by admin media previews). */
export const src = withBase;

export function SafeImg({ src, fallback, alt, className = "", colour, eager = false }: {
  src: string; fallback?: string; alt: string; className?: string; colour?: string; eager?: boolean;
}) {
  const chain = useMemo(() => [src, ...(fallback && fallback !== src ? [fallback] : []), placeholder(colour)], [src, fallback, colour]);
  const [step, setStep] = useState(0);
  useEffect(() => setStep(0), [src, fallback]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={withBase(chain[Math.min(step, chain.length - 1)])} alt={alt} className={className}
      loading={eager ? "eager" : "lazy"} decoding="async" draggable={false}
      onError={() => setStep(s => Math.min(s + 1, chain.length - 1))} />
  );
}

/* ---------- modal shell with focus trap ---------- */
export function Modal({ title, onClose, children, wide = false, dark = false }: {
  title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; dark?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.querySelector<HTMLElement>("[data-autofocus]")?.focus() ?? el?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      if (e.key === "Tab" && el) {
        const f = [...el.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="fade-in fixed inset-0 z-[120] flex items-end justify-center bg-[#2e0810]/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`pop-in max-h-[94svh] w-full overflow-y-auto rounded-t-[26px] shadow-2xl sm:rounded-[26px] ${wide ? "max-w-4xl" : "max-w-lg"} ${dark ? "bg-[#2e0810] text-[#f7efe0]" : "bg-[#fbf6ea] text-[#2b1210]"}`}>
        {children}
      </div>
    </div>
  );
}

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, textarea')].filter(x => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="fade-in fixed inset-0 z-[120] bg-[#2e0810]/60 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="drawer-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[#fbf6ea] shadow-2xl">
        {children}
      </div>
    </div>
  );
}

/* ---------- shared helpers ---------- */
const pieceMap = new Map(LOOKS.flatMap(l => l.pieces.map(p => [p.id, p] as const)));
export function lineName(line: BagLine, products: Product[]): string {
  return products.find(p => p.slug === line.slug)?.name ?? pieceMap.get(line.key)?.name ?? line.key;
}
export function lineImg(line: BagLine, products: Product[]): { src: string; fallback?: string; colour?: string } {
  const p = products.find(x => x.slug === line.slug);
  if (p) return { src: p.hanger, fallback: p.model, colour: p.colour };
  const piece = pieceMap.get(line.key);
  return { src: piece?.img ?? "/img/piece-jewellery.jpg", fallback: "/img/piece-blouse.jpg", colour: "#641220" };
}
export type Totals = { subtotal: number; discount: number; shipping: number; tax: number; total: number };
export function calcTotals(bag: BagLine[], promo: Promo | null, settings: { shipFee: number; freeShip: number; taxPct: number }): Totals {
  const subtotal = bag.reduce((s, l) => s + l.price * l.qty, 0);
  const discount = promo ? Math.round(subtotal * promo.pct) / 100 : 0;
  const net = subtotal - discount;
  const shipping = bag.length === 0 || net >= settings.freeShip ? 0 : settings.shipFee;
  const tax = Math.round(net * settings.taxPct) / 100;
  return { subtotal, discount, shipping, tax, total: net + shipping + tax };
}
export function validatePromo(code: string, promos: Promo[], subtotal: number): { promo?: Promo; error?: string } {
  const c = code.trim().toUpperCase();
  if (!c) return { error: "Enter a promo code first." };
  const p = promos.find(x => x.code.toUpperCase() === c);
  if (!p) return { error: `“${c}” doesn't exist. Try ARUVI10.` };
  if (!p.active) return { error: `“${c}” is not active right now.` };
  if (p.expiry && new Date(p.expiry + "T23:59:59") < new Date()) return { error: `“${c}” expired on ${p.expiry}.` };
  if (subtotal < p.minSpend) return { error: `“${c}” needs a bag of at least ₹${p.minSpend.toLocaleString("en-IN")}.` };
  return { promo: p };
}
export function dispatchFilter(kind: "mood" | "weave", value: string) {
  try { sessionStorage.setItem(`aruvi-pending-${kind}`, value); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent(`aruvi-${kind}`, { detail: value }));
  document.getElementById("rack")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

export function WishButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { wishlist, toggleWish } = useStore();
  const wished = wishlist.includes(slug);
  return (
    <button type="button" aria-pressed={wished} aria-label={wished ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
      onClick={e => { e.preventDefault(); e.stopPropagation(); toggleWish(slug); }}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border backdrop-blur transition ${wished ? "border-[#8f1016] bg-[#8f1016] text-[#f7efe0]" : "border-[#c9a227]/70 bg-[#fbf6ea]/85 text-[#641220] hover:bg-[#f7efe0]"} ${className}`}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill={wished ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 20.7C6.4 16.9 3 13.6 3 9.9 3 7.2 5 5 7.6 5c1.7 0 3.4 1 4.4 2.5C13 6 14.7 5 16.4 5 19 5 21 7.2 21 9.9c0 3.7-3.4 7-9 10.8Z" /></svg>
    </button>
  );
}
export const Stars = ({ rating }: { rating: number }) => (
  <span className="inline-flex items-center gap-1" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
    <span className="flex text-[#c9a227]" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => (
      <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i < Math.round(rating) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8Z" /></svg>))}
    </span><span className="text-sm font-semibold">{rating.toFixed(1)}</span>
  </span>
);
const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/* ---------- header / footer ---------- */
const NAV: [string, string][] = [
  ["Home", "home"], ["Moods", "moods"], ["Try the Look", "look"], ["The Muse", "muse"],
  ["All Sarees", "rack"], ["The Rack", "rack"], ["Reels", "reels"], ["Bridal", "bridal"], ["The Loom", "loom"],
];
const CURRENCIES: [Currency, string, string][] = [["INR", "₹", "Indian rupees"], ["USD", "$", "US dollars"], ["BDT", "৳", "Bangladeshi taka"]];

function Header() {
  const { bag, wishlist, currency, setCurrency, setOverlay, admin } = useStore();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const count = bag.reduce((s, l) => s + l.qty, 0);
  const href = (id: string) => (pathname === "/" ? `#${id}` : `${basePath}/#${id}`);
  const iconBtn = "relative grid h-11 w-11 place-items-center rounded-full text-[#f7efe0] transition hover:bg-white/10";
  return (
    <header className="sticky top-0 z-[90]">
      {admin.settings.demoBanner && (
        <p className="bg-[#8f1016] px-4 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#f7efe0]">
          Demo storefront — no real payments · <span className="text-[#f3d27a]">ARUVI10</span> takes 10% off · free shipping over ₹25,000
        </p>
      )}
      <div className="px-3 pt-3 sm:px-5">
        <nav aria-label="Main" className="mx-auto flex max-w-[1500px] items-center gap-1 rounded-full border border-[#c9a227]/40 bg-[#2e0810]/90 py-1.5 pl-4 pr-1.5 shadow-xl shadow-[#2e0810]/25 backdrop-blur-md sm:pl-6">
          <Link href="/" className="display mr-1 shrink-0 text-[17px] font-black tracking-[.14em] text-[#f3d27a] sm:text-[22px] sm:tracking-[.22em]" aria-label="ARUVI home">ARUVI</Link>
          <div className="mx-auto hidden items-center xl:flex">
            {NAV.map(([label, id]) => (
              <a key={label} href={href(id)} className="whitespace-nowrap rounded-full px-2 py-2.5 text-[12px] 2xl:px-3 2xl:text-[13px] font-semibold text-[#f7efe0]/90 transition hover:bg-white/10 hover:text-white">{label}</a>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-0.5 xl:ml-0">
            <div className="mr-1 hidden items-center rounded-full border border-white/20 p-0.5 md:flex" role="group" aria-label="Currency">
              {CURRENCIES.map(([c, sym, label]) => (
                <button key={c} type="button" aria-pressed={currency === c} aria-label={`Prices in ${label}`} onClick={() => setCurrency(c)}
                  className={`h-9 min-w-9 rounded-full px-2 text-sm font-bold transition ${currency === c ? "bg-[#f3d27a] text-[#2e0810]" : "text-[#f7efe0]/80 hover:text-white"}`}>{sym}</button>
              ))}
            </div>
            <button type="button" className={iconBtn} aria-label="Search sarees, moods and weaves" onClick={() => setOverlay("search")}><Icon d="m21 21-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" /></button>
            <button type="button" className={iconBtn} aria-label={`Wishlist, ${wishlist.length} saved`} onClick={() => setOverlay("wishlist")}>
              <Icon d="M12 20.7C6.4 16.9 3 13.6 3 9.9 3 7.2 5 5 7.6 5c1.7 0 3.4 1 4.4 2.5C13 6 14.7 5 16.4 5 19 5 21 7.2 21 9.9c0 3.7-3.4 7-9 10.8Z" />
              {wishlist.length > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#c9a227] px-1 text-[11px] font-black text-[#2e0810]">{wishlist.length}</span>}
            </button>
            <button type="button" className={iconBtn} aria-label="Account" onClick={() => setOverlay("account")}><Icon d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" /></button>
            <button type="button" className={iconBtn} aria-label={`Bag, ${count} items`} onClick={() => setOverlay("bag")}>
              <Icon d="M6 8h15l-1.5 12.5a1 1 0 0 1-1 .5h-11a1 1 0 0 1-1-.5L5 8Zm3 0V6a3 3 0 0 1 6 0v2" />
              {count > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#c1272d] px-1 text-[11px] font-black text-white">{count}</span>}
            </button>
            <a href={href("rack")} className="ml-1 hidden min-h-11 shrink-0 items-center rounded-full bg-[#c1272d] px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#8f1016] lg:inline-flex">Visit the Store</a>
            <button type="button" className={`${iconBtn} xl:hidden`} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(m => !m)}>
              <Icon d={menu ? "M18 6 6 18M6 6l12 12" : "M4 7h16M4 12h16M4 17h16"} />
            </button>
          </div>
        </nav>
        {menu && (
          <div className="pop-in mx-auto mt-2 max-w-[1500px] rounded-[26px] border border-[#c9a227]/40 bg-[#2e0810]/97 p-4 shadow-2xl backdrop-blur-md xl:hidden">
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {NAV.map(([label, id]) => (
                <a key={label} href={href(id)} onClick={() => setMenu(false)} className="flex min-h-11 items-center rounded-2xl px-4 py-2.5 font-semibold text-[#f7efe0] hover:bg-white/10">{label}</a>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
              <div className="flex items-center rounded-full border border-white/20 p-0.5" role="group" aria-label="Currency">
                {CURRENCIES.map(([c, sym, label]) => (
                  <button key={c} type="button" aria-pressed={currency === c} aria-label={`Prices in ${label}`} onClick={() => setCurrency(c)}
                    className={`h-10 min-w-11 rounded-full px-3 font-bold ${currency === c ? "bg-[#f3d27a] text-[#2e0810]" : "text-[#f7efe0]/80"}`}>{sym} {c}</button>
                ))}
              </div>
              <a href={href("rack")} onClick={() => setMenu(false)} className="inline-flex min-h-11 items-center rounded-full bg-[#c1272d] px-6 py-2.5 font-bold text-white">Visit the Store</a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

function Footer() {
  const { admin, showToast, logEvent } = useStore();
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const href = (id: string) => (pathname === "/" ? `#${id}` : `${basePath}/#${id}`);
  const subscribe = () => {
    if (!emailOk(email)) { setMsg({ ok: false, text: "Please enter a valid email address." }); return; }
    setMsg({ ok: true, text: "Welcome to the loom list. First letter arrives with the next warp." });
    logEvent("newsletter", email.trim()); showToast("Subscribed to the ARUVI loom list."); setEmail("");
  };
  return (
    <footer className="paisley relative overflow-hidden bg-[#2e0810] text-[#f7efe0]">
      <div className="temple-trim" aria-hidden="true" />
      <div className="relative mx-auto max-w-[1500px] px-5 pb-10 pt-14 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1.4fr]">
          <div>
            <p className="display text-3xl font-black tracking-[.22em] text-[#f3d27a]">ARUVI</p>
            <p className="mt-3 max-w-xs text-[#f7efe0]/75">{admin.content.footerLine}</p>
            <p className="mono mt-5 text-[#f3d27a]/80">Temple looms · Small batches · Real zari</p>
          </div>
          <nav aria-label="Shop">
            <h3 className="mono text-[#f3d27a]">Shop</h3>
            <ul className="mt-4 space-y-1">
              {[["All Sarees", "rack"], ["Six Moods", "moods"], ["Try the Look", "look"], ["Bridal", "bridal"], ["Reels", "reels"]].map(([l, id]) => (
                <li key={l}><a className="inline-flex min-h-11 items-center text-[#f7efe0]/85 hover:text-white" href={href(id)}>{l}</a></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="House">
            <h3 className="mono text-[#f3d27a]">The House</h3>
            <ul className="mt-4 space-y-1">
              {[["The Muse", "muse"], ["The Loom", "loom"], ["Find your forever saree", "quiz"], ["Book a bridal appointment", "bridal"]].map(([l, id]) => (
                <li key={l}><a className="inline-flex min-h-11 items-center text-[#f7efe0]/85 hover:text-white" href={href(id)}>{l}</a></li>
              ))}
              <li><Link className="inline-flex min-h-11 items-center text-[#f7efe0]/85 hover:text-white" href="/admin/">Demo admin</Link></li>
            </ul>
          </nav>
          <div>
            <h3 className="mono text-[#f3d27a]">The loom list</h3>
            <p className="mt-4 text-[#f7efe0]/75">New warps, bridal appointments and small-batch drops — once a month, never more.</p>
            <form className="mt-4 flex gap-2" noValidate onSubmit={e => { e.preventDefault(); subscribe(); }}>
              <label className="sr-only" htmlFor="newsletter-email">Email address</label>
              <input id="newsletter-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                className="min-h-12 w-full min-w-0 rounded-full border border-[#c9a227]/50 bg-white/5 px-5 text-[#f7efe0] placeholder:text-[#f7efe0]/40" />
              <button type="submit" className="min-h-12 shrink-0 rounded-full bg-[#c1272d] px-6 font-bold text-white hover:bg-[#8f1016]">Join</button>
            </form>
            {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-3 text-sm ${msg.ok ? "text-[#f3d27a]" : "text-[#ffb4ab]"}`}>{msg.text}</p>}
          </div>
        </div>
        <p className="display gold-text pointer-events-none mt-14 select-none text-center text-[19vw] font-black leading-[.8] tracking-[.08em] lg:text-[15rem]" aria-hidden="true">ARUVI</p>
        <div className="temple-trim temple-trim-thin mt-6" aria-hidden="true" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#f7efe0]/60">
          <p>© 2026 ARUVI · Handwoven in Kanchipuram</p>
          <p>Demo storefront — prices are illustrative, no real orders or payments.</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- bag + checkout ---------- */
function TotalsRows({ t, promo }: { t: Totals; promo: Promo | null }) {
  const { fmt, admin } = useStore();
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-[#5c4038]">Subtotal</dt><dd className="font-semibold">{fmt(t.subtotal)}</dd></div>
      {t.discount > 0 && <div className="flex justify-between text-[#8f1016]"><dt>Promo {promo?.code} (−{promo?.pct}%)</dt><dd className="font-semibold">−{fmt(t.discount)}</dd></div>}
      <div className="flex justify-between"><dt className="text-[#5c4038]">Shipping</dt><dd className="font-semibold">{t.shipping === 0 ? "Free" : fmt(t.shipping)}</dd></div>
      {admin.settings.taxPct > 0 && <div className="flex justify-between"><dt className="text-[#5c4038]">Tax ({admin.settings.taxPct}%)</dt><dd className="font-semibold">{fmt(t.tax)}</dd></div>}
      <div className="flex justify-between border-t border-[#e4d5b8] pt-3 text-base"><dt className="font-bold">Total</dt><dd className="font-black">{fmt(t.total)}</dd></div>
    </dl>
  );
}

function BagDrawer({ promo, setPromo }: { promo: Promo | null; setPromo: (p: Promo | null) => void }) {
  const { bag, setQty, setOverlay, fmt, admin, allProducts } = useStore();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const t = calcTotals(bag, promo, admin.settings);
  const freeShip = admin.settings.freeShip;
  const net = t.subtotal - t.discount;
  const pct = Math.min(100, (net / freeShip) * 100);
  const apply = () => {
    const r = validatePromo(code, admin.promos, t.subtotal);
    if (r.error) { setErr(r.error); return; }
    setPromo(r.promo!); setErr("");
  };
  return (
    <Drawer title="Your bag" onClose={() => setOverlay(null)}>
      <div className="flex items-center justify-between border-b border-[#e4d5b8] px-6 py-5">
        <h2 className="display text-2xl font-bold">Your bag <span className="text-base text-[#8f1016]">({bag.reduce((s, l) => s + l.qty, 0)})</span></h2>
        <button type="button" aria-label="Close bag" onClick={() => setOverlay(null)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M18 6 6 18M6 6l12 12" /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {bag.length === 0 ? (
          <div className="py-14 text-center">
            <p className="display text-3xl font-bold">The rail is waiting.</p>
            <p className="mt-2 text-[#5c4038]">Your bag is empty — twelve silks are hanging one tap away.</p>
            <button type="button" onClick={() => { setOverlay(null); document.getElementById("rack")?.scrollIntoView({ behavior: "smooth" }); }}
              className="mt-6 min-h-12 rounded-full bg-[#8f1016] px-7 font-bold text-[#f7efe0]">Browse the rack</button>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#e4d5b8] bg-[#f7efe0] p-4">
              <p className="text-sm font-semibold" role="status">
                {net >= freeShip ? "Free shipping unlocked — the silk travels on us." : `${fmt(freeShip - net)} away from free shipping (over ${fmt(freeShip)})`}
              </p>
              <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#e4d5b8]" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free shipping">
                <div className="h-full rounded-full bg-gradient-to-r from-[#c9a227] to-[#8f1016] transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <ul className="mt-5 space-y-4">
              {bag.map(line => {
                const img = lineImg(line, allProducts);
                const name = lineName(line, allProducts);
                return (
                  <li key={line.key} className="flex gap-4 rounded-2xl border border-[#e4d5b8] bg-white/60 p-3">
                    <SafeImg src={img.src} fallback={img.fallback} colour={img.colour} alt={name} className="arch-sm h-24 w-[72px] shrink-0 object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-snug">{name}</p>
                      <p className="mono mt-1 text-[#8a6d3b]">{line.size === "One size" ? "One size" : `Blouse ${line.size}`} · {line.sku}</p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-full border border-[#e4d5b8]">
                          <button type="button" aria-label={`Decrease quantity of ${name}`} onClick={() => setQty(line.key, line.qty - 1)} className="grid h-11 w-10 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M5 12h14" size={16} /></button>
                          <span className="min-w-7 text-center font-bold" aria-label={`Quantity ${line.qty}`}>{line.qty}</span>
                          <button type="button" aria-label={`Increase quantity of ${name}`} onClick={() => setQty(line.key, line.qty + 1)} className="grid h-11 w-10 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M12 5v14M5 12h14" size={16} /></button>
                        </div>
                        <p className="font-black">{fmt(line.price * line.qty)}</p>
                      </div>
                      <button type="button" onClick={() => setQty(line.key, 0)} className="mt-1 min-h-11 text-sm font-semibold text-[#8f1016] underline underline-offset-4">Remove</button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6">
              <label htmlFor="promo-code" className="mono text-[#8a6d3b]">Promo code</label>
              {promo ? (
                <p className="mt-2 flex items-center justify-between rounded-2xl border border-[#c9a227] bg-[#f7efe0] px-4 py-3 text-sm font-semibold">
                  {promo.code} applied — {promo.pct}% off
                  <button type="button" className="min-h-11 font-bold text-[#8f1016] underline underline-offset-4" onClick={() => { setPromo(null); setCode(""); }}>Remove</button>
                </p>
              ) : (
                <div className="mt-2 flex gap-2">
                  <input id="promo-code" value={code} onChange={e => setCode(e.target.value)} placeholder="ARUVI10" autoComplete="off"
                    className="min-h-12 w-full min-w-0 rounded-full border border-[#e4d5b8] bg-white px-5 uppercase" />
                  <button type="button" onClick={apply} className="min-h-12 shrink-0 rounded-full bg-[#641220] px-6 font-bold text-[#f7efe0]">Apply</button>
                </div>
              )}
              {err && <p role="alert" className="mt-2 text-sm font-semibold text-[#8f1016]">{err}</p>}
            </div>
          </>
        )}
      </div>
      {bag.length > 0 && (
        <div className="border-t border-[#e4d5b8] px-6 py-5">
          <TotalsRows t={t} promo={promo} />
          <button type="button" onClick={() => setOverlay("checkout")} className="mt-4 min-h-13 w-full rounded-full bg-[#c1272d] py-3.5 text-base font-bold text-white hover:bg-[#8f1016]">
            Checkout · {fmt(t.total)} (demo)
          </button>
          <p className="mt-2.5 text-center text-xs text-[#5c4038]">Demo checkout — no real payment is taken.</p>
        </div>
      )}
    </Drawer>
  );
}

function CheckoutModal({ promo, setPromo }: { promo: Promo | null; setPromo: (p: Promo | null) => void }) {
  const { bag, fmt, admin, setAdmin, setOverlay, clearBag, allProducts, currency, logEvent } = useStore();
  const [form, setForm] = useState({ name: "", email: "", address: "", city: "", card: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [placed, setPlaced] = useState<Order | null>(null);
  const t = calcTotals(bag, promo, admin.settings);
  const field = (k: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`co-${k}`} className="mono text-[#8a6d3b]">{label}</label>
      <input id={`co-${k}`} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} aria-invalid={!!errs[k]}
        className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#e4d5b8] bg-white px-4" {...props} />
      {errs[k] && <p role="alert" className="mt-1.5 text-sm font-semibold text-[#8f1016]">{errs[k]}</p>}
    </div>
  );
  const pay = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Please add your name.";
    if (!emailOk(form.email)) e.email = "Please add a valid email.";
    if (form.address.trim().length < 6) e.address = "Please add your street address.";
    if (form.city.trim().length < 2) e.city = "Please add your city.";
    if (form.card.replace(/\D/g, "").length < 12) e.card = "Demo card needs at least 12 digits (try 4242 4242 4242 4242).";
    setErrs(e);
    if (Object.keys(e).length || bag.length === 0) return;
    const order: Order = {
      id: `AR-${Math.floor(100000 + Math.random() * 900000)}`, date: new Date().toISOString(),
      name: form.name.trim(), email: form.email.trim(), address: form.address.trim(), city: form.city.trim(),
      lines: bag.map(l => ({ ...l, name: lineName(l, allProducts) })),
      subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, tax: t.tax, total: t.total,
      promo: promo?.code ?? "", currency, status: "Pending",
    };
    setAdmin(a => ({
      ...a, orders: [order, ...a.orders],
      promos: promo ? a.promos.map(p => p.code === promo.code ? { ...p, uses: p.uses + 1 } : p) : a.promos,
    }), `Demo order ${order.id} placed`);
    logEvent("order", `${order.id} · ${order.total}`);
    setPlaced(order); clearBag(); setPromo(null);
  };
  if (placed) return (
    <Modal title="Order confirmed" onClose={() => setOverlay(null)}>
      <div className="paisley relative px-7 py-10 text-center">
        <div className="temple-trim temple-trim-thin mx-auto w-40" aria-hidden="true" />
        <p className="mono mt-6 text-[#8f1016]">Demo order confirmed</p>
        <h2 className="display mt-2 text-4xl font-black">Dhanyavaad, {placed.name.split(" ")[0]}.</h2>
        <p className="mt-3 text-[#5c4038]">Order <strong className="text-[#641220]">{placed.id}</strong> · {fmt(placed.total)} · {placed.lines.reduce((s, l) => s + l.qty, 0)} item(s) to {placed.city}.</p>
        <p className="mx-auto mt-3 max-w-sm text-sm text-[#5c4038]">This is a demo — no payment was taken and nothing will ship. The order is saved in the demo admin for this browser.</p>
        <button type="button" data-autofocus onClick={() => setOverlay(null)} className="mt-7 min-h-12 rounded-full bg-[#8f1016] px-8 font-bold text-[#f7efe0]">Keep browsing</button>
      </div>
    </Modal>
  );
  return (
    <Modal title="Demo checkout" onClose={() => setOverlay(null)} wide>
      <div className="grid md:grid-cols-[1.25fr_1fr]">
        <div className="px-6 py-7 sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="mono text-[#8f1016]">Demo checkout</p>
              <h2 className="display mt-1 text-3xl font-black">Where does the silk go?</h2>
            </div>
            <button type="button" aria-label="Close checkout" onClick={() => setOverlay(null)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M18 6 6 18M6 6l12 12" /></button>
          </div>
          <form className="mt-6 grid gap-4" noValidate onSubmit={e => { e.preventDefault(); pay(); }}>
            {field("name", "Full name", { autoComplete: "name", placeholder: "Meera Krishnan", "data-autofocus": true } as React.InputHTMLAttributes<HTMLInputElement>)}
            {field("email", "Email", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}
            {field("address", "Street address", { autoComplete: "street-address", placeholder: "14 Temple Street" })}
            {field("city", "City", { autoComplete: "address-level2", placeholder: "Chennai" })}
            {field("card", "Demo card number", { inputMode: "numeric", autoComplete: "off", placeholder: "4242 4242 4242 4242" })}
            <button type="submit" disabled={bag.length === 0} className="mt-1 min-h-13 rounded-full bg-[#c1272d] py-3.5 font-bold text-white hover:bg-[#8f1016] disabled:cursor-not-allowed disabled:opacity-50">
              Pay {fmt(t.total)} (demo — no real payment)
            </button>
          </form>
        </div>
        <aside className="border-t border-[#e4d5b8] bg-[#f7efe0] px-6 py-7 sm:px-8 md:border-l md:border-t-0" aria-label="Order summary">
          <h3 className="mono text-[#8a6d3b]">Order summary</h3>
          <ul className="mt-4 space-y-3">
            {bag.map(l => (
              <li key={l.key} className="flex items-center gap-3 text-sm">
                <SafeImg src={lineImg(l, allProducts).src} fallback={lineImg(l, allProducts).fallback} colour={lineImg(l, allProducts).colour} alt="" className="arch-sm h-14 w-11 shrink-0 object-cover" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{lineName(l, allProducts)}</span>
                  <span className="text-[#5c4038]">{l.size === "One size" ? "One size" : `Blouse ${l.size}`} × {l.qty}</span></span>
                <span className="font-bold">{fmt(l.price * l.qty)}</span>
              </li>
            ))}
            {bag.length === 0 && <li className="text-sm text-[#5c4038]">Your bag is empty.</li>}
          </ul>
          <div className="mt-5 border-t border-[#e4d5b8] pt-4"><TotalsRows t={t} promo={promo} /></div>
          <p className="mt-4 text-xs leading-relaxed text-[#5c4038]">Shipping {fmt(admin.settings.shipFee)}, free over {fmt(admin.settings.freeShip)}{admin.settings.taxPct > 0 ? ` · tax ${admin.settings.taxPct}%` : " · taxes included"}. Demo only.</p>
        </aside>
      </div>
    </Modal>
  );
}

/* ---------- search / account / wishlist ---------- */
function SearchOverlay() {
  const { products, setOverlay, fmt } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const hits = needle ? products.filter(p => [p.name, p.category, p.mood, p.tagline, p.word].join(" ").toLowerCase().includes(needle)) : products.slice(0, 4);
  const moodHits = MOODS.filter(m => !needle || m.name.toLowerCase().includes(needle));
  const weaveHits = WEAVES.filter(w => !needle || w.name.toLowerCase().includes(needle));
  const go = (kind: "mood" | "weave", value: string) => {
    setOverlay(null);
    if (pathname !== "/") router.push("/#rack");
    setTimeout(() => dispatchFilter(kind, value), pathname !== "/" ? 350 : 0);
  };
  return (
    <Modal title="Search ARUVI" onClose={() => setOverlay(null)} wide>
      <div className="px-6 py-7 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <label className="sr-only" htmlFor="site-search">Search sarees, moods and weaves</label>
            <input id="site-search" data-autofocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search silk, moods, weaves… (try “bridal”)"
              className="min-h-14 w-full rounded-full border border-[#e4d5b8] bg-white px-6 pr-12 text-lg" />
            <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-[#8a6d3b]"><Icon d="m21 21-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" /></span>
          </div>
          <button type="button" aria-label="Close search" onClick={() => setOverlay(null)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M18 6 6 18M6 6l12 12" /></button>
        </div>
        {(moodHits.length > 0 || weaveHits.length > 0) && (
          <div className="mt-5 flex flex-wrap gap-2">
            {moodHits.map(m => <button key={m.name} type="button" onClick={() => go("mood", m.name)} className="min-h-11 rounded-full border border-[#c9a227] px-4 py-2 text-sm font-bold text-[#641220] hover:bg-[#f7efe0]">{m.name} mood</button>)}
            {weaveHits.map(w => <button key={w.name} type="button" onClick={() => go("weave", w.name)} className="min-h-11 rounded-full bg-[#641220] px-4 py-2 text-sm font-bold text-[#f7efe0] hover:bg-[#8f1016]">{w.name} weave</button>)}
          </div>
        )}
        <h3 className="mono mt-7 text-[#8a6d3b]">{needle ? `${hits.length} saree${hits.length === 1 ? "" : "s"} found` : "Loved on the rail"}</h3>
        {hits.length === 0 ? (
          <div className="py-10 text-center">
            <p className="display text-3xl font-bold">No silk by that name.</p>
            <p className="mt-2 text-[#5c4038]">Nothing matches “{q}”. Try a mood like Bridal, a weave like Kanjivaram, or a colour like magenta.</p>
            <button type="button" onClick={() => setQ("")} className="mt-5 min-h-11 rounded-full border border-[#c9a227] px-6 font-bold text-[#641220]">Clear search</button>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {hits.map(p => (
              <li key={p.slug}>
                <Link href={`/product/${p.slug}/`} onClick={() => setOverlay(null)} className="flex items-center gap-4 rounded-3xl border border-[#e4d5b8] bg-white/70 p-3 transition hover:border-[#c9a227]">
                  <SafeImg src={p.hanger} fallback={p.model} colour={p.colour} alt={p.name} className="arch-sm h-20 w-[60px] shrink-0 object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{p.name}</span>
                    <span className="block text-sm text-[#5c4038]">{p.category} · {p.mood}</span>
                    <span className="block font-black text-[#8f1016]">{fmt(p.sizes[2].price)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

function AccountModal() {
  const { setOverlay, showToast, logEvent } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [user, setUser] = useState<string | null>(() => { try { return sessionStorage.getItem("aruvi-demo-user"); } catch { return null; } });
  const signIn = () => {
    if (!emailOk(email)) { setErr("Please enter a valid email address."); return; }
    if (password.length < 6) { setErr("Demo password needs at least 6 characters."); return; }
    try { sessionStorage.setItem("aruvi-demo-user", email.trim()); } catch { /* ignore */ }
    setUser(email.trim()); setPassword(""); setErr("");
    logEvent("account", "demo sign-in"); showToast("Signed in (demo account).");
  };
  return (
    <Modal title="Account" onClose={() => setOverlay(null)}>
      <div className="px-7 py-8">
        <div className="flex items-start justify-between">
          <div><p className="mono text-[#8f1016]">Demo account</p>
            <h2 className="display mt-1 text-3xl font-black">{user ? "Vanakkam." : "Welcome back."}</h2></div>
          <button type="button" aria-label="Close account" onClick={() => setOverlay(null)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M18 6 6 18M6 6l12 12" /></button>
        </div>
        {user ? (
          <div className="mt-6">
            <p className="rounded-2xl border border-[#e4d5b8] bg-[#f7efe0] px-5 py-4">Signed in as <strong>{user}</strong> (demo — nothing leaves this browser).</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setOverlay("wishlist")} className="min-h-12 rounded-full border border-[#c9a227] font-bold text-[#641220]">My wishlist</button>
              <button type="button" onClick={() => setOverlay("bag")} className="min-h-12 rounded-full border border-[#c9a227] font-bold text-[#641220]">My bag</button>
            </div>
            <button type="button" onClick={() => { try { sessionStorage.removeItem("aruvi-demo-user"); } catch { /* ignore */ } setUser(null); showToast("Signed out."); }}
              className="mt-5 min-h-11 font-bold text-[#8f1016] underline underline-offset-4">Sign out</button>
          </div>
        ) : (
          <form className="mt-6 grid gap-4" noValidate onSubmit={e => { e.preventDefault(); signIn(); }}>
            <div>
              <label htmlFor="acc-email" className="mono text-[#8a6d3b]">Email</label>
              <input id="acc-email" data-autofocus type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#e4d5b8] bg-white px-4" />
            </div>
            <div>
              <label htmlFor="acc-password" className="mono text-[#8a6d3b]">Password</label>
              <input id="acc-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Any 6+ characters (demo)"
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#e4d5b8] bg-white px-4" />
            </div>
            {err && <p role="alert" className="text-sm font-semibold text-[#8f1016]">{err}</p>}
            <button type="submit" className="min-h-13 rounded-full bg-[#8f1016] py-3.5 font-bold text-[#f7efe0]">Sign in (demo)</button>
            <p className="text-center text-xs text-[#5c4038]">Demo only — no account is created and your password is never stored or sent.</p>
          </form>
        )}
      </div>
    </Modal>
  );
}

function WishlistDrawer() {
  const { wishlist, products, setOverlay, fmt, addToBag, toggleWish } = useStore();
  const items = products.filter(p => wishlist.includes(p.slug));
  return (
    <Drawer title="Wishlist" onClose={() => setOverlay(null)}>
      <div className="flex items-center justify-between border-b border-[#e4d5b8] px-6 py-5">
        <h2 className="display text-2xl font-bold">Wishlist <span className="text-base text-[#8f1016]">({items.length})</span></h2>
        <button type="button" aria-label="Close wishlist" onClick={() => setOverlay(null)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M18 6 6 18M6 6l12 12" /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {items.length === 0 ? (
          <div className="py-14 text-center">
            <p className="display text-3xl font-bold">Nothing saved yet.</p>
            <p className="mt-2 text-[#5c4038]">Tap the heart on any silk and it will wait for you here.</p>
          </div>
        ) : (
          <ul className="space-y-4">
            {items.map(p => (
              <li key={p.slug} className="flex gap-4 rounded-2xl border border-[#e4d5b8] bg-white/60 p-3">
                <Link href={`/product/${p.slug}/`} onClick={() => setOverlay(null)} aria-label={`View ${p.name}`}>
                  <SafeImg src={p.hanger} fallback={p.model} colour={p.colour} alt={p.name} className="arch-sm h-24 w-[72px] shrink-0 object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-snug">{p.name}</p>
                  <p className="text-sm text-[#5c4038]">{p.category} · {p.mood}</p>
                  <p className="mt-1 font-black text-[#8f1016]">{fmt(p.sizes[2].price)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => addToBag(p.slug, "38")} className="min-h-11 rounded-full bg-[#8f1016] px-5 text-sm font-bold text-[#f7efe0]">Add to bag · 38</button>
                    <button type="button" onClick={() => toggleWish(p.slug)} className="min-h-11 rounded-full border border-[#e4d5b8] px-4 text-sm font-bold text-[#641220]">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Drawer>
  );
}

/* ---------- quick view ---------- */
function QuickView({ slug }: { slug: string }) {
  const { products, setOverlay, fmt, addToBag, showToast, admin, mediaUrl, mediaAlt, logEvent } = useStore();
  const idx = products.findIndex(p => p.slug === slug);
  const p = products[idx];
  const [side, setSide] = useState<"front" | "back">("front");
  const [size, setSize] = useState("38");
  const [showStock, setShowStock] = useState(false);
  const stockRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (p) logEvent("view", `quick:${p.slug}`); }, [p?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return null;
  const variant = p.sizes.find(s => s.label === size) ?? p.sizes[2];
  const soldOut = variant.stock <= 0;
  const low = !soldOut && variant.stock <= admin.settings.lowStock;
  const go = (d: number) => setOverlay(`quick:${products[(idx + d + products.length) % products.length].slug}`);
  return (
    <Modal title={`Quick view ${p.name}`} onClose={() => setOverlay(null)} wide>
      <div className="grid md:grid-cols-2">
        <div className="relative p-4 sm:p-6" style={{ background: `linear-gradient(160deg, ${p.soft}33, ${p.colour}22)` }}>
          <SafeImg key={side} src={side === "front" ? mediaUrl(p.slug, "hanger", p.hanger) : mediaUrl(p.slug, "back", p.back)}
            fallback={side === "front" ? p.model : p.detail} colour={p.colour}
            alt={mediaAlt(p.slug, side === "front" ? "hanger" : "back", `${p.name} ${side === "front" ? "on the hanger, front drape" : "back drape and pallu"}`)}
            className="arch fade-in aspect-[3/4] w-full object-cover" eager />
          <div className="mt-4 flex justify-center gap-2" role="group" aria-label="Front or back view">
            {(["front", "back"] as const).map(s => (
              <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)}
                className={`min-h-11 rounded-full px-6 font-bold capitalize ${side === s ? "bg-[#641220] text-[#f7efe0]" : "border border-[#c9a227] text-[#641220]"}`}>{s}</button>
            ))}
          </div>
        </div>
        <div className="relative px-6 py-7 sm:px-8">
          <button type="button" aria-label="Close quick view" data-autofocus onClick={() => setOverlay(null)} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full hover:bg-[#f3e8d2]"><Icon d="M18 6 6 18M6 6l12 12" /></button>
          <p className="mono text-[#8f1016]">Silk saree · {idx + 1} of {products.length}</p>
          <h2 className="display mt-2 pr-10 text-4xl font-black leading-[1.02]">{p.name}</h2>
          <p className="mt-2 text-[#5c4038]">{p.tagline} · {p.category} · {p.mood}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="text-2xl font-black text-[#641220]">{fmt(variant.price)}</p>
            <Stars rating={p.rating} /><span className="text-sm text-[#5c4038]">{p.reviews} reviews</span>
          </div>
          <fieldset className="mt-6">
            <legend className="mono text-[#8a6d3b]">Blouse size</legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {p.sizes.map(s => (
                <button key={s.label} type="button" aria-pressed={size === s.label} aria-label={`Blouse size ${s.label}${s.stock <= 0 ? ", sold out" : `, ${s.stock} in stock`}`}
                  onClick={() => setSize(s.label)}
                  className={`min-h-12 min-w-14 rounded-2xl border px-3 font-bold transition ${size === s.label ? "border-[#641220] bg-[#641220] text-[#f7efe0]" : "border-[#e4d5b8] bg-white text-[#641220] hover:border-[#c9a227]"} ${s.stock <= 0 ? "line-through opacity-60" : ""}`}>
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-sm" role="status">
              {soldOut ? <span className="font-bold text-[#8f1016]">Blouse {size} is sold out.</span>
                : low ? <span className="font-bold text-[#8f1016]">Only {variant.stock} left in blouse {size} — small batch.</span>
                : <span className="text-[#5c4038]">{variant.stock} in stock · SKU {variant.sku}</span>}
            </p>
          </fieldset>
          <div className="mt-6 flex items-center gap-3">
            {soldOut ? (
              <button type="button" onClick={() => { logEvent("notify", `${p.slug} ${size}`); showToast(`We'll whisper when ${p.name} blouse ${size} returns (demo).`); }}
                className="min-h-13 flex-1 rounded-full border-2 border-[#8f1016] py-3 font-bold text-[#8f1016]">Notify me when back</button>
            ) : (
              <button type="button" onClick={() => addToBag(p.slug, size)} className="min-h-13 flex-1 rounded-full bg-[#c1272d] py-3 font-bold text-white hover:bg-[#8f1016]">Add to bag · {fmt(variant.price)}</button>
            )}
            <WishButton slug={p.slug} name={p.name} className="h-13 w-13" />
          </div>
          <button type="button" aria-expanded={showStock} onClick={() => { setShowStock(s => !s); setTimeout(() => stockRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60); }}
            className="mt-4 min-h-11 font-bold text-[#641220] underline decoration-[#c9a227] decoration-2 underline-offset-4">See availability</button>
          {showStock && (
            <div ref={stockRef} className="fade-in mt-2 overflow-hidden rounded-2xl border border-[#e4d5b8]">
              <table className="w-full text-sm">
                <caption className="sr-only">Stock by blouse size for {p.name}</caption>
                <thead><tr className="bg-[#f7efe0] text-left"><th className="px-4 py-2.5">Blouse</th><th className="px-4 py-2.5">SKU</th><th className="px-4 py-2.5 text-right">Stock</th></tr></thead>
                <tbody>{p.sizes.map(s => (
                  <tr key={s.label} className="border-t border-[#f0e3c8]">
                    <td className="px-4 py-2.5 font-bold">{s.label}</td><td className="px-4 py-2.5 text-[#5c4038]">{s.sku}</td>
                    <td className={`px-4 py-2.5 text-right font-semibold ${s.stock <= 0 ? "text-[#8f1016]" : ""}`}>{s.stock <= 0 ? "Sold out" : s.stock <= admin.settings.lowStock ? `${s.stock} · low` : s.stock}</td>
                  </tr>))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-6 flex items-center justify-between border-t border-[#e4d5b8] pt-4">
            <button type="button" onClick={() => go(-1)} className="min-h-11 rounded-full border border-[#e4d5b8] px-5 font-bold text-[#641220]">← Prev silk</button>
            <Link href={`/product/${p.slug}/`} onClick={() => setOverlay(null)} className="min-h-11 content-center font-bold text-[#8f1016] underline underline-offset-4">Full story</Link>
            <button type="button" onClick={() => go(1)} className="min-h-11 rounded-full border border-[#e4d5b8] px-5 font-bold text-[#641220]">Next silk →</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- chrome ---------- */
export function Chrome({ children }: { children: React.ReactNode }) {
  const { overlay, setOverlay, toast } = useStore();
  const [promo, setPromo] = useState<Promo | null>(null);
  return (
    <>
      <Header />
      {children}
      <Footer />
      {overlay === "bag" && <BagDrawer promo={promo} setPromo={setPromo} />}
      {overlay === "checkout" && <CheckoutModal promo={promo} setPromo={setPromo} />}
      {overlay === "search" && <SearchOverlay />}
      {overlay === "account" && <AccountModal />}
      {overlay === "wishlist" && <WishlistDrawer />}
      {overlay?.startsWith("quick:") && <QuickView key={overlay} slug={overlay.slice(6)} />}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[130] flex justify-center px-4">
        {toast && <p className="pop-in max-w-md rounded-full bg-[#2e0810] px-6 py-3.5 text-center font-semibold text-[#f7efe0] shadow-2xl">{toast}</p>}
      </div>
      {overlay && <span className="sr-only"><button type="button" onClick={() => setOverlay(null)}>Close overlay</button></span>}
    </>
  );
}
