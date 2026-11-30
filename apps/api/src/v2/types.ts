export type Category = 'Grammaire' | 'Conjugaison' | 'Orthographe';

/** Champs communs à tous les exercices. */
type Base = {
  /** Identifiant stable : `<leçon>:<numéro>`. */
  id: string;
  /** Mise en situation affichée au-dessus de la phrase (« Courriel à un client »). */
  situation?: string;
  explanation: string;
  /** Vrai quand les majuscules comptent dans la correction (leçon sur les majuscules). */
  strictCase?: boolean;
};

export type QcmExercise = Base & {
  type: 'qcm';
  /** Phrase avec « ___ » à l'emplacement du mot manquant. */
  sentence: string;
  options: string[];
  answer: string;
};

export type GapExercise = Base & {
  type: 'trous';
  sentence: string;
  hint: string;
  answers: string[];
};

export type FixExercise = Base & {
  type: 'correction';
  sentence: string;
  answers: string[];
};

export type ConjugationExercise = Base & {
  type: 'conjugaison';
  /** Phrase avec « ___ » ; le verbe à conjuguer est donné à part. */
  sentence: string;
  verb: string;
  tense: string;
  /** Pronom ou sujet ; une réponse précédée de ce sujet est aussi acceptée. */
  person: string;
  answers: string[];
};

export type RephraseExercise = Base & {
  type: 'reformulation';
  sentence: string;
  /** Tournures proposées ; la réponse doit en contenir au moins deux. */
  keywords: string[];
  /** Mots du registre courant interdits dans la réponse. */
  forbidden: string[];
  model: string;
};

export type Exercise = QcmExercise | GapExercise | FixExercise | ConjugationExercise | RephraseExercise;

export type ConjugationRow = { person: string; stem: string; ending: string; note?: string };

/**
 * Leçon au nouveau format. Les textes acceptent une mise en forme minimale :
 * **gras**, et les retours à la ligne.
 */
export type Lesson = {
  id: string;
  act: number;
  category: Category;
  minutes: number;
  title: { lead: string; main: string };
  hook: { label: string; quote: string; comment: string };
  rule: string;
  why: string;
  table?: { title: string; rows: ConjugationRow[] };
  examples: { sentence: string; note: string; ok: boolean }[];
  pitfalls: string[];
  tip: string;
  deeper: { title: string; source?: string; body: string };
  exercises: Exercise[];
};

export type Scene = { id: string; category: Category; lead: string; main: string };
export type Act = { number: number; name: string; scenes: Scene[] };

/** Exercice tel qu'envoyé au téléphone : sans les réponses. */
export type PublicExercise =
  | Omit<QcmExercise, 'answer' | 'explanation'>
  | Omit<GapExercise, 'answers' | 'explanation'>
  | Omit<FixExercise, 'answers' | 'explanation'>
  | Omit<ConjugationExercise, 'answers' | 'explanation'>
  | Omit<RephraseExercise, 'forbidden' | 'model' | 'explanation'>;

export function publicExercise(exercise: Exercise): PublicExercise {
  switch (exercise.type) {
    case 'qcm': {
      const { answer: _a, explanation: _e, ...rest } = exercise;
      return rest;
    }
    case 'reformulation': {
      const { forbidden: _f, model: _m, explanation: _e, ...rest } = exercise;
      return rest;
    }
    default: {
      const { answers: _a, explanation: _e, ...rest } = exercise;
      return rest;
    }
  }
}

export function publicLesson(lesson: Lesson) {
  const { exercises, ...rest } = lesson;
  return { ...rest, exerciseCount: exercises.length };
}
