import { API_URL } from '@/config';

export type Category = 'Grammaire' | 'Conjugaison' | 'Orthographe';
export type Reward = { gems: number; energy: number };

export type Me = {
  name: string;
  onboarded: boolean;
  reminderMinutes: number;
  pace: 'express' | 'complet';
  timezone: string;
  today: string;
  energy: {
    value: number;
    max: number;
    premium: boolean;
    refillInSeconds: number;
    stepCost: { lesson: number; review: number; challenge: number };
    comboEvery: number;
    combo: number;
  };
  gems: number;
  freezes: { count: number; max: number };
  streak: { count: number; best: number; doneToday: boolean; days: { day: string; kind: 'lesson' | 'freeze' | null }[] };
  xp: number;
  level: { level: number; title: string; current: number; needed: number | null };
  quests: { key: string; label: string; value: number; target: number; reward: Reward; claimed: boolean }[];
  pendingRewards: { key: string; label: string; reward: Reward }[];
  savedExpressions: string[];
  shop: { energy_10: number; energy_full: number; freeze: number; adsEnabled: boolean };
  reviews: { due: number };
};

export type SceneState = 'soon' | 'done' | 'perfect' | 'current' | 'locked';
export type Scene = {
  id: string;
  number: number;
  category: Category;
  title: { lead: string; main: string };
  minutes: number | null;
  energyCost: number;
  state: SceneState;
};
export type Act = {
  number: number;
  name: string;
  unlocked: boolean;
  challenge: { state: 'passed' | 'ready' | 'locked'; questions: number; passMark: number; energyCost: number };
  scenes: Scene[];
};

export type Lesson = {
  id: string;
  act: number;
  category: Category;
  minutes: number;
  title: { lead: string; main: string };
  hook: { label: string; quote: string; comment: string };
  rule: string;
  why: string;
  table?: { title: string; rows: { person: string; stem: string; ending: string; note?: string }[] };
  examples: { sentence: string; note: string; ok: boolean }[];
  pitfalls: string[];
  tip: string;
  deeper: { title: string; source?: string; body: string };
};

type ExerciseBase = { id: string; lessonId: string; situation?: string; sentence: string };
export type Exercise =
  | (ExerciseBase & { type: 'qcm'; options: string[] })
  | (ExerciseBase & { type: 'trous'; hint: string })
  | (ExerciseBase & { type: 'correction' })
  | (ExerciseBase & { type: 'conjugaison'; verb: string; tense: string; person: string })
  | (ExerciseBase & { type: 'reformulation'; keywords: string[] });

export type SessionKind = 'lesson' | 'review' | 'challenge';
export type Session = {
  sessionId: string;
  kind: SessionKind;
  lesson: Lesson | null;
  exercises: Exercise[];
  stepCost: number;
  energyNeeded: number;
  energy: number;
};
export type AnswerResult = { correct: boolean; expected: string; explanation: string; energy: number; combo: number; comboBonus: number };
export type Outcome = {
  kind: SessionKind;
  correct: number;
  total: number;
  percent: number;
  xp: number;
  gems: number;
  streak: number;
  streakExtended: boolean;
  newLevel: { level: number; title: string } | null;
  passed: boolean | null;
};
export type League = {
  tier: number;
  tierName: string;
  tiers: string[];
  daysLeft: number;
  promote: number;
  relegate: number;
  entries: { rank: number; name: string; xp: number; me: boolean }[];
};
export type Stats = {
  categories: { category: Category; total: number; correct: number; rate: number }[];
  weak: { lessonId: string; title: string; rate: number }[];
  achievements: { key: string; label: string; kind: string; value: number; target: number; reward: Reward; reached: boolean; claimed: boolean }[];
};
export type ReviewItem = { lessonId: string; title: string; category: Category; dueDay: string; inDays: number; step: number; lapses: number };
export type ReviewPlan = { today: string; steps: number[]; due: ReviewItem[]; upcoming: ReviewItem[]; perSession: number };
export type LessonStatus = 'draft' | 'review' | 'validated' | 'published';
type AdminBase = { id: string; situation?: string; explanation: string; strictCase?: boolean; sentence: string };
export type AdminExercise =
  | (AdminBase & { type: 'qcm'; options: string[]; answer: string })
  | (AdminBase & { type: 'trous'; hint: string; answers: string[] })
  | (AdminBase & { type: 'correction'; answers: string[] })
  | (AdminBase & { type: 'conjugaison'; verb: string; tense: string; person: string; answers: string[] })
  | (AdminBase & { type: 'reformulation'; keywords: string[]; forbidden: string[]; model: string });
export type AdminLesson = Lesson & { exercises: AdminExercise[] };
export type AdminList = {
  acts: { number: number; name: string; lessons: { id: string; number: number; category: Category; title: string; status: LessonStatus | 'missing'; edited: boolean; answers: number; rate: number }[] }[];
  counts: Record<LessonStatus, number>;
  totals: { players: number; answers: number; rate: number };
};
export type AdminDetail = {
  lesson: AdminLesson;
  status: LessonStatus;
  edited: boolean;
  updatedAt: string;
  hasSource: boolean;
  stats: { answers: number; rate: number; exercises: { id: string; answers: number; rate: number; frequentMistakes: { given: string; count: number }[] }[] };
};
export type Expression = { id: string; term: string; nature: string; definition: string; example: string; saved: boolean };

/** Erreur renvoyée par l'API, avec son code (« energy », « gems »…) et ses détails. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public details: Record<string, unknown>,
  ) {
    super(code);
  }
}

export type TokenGetter = () => Promise<string | null>;

export async function request<T>(getToken: TokenGetter, path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await getToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      const { error, ...details } = data;
      throw new ApiError(response.status, typeof error === 'string' ? error : 'http_error', details);
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'network', {});
  } finally {
    clearTimeout(timer);
  }
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}
