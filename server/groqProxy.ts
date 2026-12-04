/**
 * Server-side Groq proxy. The browser never sees the API key: it posts the
 * chat-completion body here, we validate it, attach GROQ_API_KEY and forward.
 * Shared by the Vercel Function (api/groq.ts) and the Vite dev server.
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// Only the models the app actually uses can be called through this endpoint.
export const ALLOWED_MODELS = new Set(
  (process.env.VITO_ALLOWED_MODELS ?? "openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b,llama-3.3-70b-versatile")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

const MAX_BODY_BYTES = 4_000_000; // Vercel request limit is 4.5 MB; a phone photo in base64 fits
const MAX_MESSAGES = 24;
const hits = new Map<string, number[]>();

function limited(ip: string, limit = 30, windowMs = 60_000) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > limit;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function handleGroqProxy(req: Request, env: { GROQ_API_KEY?: string } = process.env): Promise<Response> {
  if (req.method === "GET") return json(200, { configured: Boolean(env.GROQ_API_KEY?.trim()), models: [...ALLOWED_MODELS] });
  if (req.method !== "POST") return json(405, { error: { message: "Use POST." } });

  const key = env.GROQ_API_KEY?.trim();
  if (!key) return json(503, { error: { code: "no_key", message: "The server has no GROQ_API_KEY. Add it in Vercel → Settings → Environment Variables and redeploy." } });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return json(429, { error: { code: "rate_limit_exceeded", message: "Too many requests. Wait a minute." } });

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { error: { message: "Request too large. Use a smaller photo." } });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: { message: "Body must be JSON." } });
  }

  const model = String(body.model ?? "");
  if (!ALLOWED_MODELS.has(model)) return json(400, { error: { message: `Model not allowed: ${model}` } });
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) {
    return json(400, { error: { message: "messages must be a non-empty array." } });
  }

  // Forward only the fields the app uses; drop anything else.
  const forward = {
    model,
    messages: body.messages,
    temperature: typeof body.temperature === "number" ? Math.min(1, Math.max(0, body.temperature)) : 0.3,
    max_tokens: typeof body.max_tokens === "number" ? Math.min(4096, body.max_tokens) : undefined,
    response_format: body.response_format && typeof body.response_format === "object" ? body.response_format : undefined,
  };

  try {
    const upstream = await fetch(GROQ_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify(forward),
      signal: AbortSignal.timeout(55_000),
    });
    const text = await upstream.text();
    return new Response(text, { status: upstream.status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  } catch (e) {
    const timeout = e instanceof Error && /abort|timeout/i.test(e.message);
    return json(timeout ? 504 : 502, { error: { message: timeout ? "Groq took too long to answer." : "Could not reach Groq." } });
  }
}
