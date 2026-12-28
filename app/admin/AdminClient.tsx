"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { PRODUCTS, img, inr, type Promo } from "@/lib/data";
import { useStore, type AdminData } from "@/lib/store";
import { src } from "@/lib/ui";

/* ARUVI demo admin — browser-local only. The PIN is a demo gate, not security.
   All money here is INR (₹, en-IN) regardless of the storefront currency toggle. */

const SECTIONS = ["Dashboard", "Products", "Variants & Inventory", "Media", "Orders", "Customers", "Promotions", "Content", "Settings", "Analytics & Activity", "Backup"] as const;
type Section = (typeof SECTIONS)[number];
const STATUSES = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"] as const;
const MEDIA_KINDS = ["model", "hanger", "detail", "back"] as const;
const MEDIA_LABELS: Record<(typeof MEDIA_KINDS)[number], string> = {
  model: "Model drape", hanger: "On the hanger", detail: "Weave & zari detail", back: "Back & pallu",
};
const CONTENT_LABELS: Record<keyof AdminData["content"], [string, string]> = {
  heroKicker: ["Hero kicker", "Small line above the hero headline"],
  heroLine: ["Hero line", "Main hero sentence on the home page"],
  shelfTitle: ["Shelf title", "Heading over the saree shelf"],
  shelfNote: ["Shelf note", "Helper line under the shelf title"],
  ingredientsTitle: ["Weaves title", "Heading over the three-silks section"],
  ritualTitle: ["Try the Look title", "Heading over the look builder"],
  footerLine: ["Footer line", "Short line in the footer"],
};

/* Maroon / gold / ivory — matching the storefront. */
const MAROON = "#641220";
const MAROON_DEEP = "#470b16";
const GOLD = "#c9a227";
const GOLD_SOFT = "#f3d27a";
const IVORY = "#fbf6ea";
const INK = "#2b1410";

const inputCls = "h-11 w-full min-w-0 rounded-xl border border-[#641220]/25 bg-white px-3 text-[#2b1410] placeholder:text-[#2b1410]/40";
const btnCls = "min-h-11 rounded-full bg-[#641220] px-4 font-semibold text-[#fbf6ea] transition hover:bg-[#7d1829] disabled:cursor-not-allowed disabled:opacity-40";
const ghostCls = "min-h-11 rounded-full bg-[#641220]/[.07] px-4 font-semibold text-[#641220] transition hover:bg-[#641220]/[.14] disabled:cursor-not-allowed disabled:opacity-40";
const cardCls = "rounded-3xl border border-[#c9a227]/25 bg-[#fffdf6] p-5 shadow-[0_8px_30px_rgba(71,11,22,.07)]";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="mono text-[#641220]/70">{label}</span>
      {children}
      {hint && <span className="text-xs text-[#2b1410]/55">{hint}</span>}
    </label>
  );
}

function Bars({ rows }: { rows: [string, number, string][] }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  if (rows.every(r => r[1] === 0)) return <p className="text-[#2b1410]/60">Nothing recorded yet.</p>;
  return (
    <div className="grid gap-3">
      {rows.map(([label, v, display]) => (
        <div key={label} className="min-w-0">
          <div className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold">{label}</span>
            <span className="shrink-0 tabular-nums">{display}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#641220]/10" role="img" aria-label={`${label}: ${display}`}>
            <div className="h-full rounded-full" style={{ width: `${(v / max) * 100}%`, background: `linear-gradient(90deg, ${MAROON}, ${GOLD})` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Original (pre-edit) SKU — admin.stock / skuEdits are keyed by it in the store. */
const origSku = (slug: string, label: string) =>
  PRODUCTS.find(x => x.slug === slug)?.sizes.find(x => x.label === label)?.sku ?? label;

function isAdminBackup(data: unknown): data is AdminData {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  const obj = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
  return obj(d.productEdits) && obj(d.stock) && obj(d.skuEdits) && obj(d.media)
    && Array.isArray(d.promos) && Array.isArray(d.orders)
    && obj(d.content) && obj(d.settings) && Array.isArray(d.events) && Array.isArray(d.audit);
}

export default function AdminClient() {
  const { admin, setAdmin, allProducts, showToast, wishlist } = useStore();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [pinErr, setPinErr] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [pauseLeft, setPauseLeft] = useState(0);
  const [section, setSection] = useState<Section>("Dashboard");
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatus, setOrderStatus] = useState("All");
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [custQuery, setCustQuery] = useState("");
  const [confirm, setConfirm] = useState<{ kind: "reset" } | { kind: "import"; data: AdminData } | null>(null);
  const [resetText, setResetText] = useState("");
  const [storageKb, setStorageKb] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const mediaTarget = useRef<string>("");

  useEffect(() => { if (sessionStorage.getItem("aruvi-admin") === "1") setUnlocked(true); }, []);

  /* PIN pause: after 3 wrong tries, lock the form for 15 seconds. */
  useEffect(() => {
    if (pauseLeft <= 0) return;
    const t = setTimeout(() => setPauseLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [pauseLeft]);

  useEffect(() => {
    if (section !== "Backup") return;
    navigator.storage?.estimate?.().then(e => setStorageKb(Math.round((e.usage ?? 0) / 1024))).catch(() => setStorageKb(null));
  }, [section, admin]);

  const orders = admin.orders;
  const liveOrders = orders.filter(o => o.status !== "Cancelled");
  const revenue = liveOrders.reduce((a, o) => a + o.total, 0);
  const lowStock = allProducts.flatMap(p => p.sizes.filter(s => s.stock <= admin.settings.lowStock).map(s => ({ p, s })));
  const wishlistEvents = admin.events.filter(e => e.type === "wishlist").length;
  const customers = useMemo(() => {
    const map = new Map<string, { name: string; email: string; orders: number; spent: number; last: string }>();
    for (const o of orders) {
      const c = map.get(o.email) ?? { name: o.name, email: o.email, orders: 0, spent: 0, last: o.date };
      c.orders++; if (o.status !== "Cancelled") c.spent += o.total; if (o.date > c.last) c.last = o.date;
      map.set(o.email, c);
    }
    return [...map.values()].sort((a, b) => b.spent - a.spent);
  }, [orders]);

  if (!unlocked) {
    const paused = pauseLeft > 0;
    return (
      <main className="grid min-h-screen place-items-center px-5 py-10" style={{ background: `radial-gradient(120% 120% at 50% 0%, #8e2438 0%, ${MAROON} 45%, ${MAROON_DEEP} 100%)` }}>
        <form
          className="w-full max-w-sm rounded-[2rem] p-8 shadow-2xl" style={{ background: IVORY, color: INK }}
          onSubmit={e => {
            e.preventDefault();
            if (paused) return;
            if (pin === "2468") {
              sessionStorage.setItem("aruvi-admin", "1");
              setUnlocked(true); setPin(""); setPinErr(""); setAttempts(0);
            } else {
              const n = attempts + 1;
              setAttempts(n); setPin("");
              if (n >= 3) { setPauseLeft(15); setAttempts(0); setPinErr("Three wrong tries — paused for 15 seconds. Demo PIN hint: 2468."); }
              else setPinErr(`Wrong PIN (${n} of 3 before a pause). Demo hint: 2468.`);
            }
          }}
        >
          <p className="text-4xl font-black tracking-[.18em]" style={{ color: MAROON }}>ARUVI</p>
          <p className="mono mt-1" style={{ color: GOLD }}>Admin · Demo</p>
          <h1 className="mt-5 text-2xl font-extrabold">Enter demo PIN</h1>
          <p className="mt-2 text-sm text-[#2b1410]/70">
            This PIN is a demo gate, not security. Data lives only in this browser; a real store needs backend auth, a database and payments.
          </p>
          <label className="mt-5 grid gap-1.5">
            <span className="mono text-[#641220]/70">PIN (hint: 2468)</span>
            <input
              autoFocus inputMode="numeric" autoComplete="off" type="password" value={pin} disabled={paused}
              onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
              aria-invalid={!!pinErr} aria-describedby={pinErr ? "pin-error" : undefined}
              className="rounded-2xl border border-[#641220]/25 bg-white px-4 py-3 text-xl tracking-[.4em] disabled:opacity-50" placeholder="••••"
            />
          </label>
          {pinErr && <p id="pin-error" role="alert" className="mt-2 text-sm font-semibold text-red-800">{pinErr}</p>}
          <button disabled={paused} className="mt-5 w-full rounded-full py-3.5 font-bold text-[#fbf6ea] transition disabled:cursor-not-allowed disabled:opacity-50" style={{ background: MAROON }}>
            {paused ? `Paused — try again in ${pauseLeft}s` : "Unlock admin"}
          </button>
          <Link href="/" className="mt-4 block min-h-11 text-center font-semibold leading-[2.75rem] underline">← Back to store</Link>
        </form>
      </main>
    );
  }

  const editProduct = (slug: string, patch: Partial<AdminData["productEdits"][string]>, audit: string) =>
    setAdmin(a => ({ ...a, productEdits: { ...a.productEdits, [slug]: { ...a.productEdits[slug], ...patch } } }), audit);

  const download = (name: string, text: string, type = "application/json") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    URL.revokeObjectURL(a.href);
  };
  const exportCsv = () => {
    const rows = [["Order", "Date", "Customer", "Email", "City", "Items (blouse size)", "Promo", "Total INR", "Status", "Sample"],
      ...orders.map(o => [o.id, o.date, o.name, o.email, o.city, o.lines.map(l => `${l.name} blouse ${l.size} x${l.qty}`).join("; "), o.promo, String(Math.round(o.total)), o.status, o.sample ? "sample" : ""])];
    download("aruvi-orders.csv", rows.map(r => r.map(c => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\n"), "text/csv");
    showToast("Orders CSV downloaded (totals in ₹).");
  };
  const restock = (slugs: string[] | null, amount: number, audit: string, toast: string) => {
    setAdmin(a => {
      const stock = { ...a.stock };
      allProducts.filter(p => !slugs || slugs.includes(p.slug)).forEach(p =>
        p.sizes.forEach(s => { stock[origSku(p.slug, s.label)] = s.stock + amount; }));
      return { ...a, stock };
    }, audit);
    showToast(toast);
  };
  const filteredOrders = orders.filter(o =>
    (orderStatus === "All" || o.status === orderStatus) &&
    JSON.stringify(o).toLowerCase().includes(orderQuery.trim().toLowerCase()));
  const filteredCustomers = customers.filter(c => JSON.stringify(c).toLowerCase().includes(custQuery.trim().toLowerCase()));
  const inventoryValue = allProducts.reduce((a, p) => a + p.sizes.reduce((x, s) => x + s.price * s.stock, 0), 0);
  const eventTypes = [...new Set(["view", "add-to-bag", "wishlist", "order", ...admin.events.map(e => e.type)])];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]" style={{ background: IVORY, color: INK }}>
      <aside className="text-[#fbf6ea] lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto" style={{ background: `linear-gradient(180deg, ${MAROON} 0%, ${MAROON_DEEP} 100%)` }}>
        <div className="flex flex-wrap items-center gap-3 px-5 py-5 lg:block">
          <div>
            <p className="text-3xl font-black tracking-[.18em]">ARUVI</p>
            <p className="mono" style={{ color: GOLD_SOFT }}>Admin · Demo</p>
          </div>
          <div className="ml-auto flex gap-2 lg:ml-0 lg:mt-5">
            <Link href="/" className="grid min-h-11 place-items-center rounded-full bg-white/10 px-4 font-semibold transition hover:bg-white/20">View store ↗</Link>
            <button
              onClick={() => { sessionStorage.removeItem("aruvi-admin"); setUnlocked(false); setPin(""); }}
              className="min-h-11 rounded-full bg-white/10 px-4 font-semibold transition hover:bg-white/20"
            >Lock</button>
          </div>
        </div>
        <nav aria-label="Admin sections" className="flex gap-1.5 overflow-x-auto px-4 pb-4 no-scrollbar lg:grid lg:overflow-visible">
          {SECTIONS.map(s => (
            <button
              key={s} aria-current={section === s ? "page" : undefined} onClick={() => setSection(s)}
              className={`flex min-h-11 shrink-0 items-center justify-between gap-3 rounded-full px-4 text-left font-semibold transition lg:w-full ${section === s ? "text-[#470b16]" : "text-[#fbf6ea]/85 hover:bg-white/10"}`}
              style={section === s ? { background: GOLD_SOFT } : undefined}
            >
              {s}
              {s === "Variants & Inventory" && lowStock.length > 0 && (
                <span className="grid h-6 min-w-6 place-items-center rounded-full px-1 text-xs font-black text-[#470b16]" style={{ background: GOLD }}>{lowStock.length}</span>
              )}
              {s === "Orders" && orders.some(o => o.status === "Pending") && (
                <span className="grid h-6 min-w-6 place-items-center rounded-full px-1 text-xs font-black text-[#470b16]" style={{ background: GOLD }}>{orders.filter(o => o.status === "Pending").length}</span>
              )}
            </button>
          ))}
        </nav>
        <p className="hidden px-5 pb-6 text-sm leading-relaxed text-[#fbf6ea]/55 lg:block">
          Demo admin — edits, orders and uploads stay in this browser and reflect on the storefront here. The PIN is not security.
        </p>
      </aside>

      <main className="min-w-0 px-4 py-7 sm:px-7">
        <h1 className="giant text-4xl sm:text-5xl" style={{ color: MAROON }}>{section}</h1>
        <p className="mt-2 max-w-2xl text-[#2b1410]/65">
          Demo, browser-local data. Sample orders are marked; real demo-checkout orders join them. Changes save instantly in this browser. All amounts in ₹.
        </p>

        {section === "Dashboard" && (
          <div className="mt-7 grid gap-5">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
              {([
                ["Revenue", inr(revenue), `${liveOrders.length} orders excl. cancelled`],
                ["Orders", String(orders.length), `${orders.filter(o => o.status === "Pending").length} pending`],
                ["Avg order", inr(liveOrders.length ? revenue / liveOrders.length : 0), "per non-cancelled order"],
                ["Wishlist events", String(wishlistEvents), `${wishlist.length} currently wishlisted here`],
                ["Low stock", String(lowStock.length), `blouse sizes at or below ${admin.settings.lowStock}`],
              ] as [string, string, string][]).map(([t, v, sub]) => (
                <div key={t} className={cardCls}>
                  <p className="mono text-[#641220]/60">{t}</p>
                  <p className="mt-2 break-words text-2xl font-black tabular-nums sm:text-3xl" style={{ color: MAROON }}>{v}</p>
                  <p className="mt-1 text-sm text-[#2b1410]/55">{sub}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-5 xl:grid-cols-2">
              <div className={cardCls}>
                <h2 className="mb-4 text-xl font-extrabold">Sales by saree</h2>
                <Bars rows={PRODUCTS.map(p => {
                  const v = liveOrders.flatMap(o => o.lines).filter(l => l.slug === p.slug).reduce((a, l) => a + l.price * l.qty, 0);
                  const name = allProducts.find(x => x.slug === p.slug)?.name ?? p.name;
                  return [name, v, inr(v)] as [string, number, string];
                })} />
              </div>
              <div className="grid content-start gap-5">
                <div className={cardCls}>
                  <h2 className="mb-4 text-xl font-extrabold">Orders by status</h2>
                  <Bars rows={STATUSES.map(s => [s, orders.filter(o => o.status === s).length, String(orders.filter(o => o.status === s).length)] as [string, number, string])} />
                </div>
                <div className={cardCls}>
                  <h2 className="mb-4 text-xl font-extrabold">Funnel (local events)</h2>
                  <Bars rows={([["Views", "view"], ["Add to bag", "add-to-bag"], ["Wishlist", "wishlist"], ["Orders placed", "order"]] as [string, string][]).map(([label, type]) => {
                    const v = type === "order" ? orders.filter(o => !o.sample).length : admin.events.filter(e => e.type === type).length;
                    return [label, v, String(v)] as [string, number, string];
                  })} />
                </div>
              </div>
              <div className={cardCls}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold">Low-stock alerts</h2>
                  <button className="min-h-11 font-semibold underline" onClick={() => setSection("Variants & Inventory")}>Open inventory</button>
                </div>
                {lowStock.length === 0 ? <p className="text-[#2b1410]/65">Every blouse size is healthy.</p> : (
                  <ul className="grid max-h-96 gap-2 overflow-y-auto pr-1">
                    {lowStock.map(({ p, s }) => (
                      <li key={origSku(p.slug, s.label)} className="flex flex-wrap justify-between gap-2 rounded-2xl border-l-4 bg-[#641220]/[.04] px-4 py-3" style={{ borderColor: p.colour }}>
                        <span className="font-semibold">{p.name} · blouse {s.label}</span>
                        <span className={s.stock <= 0 ? "font-black text-red-800" : "font-bold text-amber-800"}>{s.stock <= 0 ? "Sold out" : `${s.stock} left`}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className={cardCls}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold">Recent orders</h2>
                  <button className="min-h-11 font-semibold underline" onClick={() => setSection("Orders")}>All orders</button>
                </div>
                {orders.length === 0 ? <p className="text-[#2b1410]/65">No orders yet.</p> : (
                  <ul className="grid gap-2">
                    {orders.slice(0, 5).map(o => (
                      <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-[#641220]/[.04] px-4 py-3">
                        <span className="font-bold">{o.id}</span>
                        {o.sample && <span className="mono rounded-full px-2 py-0.5 text-[#470b16]" style={{ background: GOLD_SOFT }}>sample</span>}
                        <span className="min-w-0 flex-1 truncate">{o.name}</span>
                        <span className="font-semibold tabular-nums">{inr(o.total)}</span>
                        <span>{o.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {section === "Products" && (
          <div className="mt-7 grid gap-5">
            {allProducts.map(p => {
              const e = admin.productEdits[p.slug] ?? {};
              const base = PRODUCTS.find(x => x.slug === p.slug)!;
              const baseOrder = PRODUCTS.indexOf(base);
              return (
                <article key={p.slug} className={cardCls} style={{ borderTop: `6px solid ${p.colour}` }}>
                  <div className="flex flex-wrap items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src(admin.media[`${p.slug}-model`]?.url || img(p.slug, "model"))} alt="" className="h-24 w-[4.5rem] shrink-0 rounded-2xl object-cover" loading="lazy" />
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words text-2xl font-extrabold" style={{ color: MAROON }}>{p.name}</h2>
                      <p className="mono mt-1 text-[#641220]/60">
                        Nº{p.num} · {p.category} weave · {inr(p.sizes[0].price)} · blouse {p.sizes.map(s => s.label).join(" / ")}
                        {e.hidden ? " · hidden" : ""}
                      </p>
                    </div>
                    <label className="flex min-h-11 items-center gap-2 font-semibold">
                      <input
                        type="checkbox" checked={!!e.hidden} className="h-5 w-5 accent-[#641220]"
                        onChange={ev => { editProduct(p.slug, { hidden: ev.target.checked }, `${p.name} ${ev.target.checked ? "hidden" : "shown"}`); showToast(ev.target.checked ? `${p.name} hidden from store.` : `${p.name} visible again.`); }}
                      /> Hidden
                    </label>
                  </div>
                  <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <Field label="Name">
                      <input className={inputCls} defaultValue={p.name} key={p.name} maxLength={80}
                        onBlur={ev => {
                          const v = ev.target.value.trim();
                          if (!v) { ev.target.value = p.name; return showToast("Name can't be empty — kept the old one."); }
                          if (v !== p.name) { editProduct(p.slug, { name: v }, `Renamed ${base.name} → ${v}`); showToast(`Renamed to ${v}.`); }
                        }} />
                    </Field>
                    <Field label="Tagline">
                      <input className={inputCls} defaultValue={p.tagline} key={p.tagline} maxLength={120}
                        onBlur={ev => { const v = ev.target.value.trim(); if (v !== p.tagline) editProduct(p.slug, { tagline: v }, `${p.name} tagline edited`); }} />
                    </Field>
                    <Field label="Price multiplier" hint={`1 = list ${inr(base.sizes[0].price)} · now ${inr(p.sizes[0].price)}`}>
                      <input className={inputCls} type="number" step="0.05" min="0.1" max="3" defaultValue={e.priceMul ?? 1} key={e.priceMul ?? 1}
                        onBlur={ev => {
                          const raw = Number(ev.target.value);
                          if (!Number.isFinite(raw) || raw <= 0) { ev.target.value = String(e.priceMul ?? 1); return showToast("Multiplier must be a number above 0."); }
                          const v = Math.min(3, Math.max(0.1, raw));
                          editProduct(p.slug, { priceMul: v }, `${p.name} prices ×${v}`);
                          showToast(`${p.name} now ${inr(base.sizes[0].price * v)} on the storefront.`);
                        }} />
                    </Field>
                    <Field label={`Display order (0–${PRODUCTS.length - 1})`}>
                      <input className={inputCls} type="number" step="1" min="0" max={PRODUCTS.length - 1} defaultValue={e.order ?? baseOrder} key={e.order ?? "d"}
                        onBlur={ev => {
                          const raw = Number(ev.target.value);
                          if (!Number.isFinite(raw)) { ev.target.value = String(e.order ?? baseOrder); return showToast("Order must be a number."); }
                          const v = Math.min(PRODUCTS.length - 1, Math.max(0, Math.round(raw)));
                          editProduct(p.slug, { order: v }, `${p.name} order → ${v}`);
                        }} />
                    </Field>
                  </div>
                  <div className="mt-4">
                    <Field label="Description">
                      <textarea className="w-full rounded-xl border border-[#641220]/25 bg-white p-3" rows={2} maxLength={600} defaultValue={p.description} key={p.description}
                        onBlur={ev => {
                          const v = ev.target.value.trim();
                          if (!v) { ev.target.value = p.description; return showToast("Description can't be empty — kept the old one."); }
                          if (v !== p.description) editProduct(p.slug, { description: v }, `${p.name} description edited`);
                        }} />
                    </Field>
                  </div>
                  <p className="mt-2 text-sm text-[#2b1410]/55">Existing bag lines keep the price from when they were added.</p>
                </article>
              );
            })}
          </div>
        )}

        {section === "Variants & Inventory" && (
          <div className="mt-7 grid gap-5">
            <div className="flex flex-wrap items-center gap-3">
              <button className={btnCls} onClick={() => restock(null, 10, "Restocked all sarees +10 per blouse size", "Every blouse size restocked +10.")}>Restock all +10</button>
              <button className={ghostCls} disabled={lowStock.length === 0}
                onClick={() => {
                  setAdmin(a => {
                    const stock = { ...a.stock };
                    lowStock.forEach(({ p, s }) => { stock[origSku(p.slug, s.label)] = Math.max(s.stock, 10); });
                    return { ...a, stock };
                  }, "Low-stock sizes topped up to 10");
                  showToast("Low-stock blouse sizes topped up to 10.");
                }}>Top low stock up to 10</button>
              <p className="font-semibold">Inventory value: <span className="tabular-nums" style={{ color: MAROON }}>{inr(inventoryValue)}</span>
                <span className="font-normal text-[#2b1410]/55"> · {allProducts.reduce((a, p) => a + p.sizes.reduce((x, s) => x + s.stock, 0), 0)} pieces</span></p>
            </div>
            {allProducts.map(p => (
              <div key={p.slug} className={cardCls} style={{ borderTop: `6px solid ${p.colour}` }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="min-w-0 break-words text-2xl font-extrabold" style={{ color: MAROON }}>{p.name}
                    <span className="mono ml-3 align-middle text-[#641220]/55">{p.category}</span></h2>
                  <button className={ghostCls} onClick={() => restock([p.slug], 10, `${p.name} restocked +10 per blouse size`, `${p.name} restocked +10.`)}>Restock saree +10</button>
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left">
                    <thead>
                      <tr className="mono text-[#641220]/55">
                        <th className="py-2 pr-3">Blouse size</th><th className="pr-3">Price</th><th className="pr-3">SKU</th><th className="pr-3">Stock</th><th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.sizes.map(s => {
                        const key = origSku(p.slug, s.label);
                        const setStock = (v: number, audit?: string) =>
                          setAdmin(a => ({ ...a, stock: { ...a.stock, [key]: Math.min(9999, Math.max(0, Math.round(v))) } }), audit);
                        return (
                          <tr key={key} className="border-t border-[#641220]/10">
                            <td className="py-3 pr-3 font-bold">{s.label}</td>
                            <td className="pr-3 tabular-nums">{inr(s.price)}</td>
                            <td className="pr-3">
                              <input aria-label={`SKU for ${p.name} blouse ${s.label}`} maxLength={32}
                                className="h-10 w-44 max-w-full rounded-lg border border-[#641220]/25 bg-white px-2 font-mono text-sm"
                                defaultValue={s.sku} key={s.sku}
                                onBlur={ev => {
                                  const v = ev.target.value.trim().toUpperCase();
                                  if (!v) { ev.target.value = s.sku; return showToast("SKU can't be empty — kept the old one."); }
                                  if (v !== s.sku) setAdmin(a => ({ ...a, skuEdits: { ...a.skuEdits, [key]: v } }), `SKU ${s.sku} → ${v}`);
                                }} />
                            </td>
                            <td className="pr-3">
                              <div className="flex items-center gap-1.5">
                                <button aria-label={`Decrease ${p.name} blouse ${s.label} stock`} disabled={s.stock <= 0}
                                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#641220]/[.07] font-bold disabled:opacity-35"
                                  onClick={() => setStock(s.stock - 1, `${p.name} blouse ${s.label} stock ${Math.max(0, s.stock - 1)}`)}>−</button>
                                <input aria-label={`${p.name} blouse ${s.label} stock`} type="number" min="0" max="9999" step="1"
                                  className="h-11 w-20 rounded-lg border border-[#641220]/25 bg-white px-2 text-center font-bold tabular-nums" value={s.stock}
                                  onChange={ev => { const v = Number(ev.target.value); if (Number.isFinite(v)) setStock(v); }}
                                  onBlur={() => setStock(s.stock, `${p.name} blouse ${s.label} stock set to ${s.stock}`)} />
                                <button aria-label={`Increase ${p.name} blouse ${s.label} stock`}
                                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#641220]/[.07] font-bold"
                                  onClick={() => setStock(s.stock + 1, `${p.name} blouse ${s.label} stock ${s.stock + 1}`)}>+</button>
                              </div>
                            </td>
                            <td className={s.stock <= 0 ? "font-black text-red-800" : s.stock <= admin.settings.lowStock ? "font-bold text-amber-800" : "font-semibold text-green-800"}>
                              {s.stock <= 0 ? "Sold out" : s.stock <= admin.settings.lowStock ? "Low" : "In stock"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        {section === "Media" && (
          <div className="mt-7 grid gap-5">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Upload replacement image"
              onChange={e => {
                const f = e.target.files?.[0]; const key = mediaTarget.current;
                e.target.value = "";
                if (!f || !key) return;
                if (!f.type.startsWith("image/")) return showToast("That file isn't an image.");
                if (f.size > 900_000) return showToast("Image too large for browser storage (max 900KB).");
                const r = new FileReader();
                r.onload = () => {
                  setAdmin(a => ({ ...a, media: { ...a.media, [key]: { ...a.media[key], url: String(r.result) } } }), `Media ${key} replaced by upload`);
                  showToast("Image replaced — gallery updated.");
                };
                r.onerror = () => showToast("Couldn't read that image — try another file.");
                r.readAsDataURL(f);
              }} />
            {allProducts.map(p => (
              <div key={p.slug} className={cardCls} style={{ borderTop: `6px solid ${p.colour}` }}>
                <h2 className="break-words text-2xl font-extrabold" style={{ color: MAROON }}>{p.name}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {MEDIA_KINDS.map(kind => {
                    const key = `${p.slug}-${kind}`;
                    const m = admin.media[key];
                    return (
                      <div key={kind} className="min-w-0 rounded-3xl bg-[#641220]/[.04] p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src(m?.url || img(p.slug, kind))} alt={m?.alt || `${p.name} — ${MEDIA_LABELS[kind]}`} loading="lazy" className="aspect-[3/4] w-full rounded-2xl object-cover" />
                        <p className="mono mt-3 text-[#641220]/70">{MEDIA_LABELS[kind]}{m?.url ? " · overridden" : ""}</p>
                        <div className="mt-2 grid gap-3">
                          <Field label="Alt text">
                            <input className={inputCls} defaultValue={m?.alt ?? ""} maxLength={160}
                              placeholder={`${p.name} — ${MEDIA_LABELS[kind].toLowerCase()}`} key={m?.alt ?? ""}
                              onBlur={ev => setAdmin(a => ({ ...a, media: { ...a.media, [key]: { ...a.media[key], alt: ev.target.value.trim() } } }), `Alt text ${key} edited`)} />
                          </Field>
                          <Field label="Replace by URL">
                            <input className={inputCls} placeholder="https://…" inputMode="url" id={`url-${key}`} />
                          </Field>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button className={ghostCls} onClick={() => {
                            const el = document.getElementById(`url-${key}`) as HTMLInputElement | null;
                            const v = el?.value.trim() ?? "";
                            if (!/^https?:\/\/.+/i.test(v)) return showToast("Paste an https image URL first.");
                            setAdmin(a => ({ ...a, media: { ...a.media, [key]: { ...a.media[key], url: v } } }), `Media ${key} replaced by URL`);
                            if (el) el.value = "";
                            showToast("Image replaced.");
                          }}>Use URL</button>
                          <button className={ghostCls} onClick={() => { mediaTarget.current = key; fileRef.current?.click(); }}>Upload</button>
                          {m?.url && (
                            <button className={ghostCls} onClick={() => {
                              setAdmin(a => ({ ...a, media: { ...a.media, [key]: { alt: a.media[key]?.alt } } }), `Media ${key} restored to original`);
                              showToast("Original photo restored.");
                            }}>Restore</button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="text-sm text-[#2b1410]/60">Uploaded images live in this browser's storage only — they are not hosted. Max 900KB each.</p>
          </div>
        )}

        {section === "Orders" && (
          <div className="mt-7 grid gap-4">
            <div className="flex flex-wrap gap-3">
              <input aria-label="Search orders" value={orderQuery} onChange={e => setOrderQuery(e.target.value)}
                placeholder="Search order, name, email, saree…" className="h-12 min-w-0 flex-1 rounded-full border border-[#641220]/25 bg-white px-5" />
              <select aria-label="Filter by status" value={orderStatus} onChange={e => setOrderStatus(e.target.value)}
                className="h-12 rounded-full border border-[#641220]/25 bg-white px-4">
                {["All", ...STATUSES].map(s => <option key={s}>{s}</option>)}
              </select>
              <button className={btnCls} onClick={exportCsv} disabled={orders.length === 0}>Export CSV (₹)</button>
            </div>
            {filteredOrders.map(o => {
              const next = STATUSES[STATUSES.indexOf(o.status as (typeof STATUSES)[number]) + 1];
              const setStatus = (status: string) => {
                setAdmin(a => ({ ...a, orders: a.orders.map(x => x.id === o.id ? { ...x, status } : x) }), `Order ${o.id} → ${status}`);
                showToast(`${o.id} is now ${status}.`);
              };
              return (
                <article key={o.id} className={cardCls}>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-lg font-extrabold">{o.id}</p>
                    {o.sample && <span className="mono rounded-full px-2.5 py-1 text-[#470b16]" style={{ background: GOLD_SOFT }}>Sample</span>}
                    <span className="min-w-0 text-[#2b1410]/65">{new Date(o.date).toLocaleDateString("en-IN")} · {o.name} · {o.city}</span>
                    <span className="ml-auto font-black tabular-nums" style={{ color: MAROON }}>{inr(o.total)}</span>
                    <select aria-label={`Status for ${o.id}`} value={o.status}
                      className="h-11 rounded-full border border-[#641220]/25 bg-white px-3 font-semibold"
                      onChange={e => setStatus(e.target.value)}>
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                    {next && next !== "Cancelled" && o.status !== "Cancelled" && (
                      <button className={ghostCls} onClick={() => setStatus(next)}>Mark {next}</button>
                    )}
                    <button className={ghostCls} aria-expanded={openOrder === o.id} onClick={() => setOpenOrder(openOrder === o.id ? null : o.id)}>
                      {openOrder === o.id ? "Hide" : "Details"}
                    </button>
                    {o.sample && (
                      <button className={ghostCls} onClick={() => {
                        setAdmin(a => ({ ...a, orders: a.orders.filter(x => x.id !== o.id) }), `Sample order ${o.id} deleted`);
                        showToast(`Sample order ${o.id} deleted.`);
                      }}>Delete sample</button>
                    )}
                  </div>
                  {openOrder === o.id && (
                    <div className="mt-4 grid gap-2 border-t border-[#641220]/10 pt-4">
                      <p className="break-words">{o.email} · {o.address}, {o.city}</p>
                      {o.lines.map((l, i) => (
                        <p key={i} className="flex flex-wrap justify-between gap-2">
                          <span>{l.name} · blouse {l.size} · {l.sku} × {l.qty}</span>
                          <span className="font-semibold tabular-nums">{inr(l.price * l.qty)}</span>
                        </p>
                      ))}
                      <p className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{inr(o.subtotal)}</span></p>
                      {o.discount > 0 && <p className="flex justify-between text-green-800"><span>Promo {o.promo}</span><span className="tabular-nums">−{inr(o.discount)}</span></p>}
                      <p className="flex justify-between"><span>Shipping</span><span className="tabular-nums">{o.shipping === 0 ? "Free" : inr(o.shipping)}</span></p>
                      {o.tax > 0 && <p className="flex justify-between"><span>Tax</span><span className="tabular-nums">{inr(o.tax)}</span></p>}
                      <p className="flex justify-between text-lg font-black"><span>Total (INR)</span><span className="tabular-nums">{inr(o.total)}</span></p>
                    </div>
                  )}
                </article>
              );
            })}
            {orders.length === 0 && <p className="py-10 text-center font-bold">No orders yet. Place a demo order from the store.</p>}
            {orders.length > 0 && filteredOrders.length === 0 && (
              <p className="py-10 text-center font-bold">No orders match that search/filter. <button className="underline" onClick={() => { setOrderQuery(""); setOrderStatus("All"); }}>Clear both</button></p>
            )}
          </div>
        )}

        {section === "Customers" && (
          <div className="mt-7 grid gap-4">
            <input aria-label="Search customers" value={custQuery} onChange={e => setCustQuery(e.target.value)}
              placeholder="Search name or email…" className="h-12 rounded-full border border-[#641220]/25 bg-white px-5" />
            {filteredCustomers.map(c => (
              <article key={c.email} className={`${cardCls} flex flex-wrap items-center gap-x-5 gap-y-2`}>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-lg font-extrabold">{c.name}</p>
                  <p className="break-all text-[#2b1410]/65">{c.email}</p>
                </div>
                <p><strong>{c.orders}</strong> orders</p>
                <p>Spent <strong className="tabular-nums">{inr(c.spent)}</strong></p>
                <p className="text-[#2b1410]/65">Last {new Date(c.last).toLocaleDateString("en-IN")}</p>
                <button className={ghostCls} onClick={() => { setOrderQuery(c.email); setOrderStatus("All"); setSection("Orders"); }}>View orders</button>
              </article>
            ))}
            {customers.length === 0 && <p className="py-10 text-center font-bold">No customers yet — they appear from orders.</p>}
            {customers.length > 0 && filteredCustomers.length === 0 && (
              <p className="py-10 text-center font-bold">No customers match. <button className="underline" onClick={() => setCustQuery("")}>Clear search</button></p>
            )}
          </div>
        )}

        {section === "Promotions" && <Promos admin={admin} setAdmin={setAdmin} showToast={showToast} />}

        {section === "Content" && (
          <div className={`${cardCls} mt-7 grid gap-4 md:grid-cols-2`}>
            {(Object.keys(CONTENT_LABELS) as (keyof AdminData["content"])[]).map(key => (
              <Field key={key} label={`${CONTENT_LABELS[key][0]} · ${key} (${(admin.content[key] ?? "").length} chars)`} hint={CONTENT_LABELS[key][1]}>
                <textarea className="w-full rounded-xl border border-[#641220]/25 bg-white p-3" rows={2} maxLength={300}
                  defaultValue={admin.content[key] ?? ""} key={admin.content[key] ?? ""}
                  onBlur={e => {
                    const v = e.target.value.trim();
                    if (!v) { e.target.value = admin.content[key] ?? ""; return showToast("Content can't be empty — kept the old text."); }
                    if (v !== admin.content[key]) {
                      setAdmin(a => ({ ...a, content: { ...a.content, [key]: v } }), `Content ${key} edited`);
                      showToast("Content updated on storefront.");
                    }
                  }} />
              </Field>
            ))}
          </div>
        )}

        {section === "Settings" && (
          <div className="mt-7 grid gap-5">
            <div className={`${cardCls} grid gap-4 md:grid-cols-2 xl:grid-cols-3`}>
              <Field label="Store name">
                <input className={inputCls} defaultValue={admin.settings.storeName} key={admin.settings.storeName} maxLength={40}
                  onBlur={e => {
                    const v = e.target.value.trim();
                    if (!v) { e.target.value = admin.settings.storeName; return showToast("Store name can't be empty."); }
                    if (v !== admin.settings.storeName) setAdmin(a => ({ ...a, settings: { ...a.settings, storeName: v } }), `Store name → ${v}`);
                  }} />
              </Field>
              {([
                ["usdRate", "USD rate (₹1 = $)", "e.g. 0.012", (v: number) => v > 0 && v <= 1, "USD rate must be above 0 and at most 1."],
                ["bdtRate", "BDT rate (₹1 = ৳)", "e.g. 1.42", (v: number) => v > 0 && v <= 100, "BDT rate must be above 0 and at most 100."],
                ["shipFee", "Shipping fee (₹)", "Charged below the free-shipping line", (v: number) => v >= 0 && v <= 100000, "Shipping fee must be ₹0–₹1,00,000."],
                ["freeShip", "Free shipping over (₹)", "Subtotal after promo", (v: number) => v >= 0 && v <= 10000000, "Free-shipping line must be ₹0 or more."],
                ["taxPct", "Tax % (0 = off)", "Applied after promo", (v: number) => v >= 0 && v <= 50, "Tax must be 0–50%."],
                ["lowStock", "Low-stock threshold", "Pieces per blouse size", (v: number) => Number.isInteger(v) && v >= 0 && v <= 99, "Threshold must be a whole number 0–99."],
              ] as [keyof AdminData["settings"], string, string, (v: number) => boolean, string][]).map(([key, label, hint, valid, err]) => (
                <Field key={key} label={label} hint={hint}>
                  <input className={inputCls} type="number" step="any" min="0"
                    defaultValue={admin.settings[key] as number} key={String(admin.settings[key])}
                    onBlur={e => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || !valid(v)) { e.target.value = String(admin.settings[key]); return showToast(err); }
                      if (v !== admin.settings[key]) {
                        setAdmin(a => ({ ...a, settings: { ...a.settings, [key]: v } }), `Setting ${key} → ${v}`);
                        showToast("Setting saved.");
                      }
                    }} />
                </Field>
              ))}
              <label className="flex min-h-11 items-center gap-2 self-end font-semibold">
                <input type="checkbox" className="h-5 w-5 accent-[#641220]" checked={admin.settings.demoBanner}
                  onChange={e => setAdmin(a => ({ ...a, settings: { ...a.settings, demoBanner: e.target.checked } }), `Demo banner ${e.target.checked ? "on" : "off"}`)} />
                Demo banner on storefront
              </label>
            </div>
            <div className={cardCls}>
              <h2 className="text-xl font-extrabold">Rate preview</h2>
              <p className="mt-2 text-[#2b1410]/70">
                A {inr(29800)} saree shows as{" "}
                <strong>${(29800 * admin.settings.usdRate).toFixed(2)}</strong> in USD and{" "}
                <strong>৳{Math.round(29800 * admin.settings.bdtRate).toLocaleString("en-IN")}</strong> in BDT on the storefront.
                Shipping is {admin.settings.shipFee === 0 ? "free" : `${inr(admin.settings.shipFee)}, free over ${inr(admin.settings.freeShip)}`}.
              </p>
            </div>
          </div>
        )}

        {section === "Analytics & Activity" && (
          <div className="mt-7 grid gap-5 xl:grid-cols-2">
            <div className={cardCls}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold">Storefront events</h2>
                <button className={ghostCls} disabled={admin.events.length === 0}
                  onClick={() => { setAdmin(a => ({ ...a, events: [] }), "Event log cleared"); showToast("Event log cleared."); }}>Clear</button>
              </div>
              <Bars rows={eventTypes.map(t => [t, admin.events.filter(e => e.type === t).length, String(admin.events.filter(e => e.type === t).length)] as [string, number, string])} />
              <ul className="mt-5 grid max-h-80 gap-1.5 overflow-y-auto text-sm">
                {admin.events.slice(0, 40).map((e, i) => (
                  <li key={`${e.t}-${i}`} className="flex justify-between gap-3 rounded-xl bg-[#641220]/[.04] px-3 py-2">
                    <span className="shrink-0 font-semibold">{e.type}</span>
                    <span className="min-w-0 flex-1 truncate">{e.detail}</span>
                    <span className="shrink-0 text-[#2b1410]/50">{new Date(e.t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                  </li>
                ))}
                {admin.events.length === 0 && <li className="text-[#2b1410]/65">No events yet — browse the store, then come back.</li>}
              </ul>
            </div>
            <div className={cardCls}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold">Admin audit log</h2>
                <button className={ghostCls} disabled={admin.audit.length === 0}
                  onClick={() => setAdmin(a => ({ ...a, audit: [] }))}>Clear</button>
              </div>
              <ul className="grid max-h-[32rem] gap-1.5 overflow-y-auto text-sm">
                {admin.audit.map((e, i) => (
                  <li key={`${e.t}-${i}`} className="flex justify-between gap-3 rounded-xl bg-[#641220]/[.04] px-3 py-2">
                    <span className="min-w-0 flex-1 break-words">{e.action}</span>
                    <span className="shrink-0 text-[#2b1410]/50">{new Date(e.t).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                  </li>
                ))}
                {admin.audit.length === 0 && <li className="text-[#2b1410]/65">No admin changes yet.</li>}
              </ul>
            </div>
          </div>
        )}

        {section === "Backup" && (
          <div className={`${cardCls} mt-7 grid max-w-2xl gap-4`}>
            <p className="text-[#2b1410]/75">
              Everything admin lives in this browser: about <strong>{Math.max(1, Math.round(JSON.stringify(admin).length / 1024))}KB</strong> of
              ARUVI admin data{storageKb !== null ? <>, within roughly <strong>{storageKb.toLocaleString("en-IN")}KB</strong> total site storage</> : null}.
              Export before switching devices — nothing is synced or hosted.
            </p>
            <div className="flex flex-wrap gap-3">
              <button className={btnCls} onClick={() => { download("aruvi-admin-backup.json", JSON.stringify(admin, null, 2)); showToast("Backup downloaded."); }}>Export JSON</button>
              <button className={ghostCls} onClick={() => importRef.current?.click()}>Import JSON</button>
              <input ref={importRef} type="file" accept="application/json,.json" className="hidden" aria-label="Import admin backup JSON"
                onChange={async e => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    const data: unknown = JSON.parse(await f.text());
                    if (!isAdminBackup(data)) throw new Error("shape");
                    setConfirm({ kind: "import", data }); setResetText("");
                  } catch { showToast("That file isn't an ARUVI admin backup."); }
                }} />
              <button className="min-h-11 rounded-full bg-red-800 px-4 font-semibold text-white transition hover:bg-red-900"
                onClick={() => { setConfirm({ kind: "reset" }); setResetText(""); }}>Reset to defaults</button>
            </div>
            {confirm && (
              <div className="rounded-3xl bg-red-50 p-5" role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-body">
                <p id="confirm-title" className="font-extrabold">
                  {confirm.kind === "reset" ? "Reset all admin data to defaults?" : "Import this backup and replace current admin data?"}
                </p>
                <p id="confirm-body" className="mt-1 text-sm text-[#2b1410]/70">
                  Orders, edits, promos, media and settings in this browser will be replaced
                  {confirm.kind === "import" ? ` (${confirm.data.orders.length} orders, ${confirm.data.promos.length} promos in the file)` : " with the seeded demo data"}.
                  This cannot be undone — export first if unsure.
                </p>
                {confirm.kind === "reset" && (
                  <label className="mt-4 grid gap-1.5">
                    <span className="mono text-red-900/70">Type RESET to confirm</span>
                    <input value={resetText} onChange={e => setResetText(e.target.value)} autoComplete="off"
                      aria-label="Type RESET to confirm reset" placeholder="RESET"
                      className="h-11 w-full max-w-xs rounded-xl border border-red-800/30 bg-white px-3 font-mono tracking-[.3em]" />
                  </label>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    disabled={confirm.kind === "reset" && resetText !== "RESET"}
                    className="min-h-11 rounded-full bg-red-800 px-5 font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-40"
                    onClick={() => {
                      if (confirm.kind === "reset") { localStorage.removeItem("aruvi-admin-v1"); location.reload(); }
                      else {
                        const data = confirm.data;
                        setAdmin(() => data, "Admin backup imported");
                        setConfirm(null);
                        showToast("Backup imported.");
                      }
                    }}
                  >{confirm.kind === "reset" ? "Yes, reset everything" : "Yes, import it"}</button>
                  <button className={ghostCls} onClick={() => { setConfirm(null); setResetText(""); }}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function Promos({ admin, setAdmin, showToast }: {
  admin: AdminData;
  setAdmin: (fn: (a: AdminData) => AdminData, audit?: string) => void;
  showToast: (m: string) => void;
}) {
  const [form, setForm] = useState<Promo>({ code: "", pct: 10, active: true, expiry: "2027-12-31", minSpend: 0, uses: 0 });
  const [err, setErr] = useState("");
  const add = () => {
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) return setErr("Code: 3–20 letters, numbers or dashes.");
    if (admin.promos.some(p => p.code.toUpperCase() === code)) return setErr("That code already exists.");
    if (!(form.pct > 0 && form.pct <= 90)) return setErr("Percent must be 1–90.");
    if (!(form.minSpend >= 0)) return setErr("Minimum spend must be ₹0 or more.");
    if (!form.expiry || Number.isNaN(Date.parse(form.expiry))) return setErr("Pick a valid expiry date.");
    setAdmin(a => ({ ...a, promos: [...a.promos, { ...form, code }] }), `Promo ${code} created`);
    setForm({ ...form, code: "" }); setErr("");
    showToast(`Promo ${code} is live at checkout.`);
  };
  const patch = (code: string, p: Partial<Promo>, audit: string) =>
    setAdmin(a => ({ ...a, promos: a.promos.map(x => x.code === code ? { ...x, ...p } : x) }), audit);

  return (
    <div className="mt-7 grid gap-5">
      <div className={cardCls}>
        <h2 className="text-xl font-extrabold">New promo</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Field label="Code"><input className={inputCls} value={form.code} maxLength={20}
            onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="ARUVI15" /></Field>
          <Field label="% off"><input className={inputCls} type="number" min="1" max="90" value={form.pct}
            onChange={e => setForm({ ...form, pct: Number(e.target.value) })} /></Field>
          <Field label="Min spend (₹)"><input className={inputCls} type="number" min="0" step="100" value={form.minSpend}
            onChange={e => setForm({ ...form, minSpend: Number(e.target.value) })} /></Field>
          <Field label="Expiry"><input className={inputCls} type="date" value={form.expiry}
            onChange={e => setForm({ ...form, expiry: e.target.value })} /></Field>
          <div className="flex items-end"><button className={`${btnCls} w-full`} onClick={add}>Create promo</button></div>
        </div>
        {err && <p role="alert" className="mt-3 font-semibold text-red-800">{err}</p>}
      </div>
      {admin.promos.length === 0 && <p className="py-6 text-center font-bold">No promos yet — create one above (the seeded code is ARUVI10).</p>}
      {admin.promos.map(p => (
        <article key={p.code} className={cardCls}>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-2xl font-black tracking-wide" style={{ color: MAROON }}>{p.code}</p>
            <p className="font-semibold">
              {p.pct}% off{p.minSpend > 0 ? ` over ${inr(p.minSpend)}` : ""} · expires {p.expiry} · used {p.uses}×
              {p.expiry && new Date(p.expiry) < new Date() ? <span className="text-red-800"> · expired</span> : null}
            </p>
            <label className="ml-auto flex min-h-11 items-center gap-2 font-semibold">
              <input type="checkbox" className="h-5 w-5 accent-[#641220]" checked={p.active}
                onChange={e => patch(p.code, { active: e.target.checked }, `Promo ${p.code} ${e.target.checked ? "activated" : "deactivated"}`)} /> Active
            </label>
            <button className={ghostCls} onClick={() => {
              setAdmin(a => ({ ...a, promos: a.promos.filter(x => x.code !== p.code) }), `Promo ${p.code} deleted`);
              showToast(`Promo ${p.code} deleted.`);
            }}>Delete</button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field label="% off">
              <input className={inputCls} type="number" min="1" max="90" defaultValue={p.pct} key={p.pct}
                onBlur={e => {
                  const v = Number(e.target.value);
                  if (!(v > 0 && v <= 90)) { e.target.value = String(p.pct); return showToast("Percent must be 1–90."); }
                  if (v !== p.pct) patch(p.code, { pct: v }, `Promo ${p.code} → ${v}% off`);
                }} />
            </Field>
            <Field label="Min spend (₹)">
              <input className={inputCls} type="number" min="0" step="100" defaultValue={p.minSpend} key={p.minSpend}
                onBlur={e => {
                  const v = Number(e.target.value);
                  if (!(v >= 0)) { e.target.value = String(p.minSpend); return showToast("Minimum spend must be ₹0 or more."); }
                  if (v !== p.minSpend) patch(p.code, { minSpend: v }, `Promo ${p.code} min spend → ${inr(v)}`);
                }} />
            </Field>
            <Field label="Expiry">
              <input className={inputCls} type="date" defaultValue={p.expiry} key={p.expiry}
                onBlur={e => {
                  if (!e.target.value || Number.isNaN(Date.parse(e.target.value))) { e.target.value = p.expiry; return showToast("Pick a valid expiry date."); }
                  if (e.target.value !== p.expiry) patch(p.code, { expiry: e.target.value }, `Promo ${p.code} expiry → ${e.target.value}`);
                }} />
            </Field>
          </div>
        </article>
      ))}
    </div>
  );
}
