# Deploying VitoSynth v4 to Vercel

VitoSynth is a Vite + React single-page app with one Vercel Function, `api/groq.ts`, that proxies Groq.

## 1. Rotate the old key first

v3 put `VITE_GROQ_API_KEY` into the public JavaScript bundle. If that key was ever deployed, treat it as leaked:

1. In https://console.groq.com/keys, delete the old key and create a new one.
2. In Vercel → Project → Settings → Environment Variables, **delete `VITE_GROQ_API_KEY`**.

## 2. Add the server-side key

| Name | Required | Value |
|---|---|---|
| `GROQ_API_KEY` | Yes | The new key. No `VITE_` prefix, so Vite never bundles it. |
| `VITO_ALLOWED_MODELS` | No | Comma-separated allowlist. Default: `openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b,llama-3.3-70b-versatile`. |

Apply to Production and Preview.

## 3. Deploy

Push the branch; Vercel builds with the settings in `vercel.json`:

- build `npm run build` (type-check, then Vite) into `dist/`
- `api/groq.ts` becomes a Node.js function with `maxDuration: 60`
- the SPA rewrite skips `/api/*`, so the function is reachable

## 4. Check it

1. `https://<your-domain>/api/groq` should return `{"configured":true,...}` and nothing else.
2. Open the app: the red "AI is not connected" banner must not appear.
3. Simulate a meal, then press **Watch the next 3 hours**.
4. In DevTools → Sources, search the bundle for `gsk_`. There should be no match.

## 5. Vision model

Photo scanning uses `qwen/qwen3.8-27b`, a Groq **preview** model that can be withdrawn at short notice. If photo analysis starts failing, add a replacement vision model to `VITO_ALLOWED_MODELS` and update `VISION_MODEL` in `services/groqService.ts`.

## Local development

```bash
cp .env.example .env.local   # add GROQ_API_KEY
npm run dev                  # http://localhost:3000, /api/groq served by the Vite plugin
```
