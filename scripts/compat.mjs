// Device-matrix compatibility pass for VitoSynth (Groq mocked at /api/groq).
// Usage: BASE=http://localhost:4173 node scripts/compat.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { PHASE1, SIM, completion } from "../tests/fixtures.ts";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? "e2e-shots/compat";
mkdirSync(OUT, { recursive: true });

const DEVICES = [
  { name: "Galaxy S8 (360×740)", w: 360, h: 740, dpr: 3, mobile: true },
  { name: "iPhone SE (375×667)", w: 375, h: 667, dpr: 2, mobile: true },
  { name: "iPhone 15 Pro (393×852)", w: 393, h: 852, dpr: 3, mobile: true },
  { name: "Pixel 8 (412×915)", w: 412, h: 915, dpr: 2.6, mobile: true },
  { name: "iPad Mini portrait (768×1024)", w: 768, h: 1024, dpr: 2, mobile: true },
  { name: "iPad landscape (1024×768)", w: 1024, h: 768, dpr: 2, mobile: true },
  { name: "Laptop (1280×800)", w: 1280, h: 800, dpr: 1, mobile: false },
  { name: "Desktop (1440×900)", w: 1440, h: 900, dpr: 1, mobile: false },
  { name: "Full HD (1920×1080)", w: 1920, h: 1080, dpr: 1, mobile: false },
  { name: "QHD (2560×1440)", w: 2560, h: 1440, dpr: 1, mobile: false },
];
const VIEWS = ["Fasting", "Log", "Plan", "Chef", "Profile", "Simulator"];
const rows = [];

async function mock(ctx) {
  await ctx.route("**/api/groq", async (route) => {
    const req = route.request();
    if (req.method() === "GET") return route.fulfill({ json: { configured: true, models: [] } });
    const text = JSON.stringify(req.postDataJSON().messages);
    const content = text.includes("Analyze this input") ? JSON.stringify(PHASE1)
      : text.includes("Simulate the complete metabolic response") ? JSON.stringify(SIM)
      : text.includes("health coach") ? "Walk for ten minutes after eating." : "{}";
    return route.fulfill({ json: completion(content) });
  });
}

const smallTargets = (page) => page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button]")) {
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1 || getComputedStyle(el).visibility === "hidden") continue; // visually hidden (skip link)
    if (r.bottom < 0 || r.top > innerHeight * 6) continue;
    if (r.width < 24 || r.height < 24) out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().slice(0, 22)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  return out;
});
// Measured against the device width, not innerWidth: on mobile a too-wide element silently widens the layout viewport.
const overflow = (page, w) => page.evaluate((w) => document.documentElement.scrollWidth - w, w);

async function run(label, args) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args });
  for (const d of DEVICES) {
    const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, isMobile: d.mobile, hasTouch: d.mobile });
    await mock(ctx);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(BASE, { waitUntil: "networkidle" });
    const issues = [];
    const nav = page.locator('nav[aria-label="Main"]').locator("visible=true").first();
    if (!(await nav.count())) issues.push("no visible main navigation");

    // Every view: reachable from the visible nav, fits the width.
    for (const v of VIEWS) {
      await nav.getByRole("button", { name: v, exact: true }).click();
      await page.waitForTimeout(250);
      const o = await overflow(page, d.w);
      if (o > 1) issues.push(`${v}: overflow ${o}px`);
    }
    const small = await smallTargets(page);
    if (small.length) issues.push(`small targets: ${small.slice(0, 4).join("; ")}${small.length > 4 ? ` (+${small.length - 4})` : ""}`);

    // Simulate → story.
    await page.getByLabel("Describe a meal").fill("Masala dosa with coconut chutney");
    await page.getByRole("button", { name: /^Simulate/ }).click();
    const watch = page.getByRole("button", { name: /Watch the next 3 hours/ });
    await watch.waitFor({ timeout: 15_000 });
    if ((await overflow(page, d.w)) > 1) issues.push("dashboard with result overflows");
    if (label === "webgl") await page.screenshot({ path: `${OUT}/${d.name.replace(/[^\w]+/g, "-").replace(/-+$/, "")}-dashboard.png` });
    await watch.click();
    const dlg = page.getByRole("dialog");
    await dlg.getByRole("button", { name: /140 to 180/ }).click();
    await dlg.locator('[data-step="2"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    const card = await dlg.locator('[data-step="2"] article').boundingBox();
    if (!card || card.x < 0 || card.x + card.width > d.w + 1) issues.push("story card off-screen");
    const monitor = await dlg.locator("div.fixed.z-20.flex").boundingBox();
    if (monitor && (monitor.x < 0 || monitor.x + monitor.width > d.w + 1)) issues.push("monitor readouts off-screen");
    if (d.w >= 768 && !(await dlg.locator('nav[aria-label="Timeline"]').isVisible())) issues.push("story rail hidden on wide screen");
    if (label === "webgl") await page.screenshot({ path: `${OUT}/${d.name.replace(/[^\w]+/g, "-").replace(/-+$/, "")}-story.png` });
    await page.keyboard.press("Escape");
    await dlg.waitFor({ state: "detached" });

    // Coach widget fits and answers.
    await page.getByRole("button", { name: /VitoSynth Coach/ }).click();
    const coach = await page.getByLabel("Ask the coach").boundingBox();
    if (!coach || coach.x + coach.width > d.w + 1) issues.push("coach input off-screen");
    await page.getByLabel("Ask the coach").fill("Tips?");
    await page.getByRole("button", { name: "Send" }).click();
    await page.getByText("Walk for ten minutes after eating.").waitFor({ timeout: 8000 }).catch(() => issues.push("coach did not answer"));

    if (errors.length) issues.push(`errors: ${errors.slice(0, 2).join(" | ")}`);
    rows.push({ ok: issues.length === 0 });
    console.log(`${issues.length ? "FAIL" : "PASS"}  [${label}] ${d.name}${issues.length ? "  — " + issues.join(" · ") : ""}`);
    await ctx.close();
  }
  await browser.close();
}

await run("webgl", ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
await run("no-webgl", ["--disable-webgl", "--disable-webgl2", "--disable-3d-apis"]);
const failed = rows.filter((r) => !r.ok);
console.log(`\n${rows.length - failed.length}/${rows.length} device runs passed`);
process.exit(failed.length ? 1 : 0);
