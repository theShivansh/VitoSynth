import type { SimulationResult, TimePoint } from '../types';

export type PeakBand = 'low' | 'mid' | 'high';

export const BANDS: { id: PeakBand; label: string; range: [number, number] }[] = [
  { id: 'low', label: 'Under 140', range: [0, 140] },
  { id: 'mid', label: '140 to 180', range: [140, 180] },
  { id: 'high', label: 'Over 180', range: [180, Infinity] },
];

export const bandOf = (g: number): PeakBand => (g < 140 ? 'low' : g <= 180 ? 'mid' : 'high');

export interface StoryStep {
  minute: number;
  point: TimePoint;
  phase: 'start' | 'rising' | 'peak' | 'response' | 'falling' | 'dip' | 'settled' | 'elevated';
  title: string;
  body: string;
  system: string; // which part of the body is doing the work
}

/** Turns the simulated 180-minute timeline into a readable sequence of beats. */
export function buildStory(result: SimulationResult): StoryStep[] {
  const tl = normaliseTimeline(result.timeline);
  const base = tl[0].glucose;
  const peakIdx = tl.reduce((m, p, i) => (p.glucose > tl[m].glucose ? i : m), 0);
  const insIdx = tl.reduce((m, p, i) => (p.insulin > tl[m].insulin ? i : m), 0);
  const peak = tl[peakIdx];
  const food = result.foodName || 'this meal';

  return tl.map((p, i) => {
    const prev = tl[Math.max(0, i - 1)];
    const delta = p.glucose - prev.glucose;
    if (i === 0) {
      return { minute: p.minute, point: p, phase: 'start', system: 'Mouth and stomach',
        title: 'First bite', body: `Your glucose sits at ${r(p.glucose)} mg/dL. ${food} starts breaking down; carbohydrate begins reaching the small intestine within minutes.` };
    }
    if (i === peakIdx) {
      return { minute: p.minute, point: p, phase: 'peak', system: 'Bloodstream',
        title: `Peak at ${r(p.glucose)} mg/dL`, body: `Glucose is ${r(p.glucose - base)} mg/dL above where you started. ${p.glucose > 180 ? 'That is a sharp spike for most adults.' : p.glucose > 140 ? 'A moderate rise.' : 'A gentle curve, well inside the healthy range.'}` };
    }
    if (i === insIdx && i !== peakIdx) {
      return { minute: p.minute, point: p, phase: 'response', system: 'Pancreas',
        title: 'Insulin answers', body: `Insulin reaches ${r(p.insulin)} µIU/mL, its highest point. It moves glucose out of the blood and into muscle and liver.` };
    }
    if (i < peakIdx && delta > 3) {
      return { minute: p.minute, point: p, phase: 'rising', system: 'Small intestine',
        title: 'Glucose climbing', body: `Up ${r(delta)} mg/dL in the last half hour to ${r(p.glucose)}. Energy reads ${r(p.energy)} of 100.` };
    }
    if (p.glucose < base - 4) {
      return { minute: p.minute, point: p, phase: 'dip', system: 'Brain',
        title: 'The dip', body: `Glucose falls to ${r(p.glucose)}, below your starting point. This is when cravings and the afternoon slump tend to arrive. Energy: ${r(p.energy)} of 100.` };
    }
    if (i === tl.length - 1) {
      const settled = Math.abs(p.glucose - base) <= 10;
      return { minute: p.minute, point: p, phase: settled ? 'settled' : 'elevated', system: settled ? 'Liver' : 'Bloodstream',
        title: settled ? 'Back to baseline' : 'Still elevated',
        body: settled ? `Three hours on, glucose is ${r(p.glucose)} mg/dL, close to where you began.` : `Three hours on, glucose is still ${r(p.glucose)} mg/dL, ${r(p.glucose - base)} above where you began.` };
    }
    return { minute: p.minute, point: p, phase: 'falling', system: 'Muscle and liver',
      title: 'Clearing', body: `Glucose eases to ${r(p.glucose)} mg/dL as cells take it up. Insulin ${r(p.insulin)} µIU/mL.` };
  });
}

/** Linear interpolation across the timeline for a continuous story position (0 → last index). */
export function sampleAt(tl: TimePoint[], pos: number): TimePoint {
  const t = normaliseTimeline(tl);
  const i = Math.max(0, Math.min(t.length - 1, Math.floor(pos)));
  const j = Math.min(t.length - 1, i + 1);
  const f = Math.max(0, Math.min(1, pos - i));
  const L = (a: number, b: number) => a + (b - a) * f;
  return { minute: L(t[i].minute, t[j].minute), glucose: L(t[i].glucose, t[j].glucose), insulin: L(t[i].insulin, t[j].insulin), energy: L(t[i].energy, t[j].energy) };
}

export function predictionVerdict(band: PeakBand, peak: number): string {
  const actual = bandOf(peak);
  if (band === actual) return `You called it. The peak was ${r(peak)} mg/dL.`;
  const order: PeakBand[] = ['low', 'mid', 'high'];
  return order.indexOf(band) < order.indexOf(actual)
    ? `Higher than you expected: the peak was ${r(peak)} mg/dL.`
    : `Gentler than you expected: the peak was ${r(peak)} mg/dL.`;
}

/** Models sometimes return unsorted or short timelines; keep the story safe. */
export function normaliseTimeline(tl: TimePoint[] | undefined): TimePoint[] {
  const clean = (tl ?? [])
    .filter((p) => p && [p.minute, p.glucose, p.insulin, p.energy].every((v) => Number.isFinite(Number(v))))
    .map((p) => ({ minute: Number(p.minute), glucose: Number(p.glucose), insulin: Number(p.insulin), energy: Number(p.energy) }))
    .sort((a, b) => a.minute - b.minute);
  return clean.length >= 2 ? clean : [{ minute: 0, glucose: 85, insulin: 5, energy: 80 }, { minute: 30, glucose: 85, insulin: 5, energy: 80 }];
}

const r = (n: number) => Math.round(n);
