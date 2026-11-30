import type { Lesson } from '../types.js';
import { acte1 } from './acte1.js';
import { acte1b } from './acte1b.js';
import { acte2 } from './acte2.js';
import { acte2b } from './acte2b.js';
import { acte3 } from './acte3.js';
import { acte4 } from './acte4.js';
import { acte5 } from './acte5.js';
import { acte6 } from './acte6.js';
import { acte7 } from './acte7.js';
import { acte8 } from './acte8.js';

/** Leçons rédigées, importées en base au démarrage (8 actes × 9 scènes). */
export const WRITTEN_LESSONS: Lesson[] = [...acte1, ...acte1b, ...acte2, ...acte2b, ...acte3, ...acte4, ...acte5, ...acte6, ...acte7, ...acte8];
