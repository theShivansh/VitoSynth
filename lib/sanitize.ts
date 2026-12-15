/**
 * Model output is untrusted JSON. A model can drop a field, return a string where a
 * number belongs, or nest an array one level too deep. Every Groq response passes
 * through these normalisers before React sees it, so a missing field shows a neutral
 * default instead of crashing the whole app.
 */
import type {
  CircadianImpact, CognitivePoint, CognitivePrediction, FastingData, FutureSelfProjection,
  GeneVariant, GeneticProfile, HealthReport, LifestyleProjection, MacroNutrients, MealPlan,
  MealPlanItem, MicrobiomeData, OrganStress, Recipe, Scenario, SimulationResult, TimePoint,
} from '../types';

type Obj = Record<string, unknown>;

export const obj = (v: unknown): Obj => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});

export const num = (v: unknown, fallback = 0, min = -Infinity, max = Infinity): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number.parseFloat(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export const str = (v: unknown, fallback = ''): string =>
  typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : fallback;

export const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => {
  const s = typeof v === 'string' ? v.trim() : '';
  return (options.find((o) => o.toLowerCase() === s.toLowerCase()) ?? fallback) as T;
};

/** Accepts an array, or an object that wraps one ({ items: [...] }), as json_object mode forces. */
export const list = <T>(v: unknown, map: (item: unknown, i: number) => T | null): T[] => {
  let arr: unknown[] = [];
  if (Array.isArray(v)) arr = v;
  else if (v && typeof v === 'object') arr = (Object.values(v as Obj).find(Array.isArray) as unknown[]) ?? [];
  return arr.map(map).filter((x): x is T => x !== null);
};

export const strings = (v: unknown): string[] => list(v, (s) => (str(s) ? str(s) : null));

const OPTIONAL_MACROS = ['saturatedFat', 'transFat', 'cholesterol', 'sodium', 'sugar', 'addedSugar',
  'vitaminD', 'calcium', 'iron', 'potassium', 'vitaminA', 'vitaminC'] as const;

export const macros = (v: unknown): MacroNutrients => {
  const o = obj(v);
  const m: MacroNutrients = {
    calories: num(o.calories, 0, 0), protein: num(o.protein, 0, 0), carbs: num(o.carbs, 0, 0),
    fat: num(o.fat, 0, 0), fiber: num(o.fiber, 0, 0),
  };
  for (const k of OPTIONAL_MACROS) if (o[k] !== undefined && Number.isFinite(num(o[k], NaN))) m[k] = num(o[k], 0, 0);
  return m;
};

export const foodLookup = (v: unknown): { foodName: string; macros: MacroNutrients } => {
  const o = obj(v);
  return { foodName: str(o.foodName, 'Unknown food'), macros: macros(o.macros) };
};

export const healthReport = (v: unknown): HealthReport => {
  const o = obj(v);
  const avg = obj(o.averageMacros);
  const pred = obj(o.predictions);
  return {
    period: oneOf(o.period, ['daily', 'weekly', 'monthly'] as const, 'daily'),
    totalCalories: num(o.totalCalories, 0, 0),
    averageMacros: { protein: num(avg.protein, 0, 0), carbs: num(avg.carbs, 0, 0), fat: num(avg.fat, 0, 0) },
    predictions: {
      weightTrend: str(pred.weightTrend, 'Not enough data yet'),
      riskIndicators: strings(pred.riskIndicators),
    },
    recommendations: strings(o.recommendations),
    warnings: strings(o.warnings),
  };
};

const timePoint = (p: unknown): TimePoint | null => {
  const o = obj(p);
  if (o.minute === undefined && o.glucose === undefined) return null;
  return { minute: num(o.minute, 0, 0), glucose: num(o.glucose, 90, 0, 600), insulin: num(o.insulin, 0, 0, 500), energy: num(o.energy, 50, 0, 100) };
};

const organStress = (v: unknown): OrganStress => {
  const o = obj(v);
  const s = (k: string) => num(o[k], 0, 0, 10);
  return { brain: s('brain'), heart: s('heart'), liver: s('liver'), gut: s('gut'), pancreas: s('pancreas') };
};

const TREND3 = ['increase', 'decrease', 'stable'] as const;
const LEVEL3 = ['low', 'moderate', 'high'] as const;

const microbiome = (v: unknown): MicrobiomeData => {
  const o = obj(v);
  const scfa = obj(o.scfaProduction);
  const infl = obj(o.inflammation);
  return {
    diversityScore: num(o.diversityScore, 50, 0, 100),
    prebioticScore: num(o.prebioticScore, 50, 0, 100),
    probioticScore: num(o.probioticScore, 50, 0, 100),
    bacterialShifts: list(o.bacterialShifts, (b) => {
      const x = obj(b);
      if (!str(x.name)) return null;
      return {
        name: str(x.name), change: oneOf(x.change, TREND3, 'stable'),
        category: oneOf(x.category, ['beneficial', 'harmful', 'neutral'] as const, 'neutral'),
        mechanism: str(x.mechanism),
      };
    }),
    scfaProduction: { butyrate: oneOf(scfa.butyrate, TREND3, 'stable'), acetate: oneOf(scfa.acetate, TREND3, 'stable') },
    inflammation: { level: oneOf(infl.level, LEVEL3, 'low'), markers: strings(infl.markers) },
    overallTrend: oneOf(o.overallTrend, ['improving', 'stable', 'deteriorating'] as const, 'stable'),
  };
};

const cognitive = (v: unknown): CognitivePrediction => {
  const o = obj(v);
  const fog = obj(o.brainFogRisk);
  const win = obj(o.optimalWindows);
  return {
    timeline: list(o.timeline, (p): CognitivePoint | null => {
      const x = obj(p);
      if (x.hour === undefined) return null;
      return {
        hour: num(x.hour, 0, 0, 24), clarityScore: num(x.clarityScore, 50, 0, 100), reactionTime: num(x.reactionTime, 0),
        mood: oneOf(x.mood, ['energized', 'stable', 'irritable', 'brain_fog', 'drowsy'] as const, 'stable'),
      };
    }),
    brainFogRisk: { probability: num(fog.probability, 0, 0, 100), onset: str(fog.onset) || undefined, trigger: str(fog.trigger) },
    optimalWindows: { deepWork: str(win.deepWork, '—'), creative: str(win.creative, '—'), meetings: str(win.meetings, '—') },
    summary: str(o.summary),
  };
};

const circadian = (v: unknown): CircadianImpact => {
  const o = obj(v);
  return {
    timingScore: num(o.timingScore, 50, 0, 100),
    melatoninSuppression: num(o.melatoninSuppression, 0, 0, 100),
    sleepQualityPrediction: str(o.sleepQualityPrediction, 'Unknown'),
    energyImpact: str(o.energyImpact, 'Unknown'),
    optimalWindow: str(o.optimalWindow, '—'),
    recommendation: str(o.recommendation),
  };
};

/** Merge phase 1 (food + macros) and phase 2 (simulation) into a complete result. */
export const simulation = (phase1: unknown, sim: unknown): SimulationResult => {
  const p = obj(phase1);
  const s = obj(sim);
  const timeline = list(s.timeline, timePoint).sort((a, b) => a.minute - b.minute);
  if (timeline.length < 2) throw new Error('The model returned no glucose timeline. Please try again.');
  return {
    foodName: str(p.foodName, 'Your meal'),
    macros: macros(p.macros),
    timeline,
    organStress: organStress(s.organStress),
    microbiome: microbiome(s.microbiome),
    cognitive: cognitive(s.cognitive),
    circadian: circadian(s.circadian),
    analysis: str(s.analysis),
    interventions: strings(s.interventions),
  };
};

export const scenarios = (v: unknown): Scenario[] =>
  list(v, (x, i) => {
    const o = obj(x);
    const m = obj(o.metrics);
    if (!str(o.name)) return null;
    const crash = str(m.crashTime);
    return {
      id: str(o.id, String.fromCharCode(65 + i)), type: str(o.type), name: str(o.name), description: str(o.description),
      metrics: {
        metabolicScore: num(m.metabolicScore, 50, 0, 100), sleepQuality: num(m.sleepQuality, 50, 0, 100),
        energyLevel: num(m.energyLevel, 50, 0, 100), productivity: num(m.productivity, 0, -50, 50),
        crashTime: crash && crash.toLowerCase() !== 'null' ? crash : null,
      },
    };
  });

export const lifestyle = (v: unknown): LifestyleProjection[] =>
  list(v, (x) => {
    const o = obj(x);
    if (!str(o.period)) return null;
    return { period: str(o.period), weightChange: num(o.weightChange), hba1cChange: num(o.hba1cChange), description: str(o.description) };
  });

export const futureSelf = (v: unknown): FutureSelfProjection[] =>
  list(v, (x) => {
    const o = obj(x);
    if (!str(o.period)) return null;
    const drift = typeof o.biomarkerDrift === 'string' ? o.biomarkerDrift.split(/[,;|]/).map((d) => d.trim()).filter(Boolean) : strings(o.biomarkerDrift);
    return { period: str(o.period), weightChange: num(o.weightChange), biomarkerDrift: drift, description: str(o.description) };
  });

export const genetics = (v: unknown): GeneticProfile => {
  const o = obj(v);
  const mr = obj(o.macroRecommendations);
  return {
    variants: list(o.variants, (x): GeneVariant | null => {
      const g = obj(x);
      if (!str(g.gene)) return null;
      return { gene: str(g.gene), variant: str(g.variant), riskLevel: oneOf(g.riskLevel, LEVEL3, 'low'), implication: str(g.implication) };
    }),
    obesityRisk: oneOf(o.obesityRisk, LEVEL3, 'moderate'),
    saturatedFatSensitivity: oneOf(o.saturatedFatSensitivity, LEVEL3, 'moderate'),
    caffeineSensitivity: oneOf(o.caffeineSensitivity, ['fast', 'slow'] as const, 'fast'),
    macroRecommendations: { protein: str(mr.protein, '—'), carbs: str(mr.carbs, '—'), fat: str(mr.fat, '—') },
    summary: str(o.summary),
  };
};

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const;

const mealItem = (x: unknown): MealPlanItem | null => {
  const o = obj(x);
  if (!str(o.name)) return null;
  const m = obj(o.macros);
  const item: MealPlanItem = {
    type: oneOf(o.type, MEAL_TYPES, 'Snack'), name: str(o.name), description: str(o.description), reasoning: str(o.reasoning),
    macros: { calories: num(m.calories, 0, 0), protein: num(m.protein, 0, 0), carbs: num(m.carbs, 0, 0), fat: num(m.fat, 0, 0) },
  };
  if (o.ingredients !== undefined) item.ingredients = strings(o.ingredients);
  if (o.instructions !== undefined) item.instructions = strings(o.instructions);
  if (str(o.cookingTime)) item.cookingTime = str(o.cookingTime);
  return item;
};

export const mealPlan = (v: unknown): MealPlan => {
  const o = obj(v);
  return {
    summary: str(o.summary),
    days: list(o.days, (d, i) => {
      const x = obj(d);
      const meals = list(x.meals, mealItem);
      return meals.length ? { day: num(x.day, i + 1, 1), meals } : null;
    }),
  };
};

export const recipe = (v: unknown): Recipe => {
  const o = obj(v);
  return {
    name: str(o.name, 'Untitled recipe'), description: str(o.description),
    ingredients: strings(o.ingredients), instructions: strings(o.instructions),
    cookingTime: str(o.cookingTime, '—'), bioHacks: strings(o.bioHacks),
    predictedMetabolicScore: num(o.predictedMetabolicScore, 50, 0, 100), macros: macros(o.macros),
  };
};

const ZONES = ['Anabolic (Fed)', 'Catabolic (Early Fast)', 'Fat Burning', 'Ketosis', 'Deep Autophagy'] as const;

export const fasting = (v: unknown, hoursElapsed: number): FastingData => {
  const o = obj(v);
  return {
    hoursElapsed: num(o.hoursElapsed, hoursElapsed, 0),
    currentZone: oneOf(o.currentZone, ZONES, 'Anabolic (Fed)'),
    autophagyLevel: num(o.autophagyLevel, 0, 0, 100),
    glycogenDepletion: num(o.glycogenDepletion, 0, 0, 100),
    ketoneLevelPredicted: num(o.ketoneLevelPredicted, 0, 0, 20),
    insulinLevelPredicted: num(o.insulinLevelPredicted, 0, 0, 500),
    timeToNextZone: str(o.timeToNextZone, '—'),
    insights: str(o.insights),
  };
};
