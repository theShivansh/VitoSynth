/** Canned Groq replies shaped exactly like the prompts in services/groqService.ts ask for. */
export const PHASE1 = {
  foodName: 'Masala dosa with coconut chutney',
  simpleDescription: 'Fermented rice-lentil crepe with spiced potato and coconut chutney',
  macros: { calories: 520, protein: 11, carbs: 72, fat: 21, fiber: 6, saturatedFat: 9, transFat: 0, cholesterol: 5, sodium: 780, sugar: 6, addedSugar: 1, vitaminD: 0, calcium: 80, iron: 3, potassium: 520 },
};

export const SIM = {
  timeline: [
    { minute: 0, glucose: 92, insulin: 6, energy: 72 },
    { minute: 30, glucose: 148, insulin: 38, energy: 84 },
    { minute: 60, glucose: 171, insulin: 64, energy: 80 },
    { minute: 90, glucose: 139, insulin: 71, energy: 66 },
    { minute: 120, glucose: 104, insulin: 35, energy: 55 },
    { minute: 150, glucose: 84, insulin: 14, energy: 50 },
    { minute: 180, glucose: 90, insulin: 8, energy: 58 },
  ],
  organStress: { brain: 3, heart: 2, liver: 4, gut: 3, pancreas: 7 },
  microbiome: {
    diversityScore: 61, prebioticScore: 48, probioticScore: 55,
    bacterialShifts: [{ name: 'Lactobacillus', change: 'increase', category: 'beneficial', mechanism: 'Fermented batter supplies lactic acid bacteria' }],
    scfaProduction: { butyrate: 'increase', acetate: 'stable' },
    inflammation: { level: 'low', markers: ['CRP'] },
    overallTrend: 'stable',
  },
  cognitive: {
    timeline: Array.from({ length: 9 }, (_, h) => ({ hour: h, clarityScore: [80, 86, 70, 62, 68, 74, 76, 75, 74][h], reactionTime: [0, -5, 12, 20, 10, 4, 2, 2, 2][h], mood: ['energized', 'energized', 'stable', 'brain_fog', 'stable', 'stable', 'stable', 'stable', 'stable'][h] })),
    brainFogRisk: { probability: 42, onset: '2 hours', trigger: 'post-peak glucose dip' },
    optimalWindows: { deepWork: 'Now - 1hr', creative: '3hr - 5hr', meetings: 'Avoid 2hr - 3hr' },
    summary: 'Sharp first hour, a dip around hour three.',
  },
  circadian: { timingScore: 74, melatoninSuppression: 5, sleepQualityPrediction: 'Unaffected', energyImpact: 'Moderate', optimalWindow: '12:00-14:00', recommendation: 'Fine as lunch.' },
  analysis: 'Moderate glycaemic load. The potato filling and rice batter drive a peak near 170 mg/dL at one hour.',
  interventions: ['Walk for 10 minutes after eating.', 'Add a bowl of sambar for protein and fibre.', 'Eat the chutney first, then the dosa.'],
};

export const completion = (content: string) => ({ id: 'x', object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }] });
