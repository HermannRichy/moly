import { findScene } from '../curriculum.js';
import type { ConjugationRow, Exercise, Lesson } from '../types.js';

/**
 * Raccourcis d'écriture des leçons. Les identifiants d'exercice (`leçon:n`), l'acte,
 * la catégorie et le titre sont déduits du programme (curriculum.ts).
 */
type Draft = Exercise extends infer E ? (E extends Exercise ? Omit<E, 'id'> : never) : never;

/** QCM : la phrase contient « ___ ». */
export const q = (situation: string, sentence: string, options: string[], answer: string, explanation: string): Draft => ({
  type: 'qcm',
  situation,
  sentence,
  options,
  answer,
  explanation,
});

/** Texte à trous : la phrase contient « ___ ». */
export const t = (situation: string, sentence: string, hint: string, answers: string | string[], explanation: string): Draft => ({
  type: 'trous',
  situation,
  sentence,
  hint,
  answers: Array.isArray(answers) ? answers : [answers],
  explanation,
});

/** Correction : réécrire la phrase sans faute. */
export const c = (situation: string, sentence: string, answers: string | string[], explanation: string): Draft => ({
  type: 'correction',
  situation,
  sentence,
  answers: Array.isArray(answers) ? answers : [answers],
  explanation,
});

/** Conjugaison : la phrase contient « ___ ». */
export const j = (situation: string, sentence: string, verb: string, tense: string, person: string, answers: string | string[], explanation: string): Draft => ({
  type: 'conjugaison',
  situation,
  sentence,
  verb,
  tense,
  person,
  answers: Array.isArray(answers) ? answers : [answers],
  explanation,
});

/** Reformulation en registre soutenu : le modèle contient toutes les tournures proposées. */
export const r = (situation: string, sentence: string, keywords: string[], forbidden: string[], model: string, explanation: string): Draft => ({
  type: 'reformulation',
  situation,
  sentence,
  keywords,
  forbidden,
  model,
  explanation,
});

/** Rend la correction sensible aux majuscules. */
export const strict = (e: Draft): Draft => ({ ...e, strictCase: true }) as Draft;

/** Ligne de tableau de conjugaison : « je|parl|e ». */
export const row = (person: string, stem: string, ending: string, note?: string): ConjugationRow => (note ? { person, stem, ending, note } : { person, stem, ending });

type LessonDraft = {
  id: string;
  minutes?: number;
  hook: [label: string, quote: string, comment: string];
  rule: string;
  why: string;
  table?: { title: string; rows: ConjugationRow[] };
  examples: [sentence: string, note: string, ok: boolean][];
  pitfalls: string[];
  tip: string;
  deeper: [title: string, source: string, body: string];
  ex: Draft[];
};

export function lesson(d: LessonDraft): Lesson {
  const found = findScene(d.id);
  if (!found) throw new Error(`Leçon hors programme : ${d.id}`);
  const { act, scene } = found;
  return {
    id: d.id,
    act: act.number,
    category: scene.category,
    minutes: d.minutes ?? 5,
    title: { lead: scene.lead, main: scene.main },
    hook: { label: d.hook[0], quote: d.hook[1], comment: d.hook[2] },
    rule: d.rule,
    why: d.why,
    ...(d.table ? { table: d.table } : {}),
    examples: d.examples.map(([sentence, note, ok]) => ({ sentence, note, ok })),
    pitfalls: d.pitfalls,
    tip: d.tip,
    deeper: { title: d.deeper[0], source: d.deeper[1], body: d.deeper[2] },
    exercises: d.ex.map((e, i) => ({ ...e, id: `${d.id}:${i + 1}` }) as Exercise),
  };
}
