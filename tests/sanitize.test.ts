import { describe, expect, it } from 'vitest';
import * as shape from '../lib/sanitize';
import { PHASE1, SIM } from './fixtures';

describe('model output normalisers', () => {
  it('fills a complete health report from an empty object (the Log-screen crash)', () => {
    const r = shape.healthReport({});
    expect(r.predictions.weightTrend).toBe('Not enough data yet');
    expect(r.predictions.riskIndicators).toEqual([]);
    expect(r.recommendations).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.period).toBe('daily');
  });

  it('keeps good report values and coerces numeric strings', () => {
    const r = shape.healthReport({ period: 'Weekly', totalCalories: '1840', predictions: { weightTrend: 'Stable', riskIndicators: ['Low fibre', 3, null] } });
    expect(r.period).toBe('weekly');
    expect(r.totalCalories).toBe(1840);
    expect(r.predictions.riskIndicators).toEqual(['Low fibre', '3']);
  });

  it('passes the fixture simulation through unchanged where it is valid', () => {
    const r = shape.simulation(PHASE1, SIM);
    expect(r.foodName).toBe(PHASE1.foodName);
    expect(r.timeline.map((p) => p.glucose)).toEqual(SIM.timeline.map((p) => p.glucose));
    expect(r.organStress).toEqual(SIM.organStress);
    expect(r.interventions).toEqual(SIM.interventions);
  });

  it('gives every panel a safe default when sections are missing', () => {
    const r = shape.simulation(PHASE1, { timeline: SIM.timeline });
    expect(r.microbiome.bacterialShifts).toEqual([]);
    expect(r.microbiome.inflammation.markers).toEqual([]);
    expect(r.cognitive.timeline).toEqual([]);
    expect(r.cognitive.optimalWindows.deepWork).toBe('—');
    expect(r.circadian.timingScore).toBe(50);
    expect(r.organStress.liver).toBe(0);
  });

  it('refuses a simulation with no glucose curve rather than drawing nothing', () => {
    expect(() => shape.simulation(PHASE1, {})).toThrow(/no glucose timeline/);
  });

  it('clamps out-of-range physiology and sorts the timeline', () => {
    const r = shape.simulation(PHASE1, { timeline: [{ minute: 60, glucose: 9999 }, { minute: 0, glucose: 90 }], organStress: { brain: 42 } });
    expect(r.timeline.map((p) => p.minute)).toEqual([0, 60]);
    expect(r.timeline[1].glucose).toBe(600);
    expect(r.organStress.brain).toBe(10);
  });

  it('unwraps json_object arrays and drops unnamed scenarios', () => {
    const s = shape.scenarios({ scenarios: [{ name: 'Current', metrics: { metabolicScore: '72', crashTime: 'null' } }, { description: 'no name' }] });
    expect(s).toHaveLength(1);
    expect(s[0].id).toBe('A');
    expect(s[0].metrics.metabolicScore).toBe(72);
    expect(s[0].metrics.crashTime).toBeNull();
  });

  it('splits a string biomarker drift into a list', () => {
    expect(shape.futureSelf([{ period: '1 Year', biomarkerDrift: 'HbA1c +0.2%; Liver fat up' }])[0].biomarkerDrift).toEqual(['HbA1c +0.2%', 'Liver fat up']);
  });

  it('normalises plans, recipes, genetics and fasting from empty input', () => {
    expect(shape.mealPlan({}).days).toEqual([]);
    expect(shape.recipe({}).ingredients).toEqual([]);
    expect(shape.genetics({}).variants).toEqual([]);
    const f = shape.fasting({ currentZone: 'ketosis' }, 19.5);
    expect(f.currentZone).toBe('Ketosis');
    expect(f.hoursElapsed).toBe(19.5);
  });
});
