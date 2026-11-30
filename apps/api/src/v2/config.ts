/**
 * Réglages de l'économie du jeu, réunis ici pour être ajustés facilement.
 */
export const ECONOMY = {
  energy: {
    max: 25,
    /** Coût d'une étape selon le type de séance. La règle d'une leçon compte pour une étape. */
    stepCost: { lesson: 3, review: 1, challenge: 2 },
    comboEvery: 10,
    comboBonus: 5,
    ad: { enabled: false, amount: 10, perDay: 3 },
  },
  gems: {
    lessonFirst: 10,
    perfectBonus: 5,
    challengePassed: 50,
    levelUp: 40,
  },
  shop: {
    energy_10: { price: 150, energy: 10 },
    energy_full: { price: 350, energy: 'full' as const },
    freeze: { price: 200 },
  },
  freezeMax: 2,
  xp: { perCorrect: 10, replayFactor: 0.5, reviewPerCorrect: 5, challengePerCorrect: 10 },
  /** Nombre d'exercices tirés en rythme Express. */
  expressExercises: 3,
  challenge: { questions: 10, passMark: 8 },
  /** Délais successifs (en jours) avant de revoir une notion ratée. */
  reviewIntervals: [1, 3, 7, 14, 30],
  review: { notions: 3, perNotion: 2 },
  league: { cohortSize: 30, promote: 3, relegate: 3, minSizeToRelegate: 10 },
} as const;

export const LEVELS = [
  { xp: 0, title: 'Apprenti' },
  { xp: 100, title: 'Initié' },
  { xp: 250, title: 'Curieux' },
  { xp: 450, title: 'Érudit' },
  { xp: 700, title: 'Lettré' },
  { xp: 1000, title: 'Bel esprit' },
  { xp: 1400, title: 'Fine plume' },
  { xp: 1900, title: 'Grammairien' },
  { xp: 2500, title: 'Maître de la langue' },
  { xp: 3200, title: 'Académicien' },
] as const;

export const LEAGUES = ['Plume', 'Encre', 'Vélin', 'Lettres', 'Académie'] as const;

export type QuestKind = 'correct' | 'perfect' | 'xp' | 'lessons' | 'reviews' | 'combo';

/** Réserve des quêtes du jour ; trois sont tirées chaque jour. */
export const QUEST_POOL: { kind: QuestKind; target: number; label: string; gems: number }[] = [
  { kind: 'correct', target: 15, label: 'Réussir 15 réponses', gems: 20 },
  { kind: 'perfect', target: 1, label: 'Une leçon sans faute', gems: 30 },
  { kind: 'xp', target: 50, label: 'Gagner 50 XP', gems: 20 },
  { kind: 'lessons', target: 2, label: 'Terminer 2 séances', gems: 25 },
  { kind: 'reviews', target: 1, label: 'Faire une révision', gems: 20 },
  { kind: 'combo', target: 10, label: '10 bonnes réponses d’affilée', gems: 30 },
  { kind: 'correct', target: 25, label: 'Réussir 25 réponses', gems: 30 },
];
export const QUEST_ENERGY_REWARD = 5;

export type AchievementKind = 'streak' | 'acts' | 'correct' | 'perfect';

export const ACHIEVEMENTS: { kind: AchievementKind; label: (n: number) => string; tiers: { target: number; gems: number }[] }[] = [
  { kind: 'streak', label: (n) => `Série de ${n} jours`, tiers: [{ target: 7, gems: 50 }, { target: 30, gems: 100 }, { target: 100, gems: 200 }] },
  { kind: 'acts', label: (n) => (n > 1 ? `${n} actes terminés` : 'Premier acte terminé'), tiers: [{ target: 1, gems: 50 }, { target: 4, gems: 150 }, { target: 8, gems: 300 }] },
  { kind: 'correct', label: (n) => `${n} bonnes réponses`, tiers: [{ target: 100, gems: 30 }, { target: 500, gems: 80 }, { target: 1000, gems: 150 }] },
  { kind: 'perfect', label: (n) => `${n} leçons sans faute`, tiers: [{ target: 5, gems: 30 }, { target: 20, gems: 80 }, { target: 50, gems: 150 }] },
];

/** Coffre de fin d'acte, récupérable après le défi réussi. */
export const ACT_CHEST = { gems: 60, energy: 10 };
