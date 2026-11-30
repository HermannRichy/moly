import type { Lesson } from '../types.js';
import { acte1 } from './acte1.js';
import { acte2 } from './acte2.js';

/** Leçons rédigées, importées en base au démarrage. */
export const WRITTEN_LESSONS: Lesson[] = [...acte1, ...acte2];
