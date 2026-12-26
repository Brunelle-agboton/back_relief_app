import { startOfWeek } from './progress';

/**
 * Objectifs et badges de l'écran Progression.
 *
 * Tout est déduit de l'historique des pauses terminées (date, heure,
 * exercice) : rien n'est stocké. Les points sont donc recalculés à chaque
 * lecture et restent cohérents avec l'historique. Le jour où des points
 * pourront être dépensés (onglet Récompenses), il faudra les enregistrer.
 *
 * Une « pause » est ici un exercice terminé, comme pour le compteur
 * « Pauses du jour » de l'accueil.
 */
export const WEEKLY_GOAL = { target: 5, points: 50 } as const;

export const BADGES = [
  {
    id: 'regular',
    title: 'Régulier',
    description: 'Faire 5 pauses avant midi',
    points: 20,
    target: 5,
  },
  {
    id: 'persistent',
    title: 'Persévérant',
    description: '7 jours consécutifs',
    points: 30,
    target: 7,
  },
  {
    id: 'explorer',
    title: 'Explorateur',
    description: 'Essayer 3 exercices différents',
    points: 15,
    target: 3,
  },
] as const;

export type BadgeId = (typeof BADGES)[number]['id'];

export interface CompletedPause {
  at: Date;
  exerciseId?: string | null;
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Numéro de semaine ISO 8601 (la semaine 1 contient le premier jeudi). */
export function isoWeekNumber(date: Date): number {
  const target = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const day = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstDay = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDay + 3);
  return (
    1 + Math.round((target.getTime() - firstThursday.getTime()) / 604800000)
  );
}

/** Plus longue suite de jours consécutifs comptant au moins une pause. */
export function bestStreak(pauses: CompletedPause[]): number {
  const days = [...new Set(pauses.map((pause) => dayKey(pause.at)))]
    .map((key) => {
      const [year, month, day] = key.split('-').map(Number);
      return new Date(year, month, day).getTime();
    })
    .sort((a, b) => a - b);

  let best = 0;
  let run = 0;
  let previous: number | null = null;
  for (const day of days) {
    // Comparaison par date civile : un changement d'heure ne casse pas la série.
    const expected =
      previous === null
        ? null
        : new Date(
            new Date(previous).getFullYear(),
            new Date(previous).getMonth(),
            new Date(previous).getDate() + 1,
          ).getTime();
    run = expected !== null && day === expected ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export function computeGoals(pauses: CompletedPause[], now: Date = new Date()) {
  const weekStart = startOfWeek(now).getTime();

  // Objectif de la semaine en cours.
  const thisWeek = pauses.filter(
    (pause) => pause.at.getTime() >= weekStart,
  ).length;

  // Semaines où l'objectif a été atteint, semaine en cours comprise.
  const perWeek = new Map<number, number>();
  for (const pause of pauses) {
    const key = startOfWeek(pause.at).getTime();
    perWeek.set(key, (perWeek.get(key) ?? 0) + 1);
  }
  const weeksReached = [...perWeek.values()].filter(
    (count) => count >= WEEKLY_GOAL.target,
  ).length;

  const progressById: Record<BadgeId, number> = {
    regular: pauses.filter((pause) => pause.at.getHours() < 12).length,
    persistent: bestStreak(pauses),
    explorer: new Set(
      pauses
        .map((pause) => pause.exerciseId)
        .filter((id): id is string => Boolean(id)),
    ).size,
  };

  const badges = BADGES.map((badge) => {
    const progress = Math.min(progressById[badge.id], badge.target);
    return { ...badge, progress, done: progress >= badge.target };
  });

  const points =
    badges
      .filter((badge) => badge.done)
      .reduce((sum, badge) => sum + badge.points, 0) +
    weeksReached * WEEKLY_GOAL.points;

  return {
    points,
    week: {
      number: isoWeekNumber(now),
      done: Math.min(thisWeek, WEEKLY_GOAL.target),
      target: WEEKLY_GOAL.target,
      points: WEEKLY_GOAL.points,
    },
    badges,
  };
}
