// Settled screenshots for the README (waits for chart animations). BASE=http://localhost:4173 node scripts/shots-readme.mjs
import { chromium } from "playwright-core";
import { PHASE1, SIM, completion } from "../tests/fixtures.ts";
const BASE = process.env.BASE ?? "http://localhost:4173";
const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [w, h, mobile, name] of [[1440, 900, false, "01-dashboard"], [390, 844, true, "07-mobile-dashboard"]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
  await c.route("**/api/groq", (r) => r.request().method() === "GET" ? r.fulfill({ json: { configured: true } }) : r.fulfill({ json: completion(JSON.stringify(r.request().postData().includes("Analyze this input") ? PHASE1 : SIM)) }));
  const p = await c.newPage();
  await p.goto(BASE, { waitUntil: "networkidle" });
  await p.getByLabel("Describe a meal").fill("Masala dosa with coconut chutney");
  await p.getByRole("button", { name: /^Simulate/ }).click();
  await p.getByRole("button", { name: /Watch the next 3 hours/ }).waitFor();
  await p.waitForTimeout(3000);
  if (mobile) await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: `docs/screenshots/${name}.png` });
  await c.close();
}
await b.close();
