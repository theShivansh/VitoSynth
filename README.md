<div align="center">

# VitoSynth

### Delightful. Beautiful. Production-ready.

**See what a meal does to your body before you eat it.** Describe or photograph a meal. VitoSynth predicts your glucose, insulin, energy and organ load for the next three hours, personalised to your health profile. Then you scroll through those three hours inside your own bloodstream.

[![Live demo](https://img.shields.io/badge/Live_demo-vito--synth.vercel.app-F2D98A?style=for-the-badge&labelColor=12070C)](https://vito-synth.vercel.app)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FtheShivansh%2FVitoSynth&env=GROQ_API_KEY&envDescription=Groq%20API%20key%2C%20kept%20server-side&envLink=https%3A%2F%2Fconsole.groq.com%2Fkeys)

[![Stars](https://img.shields.io/github/stars/theShivansh/VitoSynth?style=flat&color=FF4D5E)](https://github.com/theShivansh/VitoSynth/stargazers)
[![Forks](https://img.shields.io/github/forks/theShivansh/VitoSynth?style=flat&color=8FA2FF)](https://github.com/theShivansh/VitoSynth/network/members)
[![License: MIT](https://img.shields.io/github/license/theShivansh/VitoSynth?color=F2D98A)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/theShivansh/VitoSynth?color=5FD39A)](https://github.com/theShivansh/VitoSynth/commits/main)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![Groq](https://img.shields.io/badge/Groq-free--tier_models-f55036)](https://console.groq.com/docs/models)

![VitoSynth dashboard after simulating masala dosa: predicted glucose peak of 171 mg/dL at 60 minutes, glucose curve, organ load and nutrition label](docs/screenshots/01-dashboard.png)

</div>

## Contents

- [Why this MVP slaps](#why-this-mvp-slaps)
- [Screens](#screens)
- [UI/UX style guide, 2026 edition](#uiux-style-guide-2026-edition)
- [Features](#features)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [Medical disclaimer](#medical-disclaimer)
- [License](#license)

## Why this MVP slaps

Calorie apps tell you what you ate. VitoSynth tells you what the food will do over the next three hours, and makes you think about it first.

- **One sentence in, three hours out.** Type "masala dosa with coconut chutney" and get a glucose curve, insulin response, energy, five organ loads, gut, focus and body-clock estimates.
- **Predict before you see.** The Meal Story stays locked until you guess your peak, so the answer actually teaches you something.
- **Your key never reaches the browser.** Every model call goes through a server function that holds the key, allows only known models and rate-limits visitors.
- **Model output is never trusted blindly.** Every response is normalised before it is drawn, so a missing field shows a sensible default instead of breaking the app.

<table>
  <tr>
    <td width="50%"><img src="docs/gifs/01-simulate-a-meal.gif" alt="Typing a meal, pressing Simulate, a loading state, then the vessel band switches to the predicted peak"></td>
    <td width="50%"><img src="docs/gifs/02-predict-first.gif" alt="Opening the Meal Story, choosing a peak range, then scrolling minute by minute through the bloodstream"></td>
  </tr>
  <tr>
    <td align="center"><b>Type a meal. Watch your blood react.</b><br>Two model calls, one clear loading state, and the vessel switches to your predicted peak.</td>
    <td align="center"><b>Guess the peak, then scroll the clock.</b><br>Scroll position is time. The bloodstream thickens as glucose climbs.</td>
  </tr>
  <tr>
    <td><img src="docs/gifs/03-the-dip-and-log.gif" alt="Scrolling past the dip to the final screen, then logging the meal and landing on the food log"></td>
    <td><img src="docs/gifs/04-coach.gif" alt="Opening the coach, asking how to blunt the spike and getting an answer"></td>
  </tr>
  <tr>
    <td align="center"><b>From the crash to the fix in two beats.</b><br>The dip flags brain-fog risk, the last screen says what to do, and one tap logs the meal.</td>
    <td align="center"><b>Ask the coach about the meal on screen.</b><br>Short, specific answers through the same server proxy.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/gifs/06-results-tour.gif" alt="Scrolling the results: glucose, insulin and energy charts, organ load, microbiome, focus and circadian panels"></td>
    <td align="center"><img src="docs/gifs/05-mobile.gif" width="300" alt="On a phone: tap an example meal, simulate, open the story and pick a range"></td>
  </tr>
  <tr>
    <td align="center"><b>Every system in one scroll.</b><br>Charts, organ load, gut, focus windows and body-clock timing.</td>
    <td align="center"><b>Thumb-first on phones.</b><br>Bottom tab bar, meal input first, the whole story in one hand.</td>
  </tr>
</table>

<sub>Recorded from the production build in Chrome. Groq replies come from the test fixtures so every recording is reproducible; the live site calls the real models.</sub>

## Screens

### Meal Story, desktop

<table>
  <tr>
    <td><img src="docs/screenshots/02-story-gate.png" alt="Meal Story prediction gate asking how high glucose will go"></td>
    <td><img src="docs/screenshots/03-story-peak.png" alt="Peak beat at 60 minutes comparing the prediction with the simulated peak"></td>
  </tr>
  <tr><td align="center">Desktop · Predict the peak</td><td align="center">Desktop · The peak, with your verdict</td></tr>
  <tr>
    <td><img src="docs/screenshots/04-story-dip.png" alt="The dip beat at 150 minutes with brain-fog risk"></td>
    <td><img src="docs/screenshots/05-story-end.png" alt="Final screen with interventions and organ load"></td>
  </tr>
  <tr><td align="center">Desktop · The dip</td><td align="center">Desktop · What to do about it</td></tr>
</table>

### Mobile

<p align="center">
  <img src="docs/screenshots/07-mobile-dashboard.png" width="260" alt="Dashboard on a phone with the bottom tab bar">
  &nbsp;&nbsp;
  <img src="docs/screenshots/08-mobile-story.png" width="260" alt="Meal Story on an iPhone">
</p>
<p align="center"><sub>Mobile · Dashboard &nbsp;·&nbsp; Mobile · Meal Story</sub></p>

### Design system

![Plasma design tokens: signal colours, warm neutrals, type scale with monitor-style readouts, spacing, shape and motion](docs/design/design-tokens.png)

![Components in every state, captured from the running app: navigation default, hover and keyboard focus; mobile tab bar; meal input empty, focused, processing and result; Simulate button states; prediction gate; timeline rail; peak beat; readouts; setup banner; coach](docs/design/component-states.png)

### User flow

```mermaid
flowchart LR
    A["Describe or photograph<br/>a meal"] --> B["Simulate"]
    B --> C["Dashboard<br/><sub>curve, organs, gut, focus</sub>"]
    C --> D{"Guess your peak"}
    D --> E["Scroll 0 to 180 min<br/><sub>bloodstream, readouts, rail</sub>"]
    E --> F["What to do about it"]
    F --> G["Log the meal"]
    C --> H["Ask the coach"]
    C --> I["What-If Lab<br/><sub>swap the meal or the conditions</sub>"]
```

## UI/UX style guide, 2026 edition

The design language is called Plasma. The ground is venous oxblood, the primary accent is the straw colour of blood plasma, insulin is cobalt and spikes are arterial red. Numbers borrow from bedside patient monitors, because that is what the readouts are: a monitor for a meal.

<details>
<summary><b>Colour palette</b></summary>

| Token | Hex | Tailwind / CSS | Use |
|---|---|---|---|
| Vein | `#12070C` | `bg-background` · `--vein` | Page ground |
| Vessel | `#2A0F1A` | `bg-vein` | Deep panels, bands |
| Surface | `rgba(255,236,220,.035)` | `bg-surface` | Panel fill |
| Plasma | `#F2D98A` | `text-primary` · `bg-primary` · `--plasma` | Primary action, glucose, focus ring |
| Plasma dark | `#D9BB63` | `bg-primaryDark` | Primary hover and pressed |
| Insulin | `#8FA2FF` | `text-secondary` · `--insulin` | Insulin channel |
| Artery | `#FF4D5E` | `text-accent` · `--artery` | Spikes, warnings, setup banner |
| Steady | `#5FD39A` | `--steady` | Energy channel, good outcomes |
| Muted | `#A8999F` | `text-muted` | Secondary text |
| Zinc 50–950 | `#FBF7F5` → `#140A0F` | `text-zinc-*` · `bg-zinc-*` | Neutrals, re-tinted toward oxblood |

```js
// tailwind.config.js
colors: {
  background: "#12070C", primary: "#F2D98A", primaryDark: "#D9BB63",
  secondary: "#8FA2FF", accent: "#FF4D5E", muted: "#A8999F", vein: "#2A0F1A",
}
```

</details>

<details>
<summary><b>Typography</b></summary>

| Role | Face | Size | Weight | Notes |
|---|---|---|---|---|
| Readout | Big Shoulders Variable | 48–96 px | 800 | Tabular, monitor-style numerals |
| Display | Big Shoulders Variable | 36–56 px | 800 | Story headlines |
| Title | Instrument Sans Variable | 20–24 px | 600 | Beat and panel titles |
| Body | Instrument Sans Variable | 14–16 px | 400 | 1.6 line height |
| Label | Instrument Sans Variable | 11–12 px | 500 | Channel names, units |

Both faces are self-hosted through Fontsource. Every number uses tabular figures so readouts do not jitter as they change.

</details>

<details>
<summary><b>Spacing, grid and breakpoints</b></summary>

- **Spacing:** Tailwind's 4 px scale. Panels use `p-6` to `p-8`, grids `gap-6`.
- **Shape:** panels 24 px radius with a 1 px plasma hairline at 9% opacity; buttons, chips and nav are full pills.
- **Breakpoints, mobile first:** base shows a fixed bottom tab bar and puts the meal input first; `md` 768 px swaps in the top navigation and shows the Meal Story rail; `lg` 1024 px moves the dashboard to multiple columns.

</details>

<details>
<summary><b>Component library</b></summary>

| Component | Class or file | States |
|---|---|---|
| Panel | `.glass-panel` (+ `.glass-panel-hover`) | rest, hover lifts 3 px and brightens the hairline |
| Pill button | `.glass-button` | rest, hover plasma tint, active `scale(0.97)` |
| Primary button | `bg-primary hover:bg-primaryDark` | rest, hover, focus ring, processing (locked) |
| Input | `.glass-input` | rest, focus border turns plasma with a 2 px glow |
| Readout | `.readout` | Big Shoulders 800, tabular |
| Bloodstream | `components/Bloodstream.tsx` | WebGL2 particles; CSS fallback; frozen under reduced motion |
| Meal Story | `components/MealStory.tsx` | gate, beats, rail, monitor, end screen |
| Organ visualiser | `components/OrganVisualizer.tsx` | five organs scaled by load |
| Nutrition label | `components/NutritionLabel.tsx` | FDA-style label, 15 fields |
| Setup banner | `App.tsx` | shown when the server has no key |

```tsx
<section className="glass-panel glass-panel-hover rounded-3xl p-6">
  <label htmlFor="meal" className="sr-only">Describe a meal</label>
  <textarea id="meal" className="glass-input w-full rounded-2xl p-4" />
  <button className="rounded-full bg-primary px-6 py-2 font-bold text-black hover:bg-primaryDark">Simulate</button>
</section>
```

</details>

<details>
<summary><b>Motion</b></summary>

| Moment | Implementation | Timing |
|---|---|---|
| Panel hover | CSS transform | 400 ms `cubic-bezier(.23,1,.32,1)` |
| Button press | CSS `scale(0.97)` | 150 ms ease |
| Panel entry | CSS keyframes `vs-in` (fade, rise 8–32 px) | per-utility |
| Organ load | Framer Motion `scale` and opacity pulses | eased loops, staggered 100 ms |
| Bloodstream | WebGL2 shader; particle density follows glucose, a heartbeat pulse at about 70 bpm | continuous |
| Story scroll | Scroll position maps to minutes 0–180 | follows the reader |

With `prefers-reduced-motion`, particles hold still, the heartbeat pulse stops and scrolling jumps instead of gliding.

</details>

<details>
<summary><b>Accessibility</b></summary>

- Tested with axe-core against WCAG 2.1 A and AA rules: 0 serious or critical issues.
- 2 px plasma focus ring with a 3 px offset on every control.
- Every input has a label; the Meal Story is a labelled dialog that closes with Escape.
- Readouts pair colour with a name and a unit, so the three channels never depend on colour alone.
- Checked on ten viewports from 360 px to 2560 px with WebGL on and off: no sideways scroll, readable text.

</details>

<details>
<summary><b>Themes</b></summary>

VitoSynth is dark by design: oxblood reads as the inside of a vessel and keeps the glucose and insulin channels bright. There is no light theme yet; it is on the [roadmap](#roadmap).

</details>

## Features

- [x] ⭐ Three-hour metabolic simulation: glucose, insulin and energy every 30 minutes
- [x] ⭐ Meal Story: predict-the-peak gate, scroll-driven timeline, WebGL bloodstream
- [x] ⭐ Food recognition from a typed description or a photo of a meal or label (15 nutrition fields)
- [x] ⭐ Server-side Groq proxy: key, model allowlist, size cap and rate limit
- [x] ⭐ Every model response normalised before it is drawn
- [x] Organ load for brain, heart, liver, gut and pancreas
- [x] Microbiome, focus and brain-fog windows, circadian timing
- [x] What-If Lab: compare alternatives and replay under different conditions
- [x] Health profile: conditions, chronotype, genetic markers, microbiome type
- [x] Coach chat about the meal on screen
- [x] Food log with search, date filters and an AI summary
- [x] Fasting tracker, three-day meal planner, Smart Chef
- [x] Points, levels, streaks and badges
- [x] Mobile tab bar with the meal input first

## How it works

```mermaid
flowchart LR
    U["Meal<br/><sub>text or photo</sub>"] --> A1["Phase 1: identify<br/><sub>name + 15 nutrition fields</sub>"]
    A1 --> A2["Phase 2: simulate<br/><sub>0–180 min, personalised<br/>to your profile</sub>"]
    A2 --> N["Normalise<br/><sub>coerce, clamp, fill defaults</sub>"]
    N --> UI["Dashboard, Meal Story,<br/>coach"]
    A1 & A2 -- "POST /api/groq" --> P["Vercel Function<br/><sub>holds the key, model allowlist,<br/>size cap, rate limit</sub>"]
    P --> G["Groq<br/><sub>gpt-oss-120b, gpt-oss-20b,<br/>qwen3.8-27b for photos</sub>"]
```

1. **Phase 1** identifies the food and its nutrition from text, or from a photo through a vision model.
2. **Phase 2** sends that nutrition with your profile (conditions, chronotype, genetics, microbiome, time of day) and gets back the timeline, organ load, microbiome, cognitive and circadian estimates, and interventions.
3. **The browser never holds the key.** Every call goes to `/api/groq`, which attaches `GROQ_API_KEY`, allows only the app's models, forwards only known fields, caps requests at 4 MB and rate-limits each visitor.
4. **Output is normalised** in `lib/sanitize.ts`: numeric strings are coerced, physiology is clamped to plausible ranges, wrapped arrays are unwrapped and missing sections get safe defaults. A response with no glucose curve is rejected with a clear message.

### Tech stack

| Layer | Choice |
|---|---|
| App | React 19, TypeScript 5.8, Vite 6 |
| AI | Groq free tier through a server proxy: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` |
| Styling | Tailwind CSS 3, self-hosted Big Shoulders and Instrument Sans |
| Graphics and motion | Hand-written WebGL2 bloodstream with CSS fallback; Framer Motion; Recharts |
| Backend | One Vercel Function (`api/groq.ts`), also served locally by a Vite plugin |
| Database | None. Logs, plans and profile live in the browser |
| Testing | Vitest, Playwright (Chrome), axe-core |
| Deployment | Vercel |

<details>
<summary><b>Models</b></summary>

| Use | Model |
|---|---|
| Text analysis and simulation | `openai/gpt-oss-120b` |
| Rate-limit fallback and coach | `openai/gpt-oss-20b` (separate free-tier quota) |
| Photo recognition | `qwen/qwen3.8-27b` (Groq preview model) |

</details>

## Quick start

```bash
git clone https://github.com/theShivansh/VitoSynth.git && cd VitoSynth && npm install && cp .env.example .env.local && npm run dev
```

Add your key to `.env.local`, then open http://localhost:3000. Requires Node.js 20 or newer.

### API keys and config

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | Yes | Free at [console.groq.com/keys](https://console.groq.com/keys). Read only by the server function. Never prefix it with `VITE_`: Vite bundles `VITE_` variables into the browser. |
| `VITO_ALLOWED_MODELS` | No | Comma-separated model allowlist for the proxy |

Without a key the app still loads and shows a banner that says exactly where to add one.

## Testing

```bash
npm test                                              # unit tests
npm run build && npx vite preview --port 4173 &       # production build, proxy included
BASE=http://localhost:4173 npm run e2e                # Chrome walkthrough + axe
BASE=http://localhost:4173 node scripts/compat.mjs    # device matrix
```

| Suite | Result | Covers |
|---|---|---|
| Unit | 22 passing | Proxy refusals, field filtering, serverless import extensions, story beats, prediction verdicts, and normalisers fed empty, partial and out-of-range model output |
| End-to-end | 21 checks | Simulation, Meal Story gate and beats, logging from the story, the Log view surviving an incomplete AI report, coach through the proxy, mobile tab bar, no API key in the bundle |
| Accessibility | 0 serious axe issues | WCAG 2.1 AA rules |
| Device matrix | 20 runs | Ten viewports from 360 px to 2560 px, WebGL on and off, every view |

Groq is mocked at the network edge in these scripts, so they run without a key. They expect Chrome at `/usr/bin/google-chrome`; set `CHROME=/path/to/chrome` elsewhere.

## Deployment

Click **Deploy with Vercel** above, or import the repo at [vercel.com/new](https://vercel.com/new). Add `GROQ_API_KEY` for Production and Preview, then deploy. `GET /api/groq` should return `"configured": true`. `vercel.json` builds `dist/`, gives `api/groq.ts` a 60-second limit and keeps `/api/*` out of the single-page rewrite.

> **Upgrading from v3?** v3 shipped `VITE_GROQ_API_KEY` inside the public JavaScript. Revoke that key in the Groq console, delete `VITE_GROQ_API_KEY` from Vercel and add a new key as `GROQ_API_KEY`. Full steps in [DEPLOY.md](DEPLOY.md).

<details>
<summary><b>Project structure</b></summary>

```
api/groq.ts               Vercel Function entry
server/groqProxy.ts       proxy logic shared by Vercel and the Vite dev server
services/groqService.ts   prompts, two-phase pipeline, coach, planner, chef
lib/sanitize.ts           normalises every model response
lib/mealStory.ts          timeline to story beats; interpolation
components/
  MealStory.tsx  Bloodstream.tsx  OrganVisualizer.tsx  MetabolicCharts.tsx  NutritionLabel.tsx ...
App.tsx                   shell, navigation, dashboard
tests/                    Vitest suites and Groq fixtures
scripts/                  e2e.mjs, compat.mjs, shots-readme.mjs
docs/                     gifs, screenshots, design sheets
```

</details>

## Contributing

1. Fork the repo and create a branch: `git checkout -b feat/short-name`.
2. Any new model call returns through a normaliser in `lib/sanitize.ts`, with a test that feeds it `{}`.
3. Run `npx tsc --noEmit && npm test`, then the e2e script against `vite preview`.
4. For UI changes, attach before and after screenshots at 390 px and 1440 px.
5. Open a pull request that says what changed and why.

## Roadmap

- [ ] Light "clinic" theme alongside oxblood
- [ ] Import readings from a continuous glucose monitor to calibrate predictions
- [ ] Hindi and regional-language food recognition
- [ ] Installable PWA with offline food log
- [ ] Shareable Meal Story links

<details>
<summary><b>What's new in v4</b></summary>

- API key moved from the browser to a server-side proxy.
- Meal Story with a WebGL bloodstream and a predict-the-peak gate.
- Plasma visual identity: oxblood ground, plasma accent, insulin cobalt, monitor numerals.
- Mobile tab bar, with the meal input first on phones.
- Free-tier Groq models only; retired Llama models removed.
- Every model response normalised, so incomplete output cannot crash a view.
- Fixes: production function crash on start, organ-view SVG errors, small-screen overflow, a see-through coach bar, unlabelled inputs.

</details>

## Medical disclaimer

VitoSynth produces estimates from a language model, inspired by research on personalised glycaemic responses such as [Zeevi et al., *Cell* 2015](https://doi.org/10.1016/j.cell.2015.11.001). It is not a medical device, has not been clinically validated, and does not replace a glucose meter or advice from a doctor or dietitian.

## License

[MIT](LICENSE)

---

<div align="center">

Built by [Shivansh](https://github.com/theShivansh). If it changed how you see a meal, a star helps others find it.

</div>
