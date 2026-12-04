import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { SimulationResult } from '../types';
import { Bloodstream } from './Bloodstream';
import { BANDS, buildStory, normaliseTimeline, predictionVerdict, sampleAt, type PeakBand } from '../lib/mealStory';

/**
 * The next three hours, told by scrolling. Scroll position IS the clock:
 * the vessel, the monitor readouts and the rail all read from one number.
 * A prediction gate opens the story, so the reader holds an expectation
 * the peak can confirm or overturn.
 */
export const MealStory: React.FC<{ result: SimulationResult; onClose: () => void; onLog: () => void }> = ({ result, onClose, onLog }) => {
  const steps = useMemo(() => buildStory(result), [result]);
  const timeline = useMemo(() => normaliseTimeline(result.timeline), [result]);
  const peak = Math.max(...timeline.map((p) => p.glucose));
  const [guess, setGuess] = useState<PeakBand | null>(null);
  const [pos, setPos] = useState(0); // 0 → steps.length-1, fractional
  const scroller = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = el.clientHeight * 0.5;
      const secs = Array.from(el.querySelectorAll<HTMLElement>('[data-step]'));
      if (!secs.length) return;
      let p = 0;
      secs.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const top = r.top - el.getBoundingClientRect().top;
        if (top <= line) p = i + Math.min(1, (line - top) / r.height);
      });
      setPos(Math.min(steps.length - 1, Math.max(0, p - 0.5)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    el.addEventListener('scroll', onScroll, { passive: true });
    measure();
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [guess, steps.length]);

  const now = sampleAt(timeline, pos);
  const idx = Math.min(steps.length - 1, Math.round(pos));
  const cur = steps[idx];
  const next = steps[idx + 1];

  const choose = (b: PeakBand) => {
    setGuess(b);
    requestAnimationFrame(() => scroller.current?.querySelector('[data-step="0"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="story-title" className="fixed inset-0 z-[100] bg-background">
      <div ref={scroller} className="absolute inset-0 overflow-y-auto overscroll-contain" style={{ scrollBehavior: 'smooth' }}>
        {/* The vessel: sticky behind everything */}
        <div className="sticky top-0 h-dvh -mb-[100dvh] pointer-events-none" aria-hidden={!guess}>
          <Bloodstream
            state={guess ? now : { glucose: timeline[0].glucose, insulin: timeline[0].insulin, energy: 70 }}
            label={`Bloodstream at ${Math.round(now.minute)} minutes: glucose ${Math.round(now.glucose)} mg/dL, insulin ${Math.round(now.insulin)}.`}
          />
        </div>

        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 py-4 md:px-8" style={{ background: 'linear-gradient(#12070Cee, #12070C00)' }}>
          <h2 id="story-title" className="truncate text-sm text-zinc-300">
            <span className="font-semibold text-zinc-100">{result.foodName}</span>, the next three hours
          </h2>
          <button ref={closeBtn} onClick={onClose} className="glass-button rounded-full px-4 py-2 text-sm">Back to dashboard</button>
        </header>

        {/* Guided rail: where in the 3 hours you are, which system is working, what's next */}
        {guess && (
          <nav aria-label="Timeline" className="fixed left-4 top-1/2 z-20 hidden -translate-y-1/2 rounded-2xl border border-white/10 bg-black/55 p-5 backdrop-blur-md md:block">
            <ol className="relative space-y-5 pl-5">
              <span aria-hidden className="absolute left-[3px] top-1 bottom-1 w-[2px] bg-zinc-700" />
              <span aria-hidden className="absolute left-[3px] top-1 w-[2px] bg-primary transition-[height] duration-150" style={{ height: `${(pos / Math.max(1, steps.length - 1)) * 100}%` }} />
              {steps.map((s, i) => (
                <li key={i} className="relative">
                  <span aria-hidden className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 ${i <= idx ? 'border-primary bg-primary' : 'border-zinc-600 bg-background'}`} />
                  <button
                    onClick={() => scroller.current?.querySelector(`[data-step="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                    aria-current={i === idx ? 'step' : undefined}
                    className={`readout text-lg ${i === idx ? 'text-primary' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    {s.minute} min
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-6 w-40 space-y-3 border-t border-white/10 pt-4 text-xs leading-snug" aria-live="polite">
              <div><div className="text-zinc-500">Working now</div><div className="font-semibold text-zinc-200">{cur.system}</div></div>
              <div><div className="text-zinc-500">Up next</div><div className="text-zinc-300">{next ? `${next.minute} min: ${next.title}` : 'What to do about it'}</div></div>
            </div>
          </nav>
        )}

        {/* Monitor strip: three channels, bedside-monitor style */}
        {guess && (
          <div className="fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-6 rounded-2xl border border-white/10 bg-black/50 px-6 py-3 backdrop-blur md:bottom-auto md:left-auto md:right-6 md:top-20 md:translate-x-0" aria-hidden>
            <Channel label="Glucose" unit="mg/dL" value={now.glucose} color="var(--plasma)" />
            <Channel label="Insulin" unit="µIU/mL" value={now.insulin} color="var(--insulin)" />
            <Channel label="Energy" unit="of 100" value={now.energy} color="var(--steady)" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-3xl px-5 md:pl-64 md:pr-8">
          {/* Intro + prediction gate */}
          <section className="flex min-h-[90dvh] flex-col justify-center py-24">
            <p className="text-sm text-zinc-400">Before you watch</p>
            <h3 className="readout mt-2 text-6xl text-zinc-50 md:text-8xl">How high will your glucose go?</h3>
            <p className="mt-6 max-w-md text-zinc-300">Pick a range for the peak. The next three hours play out as you scroll, and you&apos;ll see how close you were.</p>
            <div className="mt-8 flex flex-wrap gap-3" role="group" aria-label="Predict your glucose peak in mg/dL">
              {BANDS.map((b) => (
                <button key={b.id} onClick={() => choose(b.id)} aria-pressed={guess === b.id}
                  className={`rounded-full px-5 py-3 text-base font-semibold transition ${guess === b.id ? 'bg-primary text-black' : 'glass-button text-zinc-100'}`}>
                  {b.label} <span className="font-normal opacity-70">mg/dL</span>
                </button>
              ))}
            </div>
            {!guess && <p className="mt-4 text-sm text-zinc-500">The timeline unlocks after you choose.</p>}
          </section>

          <AnimatePresence>
            {guess && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
                {steps.map((s, i) => (
                  <section key={i} data-step={i} className="flex min-h-[85dvh] items-center py-16">
                    <article className={`max-w-md rounded-3xl border bg-black/45 p-7 backdrop-blur-md transition-colors ${i === idx ? 'border-primary/40' : 'border-white/10'}`}>
                      <div className="readout text-5xl text-primary">{s.minute} <span className="text-2xl text-zinc-400">min</span></div>
                      <h4 className="mt-3 text-2xl font-semibold text-zinc-50">{s.title}</h4>
                      <p className="mt-3 leading-relaxed text-zinc-300">{s.body}</p>
                      {s.phase === 'peak' && (
                        <p className="mt-4 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 font-semibold text-primary">{predictionVerdict(guess, peak)}</p>
                      )}
                      {s.phase === 'dip' && result.cognitive?.brainFogRisk && (
                        <p className="mt-4 text-sm text-zinc-400">Brain-fog risk {Math.round(result.cognitive.brainFogRisk.probability)}%: {result.cognitive.brainFogRisk.trigger}</p>
                      )}
                    </article>
                  </section>
                ))}

                <section className="py-24">
                  <h4 className="readout text-6xl text-zinc-50">What to do about it</h4>
                  <ul className="mt-8 max-w-xl space-y-3">
                    {(result.interventions ?? []).map((t, i) => (
                      <li key={i} className="flex gap-3 rounded-2xl border border-white/10 bg-black/40 p-4 text-zinc-200">
                        <span aria-hidden className="mt-2 h-2 w-2 flex-none rotate-45 bg-primary" />{t}
                      </li>
                    ))}
                  </ul>
                  <OrganLoad stress={result.organStress} />
                  <div className="mt-10 flex flex-wrap gap-3">
                    <button onClick={onLog} className="rounded-full bg-primary px-6 py-3 font-semibold text-black">Log this meal</button>
                    <button onClick={onClose} className="glass-button rounded-full px-6 py-3">Back to dashboard</button>
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

const Channel: React.FC<{ label: string; unit: string; value: number; color: string }> = ({ label, unit, value, color }) => (
  <div className="min-w-[64px]">
    <div className="text-[11px] text-zinc-400">{label}</div>
    <div className="readout text-4xl" style={{ color }}>{Math.round(value)}</div>
    <div className="text-[10px] text-zinc-500">{unit}</div>
  </div>
);

const OrganLoad: React.FC<{ stress: SimulationResult['organStress'] }> = ({ stress }) => {
  if (!stress) return null;
  const rows = Object.entries(stress) as [string, number][];
  return (
    <figure className="mt-12 max-w-xl">
      <figcaption className="mb-4 text-sm text-zinc-400">Load on each organ, 0 to 10</figcaption>
      <dl className="space-y-3">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3">
            <dt className="capitalize text-zinc-300">{k}</dt>
            <dd className="h-2 overflow-hidden rounded bg-white/10">
              <div className="h-full rounded" style={{ width: `${Math.min(100, (Number(v) || 0) * 10)}%`, background: v >= 7 ? 'var(--artery)' : v >= 4 ? 'var(--plasma)' : 'var(--steady)' }} />
            </dd>
            <dd className="readout text-right text-xl text-zinc-200">{Math.round(Number(v) || 0)}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
};
