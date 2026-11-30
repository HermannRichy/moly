import { notificationTexts, type NotificationState } from '@/data/notifications';

/** Une notification locale à programmer. */
export type PlannedReminder = { at: Date; kind: NotificationState; title: string; body: string };

export type PlanInput = {
  now: Date;
  /** Heure du rappel choisie par l'élève, en minutes après minuit (heure locale). */
  reminderMinutes: number;
  doneToday: boolean;
  streak: number;
};

/** Relance de soirée : 19 h 30, ou 2 h 30 après le rappel s'il est tardif, jamais après 20 h 45. */
const relanceMinutes = (reminder: number) => Math.max(19 * 60 + 30, reminder + 150);
const DANGER = [21 * 60, 22 * 60, 23 * 60, 23 * 60 + 30, 23 * 60 + 45];
const DAYS_AHEAD = 7;
const ABSENCE_DAYS = 3;

function at(day: Date, minutes: number) {
  const d = new Date(day);
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}

function text(kind: NotificationState, index: number, streak: number) {
  const list = notificationTexts[kind];
  const item = list[index % list.length];
  const fill = (s: string) => s.replaceAll('{serie}', String(streak));
  return { title: fill(item.title), body: fill(item.body) };
}

/**
 * Calcule les notifications des 7 prochains jours. Elles sont recalculées à chaque ouverture de l'app
 * et à chaque leçon terminée : une notification n'est donc jamais envoyée pour un jour déjà joué.
 */
export function planReminders({ now, reminderMinutes, doneToday, streak }: PlanInput): PlannedReminder[] {
  const plan: PlannedReminder[] = [];
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const push = (date: Date, kind: NotificationState, index: number, serie = streak) => {
    if (date.getTime() > now.getTime() + 30_000) plan.push({ at: date, kind, ...text(kind, index, serie) });
  };

  for (let d = 0; d < DAYS_AHEAD; d++) {
    if (d === 0 && doneToday) continue;
    const day = new Date(today);
    day.setDate(today.getDate() + d);

    // Après 3 jours sans ouvrir l'app, le rappel devient un message de retour.
    if (d === ABSENCE_DAYS) {
      push(at(day, reminderMinutes), 'retour', d);
      continue;
    }
    push(at(day, reminderMinutes), 'rappel', d);
    if (d < ABSENCE_DAYS) {
      const relance = relanceMinutes(reminderMinutes);
      if (relance <= 20 * 60 + 45) push(at(day, relance), 'relance', d);
    }

    // Série en péril : aujourd'hui si la leçon manque, demain si la série vient d'être prolongée.
    const serie = d === 0 ? streak : d === 1 && doneToday ? streak : 0;
    if (serie > 0) {
      DANGER.forEach((minutes, i) => push(at(day, minutes), i < 2 ? 'serieEnDanger' : 'serieDerniereMinute', i < 2 ? i : i - 2, serie));
    }
  }
  return plan.sort((a, b) => a.at.getTime() - b.at.getTime());
}
