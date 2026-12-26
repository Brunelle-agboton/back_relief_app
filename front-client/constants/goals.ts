/**
 * Objectifs de l'onglet Progression, renvoyés par `GET /health/goals`.
 * Tout est déduit côté serveur de l'historique des pauses ; le parseur
 * tolère une réponse incomplète plutôt que de faire tomber l'écran.
 */
export interface GoalBadgeData {
  id: string;
  title: string;
  description: string;
  points: number;
  progress: number;
  target: number;
  done: boolean;
}

export interface Goals {
  points: number;
  week: { number: number; done: number; target: number; points: number };
  badges: GoalBadgeData[];
}

function count(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.trunc(number) : fallback;
}

export function parseGoals(payload: unknown): Goals {
  const source = (payload ?? {}) as Record<string, any>;
  const target = count(source.week?.target, 5) || 5;
  return {
    points: count(source.points),
    week: {
      number: count(source.week?.number),
      done: Math.min(count(source.week?.done), target),
      target,
      points: count(source.week?.points),
    },
    badges: Array.isArray(source.badges)
      ? source.badges
          .filter((badge: any) => typeof badge?.title === 'string')
          .map((badge: any) => {
            const badgeTarget = count(badge.target, 1) || 1;
            const progress = Math.min(count(badge.progress), badgeTarget);
            return {
              id: String(badge.id ?? badge.title),
              title: badge.title,
              description: typeof badge.description === 'string' ? badge.description : '',
              points: count(badge.points),
              progress,
              target: badgeTarget,
              done: badge.done === true || progress >= badgeTarget,
            };
          })
      : [],
  };
}

/** « 3 / 5 complétées · plus que 2 ! », ou la réussite une fois atteint. */
export function weekGoalMessage(done: number, target: number): string {
  const left = Math.max(0, target - done);
  if (left === 0) return `${done} / ${target} complétées · objectif atteint !`;
  return `${done} / ${target} complétées · plus que ${left} !`;
}
