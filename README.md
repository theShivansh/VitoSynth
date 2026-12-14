<div align="center">

# VitoSynth

**See what a meal does to your body before you eat it.**
Describe or photograph a meal and VitoSynth simulates your glucose, insulin, energy and organ load for the next three hours, personalised to your health profile. Then scroll through those three hours inside your own bloodstream.

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Groq](https://img.shields.io/badge/Groq-free_tier_models-f55036)](https://console.groq.com/docs/models)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FtheShivansh%2FVitoSynth&env=GROQ_API_KEY&envDescription=Groq%20API%20key%2C%20kept%20server-side&envLink=https%3A%2F%2Fconsole.groq.com%2Fkeys)

![VitoSynth dashboard after simulating masala dosa: predicted glucose peak of 171 mg/dL at 60 minutes, glucose curve, organ load and nutrition label](docs/screenshots/01-dashboard.png)

</div>

## Contents

- [Features](#features)
- [Meal Story](#meal-story)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [What's new in v4](#whats-new-in-v4)
- [Medical disclaimer](#medical-disclaimer)

## Features

| Area | What it does |
|---|---|
| **Metabolic simulation** | Predicts glucose, insulin and energy at 30-minute steps for three hours, plus load on brain, heart, liver, gut and pancreas |
| **Food recognition** | Takes a typed description or a photo of a meal or nutrition label and extracts 15 nutrition fields |
| **What-If Lab** | Compares a meal against alternatives and replays it under conditions such as after a workout or a short night's sleep |
| **Microbiome, cognition, circadian** | Estimates gut-bacteria shifts, focus and brain-fog windows, and how meal timing interacts with your body clock |
| **Fasting tracker** | Shows your current fasting stage and the metabolic state it implies |
| **Food log** | Lists logged meals with search and date filters |
| **Meal planner** | Generates a three-day plan around your profile; saved in your browser |
| **Smart Chef** | Builds a recipe from the ingredients you have, tuned to your health profile |
| **Health profile** | Age, weight, conditions, chronotype, genetic markers and microbiome type feed every simulation |
| **Coach** | A short-answer chat about the meal on screen |
| **Progress** | Points, levels, streaks and badges for logging consistently |

## Meal Story

After a simulation, **Watch the next 3 hours** turns the result into a scroll-told timeline.

1. **Predict first.** The story opens with one question: how high will your glucose go? Pick under 140, 140 to 180, or over 180 mg/dL. The timeline stays locked until you choose.
2. **Scroll the clock.** Scroll position is time, from the first bite to 180 minutes. A WebGL bloodstream thickens with glucose and fills with insulin as you go. Monitor-style readouts for glucose, insulin and energy update continuously.
3. **Stay oriented.** On tablets and desktops a rail shows the minute you're at, the organ doing the work and the next beat. Tap any minute to jump.
4. **Get the verdict.** The peak beat tells you whether you called it. The dip beat flags brain-fog risk. The last screen lists what to do about it, with a button to log the meal.

<table>
  <tr>
    <td><img src="docs/screenshots/02-story-gate.png" alt="Meal Story prediction gate asking how high glucose will go"></td>
    <td><img src="docs/screenshots/03-story-peak.png" alt="Peak beat at 60 minutes comparing the prediction with the simulated peak"></td>
  </tr>
  <tr>
    <td align="center">Predict the peak</td>
    <td align="center">The peak, with your verdict</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/04-story-dip.png" alt="The dip beat at 150 minutes with brain-fog risk"></td>
    <td><img src="docs/screenshots/05-story-end.png" alt="Final screen with interventions and organ load"></td>
  </tr>
  <tr>
    <td align="center">The dip</td>
    <td align="center">What to do about it</td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/07-mobile-dashboard.png" width="260" alt="Dashboard on a phone with the bottom tab bar">
  &nbsp;&nbsp;
  <img src="docs/screenshots/08-mobile-story.png" width="260" alt="Meal Story on an iPhone">
</p>

## How it works

```mermaid
flowchart LR
    U["Meal<br/><sub>text or photo</sub>"] --> A1["Phase 1: identify<br/><sub>name + 15 nutrition fields</sub>"]
    A1 --> A2["Phase 2: simulate<br/><sub>0–180 min, personalised<br/>to your profile</sub>"]
    A2 --> UI["Dashboard, Meal Story,<br/>coach"]
    A1 & A2 -- "POST /api/groq" --> P["Vercel Function<br/><sub>holds the key, model allowlist,<br/>size cap, rate limit</sub>"]
    P --> G["Groq<br/><sub>gpt-oss-120b, gpt-oss-20b,<br/>qwen3.8-27b for photos</sub>"]
```

1. **Phase 1** identifies the food and its nutrition from text, or from a photo through a vision model.
2. **Phase 2** sends that nutrition together with your profile (conditions, chronotype, genetics, microbiome, time of day) and gets back the 180-minute timeline, organ load, microbiome, cognitive and circadian estimates, and interventions.
3. **The browser never holds the API key.** Every call goes to `/api/groq`, a Vercel Function that attaches `GROQ_API_KEY`, allows only the app's models, forwards only known fields, caps request size at 4 MB and rate-limits each visitor.
4. **Model output is checked before it is drawn.** Timelines are sorted and cleaned, and malformed points are dropped, so a bad response cannot break the story.

### Models

| Use | Model |
|---|---|
| Text analysis and simulation | `openai/gpt-oss-120b` |
| Rate-limit fallback and coach | `openai/gpt-oss-20b` (separate free-tier quota) |
| Photo recognition | `qwen/qwen3.8-27b` (Groq preview model) |

### Tech stack

| Layer | Choice |
|---|---|
| App | React 19, TypeScript 5.8, Vite 6 |
| Styling | Tailwind CSS 3, self-hosted Big Shoulders and Instrument Sans |
| Graphics | Hand-written WebGL2 particle bloodstream with a CSS fallback |
| Charts and motion | Recharts, Framer Motion |
| Server | One Vercel Function (`api/groq.ts`), also served locally by a Vite plugin |
| Testing | Vitest, Playwright with Chrome, axe-core |

## Getting started

**Requirements:** Node.js 20 or newer and a free key from [console.groq.com/keys](https://console.groq.com/keys).

```bash
git clone https://github.com/theShivansh/VitoSynth.git
cd VitoSynth
npm install
cp .env.example .env.local    # set GROQ_API_KEY
npm run dev                   # http://localhost:3000
```

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | Yes | Read only by the server function. Do not prefix it with `VITE_`: Vite bundles `VITE_` variables into the browser. |
| `VITO_ALLOWED_MODELS` | No | Comma-separated model allowlist for the proxy |

Without a key the app still loads and shows a banner explaining how to connect AI.

## Testing

```bash
npm test                                          # unit tests (Vitest)
npm run build && npx vite preview --port 4173 &   # production build, proxy included
BASE=http://localhost:4173 npm run e2e            # Chrome walkthrough + axe
BASE=http://localhost:4173 node scripts/compat.mjs     # device matrix
```

| Suite | Result | Covers |
|---|---|---|
| Unit | 11 passing | Proxy refusals (no key, wrong model, bad JSON, oversize, rate limit), field filtering, story beats, junk timelines, prediction verdicts |
| End-to-end | 20 checks | Simulation, Meal Story gate and beats, logging from the story, coach through the proxy, mobile tab bar, and that the bundle contains no API key |
| Accessibility | 0 serious axe issues | WCAG 2.1 AA rules |
| Device matrix | 20 runs | Ten viewports from 360 px phones to 2560 px screens, with WebGL on and off, across every view |

Groq is mocked at the network edge in these scripts, so they run without a key. They expect Chrome at `/usr/bin/google-chrome`; set `CHROME=/path/to/chrome` elsewhere.

## Deployment

Use the **Deploy with Vercel** button above, or import the repository at [vercel.com/new](https://vercel.com/new) and add `GROQ_API_KEY`. `vercel.json` builds `dist/`, turns `api/groq.ts` into a 60-second function and keeps `/api/*` out of the single-page rewrite.

> **Upgrading from v3?** v3 shipped `VITE_GROQ_API_KEY` inside the public JavaScript. Revoke that key in the Groq console, delete `VITE_GROQ_API_KEY` from Vercel, and add a new key as `GROQ_API_KEY`. Full steps in [DEPLOY.md](DEPLOY.md).

## Project structure

```
api/groq.ts               Vercel Function entry
server/groqProxy.ts       proxy logic shared by Vercel and the Vite dev server
services/groqService.ts   prompts, two-phase pipeline, coach, planner, chef
lib/mealStory.ts          turns a timeline into story beats; interpolation
components/
  MealStory.tsx           scroll-told three hours, rail, readouts
  Bloodstream.tsx         WebGL2 particle vessel
  OrganVisualizer.tsx, MetabolicCharts.tsx, NutritionLabel.tsx, ...
App.tsx                   shell, navigation, dashboard
tests/                    Vitest suites and Groq fixtures
scripts/                  e2e.mjs, compat.mjs, shots-readme.mjs
```

## What's new in v4

- API key moved from the browser to a server-side proxy.
- Meal Story with a WebGL bloodstream and a predict-the-peak gate.
- New visual identity: oxblood background, plasma-straw accent, insulin cobalt, monitor-style numerals.
- Mobile tab bar (v3 had no navigation under 768 px) with the meal input first on phones.
- Free-tier Groq models only; retired Llama models removed.
- Fixes: SVG render errors in the organ view, layout overflow on small phones and tablets, a see-through coach bar, unlabelled inputs.

## Medical disclaimer

VitoSynth produces estimates from a language model, inspired by research on personalised glycaemic responses such as [Zeevi et al., *Cell* 2015](https://doi.org/10.1016/j.cell.2015.11.001). It is not a medical device, has not been clinically validated, and does not replace a glucose meter or advice from a doctor or dietitian.

## License

[MIT](LICENSE)

---

Built by [Shivansh](https://github.com/theShivansh).
