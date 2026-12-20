/**
 * Regroupements de l'écran Progression.
 *
 * Fonctions pures, qui reçoivent l'instant de référence : le découpage en
 * jours, semaines et mois se teste sans base ni horloge. Comme pour les
 * compteurs du jour, la journée est celle du serveur.
 */
export const PROGRESS_RANGES = ['week', 'month', 'year'] as const;
export type ProgressRange = (typeof PROGRESS_RANGES)[number];

export function isProgressRange(value: unknown): value is ProgressRange {
  return (
    typeof value === 'string' &&
    (PROGRESS_RANGES as readonly string[]).includes(value)
  );
}

const DAY_SHORT = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];
const DAY_INITIAL = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTH_SHORT = [
  'jan',
  'fév',
  'mar',
  'avr',
  'mai',
  'juin',
  'juil',
  'août',
  'sep',
  'oct',
  'nov',
  'déc',
];

export interface Bucket {
  label: string;
  /** Inclus. */
  start: Date;
  /** Exclu. */
  end: Date;
  /** Période entièrement à venir : aucune valeur ne peut y figurer. */
  future: boolean;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Lundi de la semaine en cours, à minuit. */
export function startOfWeek(now: Date): Date {
  const today = startOfDay(now);
  return addDays(today, -((today.getDay() + 6) % 7));
}

export function startOfMonth(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

/** Les sept jours de la semaine en cours, du lundi au dimanche. */
export function weekBuckets(now: Date, labels = DAY_INITIAL): Bucket[] {
  const monday = startOfWeek(now);
  return labels.map((label, index) => {
    const start = addDays(monday, index);
    return { label, start, end: addDays(start, 1), future: start > now };
  });
}

/**
 * Découpage de la courbe de douleur :
 * - `week` : les sept jours de la semaine en cours ;
 * - `month` : quatre semaines glissantes, la dernière finissant aujourd'hui ;
 * - `year` : douze mois glissants, le dernier étant le mois en cours.
 */
export function rangeBuckets(range: ProgressRange, now: Date): Bucket[] {
  if (range === 'week') return weekBuckets(now);

  if (range === 'month') {
    const tomorrow = addDays(startOfDay(now), 1);
    return [3, 2, 1, 0].map((weeksAgo, index) => {
      const end = addDays(tomorrow, -7 * weeksAgo);
      return {
        label: index === 3 ? 'Sem.' : `S-${weeksAgo}`,
        start: addDays(end, -7),
        end,
        future: false,
      };
    });
  }

  return Array.from({ length: 12 }, (_, index) => {
    const monthsAgo = 11 - index;
    const start = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    return { label: MONTH_SHORT[start.getMonth()], start, end, future: false };
  });
}

function inBucket(bucket: Bucket, at: Date): boolean {
  return at >= bucket.start && at < bucket.end;
}

/** Moyenne par période, à une décimale ; `null` s'il n'y a rien à moyenner. */
export function averagePerBucket(
  buckets: Bucket[],
  entries: { at: Date; value: number }[],
): (number | null)[] {
  return buckets.map((bucket) => {
    const values = entries
      .filter((entry) => inBucket(bucket, entry.at))
      .map((entry) => entry.value);
    if (bucket.future || values.length === 0) return null;
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    return Math.round(mean * 10) / 10;
  });
}

/** Nombre d'occurrences par période ; `null` pour une période à venir. */
export function countPerBucket(
  buckets: Bucket[],
  dates: Date[],
): (number | null)[] {
  return buckets.map((bucket) =>
    bucket.future ? null : dates.filter((at) => inBucket(bucket, at)).length,
  );
}

/**
 * Évolution en pourcentage entre la première et la dernière valeur connues.
 * `null` sans deux valeurs, ou si la première est nulle : un pourcentage
 * calculé sur zéro n'aurait pas de sens.
 */
export function trendPercent(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value !== null);
  if (known.length < 2) return null;
  const first = known[0];
  const last = known[known.length - 1];
  if (first === 0) return null;
  return Math.round(((last - first) / first) * 100);
}

/** Moyenne des périodes écoulées, à une décimale ; `null` sans période écoulée. */
export function meanOfKnown(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value !== null);
  if (known.length === 0) return null;
  return (
    Math.round(
      (known.reduce((sum, value) => sum + value, 0) / known.length) * 10,
    ) / 10
  );
}

/** Assiduité de la semaine : un jour est actif s'il compte au moins une pause. */
export function weekActivity(now: Date, pauseDates: Date[]) {
  return weekBuckets(now, DAY_SHORT).map((bucket) => ({
    label: bucket.label,
    date: bucket.start,
    future: bucket.future,
    active: pauseDates.some((at) => inBucket(bucket, at)),
  }));
}
