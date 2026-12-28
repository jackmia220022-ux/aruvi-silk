export type SizeVariant = { label: string; price: number; stock: number; sku: string };
export type Product = {
  slug: string; num: string; name: string; word: string; category: string;
  colour: string; soft: string; deep: string; dark?: boolean;
  tagline: string; description: string; rating: number; reviews: number;
  ingredients: string[]; tags: string[]; howTo: string; fullIngredients: string;
  sizes: SizeVariant[]; floaters: string[]; mood: string; occasion: string; hero?: boolean;
  model: string; hanger: string; detail: string; back: string;
};
const S = (slug: string, price: number, stocks: number[]): SizeVariant[] =>
  ["34", "36", "38", "40", "42"].map((label, i) => ({ label, price, stock: stocks[i] ?? 3, sku: `AR-${slug.toUpperCase()}-${label}` }));
type Row = [string, string, string, string, string, string, string, number, string, boolean, string];
const rows: Row[] = [
  ["magenta", "Magenta Shot Silk", "MAGENTA", "Kanjivaram", "#8e1168", "#c2188b", "#f3d27a", 29800, "Festive", true, "Shot silk, magenta on violet"],
  ["agni", "Agni Tissue Silk", "AGNI", "Tissue Silk", "#b63a12", "#e06a1f", "#f7d774", 31200, "Evening", true, "Red and gold tissue that catches every light"],
  ["mayil", "Mayil Pattu", "MAYIL", "Kanjivaram", "#0f5f5c", "#1d8a7a", "#f3d27a", 27400, "Temple", true, "Peacock teal with a temple border"],
  ["rani", "Rani Pink Temple Border", "RANI", "Kanjivaram", "#c2185b", "#e75480", "#ffe3ec", 29400, "Bridal", true, "Rani pink, bordered for the sanctum"],
  ["nilavu", "Nilavu Banarasi", "NILAVU", "Banarasi", "#27348b", "#4b5cc4", "#dbe2ff", 26800, "Reception", true, "Moonlight blue Banarasi brocade"],
  ["wine", "Wine Georgette Flight", "WINE", "Georgette", "#5e1224", "#8e2438", "#f3d27a", 18900, "Evening", true, "Wine georgette that moves like flight"],
  ["ivory", "Muga Ivory Buta", "MUGA", "Muga", "#e9dcc0", "#f6efdd", "#7a5a16", 24500, "Temple", true, "Natural muga gold, ivory buta"],
  ["turquoise", "Turquoise Kanjivaram Fish Pallu", "TURQUOISE", "Kanjivaram", "#0e7c86", "#35b5ac", "#fff3d6", 24600, "Festive", true, "Turquoise with a fish-motif pallu"],
  ["sindoor", "Galli Sindoor Bridal", "SINDOOR", "Kanjivaram", "#8f1016", "#c1272d", "#f7d774", 48500, "Bridal", false, "Bridal red, woven for the vows"],
  ["haldi", "Haldi Morning Silk", "HALDI", "Banarasi", "#d99a16", "#f2c94c", "#5e3b00", 19800, "Haldi", false, "Turmeric gold for the morning ritual"],
  ["temple", "Temple Maroon Zari", "TEMPLE", "Kanjivaram", "#641220", "#8e2438", "#f3d27a", 32800, "Temple", false, "Maroon silk, real zari temple border"],
  ["violet", "Reception Violet Banarasi", "VIOLET", "Banarasi", "#4b2a85", "#7b4bb7", "#eadcff", 28900, "Reception", false, "Violet brocade for the reception lights"],
];
const stocks: Record<string, number[]> = {
  magenta: [4, 6, 5, 2, 3], agni: [3, 5, 4, 3, 0], mayil: [5, 4, 6, 3, 2], rani: [2, 4, 5, 3, 2],
  nilavu: [4, 3, 5, 2, 3], wine: [6, 8, 7, 5, 4], ivory: [3, 4, 2, 3, 2], turquoise: [4, 6, 5, 4, 3],
  sindoor: [2, 3, 2, 1, 1], haldi: [5, 7, 6, 4, 3], temple: [3, 4, 3, 2, 2], violet: [4, 5, 4, 3, 2],
};
export const PRODUCTS: Product[] = rows.map(([slug, name, word, weave, colour, soft, deep, price, mood, hero, sub], i) => ({
  slug, num: String(i + 1).padStart(2, "0"), name, word, category: weave, colour, soft, deep,
  dark: slug !== "ivory" && slug !== "haldi",
  tagline: sub,
  description: `${sub}. Handwoven on temple looms in Kanchipuram, bordered in real zari, and finished by hand — one of a small batch, never mass-made.`,
  rating: 4.8 + (i % 3) * 0.1, reviews: 180 + i * 47,
  ingredients: [weave, "Real zari", "Handwoven · Kanchipuram"], tags: [weave.toUpperCase(), mood.toUpperCase(), "REAL ZARI"],
  howTo: "Drape with the border falling straight from the shoulder; pleat at the waist and pin the pallu once. Dry clean only, store folded in muslin, refold every few months.",
  fullIngredients: `Pure mulberry silk body, ${weave.toLowerCase()} weave, real gold-tested zari border and pallu, contrast blouse piece included (blouse size = stitched blouse). 5.5 m saree + 0.8 m blouse piece.`,
  sizes: S(slug, price, stocks[slug]), floaters: ["❦", "✿", "❧", "✦"], mood, occasion: mood, hero,
  model: `/img/${slug}-model.jpg`, hanger: `/img/${slug}-hanger.jpg`,
  detail: `/img/detail-${weave.toLowerCase().replace(/[^a-z]/g, "")}.jpg`, back: `/img/${slug}-back.jpg`,
}));
export const MOODS = [
  { name: "Bridal", slug: "sindoor", note: "Red, gold, and the whole room turning." },
  { name: "Festive", slug: "magenta", note: "Shot silk that changes colour as you move." },
  { name: "Temple", slug: "temple", note: "Maroon and zari, bordered for the sanctum." },
  { name: "Evening", slug: "wine", note: "Georgette flight after dark." },
  { name: "Haldi", slug: "haldi", note: "Turmeric gold for the morning ritual." },
  { name: "Reception", slug: "violet", note: "Brocade built for camera light." },
];
export type Piece = { id: string; name: string; price: number; img: string; note: string };
const pieces = (saree: [string, string, number, string], blouse: string, choker: string, rest: [string, number][]): Piece[] => [
  { id: saree[0], name: saree[1], price: saree[2], img: saree[3], note: "The saree" },
  { id: saree[0] + "-blouse", name: blouse, price: 3900, img: "/img/piece-blouse.jpg", note: "Blouse" },
  { id: saree[0] + "-choker", name: choker, price: 8800, img: "/img/piece-jewellery.jpg", note: "Necklace" },
  { id: saree[0] + "-jhumka", name: rest[0][0], price: rest[0][1], img: "/img/piece-jewellery.jpg", note: "Earrings" },
  { id: saree[0] + "-bangles", name: rest[1][0], price: rest[1][1], img: "/img/piece-jewellery.jpg", note: "Bangles" },
  { id: saree[0] + "-oddiyanam", name: rest[2][0], price: rest[2][1], img: "/img/piece-jewellery.jpg", note: "Waist belt" },
];
export const LOOKS = [
  { id: "turquoise", title: "Turquoise Temple Look", model: "/img/turquoise-model.jpg", colour: "#0e7c86",
    pieces: pieces(["turq", "Turquoise Kanjivaram with Fish Pallu", 24600, "/img/turquoise-hanger.jpg"], "Coral Rose Silk Blouse", "Coral and Pearl Choker",
      [["Coral Jhumka Pair", 4900], ["Gold and Turquoise Bangle Stack", 3400], ["Conch Shell Oddiyanam", 10400]]) },
  { id: "rani", title: "Rani Pink Bridal Look", model: "/img/rani-model.jpg", colour: "#c2185b",
    pieces: pieces(["rani", "Rani Pink Temple Border", 29400, "/img/rani-hanger.jpg"], "Deep Pink Silk Blouse", "Temple Gold Choker",
      [["Gold Jhumka Pair", 5600], ["Gold Bangle Stack", 4800], ["Gold Oddiyanam", 11800]]) },
  { id: "ivory", title: "Ivory Muga Look", model: "/img/ivory-model.jpg", colour: "#b08d3e",
    pieces: pieces(["ivory", "Muga Ivory Buta", 24500, "/img/ivory-hanger.jpg"], "Gold Tissue Blouse", "Pearl and Gold Choker",
      [["Pearl Jhumka Pair", 4300], ["Ivory and Gold Bangles", 3100], ["Conch Oddiyanam", 9800]]) },
];
export const REELS = [
  { title: "Galli Sindoor", slug: "sindoor", caption: "Bridal red, in motion" },
  { title: "Pure Kanjivaram", slug: "temple", caption: "Real zari catching temple light" },
  { title: "Magenta Shot Silk", slug: "magenta", caption: "Two colours, one weave" },
  { title: "Mayil Pattu", slug: "mayil", caption: "Peacock teal on the loom" },
  { title: "Nilavu Banarasi", slug: "nilavu", caption: "Moonlight brocade" },
  { title: "Haldi Morning", slug: "haldi", caption: "Turmeric gold at dawn" },
];
export const WEAVES = [
  { name: "Kanjivaram", img: "/img/detail-kanjivaram.jpg", price: 29400, zari: "Real gold-tested zari", weight: "820 g", hours: "120+ hours", note: "Temple borders, contrast pallu, silk that stands on its own." },
  { name: "Banarasi", img: "/img/detail-banarasi.jpg", price: 26800, zari: "Silver-gilt brocade", weight: "640 g", hours: "90+ hours", note: "Fine brocade florals woven on pit looms in Varanasi." },
  { name: "Muga", img: "/img/detail-muga.jpg", price: 24500, zari: "Natural golden silk", weight: "580 g", hours: "80+ hours", note: "Assam's golden silk — the colour is the fibre itself." },
];
export const QUIZ = [
  { q: "The occasion?", a: "Bridal", b: "Everyday festive", slugA: "sindoor", slugB: "haldi" },
  { q: "Deep jewel colour?", a: "Yes, deep", b: "Light and luminous", slugA: "magenta", slugB: "ivory" },
  { q: "Heavy temple border?", a: "Real zari, always", b: "Softer drape", slugA: "temple", slugB: "wine" },
  { q: "Budget?", a: "Heirloom, ₹28k+", b: "Under ₹25k", slugA: "rani", slugB: "turquoise" },
];
export type Promo = { code: string; pct: number; active: boolean; expiry: string; minSpend: number; uses: number };
export const DEFAULT_PROMOS: Promo[] = [{ code: "ARUVI10", pct: 10, active: true, expiry: "2027-12-31", minSpend: 0, uses: 0 }];
export const DEFAULT_SETTINGS = { storeName: "ARUVI", usdRate: 0.012, bdtRate: 1.42, shipFee: 499, freeShip: 25000, taxPct: 0, lowStock: 2, demoBanner: true };
export const DEFAULT_CONTENT = {
  heroKicker: "HANDWOVEN · KANCHIPURAM",
  heroLine: "Handwoven silk sarees from the temple looms of Kanchipuram, bordered in real zari.",
  shelfTitle: "Six moods. Timeless drapes.",
  shelfNote: "Every silk, on the rail — hover to feel the weave, tap to open it.",
  ingredientsTitle: "Three silks, one weave.",
  ritualTitle: "Try the Look.",
  footerLine: "Handwoven in Kanchipuram. Bordered in real zari.",
};
export const img = (slug: string, kind: "model" | "hanger" | "detail" | "back") => {
  const p = PRODUCTS.find(x => x.slug === slug);
  return p ? p[kind] : `/img/${slug}-${kind}.jpg`;
};
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
