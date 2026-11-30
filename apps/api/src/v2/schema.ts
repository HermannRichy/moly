import { boolean, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, unique } from 'drizzle-orm/pg-core';

import type { Lesson } from './types.js';

/** État de jeu d'un utilisateur. */
export const players = pgTable('players', {
  id: text('id').primaryKey(),
  name: text('name').notNull().default(''),
  timezone: text('timezone').notNull().default('UTC'),
  onboarded: boolean('onboarded').notNull().default(false),
  reminderMinutes: integer('reminder_minutes').notNull().default(450),
  pace: text('pace').notNull().default('complet'),
  energy: integer('energy').notNull().default(25),
  energyDay: text('energy_day'),
  gems: integer('gems').notNull().default(0),
  freezes: integer('freezes').notNull().default(0),
  combo: integer('combo').notNull().default(0),
  streak: integer('streak').notNull().default(0),
  bestStreak: integer('best_streak').notNull().default(0),
  lastLessonDay: text('last_lesson_day'),
  xp: integer('xp').notNull().default(0),
  premium: boolean('premium').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const v2Lessons = pgTable('v2_lessons', {
  id: text('id').primaryKey(),
  act: integer('act').notNull(),
  status: text('status').notNull().default('published'),
  /** Vrai dès qu'un expert a modifié la leçon : l'import automatique ne l'écrase plus. */
  edited: boolean('edited').notNull().default(false),
  data: jsonb('data').$type<Lesson>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  kind: text('kind').notNull(),
  lessonId: text('lesson_id'),
  act: integer('act'),
  exerciseIds: jsonb('exercise_ids').$type<string[]>().notNull(),
  completed: boolean('completed').notNull().default(false),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Mémoire : chaque réponse donnée, juste ou fausse. */
export const answers = pgTable(
  'answers',
  {
    id: serial('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    userId: text('user_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    exerciseId: text('exercise_id').notNull(),
    category: text('category').notNull(),
    correct: boolean('correct').notNull(),
    given: text('given').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('answers_session_exercise').on(t.sessionId, t.exerciseId)],
);

export const reviewItems = pgTable(
  'review_items',
  {
    userId: text('user_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    box: integer('box').notNull().default(0),
    dueDay: text('due_day').notNull(),
    lapses: integer('lapses').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
);

export const lessonProgress = pgTable(
  'lesson_progress',
  {
    userId: text('user_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    perfect: boolean('perfect').notNull().default(false),
    attempts: integer('attempts').notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
);

export const actProgress = pgTable(
  'act_progress',
  {
    userId: text('user_id').notNull(),
    act: integer('act').notNull(),
    passed: boolean('passed').notNull().default(false),
    best: integer('best').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.act] })],
);

export const dailyStats = pgTable(
  'daily_stats',
  {
    userId: text('user_id').notNull(),
    day: text('day').notNull(),
    answered: integer('answered').notNull().default(0),
    correct: integer('correct').notNull().default(0),
    xp: integer('xp').notNull().default(0),
    sessions: integer('sessions').notNull().default(0),
    perfect: integer('perfect').notNull().default(0),
    reviews: integer('reviews').notNull().default(0),
    bestCombo: integer('best_combo').notNull().default(0),
    ads: integer('ads').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export const streakDays = pgTable(
  'streak_days',
  {
    userId: text('user_id').notNull(),
    day: text('day').notNull(),
    /** « lesson » : au moins une séance terminée ; « freeze » : jour sauvé par un gel. */
    kind: text('kind').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

/** Récompenses déjà récupérées (quêtes, succès, niveaux, coffres d'acte). */
export const claims = pgTable(
  'claims',
  {
    userId: text('user_id').notNull(),
    key: text('key').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })],
);

export const leagueEntries = pgTable(
  'league_entries',
  {
    userId: text('user_id').notNull(),
    week: text('week').notNull(),
    tier: integer('tier').notNull(),
    cohort: integer('cohort').notNull(),
    xp: integer('xp').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.week] })],
);

export const v2Schema = { players, v2Lessons, sessions, answers, reviewItems, lessonProgress, actProgress, dailyStats, streakDays, claims, leagueEntries };
