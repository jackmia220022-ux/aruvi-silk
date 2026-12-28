"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { PRODUCTS, DEFAULT_PROMOS, DEFAULT_SETTINGS, DEFAULT_CONTENT, type Product, type Promo } from "./data";

export type Currency = "INR" | "USD" | "BDT";
export type BagLine = { key: string; slug: string; size: string; sku: string; price: number; qty: number };
export type Order = {
  id: string; date: string; name: string; email: string; address: string; city: string;
  lines: (BagLine & { name: string })[]; subtotal: number; discount: number; shipping: number; tax: number; total: number;
  promo: string; currency: Currency; status: string; sample?: boolean;
};
export type AdminData = {
  productEdits: Record<string, Partial<Pick<Product, "name" | "description" | "tagline">> & { hidden?: boolean; order?: number; priceMul?: number }>;
  stock: Record<string, number>; skuEdits: Record<string, string>;
  media: Record<string, { url?: string; alt?: string }>;
  promos: Promo[]; orders: Order[]; content: typeof DEFAULT_CONTENT;
  settings: typeof DEFAULT_SETTINGS; events: { t: string; type: string; detail: string }[];
  audit: { t: string; action: string }[]; seeded: boolean;
};
const sampleOrders: Order[] = [
  { id: "AR-100231", date: "2026-12-20T10:12:00", name: "Meera Krishnan", email: "meera@example.com", address: "14 Temple Street", city: "Chennai", lines: [{ key: "rani-38", slug: "rani", name: "Rani Pink Temple Border", size: "38", sku: "AR-RANI-38", price: 29400, qty: 1 }], subtotal: 29400, discount: 0, shipping: 0, tax: 0, total: 29400, promo: "", currency: "INR", status: "Delivered", sample: true },
  { id: "AR-100245", date: "2026-12-24T15:40:00", name: "Ayesha Rahman", email: "ayesha@example.com", address: "House 8, Road 5, Dhanmondi", city: "Dhaka", lines: [{ key: "magenta-36", slug: "magenta", name: "Magenta Shot Silk", size: "36", sku: "AR-MAGENTA-36", price: 29800, qty: 1 }], subtotal: 29800, discount: 2980, shipping: 0, tax: 0, total: 26820, promo: "ARUVI10", currency: "INR", status: "Shipped", sample: true },
  { id: "AR-100260", date: "2026-12-27T09:05:00", name: "Priya Nair", email: "priya@example.com", address: "MG Road", city: "Kochi", lines: [{ key: "turquoise-38", slug: "turquoise", name: "Turquoise Kanjivaram Fish Pallu", size: "38", sku: "AR-TURQUOISE-38", price: 24600, qty: 1 }], subtotal: 24600, discount: 0, shipping: 499, tax: 0, total: 25099, promo: "", currency: "INR", status: "Pending", sample: true },
];
const defaultAdmin = (): AdminData => ({
  productEdits: {}, stock: {}, skuEdits: {}, media: {}, promos: structuredClone(DEFAULT_PROMOS),
  orders: structuredClone(sampleOrders), content: { ...DEFAULT_CONTENT }, settings: { ...DEFAULT_SETTINGS },
  events: [], audit: [], seeded: true,
});

type Ctx = {
  products: Product[]; allProducts: Product[]; admin: AdminData; setAdmin: (fn: (a: AdminData) => AdminData, audit?: string) => void;
  currency: Currency; setCurrency: (c: Currency) => void; fmt: (usd: number) => string;
  bag: BagLine[]; addCustom: (id: string, name: string, price: number) => void; addToBag: (slug: string, size: string, qty?: number) => void; setQty: (key: string, qty: number) => void; clearBag: () => void;
  wishlist: string[]; toggleWish: (slug: string) => void;
  overlay: string | null; setOverlay: (o: string | null) => void;
  toast: string; showToast: (m: string) => void; logEvent: (type: string, detail: string) => void;
  stockOf: (sku: string, fallback: number) => number; mediaUrl: (slug: string, kind: string, fallback: string) => string; mediaAlt: (slug: string, kind: string, fallback: string) => string;
};
const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => { const c = useContext(StoreCtx); if (!c) throw new Error("store"); return c; };

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); if (!raw) return fallback; return { ...fallback, ...JSON.parse(raw) }; } catch { return fallback; }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdminState] = useState<AdminData>(defaultAdmin);
  const [bag, setBag] = useState<BagLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [currency, setCurrencyState] = useState<Currency>("INR");
  const [overlay, setOverlay] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    setAdminState(load("aruvi-admin-v1", defaultAdmin()));
    try {
      const s = JSON.parse(localStorage.getItem("aruvi-store-v1") || "{}");
      if (Array.isArray(s.bag)) setBag(s.bag);
      if (Array.isArray(s.wishlist)) setWishlist(s.wishlist);
      if (["INR", "USD", "BDT"].includes(s.currency)) setCurrencyState(s.currency);
    } catch { /* corrupt-safe */ }
    hydrated.current = true;
    const onStorage = (e: StorageEvent) => { if (e.key === "aruvi-admin-v1") setAdminState(load("aruvi-admin-v1", defaultAdmin())); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => { if (hydrated.current) try { localStorage.setItem("aruvi-admin-v1", JSON.stringify(admin)); } catch { /* quota */ } }, [admin]);
  useEffect(() => { if (hydrated.current) try { localStorage.setItem("aruvi-store-v1", JSON.stringify({ bag, wishlist, currency })); } catch { /* quota */ } }, [bag, wishlist, currency]);

  const showToast = useCallback((m: string) => {
    setToast(m); if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3400);
  }, []);
  const logEvent = useCallback((type: string, detail: string) => {
    setAdminState(a => ({ ...a, events: [{ t: new Date().toISOString(), type, detail }, ...a.events].slice(0, 300) }));
  }, []);
  const setAdmin = useCallback((fn: (a: AdminData) => AdminData, audit?: string) => {
    setAdminState(a => { const next = fn(a); return audit ? { ...next, audit: [{ t: new Date().toISOString(), action: audit }, ...next.audit].slice(0, 200) } : next; });
  }, []);

  const allProducts = useMemo(() => PRODUCTS.map(p => {
    const e = admin.productEdits[p.slug] || {};
    return {
      ...p, name: e.name || p.name, description: e.description || p.description, tagline: e.tagline || p.tagline,
      sizes: p.sizes.map(s => ({
        ...s,
        price: Math.round(s.price * (e.priceMul ?? 1) * 100) / 100,
        stock: admin.stock[s.sku] ?? s.stock,
        sku: admin.skuEdits[s.sku] || s.sku,
      })),
    };
  }).sort((a, b) => (admin.productEdits[a.slug]?.order ?? PRODUCTS.indexOf(PRODUCTS.find(x => x.slug === a.slug)!)) - (admin.productEdits[b.slug]?.order ?? PRODUCTS.indexOf(PRODUCTS.find(x => x.slug === b.slug)!))), [admin]);
  const products = useMemo(() => allProducts.filter(p => !admin.productEdits[p.slug]?.hidden), [allProducts, admin]);

  const fmt = useCallback((inrAmt: number) => {
    const { usdRate, bdtRate } = admin.settings;
    if (currency === "USD") return "$" + (inrAmt * usdRate).toFixed(2);
    if (currency === "BDT") return "৳" + Math.round(inrAmt * bdtRate).toLocaleString("en-IN");
    return "₹" + Math.round(inrAmt).toLocaleString("en-IN");
  }, [currency, admin.settings]);

  const addToBag = useCallback((slug: string, size: string, qty = 1) => {
    const p = allProducts.find(x => x.slug === slug); const v = p?.sizes.find(s => s.label === size);
    if (!p || !v || v.stock <= 0) { showToast("That size is sold out."); return; }
    const key = `${slug}-${size}`;
    setBag(b => {
      const ex = b.find(l => l.key === key);
      const nextQty = Math.min((ex?.qty ?? 0) + qty, v.stock);
      if (ex) return b.map(l => l.key === key ? { ...l, qty: nextQty } : l);
      return [...b, { key, slug, size, sku: v.sku, price: v.price, qty: nextQty }];
    });
    logEvent("add-to-bag", `${p.name} ${size}`);
    showToast(`${p.name} ${size} added to your bag.`);
    setOverlay("bag");
  }, [allProducts, logEvent, showToast]);

  const value: Ctx = {
    products, allProducts, admin, setAdmin, currency,
    setCurrency: (c) => { setCurrencyState(c); },
    fmt, bag, addToBag,
    addCustom: (id, name, price) => {
      setBag(b => { const ex = b.find(l => l.key === id); if (ex) return b.map(l => l.key === id ? { ...l, qty: l.qty + 1 } : l);
        return [...b, { key: id, slug: id, size: "One size", sku: id.toUpperCase(), price, qty: 1 }]; });
      logEvent("add-to-bag", name); showToast(`${name} added to your bag.`); setOverlay("bag");
    },
    setQty: (key, qty) => setBag(b => qty <= 0 ? b.filter(l => l.key !== key) : b.map(l => l.key === key ? { ...l, qty } : l)),
    clearBag: () => setBag([]),
    wishlist,
    toggleWish: (slug) => { setWishlist(w => w.includes(slug) ? w.filter(x => x !== slug) : [...w, slug]); logEvent("wishlist", slug); },
    overlay, setOverlay, toast, showToast, logEvent,
    stockOf: (sku, fb) => admin.stock[sku] ?? fb,
    mediaUrl: (slug, kind, fb) => admin.media[`${slug}-${kind}`]?.url || fb,
    mediaAlt: (slug, kind, fb) => admin.media[`${slug}-${kind}`]?.alt || fb,
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
export const money = (n: number) => Math.round(n * 100) / 100;
