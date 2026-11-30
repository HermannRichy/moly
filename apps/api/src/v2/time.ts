const DAY_MS = 86_400_000;

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function parts(date: Date, tz: string) {
  const zone = isValidTimeZone(tz) ? tz : 'UTC';
  const out: Record<string, string> = {};
  for (const p of new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)) {
    out[p.type] = p.value;
  }
  return out;
}

/** Date du jour (AAAA-MM-JJ) dans le fuseau de l'utilisateur. */
export function localDay(date: Date, tz: string): string {
  const p = parts(date, tz);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Secondes restantes avant minuit, heure de l'utilisateur. */
export function secondsToMidnight(date: Date, tz: string): number {
  const p = parts(date, tz);
  return 86_400 - (Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second));
}

function toUtc(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(day: string, n: number): string {
  return new Date(toUtc(day) + n * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/** Lundi (UTC) de la semaine en cours : la ligue est commune à tous les fuseaux. */
export function weekStart(date: Date): string {
  const day = date.toISOString().slice(0, 10);
  const weekday = (new Date(toUtc(day)).getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

/** Jours restants dans la semaine de ligue, aujourd'hui compris. */
export function daysLeftInWeek(date: Date): number {
  return 7 - daysBetween(weekStart(date), date.toISOString().slice(0, 10));
}
