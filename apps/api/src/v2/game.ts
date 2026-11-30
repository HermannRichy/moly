import { ACHIEVEMENTS, ECONOMY, LEVELS, QUEST_POOL } from './config.js';

export function levelOf(xp: number) {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) index = i;
  const next = LEVELS[index + 1];
  return {
    level: index + 1,
    title: LEVELS[index].title,
    current: xp - LEVELS[index].xp,
    needed: next ? next.xp - LEVELS[index].xp : null,
  };
}

/** Trois quêtes par jour, tirées de façon déterministe à partir de la date. */
export function questsFor(day: string) {
  let seed = 0;
  for (const ch of day) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const picked: number[] = [];
  let i = 0;
  // Le pas 3 parcourt toute la réserve tant que sa taille n'est pas un multiple de 3.
  while (picked.length < 3 && i < QUEST_POOL.length * 3) {
    const index = (seed + i * 3) % QUEST_POOL.length;
    const kind = QUEST_POOL[index].kind;
    if (!picked.includes(index) && !picked.some((p) => QUEST_POOL[p].kind === kind)) picked.push(index);
    i++;
  }
  return picked.map((index, slot) => ({ key: `quest:${day}:${slot}`, ...QUEST_POOL[index] }));
}

export function achievementTiers() {
  return ACHIEVEMENTS.flatMap((a) =>
    a.tiers.map((tier) => ({ key: `ach:${a.kind}:${tier.target}`, kind: a.kind, target: tier.target, gems: tier.gems, label: a.label(tier.target) })),
  );
}

/** Nouvelle case de révision après une séance : on avance si tout est juste, sinon on repart du début. */
export function nextReviewBox(box: number, success: boolean): { box: number; inDays: number; mastered: boolean } {
  const intervals = ECONOMY.reviewIntervals;
  if (!success) return { box: 0, inDays: intervals[0], mastered: false };
  const next = box + 1;
  if (next >= intervals.length) return { box: next, inDays: 0, mastered: true };
  return { box: next, inDays: intervals[next], mastered: false };
}

/** Évolution de ligue en fin de semaine, selon le rang obtenu. */
export function leagueMove(rank: number, size: number, xp: number, tier: number, maxTier: number): number {
  const { promote, relegate, minSizeToRelegate } = ECONOMY.league;
  if (xp > 0 && rank <= promote && tier < maxTier) return tier + 1;
  if (tier > 0 && (xp === 0 || (size >= minSizeToRelegate && rank > size - relegate))) return tier - 1;
  return tier;
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
