import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleGroqProxy } from '../server/groqProxy';
import { buildStory, sampleAt, normaliseTimeline, predictionVerdict, bandOf } from '../lib/mealStory';
import { SIM, PHASE1, completion } from './fixtures';
import type { SimulationResult } from '../types';

const post = (body: unknown, ip = '1.1.1.1') =>
  new Request('http://x/api/groq', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: typeof body === 'string' ? body : JSON.stringify(body) });

afterEach(() => vi.restoreAllMocks());

describe('groq proxy', () => {
  it('reports configuration without leaking the key', async () => {
    const r = await handleGroqProxy(new Request('http://x/api/groq'), { GROQ_API_KEY: 'gsk_secret' });
    const j = await r.json();
    expect(j.configured).toBe(true);
    expect(JSON.stringify(j)).not.toContain('gsk_secret');
  });
  it('returns 503 with a fix when no key is set', async () => {
    const r = await handleGroqProxy(post({ model: 'openai/gpt-oss-120b', messages: [{ role: 'user', content: 'hi' }] }), {});
    expect(r.status).toBe(503);
    expect((await r.json()).error.message).toMatch(/GROQ_API_KEY/);
  });
  it('rejects models outside the allowlist', async () => {
    const r = await handleGroqProxy(post({ model: 'some/expensive-model', messages: [{ role: 'user', content: 'x' }] }, '2.2.2.2'), { GROQ_API_KEY: 'k' });
    expect(r.status).toBe(400);
  });
  it('rejects bad JSON, empty messages and oversized bodies', async () => {
    expect((await handleGroqProxy(post('{nope', '3.3.3.3'), { GROQ_API_KEY: 'k' })).status).toBe(400);
    expect((await handleGroqProxy(post({ model: 'openai/gpt-oss-120b', messages: [] }, '3.3.3.4'), { GROQ_API_KEY: 'k' })).status).toBe(400);
    const big = 'x'.repeat(4_100_000);
    expect((await handleGroqProxy(post({ model: 'openai/gpt-oss-120b', messages: [{ role: 'user', content: big }] }, '3.3.3.5'), { GROQ_API_KEY: 'k' })).status).toBe(413);
  });
  it('forwards an allowed request with the server key and only known fields', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(completion('{"ok":1}')), { status: 200 }));
    const r = await handleGroqProxy(post({ model: 'openai/gpt-oss-120b', messages: [{ role: 'user', content: 'x' }], temperature: 7, evil: 'drop me', response_format: { type: 'json_object' } }, '4.4.4.4'), { GROQ_API_KEY: 'gsk_live' });
    expect(r.status).toBe(200);
    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('api.groq.com');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer gsk_live');
    const sent = JSON.parse(init.body as string);
    expect(sent.evil).toBeUndefined();
    expect(sent.temperature).toBe(1);
    expect(sent.response_format).toEqual({ type: 'json_object' });
  });
  it('passes Groq errors through with their status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"error":{"message":"rate"}}', { status: 429 }));
    const r = await handleGroqProxy(post({ model: 'openai/gpt-oss-20b', messages: [{ role: 'user', content: 'x' }] }, '5.5.5.5'), { GROQ_API_KEY: 'k' });
    expect(r.status).toBe(429);
  });
  it('rate-limits a burst from one address', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{}', { status: 200 }));
    let last = 0;
    for (let i = 0; i < 32; i++) last = (await handleGroqProxy(post({ model: 'openai/gpt-oss-20b', messages: [{ role: 'user', content: 'x' }] }, '9.9.9.9'), { GROQ_API_KEY: 'k' })).status;
    expect(last).toBe(429);
  });
});

describe('meal story', () => {
  const result = { ...SIM, foodName: PHASE1.foodName, macros: PHASE1.macros } as unknown as SimulationResult;

  it('builds one beat per timepoint with the right phases', () => {
    const s = buildStory(result);
    expect(s).toHaveLength(7);
    expect(s[0].phase).toBe('start');
    expect(s[2].phase).toBe('peak'); // 171 at 60 min
    expect(s[2].title).toContain('171');
    expect(s[3].phase).toBe('response'); // insulin max at 90
    expect(s.find((x) => x.phase === 'dip')?.minute).toBe(150);
    expect(s[6].phase).toBe('settled');
  });
  it('interpolates between timepoints', () => {
    const p = sampleAt(SIM.timeline, 0.5);
    expect(p.minute).toBe(15);
    expect(p.glucose).toBe(120);
    expect(sampleAt(SIM.timeline, 99).minute).toBe(180);
  });
  it('survives junk timelines from the model', () => {
    expect(normaliseTimeline(undefined)).toHaveLength(2);
    const messy = [{ minute: 60, glucose: 140, insulin: 30, energy: 70 }, { minute: 0, glucose: 'NaN', insulin: 1, energy: 1 } as never, { minute: 0, glucose: 90, insulin: 5, energy: 80 }];
    const n = normaliseTimeline(messy);
    expect(n.map((p) => p.minute)).toEqual([0, 60]);
    expect(buildStory({ ...result, timeline: [] }).length).toBe(2);
  });
  it('judges the prediction', () => {
    expect(bandOf(171)).toBe('mid');
    expect(predictionVerdict('mid', 171)).toMatch(/called it/);
    expect(predictionVerdict('low', 171)).toMatch(/Higher/);
    expect(predictionVerdict('high', 171)).toMatch(/Gentler/);
  });
});
