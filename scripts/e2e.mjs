// End-to-end walkthrough in real Chrome against `vite preview`.
// Groq is mocked at the network edge (/api/groq) so the run is deterministic and needs no key.
// Usage: npm run build && npx vite preview --port 4173 & BASE=http://localhost:4173 node scripts/e2e.mjs
import { chromium } from "playwright-core";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { PHASE1, SIM, completion } from "../tests/fixtures.ts";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

// ── 0. Unmocked: the real proxy with no key must say so, and the bundle must not carry a key ──
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(BASE, { waitUntil: "networkidle" });
  const banner = await p.getByRole("status").filter({ hasText: "AI is not connected" }).count();
  check("no-key deployment shows a server-side setup banner", banner === 1);
  const js = await p.evaluate(async () => {
    const srcs = [...document.querySelectorAll("script[src]")].map((s) => s.src);
    const texts = await Promise.all(srcs.map((u) => fetch(u).then((r) => r.text())));
    return texts.join("\n");
  });
  check("client bundle contains no Groq key or SDK client", !/gsk_[A-Za-z0-9]{10}/.test(js) && !/dangerouslyAllowBrowser/.test(js) && !/VITE_GROQ_API_KEY/.test(js));
  await ctx.close();
}

// ── Mocked Groq for the rest ──
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route("**/api/groq", async (route) => {
  const req = route.request();
  if (req.method() === "GET") return route.fulfill({ json: { configured: true, models: [] } });
  const body = req.postDataJSON();
  const text = JSON.stringify(body.messages);
  let content;
  if (text.includes("Analyze this input")) content = JSON.stringify(PHASE1);
  else if (text.includes("Simulate the complete metabolic response")) content = JSON.stringify(SIM);
  else if (text.includes("health coach")) content = "Walk for ten minutes after this meal; it blunts the peak.";
  else content = "{}";
  await new Promise((r) => setTimeout(r, 150));
  return route.fulfill({ json: completion(content) });
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

await page.goto(BASE, { waitUntil: "networkidle" });
check("banner hidden when the server reports a key", (await page.getByText("AI is not connected").count()) === 0);
check("resting bloodstream renders (WebGL)", (await page.locator('canvas[aria-label="Resting bloodstream before a meal"]').count()) === 1);
await page.screenshot({ path: `${OUT}/v-dashboard-idle.png` });

// Example chip fills the input
await page.getByRole("button", { name: "Masala dosa with coconut chutney" }).click();
check("example meal chip fills the input", (await page.getByLabel("Describe a meal").inputValue()) === "Masala dosa with coconut chutney");

// Simulate
await page.getByRole("button", { name: /Simulate/ }).click();
await page.getByRole("button", { name: /Watch the next 3 hours/ }).waitFor({ timeout: 20_000 });
check("simulation completes and offers the story", true);
const peakLabel = await page.locator("canvas[aria-label^='Predicted peak']").getAttribute("aria-label");
check("vessel band switches to predicted peak", /171 mg\/dL at 60/.test(peakLabel ?? ""), peakLabel);
await page.screenshot({ path: `${OUT}/v-dashboard-result.png` });

// Story: prediction gate
await page.getByRole("button", { name: /Watch the next 3 hours/ }).click();
const dialog = page.getByRole("dialog");
await dialog.waitFor();
check("story timeline is locked until a prediction", (await dialog.locator("[data-step]").count()) === 0);
await page.screenshot({ path: `${OUT}/v-story-gate.png` });
await dialog.getByRole("button", { name: /Under 140/ }).click();
await dialog.locator('[data-step="0"]').waitFor();
check("choosing a range unlocks seven beats", (await dialog.locator("[data-step]").count()) === 7);

// Scroll the story: rail and readouts follow
const scroller = dialog.locator("div.overflow-y-auto").first();
await dialog.locator('[data-step="2"]').scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
const current = await dialog.locator('nav[aria-label="Timeline"] [aria-current="step"]').innerText();
check("rail tracks the beat in view", /60 min/.test(current), current);
const verdict = await dialog.locator('[data-step="2"]').innerText();
check("peak beat judges the prediction", /Higher than you expected/.test(verdict));
await page.screenshot({ path: `${OUT}/v-story-peak.png` });
await dialog.locator('[data-step="5"]').scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
const dip = await dialog.locator('[data-step="5"]').innerText();
check("dip beat shows brain-fog risk", /The dip/.test(dip) && /Brain-fog risk 42%/.test(dip));
await page.screenshot({ path: `${OUT}/v-story-dip.png` });

// Finish: log from the story
await dialog.getByRole("button", { name: "Log this meal" }).scrollIntoViewIfNeeded();
await page.screenshot({ path: `${OUT}/v-story-end.png` });
await dialog.getByRole("button", { name: "Log this meal" }).click();
await dialog.waitFor({ state: "detached" });
check("logging from the story closes it and opens the log", (await page.getByRole("button", { name: "Log", exact: true }).first().getAttribute("aria-current")) === "page");
// The stub answers the report prompt with "{}": the Log view must survive incomplete model JSON.
await page.waitForTimeout(1500);
check("log view survives an incomplete AI report", (await page.getByText("VitoSynth failed to start").count()) === 0 && (await page.getByText("Not enough data yet").count()) >= 1);

// Escape closes story
await page.getByRole("button", { name: "Simulator" }).first().click();
await page.getByLabel("Describe a meal").fill("Masala dosa with coconut chutney");
await page.getByRole("button", { name: /Simulate/ }).click();
await page.getByRole("button", { name: /Watch the next 3 hours/ }).click();
await page.getByRole("dialog").waitFor();
await page.keyboard.press("Escape");
await page.getByRole("dialog").waitFor({ state: "detached" });
check("Escape closes the story", true);

// Coach via proxy
await page.getByRole("button", { name: /VitoSynth Coach/ }).click();
await page.getByLabel("Ask the coach").fill("How do I blunt the spike?");
await page.getByRole("button", { name: "Send" }).click();
await page.getByText("Walk for ten minutes after this meal").waitFor({ timeout: 10_000 });
check("coach answers through the proxy", true);

// Accessibility
const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
const serious = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
check("axe: no serious or critical violations on dashboard", serious.length === 0, serious.map((v) => `${v.id}(${v.nodes.length})`).join(", "));

// Mobile
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await m.route("**/api/groq", (r) => r.request().method() === "GET" ? r.fulfill({ json: { configured: true } }) : r.fallback());
const mp = await m.newPage();
await mp.goto(BASE, { waitUntil: "networkidle" });
check("mobile: tab bar navigation exists", await mp.locator('nav[aria-label="Main"]').last().isVisible());
await mp.locator('nav[aria-label="Main"]').last().getByRole("button", { name: "Chef" }).click();
check("mobile: tab bar switches views", (await mp.locator('nav[aria-label="Main"]').last().getByRole("button", { name: "Chef" }).getAttribute("aria-current")) === "page");
check("mobile: no horizontal overflow", !(await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
await mp.locator('nav[aria-label="Main"]').last().getByRole("button", { name: "Simulator" }).click();
await mp.screenshot({ path: `${OUT}/v-mobile.png` });

check("no uncaught page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
