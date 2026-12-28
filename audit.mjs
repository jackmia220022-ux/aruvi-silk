import { chromium } from "playwright-core";
import { createServer } from "http";
import { readFile, mkdir } from "fs/promises";
import { extname, join } from "path";

const root = new URL("./out", import.meta.url).pathname;
const shots = "/home/hatch/workspace/your_files/aruvi-shots";
await mkdir(shots, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain", ".json": "application/json", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.startsWith("/aruvi-silk")) p = p.slice("/aruvi-silk".length) || "/";
  if (p.endsWith("/")) p += "index.html";
  try { const data = await readFile(join(root, p)); res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(data); }
  catch { try { const data = await readFile(join(root, "404.html")); res.writeHead(404, { "content-type": "text/html" }); res.end(data); } catch { res.writeHead(404); res.end(); } }
});
await new Promise(r => server.listen(4174, r));
const base = "http://localhost:4174/aruvi-silk";
const browser = await chromium.launch({ executablePath: "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome", args: ["--no-sandbox"] });
let pass = 0, fail = 0; const fails = [];
const check = (name, ok, extra = "") => { if (ok) pass++; else { fail++; fails.push(name + " " + extra); } console.log(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`); };
const page = await browser.newPage();
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });

// loader + hero
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(base + "/", { waitUntil: "networkidle" });
check("loader shows", await page.getByRole("button", { name: "Skip" }).isVisible().catch(() => false));
await page.waitForTimeout(1500);
check("loader auto-dismissed <=1.2s+", !(await page.getByRole("button", { name: "Skip" }).isVisible().catch(() => false)));
check("hero headline", (await page.locator("h1").first().innerText()).includes("Silk for the"));
check("hero magenta default", (await page.locator("body").innerText()).includes("Magenta Shot Silk"));
await page.screenshot({ path: `${shots}/desktop-hero.png` });
// colour world switch
await page.getByRole("button", { name: "Mayil Pattu colour world" }).click();
await page.waitForTimeout(500);
check("colour world -> mayil", (await page.locator("#home").innerText()).includes("Mayil Pattu"));
await page.getByRole("button", { name: "Magenta Shot Silk colour world" }).click();
await page.waitForTimeout(400);
// currency
await page.getByRole("button", { name: "Prices in US dollars" }).click();
await page.waitForTimeout(300);
check("USD price $357.60", (await page.locator("#home").innerText()).includes("$357.60"));
await page.getByRole("button", { name: "Prices in Indian rupees" }).click();
// add to bag -> drawer + free shipping
await page.getByRole("button", { name: /Add to bag · blouse 38/ }).click();
await page.waitForTimeout(500);
let body = await page.locator("body").innerText();
check("bag drawer free shipping", body.includes("Free shipping unlocked"));
check("bag subtotal 29,800", body.includes("₹29,800"));
// promo maths 29800 -> 26820
await page.getByLabel("Promo code").fill("ARUVI10");
await page.getByRole("button", { name: "Apply" }).click();
await page.waitForTimeout(300);
body = await page.locator("body").innerText();
check("promo maths 26,820", body.includes("₹26,820"), "");
await page.screenshot({ path: `${shots}/bag-drawer.png` });
// wrong promo
await page.getByRole("button", { name: "Remove", exact: true }).last().click();
await page.getByLabel("Promo code").fill("NOPE");
await page.getByRole("button", { name: "Apply" }).click();
await page.waitForTimeout(300);
check("wrong promo error", (await page.locator("body").innerText()).includes("doesn't exist"));
await page.getByLabel("Promo code").fill("ARUVI10");
await page.getByRole("button", { name: "Apply" }).click();
await page.waitForTimeout(300);
// checkout validation + order
await page.getByRole("button", { name: /Checkout/ }).click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: /Pay .*demo/ }).click();
await page.waitForTimeout(300);
check("checkout validation", (await page.locator("body").innerText()).includes("Please add your name"));
await page.locator("#co-name").fill("Test User");
await page.locator("#co-email").fill("test@example.com");
await page.locator("#co-address").fill("14 Temple Street");
await page.locator("#co-city").fill("Chennai");
await page.locator("#co-card").fill("4242 4242 4242 4242");
await page.screenshot({ path: `${shots}/checkout.png` });
await page.getByRole("button", { name: /Pay .*demo/ }).click();
await page.waitForTimeout(600);
body = await page.locator("body").innerText();
check("order placed AR-######", /AR-\d{6}/.test(body));
await page.getByRole("button", { name: "Keep browsing" }).click();
await page.waitForTimeout(300);

// moods filter rack
await page.evaluate(() => document.getElementById("moods")?.scrollIntoView());
await page.waitForTimeout(600);
await page.screenshot({ path: `${shots}/moods.png` });
await page.getByRole("button", { name: /^Bridal mood/ }).click();
await page.waitForTimeout(900);
check("mood filter bridal 2 of 12", (await page.locator("#rack").innerText()).includes("2 of 12 silks"));
await page.locator("#rack-occasion").selectOption("All occasions");
await page.waitForTimeout(300);
check("rack reset 12 of 12", (await page.locator("#rack").innerText()).includes("12 of 12 silks"));
await page.evaluate(() => document.getElementById("rack")?.scrollIntoView());
await page.waitForTimeout(700);
await page.screenshot({ path: `${shots}/rack.png` });

// quick view: agni sold-out 42 + back toggle
const agniCard = page.locator("article", { hasText: "Agni Tissue Silk" }).first();
await agniCard.getByRole("button", { name: "Quick view" }).click();
await page.waitForTimeout(500);
body = await page.locator("body").innerText();
check("quick view silk N of 12", /Silk saree · \d+ of 12/i.test(body));
await page.getByRole("button", { name: "back", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: /Blouse size 42, sold out/ }).click();
await page.waitForTimeout(300);
check("sold out notify", (await page.locator("body").innerText()).includes("Notify me when back"));
await page.getByRole("button", { name: "See availability" }).click();
await page.waitForTimeout(400);
check("availability table SKU", (await page.locator("body").innerText()).includes("AR-AGNI-42"));
await page.screenshot({ path: `${shots}/quick-view.png` });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

// look + muse + quiz screenshots
await page.evaluate(() => document.getElementById("look")?.scrollIntoView());
await page.waitForTimeout(700);
await page.screenshot({ path: `${shots}/try-the-look.png` });
check("look total", (await page.locator("#look").innerText()).includes("Add the whole look"));
await page.evaluate(() => document.getElementById("muse")?.scrollIntoView());
await page.waitForTimeout(700);
await page.screenshot({ path: `${shots}/muse.png` });
await page.evaluate(() => document.getElementById("quiz")?.scrollIntoView());
await page.waitForTimeout(600);
for (let i = 0; i < 4; i++) { await page.getByRole("button", { name: /Like ·/ }).click(); await page.waitForTimeout(350); }
body = await page.locator("#quiz").innerText();
check("quiz result", /the loom has spoken/i.test(body));
await page.screenshot({ path: `${shots}/quiz-result.png` });
await page.getByRole("button", { name: "Restart quiz" }).click();

// reels modal
await page.evaluate(() => document.getElementById("reels")?.scrollIntoView());
await page.waitForTimeout(700);
await page.screenshot({ path: `${shots}/reels.png` });
await page.getByRole("button", { name: /Play reel Galli Sindoor/ }).click();
await page.waitForTimeout(500);
check("reel motion study label", (await page.locator("body").innerText()).toLowerCase().includes("motion study — not a video"));
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

// bridal booking
await page.evaluate(() => document.getElementById("bridal")?.scrollIntoView());
await page.waitForTimeout(700);
await page.screenshot({ path: `${shots}/bridal.png` });
await page.getByRole("button", { name: /Request appointment/ }).click();
await page.waitForTimeout(300);
check("booking validation", (await page.locator("#bridal").innerText()).includes("Please add your name"));
const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
await page.locator("#br-name").fill("Ananya Iyer");
await page.locator("#br-email").fill("ananya@example.com");
await page.locator("#br-phone").fill("+91 98765 43210");
await page.locator("#br-date").fill(future);
await page.locator("#br-time").selectOption("10:00 AM");
await page.getByRole("button", { name: /Request appointment/ }).click();
await page.waitForTimeout(500);
check("booking reference BRD-", /BRD-\d{6}/.test(await page.locator("#bridal").innerText()));

// loom switch
await page.evaluate(() => document.getElementById("loom")?.scrollIntoView());
await page.waitForTimeout(600);
await page.getByRole("tab", { name: "Banarasi" }).click();
await page.waitForTimeout(400);
check("loom banarasi zari", (await page.locator("#loom").innerText()).includes("Silver-gilt brocade"));
await page.screenshot({ path: `${shots}/loom.png` });

// search
await page.evaluate(() => window.scrollTo(0, 0));
await page.getByRole("button", { name: /Search sarees/ }).click();
await page.waitForTimeout(400);
await page.locator("#site-search").fill("bridal");
await page.waitForTimeout(400);
check("search bridal finds sindoor", (await page.locator("body").innerText()).includes("Galli Sindoor Bridal"));
await page.locator("#site-search").fill("zzzz");
await page.waitForTimeout(300);
check("search no-results", (await page.locator("body").innerText()).includes("No silk by that name"));
await page.keyboard.press("Escape");

// product page
await page.goto(base + "/product/magenta/", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
body = await page.locator("body").innerText();
check("product magenta price", body.includes("₹29,800"));
check("product breadcrumb", body.includes("The Rack"));
await page.getByRole("tab", { name: "Weave detail" }).click();
await page.waitForTimeout(300);
check("gallery counter 3/4", (await page.locator("body").innerText()).includes("3/4"));
await page.getByRole("button", { name: /Zoom .* photo/ }).click();
await page.waitForTimeout(400);
check("lightbox open", await page.getByRole("dialog", { name: /photo zoom/ }).isVisible());
await page.keyboard.press("Escape");
await page.screenshot({ path: `${shots}/product-desktop.png` });
// sold out on product page (agni 42)
await page.goto(base + "/product/agni/", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Blouse size 42, sold out/ }).click();
await page.waitForTimeout(300);
check("product sold out notify", (await page.locator("body").innerText()).includes("Notify me when back"));

// responsive overflow
for (const path of ["/", "/product/magenta/", "/product/sindoor/"]) {
  for (const w of [360, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`overflow ${path} @${w}`, overflow <= 0, `(${overflow}px)`);
  }
}
// mobile shots + menu
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.screenshot({ path: `${shots}/mobile-hero.png` });
await page.getByRole("button", { name: "Open menu" }).click();
await page.waitForTimeout(400);
check("mobile menu links", (await page.locator("body").innerText()).includes("Try the Look"));
await page.screenshot({ path: `${shots}/mobile-menu.png` });
await page.goto(base + "/product/rani/", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.screenshot({ path: `${shots}/product-mobile.png` });

check("no page errors", errors.filter(e => e.startsWith("pageerror")).length === 0, errors.slice(0, 3).join(" | "));
console.log(`\n${pass} pass, ${fail} fail`);
if (fails.length) console.log("FAILURES:\n" + fails.join("\n"));
if (errors.length) console.log("CONSOLE/PAGE ERRORS:\n" + [...new Set(errors)].slice(0, 10).join("\n"));
await browser.close();
server.close();
process.exit(fail ? 1 : 0);
