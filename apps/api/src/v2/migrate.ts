import { and, eq, sql } from 'drizzle-orm';
import type { PgDatabase } from 'drizzle-orm/pg-core';

import { WRITTEN_LESSONS } from './lessons/index.js';
import { v2Lessons } from './schema.js';
import type { Lesson } from './types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PgDatabase<any, any>;

/** À incrémenter à chaque modification des leçons rédigées, pour les réimporter. */
export const CONTENT_V2_VERSION = '2';

const STATEMENTS = [
  `create table if not exists meta (key text primary key, value text not null)`,
  `create table if not exists players (
    id text primary key, name text not null default '', timezone text not null default 'UTC',
    onboarded boolean not null default false, reminder_minutes integer not null default 450, pace text not null default 'complet',
    energy integer not null default 25, energy_day text, gems integer not null default 0, freezes integer not null default 0,
    combo integer not null default 0, streak integer not null default 0, best_streak integer not null default 0,
    last_lesson_day text, xp integer not null default 0, premium boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists v2_lessons (
    id text primary key, act integer not null, status text not null default 'published',
    edited boolean not null default false, data jsonb not null, updated_at timestamptz not null default now()
  )`,
  `create table if not exists sessions (
    id text primary key, user_id text not null, kind text not null, lesson_id text, act integer,
    exercise_ids jsonb not null, completed boolean not null default false, started_at timestamptz not null default now()
  )`,
  `create table if not exists answers (
    id serial primary key, session_id text not null, user_id text not null, lesson_id text not null,
    exercise_id text not null, category text not null, correct boolean not null, given text not null,
    created_at timestamptz not null default now(),
    constraint answers_session_exercise unique (session_id, exercise_id)
  )`,
  `create index if not exists answers_user on answers (user_id, lesson_id)`,
  `create table if not exists review_items (
    user_id text not null, lesson_id text not null, box integer not null default 0, due_day text not null,
    lapses integer not null default 0, primary key (user_id, lesson_id)
  )`,
  `create table if not exists lesson_progress (
    user_id text not null, lesson_id text not null, perfect boolean not null default false,
    attempts integer not null default 1, primary key (user_id, lesson_id)
  )`,
  `create table if not exists act_progress (
    user_id text not null, act integer not null, passed boolean not null default false,
    best integer not null default 0, primary key (user_id, act)
  )`,
  `create table if not exists daily_stats (
    user_id text not null, day text not null, answered integer not null default 0, correct integer not null default 0,
    xp integer not null default 0, sessions integer not null default 0, perfect integer not null default 0,
    reviews integer not null default 0, best_combo integer not null default 0, ads integer not null default 0,
    primary key (user_id, day)
  )`,
  `create table if not exists streak_days (user_id text not null, day text not null, kind text not null, primary key (user_id, day))`,
  `create table if not exists claims (user_id text not null, key text not null, created_at timestamptz not null default now(), primary key (user_id, key))`,
  `create table if not exists league_entries (
    user_id text not null, week text not null, tier integer not null, cohort integer not null,
    xp integer not null default 0, primary key (user_id, week)
  )`,
  `create index if not exists league_cohort on league_entries (week, cohort)`,
];

/** Crée les tables v2 et importe les leçons rédigées, sans écraser celles modifiées par un expert. */
export async function ensureV2(db: Db, lessons: Lesson[] = WRITTEN_LESSONS, version = CONTENT_V2_VERSION): Promise<void> {
  for (const statement of STATEMENTS) await db.execute(sql.raw(statement));
  const rows = (await db.execute(sql`select value from meta where key = 'content_v2_version'`)) as unknown as
    | { rows: { value: string }[] }
    | { value: string }[];
  const list = Array.isArray(rows) ? rows : rows.rows;
  if (list[0]?.value === version) return;
  for (const lesson of lessons) {
    await db.insert(v2Lessons).values({ id: lesson.id, act: lesson.act, data: lesson }).onConflictDoNothing();
    await db
      .update(v2Lessons)
      .set({ act: lesson.act, data: lesson, updatedAt: new Date() })
      .where(and(eq(v2Lessons.id, lesson.id), eq(v2Lessons.edited, false)));
  }
  await db.execute(
    sql`insert into meta (key, value) values ('content_v2_version', ${version}) on conflict (key) do update set value = ${version}`,
  );
}
