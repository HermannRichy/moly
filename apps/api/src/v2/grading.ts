import type { Exercise } from './types.js';

/** Met deux réponses sur un pied d'égalité : casse, apostrophes, guillemets, espaces et ponctuation finale. */
export function normalize(value: string, keepCase = false): string {
  const text = value.normalize('NFC');
  return (keepCase ? text : text.toLowerCase())
    .replace(/[’‘`´]/g, "'")
    .replace(/[«»“”"]/g, '')
    .replace(/[  ]/g, ' ')
    .replace(/\s+([,;:!?.])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s.!?…]+$/g, '')
    .trim();
}

function words(value: string): string[] {
  return normalize(value)
    .replace(/[,;:!?.'()-]/g, ' ')
    .split(' ')
    .filter(Boolean);
}

function containsTerm(text: string, term: string): boolean {
  const t = normalize(term);
  if (!t) return false;
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, 'u').test(normalize(text));
}

export type Grade = { correct: boolean; expected: string };

export function grade(exercise: Exercise, answer: string): Grade {
  const keep = exercise.strictCase === true;
  const norm = (v: string) => normalize(v, keep);
  const given = norm(answer);
  switch (exercise.type) {
    case 'qcm':
      return { correct: given === norm(exercise.answer), expected: exercise.answer };
    case 'trous':
    case 'correction':
      return { correct: given.length > 0 && exercise.answers.some((a) => norm(a) === given), expected: exercise.answers[0] };
    case 'conjugaison': {
      const person = norm(exercise.person);
      const ok = exercise.answers.some((a) => {
        const n = norm(a);
        return given === n || given === `${person} ${n}` || given === `${person}${n}`;
      });
      return { correct: given.length > 0 && ok, expected: exercise.answers[0] };
    }
    case 'reformulation': {
      const source = normalize(exercise.sentence);
      const count = words(answer).length;
      const modelCount = words(exercise.model).length;
      const hits = exercise.keywords.filter((k) => containsTerm(answer, k)).length;
      const ok =
        given.length > 0 &&
        given !== source &&
        !given.includes(source) &&
        hits >= Math.min(2, exercise.keywords.length) &&
        !exercise.forbidden.some((f) => containsTerm(answer, f)) &&
        count >= Math.ceil(modelCount * 0.6) &&
        count <= modelCount * 2 + 2;
      return { correct: ok, expected: exercise.model };
    }
  }
}
