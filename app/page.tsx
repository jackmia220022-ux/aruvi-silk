"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { LOOKS, MOODS, QUIZ, REELS, WEAVES, type Product } from "@/lib/data";
import { useStore } from "@/lib/store";
import { dispatchFilter, emailOk, Modal, SafeImg, Stars, WishButton } from "@/lib/ui";

const SAREE_SLUG: Record<string, string> = { turq: "turquoise", rani: "rani", ivory: "ivory" };
const FAMILY: Record<string, string> = {
  magenta: "Pinks", rani: "Pinks", sindoor: "Reds", agni: "Reds", wine: "Reds", temple: "Reds",
  mayil: "Blues & teals", turquoise: "Blues & teals", nilavu: "Blues & teals", violet: "Purples",
  ivory: "Golds & ivory", haldi: "Golds & ivory",
};

function Heading({ kicker, title, note, dark = false }: { kicker: string; title: string; note?: string; dark?: boolean }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className={`mono ${dark ? "text-[#f3d27a]" : "text-[#8f1016]"}`}>{kicker}</p>
      <h2 className={`display mt-3 text-4xl font-black leading-[1.02] sm:text-6xl ${dark ? "gold-text" : "text-[#641220]"}`}>{title}</h2>
      {note && <p className={`mx-auto mt-4 max-w-xl ${dark ? "text-[#f7efe0]/75" : "text-[#5c4038]"}`}>{note}</p>}
      <div className="temple-trim temple-trim-thin mx-auto mt-6 w-44" aria-hidden="true" />
    </div>
  );
}

/* ---------------- loader ---------------- */
function Loader() {
  const [state, setState] = useState<"show" | "out" | "gone">("gone");
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("aruvi-loader") === "1"; } catch { /* ignore */ }
    if (seen) return;
    try { sessionStorage.setItem("aruvi-loader", "1"); } catch { /* ignore */ }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setState("show");
    const t1 = setTimeout(() => setState("out"), reduced ? 150 : 850);
    const t2 = setTimeout(() => setState("gone"), reduced ? 250 : 1200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  if (state === "gone") return null;
  return (
    <div className={`fixed inset-0 z-[200] grid place-items-center bg-[#2e0810] ${state === "out" ? "loader-out" : ""}`} role="status" aria-label="ARUVI is weaving your storefront">
      <div className="paisley relative flex flex-col items-center px-10 py-8">
        <div className="loader-arch arch relative grid h-64 w-48 place-items-center overflow-hidden border border-[#c9a227]/70 bg-gradient-to-b from-[#8f1016] via-[#641220] to-[#2e0810]">
          <span className="display gold-text text-8xl font-black">A</span>
          <span className="shimmer-band absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-[#f3d27a]/35 to-transparent" aria-hidden="true" />
        </div>
        <p className="display mt-6 text-3xl font-black tracking-[.3em] text-[#f3d27a]">ARUVI</p>
        <p className="mono mt-2 text-[#f7efe0]/70">Silk for the woven divine</p>
        <button type="button" onClick={() => setState("gone")} className="mt-6 min-h-11 rounded-full border border-[#c9a227]/70 px-6 font-bold text-[#f7efe0]">Skip</button>
      </div>
    </div>
  );
}

/* ---------------- hero colour world ---------------- */
function Hero() {
  const { products, admin, fmt, addToBag, logEvent, mediaUrl, mediaAlt } = useStore();
  const heroes = useMemo(() => products.filter(p => p.hero), [products]);
  const [idx, setIdx] = useState(0);
  const drag = useRef<number | null>(null);
  const p = heroes[Math.min(idx, heroes.length - 1)] ?? products[0];
  const go = (d: number) => {
    const next = (idx + d + heroes.length) % heroes.length;
    setIdx(next); logEvent("colour-switch", heroes[next].slug);
  };
  const pick = (i: number) => { setIdx(i); logEvent("colour-switch", heroes[i].slug); };
  if (!p) return null;
  const ink = p.dark ? "#f7efe0" : "#641220";
  return (
    <section id="home" aria-label={`ARUVI hero — ${p.name}`} className="flood paisley relative overflow-hidden"
      style={{ background: `radial-gradient(1100px 620px at 50% 18%, ${p.soft} 0%, ${p.colour} 52%, ${p.dark ? "#2e0810" : "#e9dcc0"} 125%)`, color: ink }}>
      <div className="relative mx-auto flex min-h-[calc(100svh-120px)] max-w-[1500px] flex-col px-4 pb-8 pt-6 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <p className="mono" style={{ color: p.deep }}>{admin.content.heroKicker}</p>
          <p className="mono hidden sm:block" style={{ color: p.deep }}>{p.num} / {String(heroes.length).padStart(2, "0")} colour worlds</p>
        </div>

        <div className="relative flex-1 touch-pan-y select-none" tabIndex={0} role="region"
          aria-label="Hero colour worlds. Use left and right arrow keys, swipe, or the swatches to change silk."
          onKeyDown={e => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
          onPointerDown={e => { if (!(e.target as HTMLElement).closest("button,a")) drag.current = e.clientX; }}
          onPointerUp={e => { if (drag.current === null) return; const dx = e.clientX - drag.current; drag.current = null; if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1); }}>
          <h1 className="display pointer-events-none relative z-10 pt-4 text-center font-black leading-[.88]">
            <span className="gold-text block whitespace-nowrap text-[11.5vw] drop-shadow-[0_2px_18px_rgba(46,8,16,.45)] sm:text-[13vw] lg:text-[8.5rem]">Silk for the</span>
          </h1>
          <div key={p.slug} className="hero-in relative z-[5] mx-auto -mt-[4vw] w-[min(400px,74vw)] lg:-mt-14">
            <div className="arch temple-frame overflow-hidden shadow-2xl shadow-black/40">
              <SafeImg src={mediaUrl(p.slug, "model", p.model)} fallback={p.hanger} colour={p.colour} eager
                alt={mediaAlt(p.slug, "model", `Model draped in ${p.name}, ${p.tagline.toLowerCase()}`)}
                className="aspect-[3/4] w-full object-cover object-top" />
            </div>
            <span className="mono absolute -right-3 top-10 rotate-90 rounded-full bg-[#2e0810]/80 px-3 py-1.5 text-[#f3d27a] backdrop-blur sm:-right-8">{p.category}</span>
          </div>
          <p className="display pointer-events-none relative z-10 -mt-[7vw] text-center font-black italic leading-[.88] lg:-mt-24" aria-hidden="true">
            <span className="gold-text block whitespace-nowrap text-[11.5vw] drop-shadow-[0_2px_18px_rgba(46,8,16,.45)] sm:text-[13vw] lg:text-[8.5rem]">woven divine.</span>
          </p>
          <div className="absolute inset-y-0 left-0 z-20 hidden items-center md:flex">
            <button type="button" aria-label="Previous colour world" onClick={() => go(-1)} className="grid h-12 w-12 place-items-center rounded-full border border-[#f3d27a]/70 bg-[#2e0810]/45 text-xl text-[#f7efe0] backdrop-blur hover:bg-[#2e0810]/70">←</button>
          </div>
          <div className="absolute inset-y-0 right-0 z-20 hidden items-center md:flex">
            <button type="button" aria-label="Next colour world" onClick={() => go(1)} className="grid h-12 w-12 place-items-center rounded-full border border-[#f3d27a]/70 bg-[#2e0810]/45 text-xl text-[#f7efe0] backdrop-blur hover:bg-[#2e0810]/70">→</button>
          </div>
        </div>

        <div className="relative z-20 mt-6 grid items-end gap-6 lg:grid-cols-[1fr_auto]">
          <div className="max-w-md">
            <p className="text-lg leading-relaxed" style={{ color: ink }}>{admin.content.heroLine}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="#look" className="inline-flex min-h-12 items-center rounded-full bg-[#c1272d] px-7 font-bold text-white shadow-lg hover:bg-[#8f1016]">Try the look</a>
              <a href="#rack" className="inline-flex min-h-12 items-center rounded-full border px-7 font-bold backdrop-blur" style={{ borderColor: p.deep, color: ink }}>Browse the rack</a>
            </div>
          </div>
          <div className="rounded-[26px] border border-white/25 bg-[#2e0810]/55 p-5 text-[#f7efe0] shadow-2xl backdrop-blur-md lg:w-[430px]">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a colour world">
              {heroes.map((h, i) => (
                <button key={h.slug} type="button" onClick={() => pick(i)} aria-pressed={i === idx} aria-label={`${h.name} colour world`}
                  title={h.name}
                  className={`h-11 w-11 rounded-full border-2 transition ${i === idx ? "scale-110 border-[#f3d27a]" : "border-white/40 hover:border-white"}`}
                  style={{ background: `linear-gradient(135deg, ${h.soft}, ${h.colour} 65%)` }} />
              ))}
            </div>
            <div key={p.slug} className="fade-in mt-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="display text-2xl font-bold leading-tight">{p.name}</h2>
                  <p className="mt-1 text-sm text-[#f7efe0]/80">{p.tagline}</p>
                </div>
                <WishButton slug={p.slug} name={p.name} />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <p className="text-2xl font-black text-[#f3d27a]">{fmt(p.sizes[2].price)}</p>
                <button type="button" onClick={() => addToBag(p.slug, "38")} className="min-h-12 flex-1 rounded-full bg-[#f3d27a] px-6 font-black text-[#2e0810] hover:bg-[#ffe9a8]">Add to bag · blouse 38</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="temple-trim relative" aria-hidden="true" />
    </section>
  );
}

/* ---------------- moods ---------------- */
function Moods() {
  const { products, admin, mediaUrl } = useStore();
  const [active, setActive] = useState(0);
  return (
    <section id="moods" className="paisley paisley-dark relative scroll-mt-28 bg-[#fbf6ea] px-4 py-20 sm:px-8" aria-label="Six moods">
      <div className="relative mx-auto max-w-[1500px]">
        <Heading kicker="The moods" title={admin.content.shelfTitle} note="Hover, focus or tap a temple arch to feel the mood — click to see its silks on the rail." />
        <div className="mt-12 grid grid-cols-2 gap-2.5 lg:flex lg:h-[580px] lg:gap-3">
          {MOODS.map((m, i) => {
            const p = products.find(x => x.slug === m.slug);
            const on = active === i;
            return (
              <button key={m.name} type="button" onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
                onClick={() => dispatchFilter("mood", m.name)}
                aria-label={`${m.name} mood — ${m.note} Shop ${m.name} sarees.`}
                className="group relative h-80 overflow-hidden text-left transition-all duration-700 ease-out lg:h-auto lg:min-w-0"
                style={{ flexGrow: on ? 2.5 : 1, flexBasis: 0, borderRadius: "999px 999px 18px 18px" }}>
                {p && <SafeImg src={mediaUrl(p.slug, "model", p.model)} fallback={p.hanger} colour={p.colour} alt={`${m.name} mood — model in ${p.name}`} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
                <span className="absolute inset-0 bg-gradient-to-t from-[#2e0810]/90 via-[#2e0810]/15 to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-[#f7efe0] sm:p-5">
                  <span className="mono text-[#f3d27a]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display block text-2xl font-black sm:text-3xl">{m.name}</span>
                  <span className={`mt-1 block max-w-[260px] text-sm text-[#f7efe0]/85 transition-all duration-500 ${on ? "opacity-100" : "opacity-0 lg:translate-y-2"}`}>{m.note}</span>
                  <span className={`mt-2 inline-block rounded-full bg-[#c1272d] px-4 py-1.5 text-xs font-bold transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0"}`}>Shop {m.name} →</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------- try the look ---------------- */
function Look() {
  const { fmt, addToBag, addCustom, admin } = useStore();
  const [li, setLi] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const look = LOOKS[li];
  const total = look.pieces.reduce((s, pc) => s + pc.price, 0);
  const addPiece = (id: string, name: string, price: number) => {
    const slug = SAREE_SLUG[id];
    if (slug) addToBag(slug, "38"); else addCustom(id, name, price);
  };
  const addWhole = () => look.pieces.forEach(pc => addPiece(pc.id, pc.name, pc.price));
  const side = (d: number) => LOOKS[(li + d + LOOKS.length) % LOOKS.length];
  return (
    <section id="look" className="flood relative scroll-mt-28 overflow-hidden px-4 py-20 sm:px-8" aria-label="Try the look"
      style={{ background: `radial-gradient(900px 560px at 50% 0%, ${look.colour}33, transparent 65%), #f7efe0` }}>
      <div className="relative mx-auto max-w-[1500px]">
        <Heading kicker="Styled by the house" title={admin.content.ritualTitle} note="The full drape, piece by piece. Hover a piece to find it on the muse — add one, or take the whole look." />
        <div className="mt-8 flex flex-wrap justify-center gap-2" role="group" aria-label="Choose a look">
          {LOOKS.map((l, i) => (
            <button key={l.id} type="button" aria-pressed={i === li} onClick={() => { setLi(i); setActive(null); }}
              className={`min-h-11 rounded-full px-5 font-bold ${i === li ? "bg-[#641220] text-[#f7efe0]" : "border border-[#c9a227] text-[#641220] hover:bg-white/60"}`}>{l.title}</button>
          ))}
        </div>
        <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1fr_auto_1.15fr]">
          <div className="relative order-2 mx-auto flex items-center justify-center lg:order-1">
            {[-1, 1].map(d => (
              <button key={d} type="button" aria-label={`Switch to ${side(d).title}`} onClick={() => { setLi((li + d + LOOKS.length) % LOOKS.length); setActive(null); }}
                className={`arch-sm relative hidden w-32 shrink-0 overflow-hidden opacity-70 blur-[2px] transition hover:opacity-100 hover:blur-0 md:block ${d < 0 ? "-mr-10 rotate-[-4deg]" : "-ml-10 rotate-[4deg]"}`}>
                <SafeImg src={side(d).model} colour={side(d).colour} alt="" className="aspect-[3/4] w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-[#2e0810]/70 px-2 py-1.5 text-center text-[11px] font-bold text-[#f7efe0]">{side(d).title}</span>
              </button>
            ))}
            <div key={look.id} className="hero-in arch temple-frame relative z-10 w-[min(360px,80vw)] overflow-hidden shadow-2xl shadow-[#641220]/30">
              <SafeImg src={look.model} colour={look.colour} alt={`Model wearing the ${look.title}`} className="aspect-[3/4] w-full object-cover object-top" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2e0810]/85 to-transparent px-5 pb-4 pt-12 text-center">
                <span className="display block text-xl font-bold text-[#f7efe0]">{look.title}</span>
                <span className="mono text-[#f3d27a]">Complete look {fmt(total)}</span>
              </span>
            </div>
          </div>
          <div className="order-1 lg:order-2" aria-hidden="true"><div className="temple-trim hidden h-64 w-3.5 lg:block" style={{ backgroundSize: "18px 18px", backgroundRepeat: "repeat-y" }} /></div>
          <div className="order-3">
            <ul className="grid gap-3 sm:grid-cols-2">
              {look.pieces.map(pc => {
                const on = active === pc.id;
                return (
                  <li key={pc.id} onMouseEnter={() => setActive(pc.id)} onMouseLeave={() => setActive(null)}
                    className={`flex items-center gap-3 rounded-3xl border bg-white/75 p-3 transition ${on ? "border-[#c1272d] ring-2 ring-[#c1272d]/60" : "border-[#e4d5b8]"}`}>
                    <button type="button" onFocus={() => setActive(pc.id)} onClick={() => setActive(pc.id)} aria-label={`Highlight ${pc.name} — ${pc.note}`}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <SafeImg src={pc.img} fallback={look.model} colour={look.colour} alt={pc.name} className="arch-sm h-[72px] w-14 shrink-0 object-cover" />
                      <span className="min-w-0">
                        <span className="mono block text-[#8f1016]">{pc.note}</span>
                        <span className="block truncate font-bold leading-snug">{pc.name}</span>
                        <span className="block font-black text-[#641220]">{fmt(pc.price)}</span>
                      </span>
                    </button>
                    <button type="button" aria-label={`Add ${pc.name} to bag`} onClick={() => addPiece(pc.id, pc.name, pc.price)}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#8f1016] text-xl font-bold text-[#f7efe0] hover:bg-[#641220]">+</button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 min-h-6 text-sm font-semibold text-[#641220]" role="status">
              {active ? (() => { const pc = look.pieces.find(x => x.id === active)!; return `${pc.note}: ${pc.name} — ${fmt(pc.price)}. Tap + to add it.`; })() : "Hover or tap a piece to highlight it."}
            </p>
            <button type="button" onClick={addWhole} className="mt-2 min-h-13 w-full rounded-full bg-[#c1272d] py-3.5 text-base font-black text-white shadow-lg hover:bg-[#8f1016]">
              Add the whole look · {fmt(total)}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- the muse arc carousel ---------------- */
function Muse() {
  const { products, fmt, setOverlay } = useStore();
  const [idx, setIdx] = useState(2);
  const drag = useRef<number | null>(null);
  const clamp = (i: number) => Math.max(0, Math.min(products.length - 1, i));
  const centre = products[idx];
  return (
    <section id="muse" className="paisley relative scroll-mt-28 overflow-hidden bg-[#2e0810] px-4 py-20 text-[#f7efe0] sm:px-8" aria-label="The Muse carousel">
      <div className="relative mx-auto max-w-[1500px]">
        <Heading dark kicker="The Muse" title="Silks on the arc." note="Drag, use the arrows, or tap a card. The centre silk is the muse of the moment." />
        <div className="relative mt-6 h-[470px] touch-pan-y select-none sm:h-[540px]" style={{ perspective: "1300px" }} tabIndex={0} role="region"
          aria-label="Muse carousel. Use left and right arrow keys to move between sarees."
          onKeyDown={e => { if (e.key === "ArrowRight") setIdx(i => clamp(i + 1)); if (e.key === "ArrowLeft") setIdx(i => clamp(i - 1)); }}
          onPointerDown={e => { drag.current = e.clientX; }}
          onPointerUp={e => { if (drag.current === null) return; const dx = e.clientX - drag.current; drag.current = null; if (Math.abs(dx) > 44) setIdx(i => clamp(i + (dx < 0 ? 1 : -1))); }}>
          {products.map((p, i) => {
            const off = i - idx;
            if (Math.abs(off) > 4) return null;
            return (
              <button key={p.slug} type="button" onClick={() => (off === 0 ? setOverlay(`quick:${p.slug}`) : setIdx(i))}
                aria-label={off === 0 ? `Open quick view of ${p.name}` : `Bring ${p.name} to the centre`}
                aria-current={off === 0 || undefined}
                className="arch absolute left-1/2 top-2 w-[min(300px,68vw)] overflow-hidden text-left shadow-2xl shadow-black/50 transition-all duration-700 ease-out"
                style={{
                  transform: `translateX(calc(-50% + ${off * 58}%)) rotateY(${off * -30}deg) translateZ(${-Math.abs(off) * 150}px) scale(${off === 0 ? 1 : 0.92})`,
                  zIndex: 20 - Math.abs(off), opacity: 1 - Math.abs(off) * 0.16,
                  outline: off === 0 ? "2px solid #f3d27a" : "none", outlineOffset: 4,
                }}>
                <SafeImg src={p.model} fallback={p.hanger} colour={p.colour} alt={`Model in ${p.name}`} className="aspect-[3/4] w-full object-cover object-top" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2e0810]/90 to-transparent px-5 pb-4 pt-14">
                  <span className="mono block text-[#f3d27a]">{p.category} · {p.mood}</span>
                  <span className="display block text-xl font-bold leading-tight">{p.name}</span>
                </span>
              </button>
            );
          })}
        </div>
        {centre && (
          <div className="relative z-30 -mt-6 flex flex-col items-center gap-3 text-center">
            <p className="display text-3xl font-bold" aria-live="polite">{centre.name} <span className="gold-text font-black">· {fmt(centre.sizes[2].price)}</span></p>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Previous muse" disabled={idx === 0} onClick={() => setIdx(i => clamp(i - 1))} className="grid h-12 w-12 place-items-center rounded-full border border-[#f3d27a]/70 text-xl disabled:opacity-35">←</button>
              <button type="button" onClick={() => setOverlay(`quick:${centre.slug}`)} className="min-h-12 rounded-full bg-[#c1272d] px-7 font-bold text-white hover:bg-[#8f1016]">Quick view</button>
              <Link href={`/product/${centre.slug}/`} className="inline-flex min-h-12 items-center rounded-full border border-[#f3d27a]/70 px-6 font-bold text-[#f7efe0]">Full story</Link>
              <button type="button" aria-label="Next muse" disabled={idx === products.length - 1} onClick={() => setIdx(i => clamp(i + 1))} className="grid h-12 w-12 place-items-center rounded-full border border-[#f3d27a]/70 text-xl disabled:opacity-35">→</button>
            </div>
            <p className="mono text-[#f7efe0]/60">{idx + 1} of {products.length}</p>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- quiz ---------------- */
function Quiz() {
  const { products, fmt, addToBag } = useStore();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [dx, setDx] = useState(0);
  const drag = useRef<number | null>(null);
  const done = step >= QUIZ.length;
  const result = useMemo(() => {
    if (!done) return null;
    const counts = new Map<string, number>();
    answers.forEach(s => counts.set(s, (counts.get(s) ?? 0) + 1));
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return products.find(p => p.slug === best) ?? products[0];
  }, [done, answers, products]);
  const answer = (slug: string) => { setAnswers(a => [...a, slug]); setStep(s => s + 1); setDx(0); };
  const restart = () => { setStep(0); setAnswers([]); setDx(0); };
  const card = QUIZ[Math.min(step, QUIZ.length - 1)];
  const cardProduct = products.find(p => p.slug === card.slugA);
  return (
    <section id="quiz" className="paisley paisley-dark relative scroll-mt-28 bg-[#fbf6ea] px-4 py-20 sm:px-8" aria-label="Find your forever saree quiz">
      <div className="relative mx-auto max-w-[1100px]">
        <Heading kicker="The matchmaker" title="Find your forever saree." note="Four swipes. Like what your heart picks, pass on the rest — the loom does the maths." />
        {!done ? (
          <div className="mx-auto mt-12 max-w-md">
            <div className="flex items-center justify-between text-sm font-bold text-[#641220]">
              <span>Card {step + 1} of {QUIZ.length}</span><span>{Math.round((step / QUIZ.length) * 100)}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e4d5b8]" role="progressbar" aria-valuenow={step} aria-valuemin={0} aria-valuemax={QUIZ.length} aria-label="Quiz progress">
              <div className="h-full bg-gradient-to-r from-[#c9a227] to-[#8f1016] transition-all duration-500" style={{ width: `${(step / QUIZ.length) * 100}%` }} />
            </div>
            <div key={step} tabIndex={0} role="group" aria-label={`${card.q} Press right arrow to like ${card.a}, left arrow to pass toward ${card.b}.`}
              className="arch pop-in relative mt-6 touch-pan-y select-none overflow-hidden shadow-2xl shadow-[#641220]/25"
              style={{ transform: `translateX(${dx}px) rotate(${dx / 22}deg)`, transition: drag.current === null ? "transform .35s" : "none" }}
              onKeyDown={e => { if (e.key === "ArrowRight") answer(card.slugA); if (e.key === "ArrowLeft") answer(card.slugB); }}
              onPointerDown={e => { drag.current = e.clientX; }}
              onPointerMove={e => { if (drag.current !== null) setDx(e.clientX - drag.current); }}
              onPointerUp={() => { const d = dx; drag.current = null; if (d > 70) answer(card.slugA); else if (d < -70) answer(card.slugB); else setDx(0); }}
              onPointerCancel={() => { drag.current = null; setDx(0); }}>
              {cardProduct && <SafeImg src={cardProduct.model} fallback={cardProduct.hanger} colour={cardProduct.colour} alt="" className="aspect-[4/5] w-full object-cover object-top" />}
              <span className="absolute inset-0 bg-gradient-to-t from-[#2e0810]/92 via-transparent to-[#2e0810]/25" aria-hidden="true" />
              {dx > 24 && <span className="absolute left-5 top-6 -rotate-12 rounded-xl border-4 border-[#f3d27a] px-3 py-1 text-xl font-black text-[#f3d27a]">LIKE</span>}
              {dx < -24 && <span className="absolute right-5 top-6 rotate-12 rounded-xl border-4 border-white px-3 py-1 text-xl font-black text-white">PASS</span>}
              <span className="absolute inset-x-0 bottom-0 p-6 text-center text-[#f7efe0]">
                <span className="display block text-4xl font-black">{card.q}</span>
                <span className="mt-2 block text-[#f7efe0]/85">♥ {card.a} &nbsp;·&nbsp; ✕ {card.b}</span>
              </span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => answer(card.slugB)} className="min-h-13 rounded-full border-2 border-[#641220] py-3 font-black text-[#641220] hover:bg-[#f7efe0]">✕ Pass · {card.b}</button>
              <button type="button" onClick={() => answer(card.slugA)} className="min-h-13 rounded-full bg-[#c1272d] py-3 font-black text-white hover:bg-[#8f1016]">♥ Like · {card.a}</button>
            </div>
          </div>
        ) : result && (
          <div className="pop-in mx-auto mt-12 grid max-w-3xl items-center gap-8 rounded-[32px] border border-[#e4d5b8] bg-white/70 p-6 shadow-xl sm:grid-cols-[auto_1fr] sm:p-8">
            <SafeImg src={result.model} fallback={result.hanger} colour={result.colour} alt={`Your match — model in ${result.name}`} className="arch mx-auto aspect-[3/4] w-56 object-cover" />
            <div className="text-center sm:text-left">
              <p className="mono text-[#8f1016]">The loom has spoken</p>
              <h3 className="display mt-2 text-4xl font-black leading-tight">{result.name}</h3>
              <p className="mt-2 text-[#5c4038]">{result.tagline}. {result.description}</p>
              <p className="mt-4 text-3xl font-black text-[#641220]">{fmt(result.sizes[2].price)}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
                <button type="button" onClick={() => addToBag(result.slug, "38")} className="min-h-12 rounded-full bg-[#c1272d] px-7 font-bold text-white hover:bg-[#8f1016]">Add to bag · 38</button>
                <Link href={`/product/${result.slug}/`} className="inline-flex min-h-12 items-center rounded-full border border-[#c9a227] px-6 font-bold text-[#641220]">Full story</Link>
                <button type="button" onClick={restart} className="min-h-12 rounded-full px-4 font-bold text-[#8f1016] underline underline-offset-4">Restart quiz</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- the rack ---------------- */
function RackCard({ p }: { p: Product }) {
  const { fmt, setOverlay, addToBag, mediaUrl, mediaAlt } = useStore();
  return (
    <article className="group relative flex flex-col">
      <div className="relative mx-auto h-9 w-px bg-[#8a6d3b]" aria-hidden="true">
        <span className="absolute -left-[5px] -top-1 h-3 w-3 rounded-full border-2 border-[#8a6d3b]" />
        <span className="absolute -left-[52px] top-7 h-px w-[104px] rotate-[7deg] bg-[#8a6d3b]/70" />
        <span className="absolute -left-[52px] top-7 h-px w-[104px] -rotate-[7deg] bg-[#8a6d3b]/70" />
      </div>
      <div className="card-img relative overflow-hidden rounded-[22px] border border-[#e4d5b8] bg-white shadow-sm transition group-hover:shadow-xl group-hover:shadow-[#641220]/15">
        <Link href={`/product/${p.slug}/`} aria-label={`View ${p.name}`} className="block">
          <SafeImg src={mediaUrl(p.slug, "hanger", p.hanger)} fallback={p.model} colour={p.colour}
            alt={mediaAlt(p.slug, "hanger", `${p.name} hanging on the rail`)} className="aspect-[3/4] w-full object-cover" />
        </Link>
        <span className="mono absolute left-3 top-3 rounded-full bg-[#2e0810]/75 px-3 py-1.5 text-[#f3d27a] backdrop-blur">{p.category}</span>
        <WishButton slug={p.slug} name={p.name} className="absolute right-3 top-3" />
        <button type="button" onClick={() => setOverlay(`quick:${p.slug}`)}
          className="absolute inset-x-3 bottom-3 min-h-11 rounded-full bg-[#fbf6ea]/92 font-bold text-[#641220] opacity-0 shadow backdrop-blur transition group-hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100">
          Quick view
        </button>
      </div>
      <div className="flex flex-1 flex-col px-1 pt-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="display text-xl font-bold leading-tight"><Link href={`/product/${p.slug}/`} className="hover:text-[#8f1016]">{p.name}</Link></h3>
          <span className="mono mt-1 shrink-0 text-[#8a6d3b]">{p.num}</span>
        </div>
        <p className="mt-1 text-sm text-[#5c4038]">{p.category} · {p.mood} · blouse 34–42</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-lg font-black text-[#641220]">{fmt(p.sizes[2].price)}</p>
          <Stars rating={p.rating} />
        </div>
        <button type="button" onClick={() => addToBag(p.slug, "38")} className="mt-3 min-h-11 rounded-full border-2 border-[#641220] font-bold text-[#641220] transition hover:bg-[#641220] hover:text-[#f7efe0]">
          Add to bag · 38
        </button>
      </div>
    </article>
  );
}

function Rack() {
  const { products, admin } = useStore();
  const [family, setFamily] = useState("All colours");
  const [weave, setWeave] = useState("All weaves");
  const [occasion, setOccasion] = useState("All occasions");
  const [sort, setSort] = useState("featured");
  const [q, setQ] = useState("");
  useEffect(() => {
    const onMood = (e: Event) => { setOccasion((e as CustomEvent<string>).detail); try { sessionStorage.removeItem("aruvi-pending-mood"); } catch { /* ignore */ } };
    const onWeave = (e: Event) => { setWeave((e as CustomEvent<string>).detail); try { sessionStorage.removeItem("aruvi-pending-weave"); } catch { /* ignore */ } };
    window.addEventListener("aruvi-mood", onMood);
    window.addEventListener("aruvi-weave", onWeave);
    try {
      const m = sessionStorage.getItem("aruvi-pending-mood"); if (m) { setOccasion(m); sessionStorage.removeItem("aruvi-pending-mood"); }
      const w = sessionStorage.getItem("aruvi-pending-weave"); if (w) { setWeave(w); sessionStorage.removeItem("aruvi-pending-weave"); }
    } catch { /* ignore */ }
    return () => { window.removeEventListener("aruvi-mood", onMood); window.removeEventListener("aruvi-weave", onWeave); };
  }, []);
  const families = ["All colours", ...new Set(Object.values(FAMILY))];
  const weaves = ["All weaves", ...new Set(products.map(p => p.category))];
  const occasions = ["All occasions", ...MOODS.map(m => m.name)];
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = products.filter(p =>
      (family === "All colours" || FAMILY[p.slug] === family) &&
      (weave === "All weaves" || p.category === weave) &&
      (occasion === "All occasions" || p.mood === occasion) &&
      (!needle || [p.name, p.category, p.mood, p.tagline].join(" ").toLowerCase().includes(needle)));
    const by = [...filtered];
    if (sort === "price-asc") by.sort((a, b) => a.sizes[2].price - b.sizes[2].price);
    if (sort === "price-desc") by.sort((a, b) => b.sizes[2].price - a.sizes[2].price);
    if (sort === "name") by.sort((a, b) => a.name.localeCompare(b.name));
    return by;
  }, [products, family, weave, occasion, sort, q]);
  const clear = () => { setFamily("All colours"); setWeave("All weaves"); setOccasion("All occasions"); setQ(""); setSort("featured"); };
  const selectCls = "min-h-12 w-full rounded-full border border-[#e4d5b8] bg-white px-4 font-semibold text-[#641220]";
  const chip = (label: string, value: string, current: string, set: (v: string) => void) => (
    <button key={value} type="button" aria-pressed={current === value} onClick={() => set(value)}
      className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold ${current === value ? "bg-[#641220] text-[#f7efe0]" : "border border-[#e4d5b8] bg-white text-[#641220] hover:border-[#c9a227]"}`}>{label}</button>
  );
  return (
    <section id="rack" className="relative scroll-mt-28 bg-[#f7efe0] px-4 py-20 sm:px-8" aria-label="All sarees on the rack">
      <div className="mx-auto max-w-[1500px]">
        <Heading kicker="All sarees · The rack" title="Every silk, on the rail." note={admin.content.shelfNote} />
        <div className="mt-10 rounded-[28px] border border-[#e4d5b8] bg-[#fbf6ea] p-4 shadow-sm sm:p-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <label htmlFor="rack-search" className="mono text-[#8a6d3b]">Search the rail</label>
              <input id="rack-search" value={q} onChange={e => setQ(e.target.value)} placeholder="Magenta, bridal, Banarasi…"
                className="mt-1.5 min-h-12 w-full rounded-full border border-[#e4d5b8] bg-white px-5" />
            </div>
            <div>
              <label htmlFor="rack-weave" className="mono text-[#8a6d3b]">Weave</label>
              <select id="rack-weave" value={weave} onChange={e => setWeave(e.target.value)} className={`mt-1.5 ${selectCls}`}>
                {weaves.map(w => <option key={w}>{w}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rack-occasion" className="mono text-[#8a6d3b]">Occasion</label>
              <select id="rack-occasion" value={occasion} onChange={e => setOccasion(e.target.value)} className={`mt-1.5 ${selectCls}`}>
                {occasions.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rack-sort" className="mono text-[#8a6d3b]">Sort</label>
              <select id="rack-sort" value={sort} onChange={e => setSort(e.target.value)} className={`mt-1.5 ${selectCls}`}>
                <option value="featured">Featured</option>
                <option value="price-asc">Price · low to high</option>
                <option value="price-desc">Price · high to low</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Colour family">
            {families.map(f => chip(f, f, family, setFamily))}
            <span className="ml-auto text-sm font-bold text-[#641220]" role="status">{list.length} of {products.length} silks</span>
          </div>
        </div>

        <div className="relative mt-14" aria-hidden="true">
          <div className="h-2.5 rounded-full bg-gradient-to-b from-[#a8842f] via-[#6d5416] to-[#a8842f] shadow" />
          <span className="absolute -top-2 left-0 h-6 w-6 rounded-full border-4 border-[#8a6d3b] bg-[#f7efe0]" />
          <span className="absolute -top-2 right-0 h-6 w-6 rounded-full border-4 border-[#8a6d3b] bg-[#f7efe0]" />
        </div>
        {list.length === 0 ? (
          <div className="py-16 text-center">
            <p className="display text-4xl font-black text-[#641220]">That corner of the rail is empty.</p>
            <p className="mt-2 text-[#5c4038]">No silk matches those filters together. Loosen one thread and try again.</p>
            <button type="button" onClick={clear} className="mt-6 min-h-12 rounded-full bg-[#8f1016] px-7 font-bold text-[#f7efe0]">Clear all filters</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-5 gap-y-10 pt-2 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map(p => <RackCard key={p.slug} p={p} />)}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- reels ---------------- */
function Reels() {
  const { products, setOverlay } = useStore();
  const [open, setOpen] = useState<number | null>(null);
  const reel = open !== null ? REELS[open] : null;
  const reelProduct = reel ? products.find(p => p.slug === reel.slug) : null;
  return (
    <section id="reels" className="relative scroll-mt-28 overflow-hidden bg-[#2e0810] py-20 text-[#f7efe0]" aria-label="ARUVI reels">
      <div className="mx-auto max-w-[1500px] px-4 sm:px-8">
        <Heading dark kicker="Reels" title="Silk, in motion." note="Short studies of drape and light from the temple floor. Scroll the strip, tap to play." />
      </div>
      <div className="film-strip mt-12 h-3 opacity-70" aria-hidden="true" />
      <div className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 py-6 sm:px-8" role="list" aria-label="Reel cards">
        {REELS.map((r, i) => {
          const p = products.find(x => x.slug === r.slug);
          return (
            <article key={r.title} role="listitem" className="w-[240px] shrink-0 snap-start sm:w-[270px]">
              <button type="button" onClick={() => setOpen(i)} aria-label={`Play reel ${r.title} — ${r.caption}`}
                className="group relative block w-full overflow-hidden rounded-[24px] border border-[#c9a227]/40 text-left shadow-2xl shadow-black/40">
                {p && <SafeImg src={p.model} fallback={p.hanger} colour={p.colour} alt={`${r.title} — ${r.caption}`} className="aspect-[9/16] w-full object-cover object-top transition-transform duration-700 group-hover:scale-105" />}
                <span className="absolute inset-0 bg-gradient-to-t from-[#2e0810]/92 via-transparent to-[#2e0810]/20" aria-hidden="true" />
                <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#c1272d]/92 text-2xl text-white shadow-xl transition group-hover:scale-110" aria-hidden="true">▶</span>
                <span className="absolute inset-x-0 bottom-0 p-5">
                  <span className="display block text-2xl font-bold leading-tight">{r.title}</span>
                  <span className="mt-1 block text-sm text-[#f7efe0]/85">{r.caption}</span>
                </span>
                <span className="mono absolute left-4 top-4 rounded-full bg-[#2e0810]/70 px-3 py-1.5 text-[#f3d27a] backdrop-blur">Reel {String(i + 1).padStart(2, "0")}</span>
              </button>
            </article>
          );
        })}
      </div>
      <div className="film-strip h-3 opacity-70" aria-hidden="true" />
      {reel && reelProduct && (
        <Modal title={`Reel — ${reel.title}`} onClose={() => setOpen(null)} dark>
          <div className="relative overflow-hidden rounded-t-[26px] sm:rounded-[26px]">
            <div className="relative overflow-hidden">
              <SafeImg src={reelProduct.model} fallback={reelProduct.hanger} colour={reelProduct.colour} alt={`${reel.title} silk in motion`} className="silk-pan aspect-[9/14] w-full object-cover" eager />
              <span className="shimmer-band pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-[#f3d27a]/30 to-transparent" aria-hidden="true" />
              <span className="absolute inset-0 bg-gradient-to-t from-[#2e0810]/95 via-transparent to-[#2e0810]/30" aria-hidden="true" />
              <button type="button" data-autofocus aria-label="Close reel" onClick={() => setOpen(null)} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-[#2e0810]/70 text-xl text-[#f7efe0] backdrop-blur">✕</button>
              <span className="mono absolute left-5 top-5 rounded-full bg-[#2e0810]/70 px-3 py-1.5 text-[#f3d27a] backdrop-blur">Motion study — not a video</span>
              <div className="absolute inset-x-0 bottom-0 p-6">
                <h3 className="display text-4xl font-black">{reel.title}</h3>
                <p className="mt-1 text-[#f7efe0]/85">{reel.caption}. An animated silk-shimmer study over the still — no video file.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={() => { setOpen(null); setOverlay(`quick:${reelProduct.slug}`); }} className="min-h-12 rounded-full bg-[#c1272d] px-6 font-bold text-white">Shop this silk</button>
                  <button type="button" onClick={() => setOpen(((open ?? 0) + 1) % REELS.length)} className="min-h-12 rounded-full border border-[#f3d27a]/70 px-6 font-bold text-[#f7efe0]">Next reel →</button>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

/* ---------------- bridal ---------------- */
function Bridal() {
  const { products, fmt, addToBag, setOverlay, logEvent, showToast } = useStore();
  const sindoor = products.find(p => p.slug === "sindoor");
  const bridal = products.filter(p => p.mood === "Bridal" || p.slug === "temple");
  const [form, setForm] = useState({ name: "", email: "", phone: "", date: "", time: "", notes: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [refCode, setRefCode] = useState<string | null>(null);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const book = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Please add your name.";
    if (!emailOk(form.email)) e.email = "Please add a valid email.";
    if (form.phone.replace(/\D/g, "").length < 8) e.phone = "Please add a phone number we can reach.";
    if (!form.date) e.date = "Pick a date for your appointment.";
    else if (form.date <= new Date().toISOString().slice(0, 10)) e.date = "Appointments start tomorrow — pick a future date.";
    if (!form.time) e.time = "Choose a time slot.";
    setErrs(e);
    if (Object.keys(e).length) return;
    const code = `BRD-${Math.floor(100000 + Math.random() * 900000)}`;
    logEvent("booking", `${code} · ${form.date} ${form.time} · ${form.name.trim()}`);
    setRefCode(code);
    showToast(`Bridal appointment requested — ${code} (demo).`);
  };
  const inputCls = "mt-1.5 min-h-12 w-full rounded-2xl border border-[#c9a227]/40 bg-white/5 px-4 text-[#f7efe0] placeholder:text-[#f7efe0]/35 [color-scheme:dark]";
  const err = (k: string) => errs[k] ? <p role="alert" className="mt-1.5 text-sm font-semibold text-[#ffb4ab]">{errs[k]}</p> : null;
  return (
    <section id="bridal" className="paisley relative scroll-mt-28 overflow-hidden bg-[#3a0a12] px-4 py-20 text-[#f7efe0] sm:px-8" aria-label="Bridal at ARUVI">
      <div className="relative mx-auto max-w-[1500px]">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="arch temple-frame overflow-hidden shadow-2xl shadow-black/50">
              {sindoor && <SafeImg src={sindoor.model} fallback={sindoor.hanger} colour={sindoor.colour} alt="Bride draped in Galli Sindoor bridal red silk with gold zari" className="aspect-[3/4] w-full object-cover object-top" />}
            </div>
            <span className="mono absolute -left-2 top-12 -rotate-6 rounded-full bg-[#c1272d] px-4 py-2 text-white shadow-lg sm:left-4">Bridal atelier</span>
          </div>
          <div>
            <p className="mono text-[#f3d27a]">Bridal</p>
            <h2 className="display gold-text mt-3 text-5xl font-black leading-[1.0] sm:text-7xl">Red for the vows,<br />gold for forever.</h2>
            <p className="mt-5 max-w-xl text-lg text-[#f7efe0]/85">Bridal silks are woven to order on the temple looms — sindoor red, rani pink and maroon zari, each with its blouse piece and a blessing folded in. Book a private draping appointment and try them on the arch.</p>
            <ul className="mt-8 space-y-3">
              {bridal.map(p => (
                <li key={p.slug} className="flex items-center gap-4 rounded-3xl border border-[#c9a227]/35 bg-white/5 p-3 backdrop-blur">
                  <SafeImg src={p.hanger} fallback={p.model} colour={p.colour} alt={p.name} className="arch-sm h-20 w-[60px] shrink-0 object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="display block truncate text-xl font-bold">{p.name}</span>
                    <span className="block text-sm text-[#f7efe0]/75">{p.tagline}</span>
                    <span className="font-black text-[#f3d27a]">{fmt(p.sizes[2].price)}</span>
                  </span>
                  <span className="flex shrink-0 flex-col gap-2">
                    <button type="button" onClick={() => addToBag(p.slug, "38")} className="min-h-11 rounded-full bg-[#c1272d] px-5 text-sm font-bold text-white hover:bg-[#8f1016]">Add to bag</button>
                    <button type="button" onClick={() => setOverlay(`quick:${p.slug}`)} className="min-h-11 rounded-full border border-[#f3d27a]/60 px-5 text-sm font-bold text-[#f7efe0]">Quick view</button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-16 max-w-3xl rounded-[32px] border border-[#c9a227]/40 bg-[#2e0810]/80 p-6 shadow-2xl backdrop-blur sm:p-9">
          {refCode ? (
            <div className="py-4 text-center">
              <div className="temple-trim temple-trim-thin mx-auto w-40" aria-hidden="true" />
              <h3 className="display mt-6 text-4xl font-black">The arch is reserved.</h3>
              <p className="mx-auto mt-3 max-w-md text-[#f7efe0]/85">
                {form.name.split(" ")[0]}, your bridal appointment is requested for <strong>{form.date}</strong> at <strong>{form.time}</strong>.
                Reference <strong className="text-[#f3d27a]">{refCode}</strong>. Demo booking — no email is sent; the request is logged in the demo admin.
              </p>
              <button type="button" onClick={() => { setRefCode(null); setForm({ name: "", email: "", phone: "", date: "", time: "", notes: "" }); }}
                className="mt-6 min-h-12 rounded-full border border-[#f3d27a]/70 px-7 font-bold text-[#f7efe0]">Book another appointment</button>
            </div>
          ) : (
            <>
              <h3 className="display text-center text-3xl font-black sm:text-4xl">Book a bridal appointment</h3>
              <p className="mt-2 text-center text-[#f7efe0]/75">One bride, one arch, every bridal silk on the rail. Demo form — nothing is sent.</p>
              <form className="mt-7 grid gap-4 sm:grid-cols-2" noValidate onSubmit={e => { e.preventDefault(); book(); }}>
                <div><label htmlFor="br-name" className="mono text-[#f3d27a]">Full name</label>
                  <input id="br-name" autoComplete="name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ananya Iyer" className={inputCls} />{err("name")}</div>
                <div><label htmlFor="br-email" className="mono text-[#f3d27a]">Email</label>
                  <input id="br-email" type="email" autoComplete="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" className={inputCls} />{err("email")}</div>
                <div><label htmlFor="br-phone" className="mono text-[#f3d27a]">Phone</label>
                  <input id="br-phone" type="tel" autoComplete="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 98XXX XXXXX" className={inputCls} />{err("phone")}</div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label htmlFor="br-date" className="mono text-[#f3d27a]">Date</label>
                    <input id="br-date" type="date" min={tomorrow} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className={inputCls} />{err("date")}</div>
                  <div><label htmlFor="br-time" className="mono text-[#f3d27a]">Time slot</label>
                    <select id="br-time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} className={inputCls}>
                      <option value="">Choose…</option>
                      {["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM"].map(t => <option key={t} className="text-black">{t}</option>)}
                    </select>{err("time")}</div>
                </div>
                <div className="sm:col-span-2"><label htmlFor="br-notes" className="mono text-[#f3d27a]">Notes (optional)</label>
                  <textarea id="br-notes" rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Wedding date, colours you love, who is coming with you…"
                    className="mt-1.5 w-full rounded-2xl border border-[#c9a227]/40 bg-white/5 px-4 py-3 text-[#f7efe0] placeholder:text-[#f7efe0]/35" /></div>
                <button type="submit" className="min-h-13 rounded-full bg-[#c1272d] py-3.5 font-black text-white hover:bg-[#8f1016] sm:col-span-2">Request appointment (demo)</button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------- the loom ---------------- */
function Loom() {
  const { fmt, admin } = useStore();
  const [wi, setWi] = useState(0);
  const w = WEAVES[wi];
  return (
    <section id="loom" className="paisley paisley-dark relative scroll-mt-28 bg-[#fbf6ea] px-4 py-20 sm:px-8" aria-label="The loom — three silks">
      <div className="relative mx-auto max-w-[1300px]">
        <Heading kicker="The loom" title={admin.content.ingredientsTitle} note="Kanjivaram stands, Banarasi shimmers, Muga glows from the fibre itself. Pick a weave and feel the difference." />
        <div className="mt-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Choose a weave">
          {WEAVES.map((x, i) => (
            <button key={x.name} type="button" role="tab" aria-selected={i === wi} onClick={() => setWi(i)}
              className={`min-h-12 rounded-full px-7 text-base font-black ${i === wi ? "bg-[#641220] text-[#f3d27a]" : "border border-[#c9a227] text-[#641220] hover:bg-white/70"}`}>{x.name}</button>
          ))}
        </div>
        <div key={w.name} className="fade-in mt-10 grid items-center gap-10 lg:grid-cols-2">
          <div className="arch temple-frame relative mx-auto w-full max-w-[480px] overflow-hidden shadow-2xl shadow-[#641220]/25">
            <SafeImg src={w.img} fallback="/img/temple-hanger.jpg" colour="#641220" alt={`${w.name} weave detail — zari and silk texture`} className="aspect-[4/5] w-full object-cover object-top" />
            <span className="mono absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2e0810]/80 px-4 py-2 text-[#f3d27a] backdrop-blur">{w.name} · from {fmt(w.price)}</span>
          </div>
          <div>
            <h3 className="display text-5xl font-black text-[#641220]">{w.name}</h3>
            <p className="mt-3 max-w-lg text-lg text-[#5c4038]">{w.note}</p>
            <dl className="mt-8 grid grid-cols-2 gap-3">
              {[["Zari", w.zari], ["Weight", w.weight], ["On the loom", w.hours], ["From", fmt(w.price)]].map(([k, v]) => (
                <div key={k} className="rounded-3xl border border-[#e4d5b8] bg-white/70 p-5">
                  <dt className="mono text-[#8f1016]">{k}</dt>
                  <dd className="display mt-1.5 text-2xl font-bold text-[#641220]">{v}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={() => dispatchFilter("weave", w.name)}
              className="mt-7 min-h-13 rounded-full bg-[#c1272d] px-8 py-3 font-black text-white hover:bg-[#8f1016]">Shop {w.name} on the rail →</button>
          </div>
        </div>
        <dl className="mt-16 grid grid-cols-2 gap-3 text-center lg:grid-cols-4">
          {[["120+", "hours on one bridal warp"], ["3", "generations at the temple looms"], ["12", "silks, never mass-made"], ["100%", "real zari, gold-tested"]].map(([n, label]) => (
            <div key={label} className="rounded-3xl bg-[#641220] px-4 py-7 text-[#f7efe0]">
              <dd className="display gold-text text-5xl font-black">{n}</dd>
              <dt className="mt-2 text-sm text-[#f7efe0]/80">{label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Marquee() {
  const words = ["Handwoven in Kanchipuram", "Real zari", "Temple borders", "Small batches", "Silk for the woven divine", "ARUVI10 · 10% off"];
  const row = [...words, ...words];
  return (
    <div className="overflow-hidden bg-[#8f1016] py-3.5 text-[#f7efe0]" aria-hidden="true">
      <div className="marquee flex w-max gap-10 pr-10">
        {[0, 1].map(half => (
          <div key={half} className="flex gap-10">
            {row.map((w, i) => <span key={i} className="display whitespace-nowrap text-lg font-bold italic">{w} <span className="ml-8 text-[#f3d27a]">❦</span></span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const { logEvent } = useStore();
  useEffect(() => { logEvent("view", "home"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main id="main">
      <Loader />
      <Hero />
      <Marquee />
      <Moods />
      <Look />
      <Muse />
      <Quiz />
      <Rack />
      <Reels />
      <Bridal />
      <Loom />
    </main>
  );
}
