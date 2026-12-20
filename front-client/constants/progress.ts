import type { LineChartPoint } from '@/components/ui';

/**
 * Données de l'écran Progression, renvoyées par `GET /health/progress`.
 * Le parseur tolère une réponse incomplète : l'écran affiche des valeurs
 * vides plutôt que de tomber sur une propriété absente.
 */
export const PROGRESS_RANGES = [
  { value: 'week', label: 'Sem.' },
  { value: 'month', label: 'Mois' },
  { value: 'year', label: 'Année' },
] as const;

export type ProgressRange = (typeof PROGRESS_RANGES)[number]['value'];

export interface WeekDay {
  label: string;
  active: boolean;
  future: boolean;
}

export interface Progress {
  week: { days: WeekDay[]; activeDays: number };
  pausesThisMonth: number;
  pain: { range: ProgressRange; points: LineChartPoint[]; trend: number | null };
  hydration: { points: LineChartPoint[]; average: number | null; goal: number };
}

const DEFAULT_GOAL = 5;

function toCount(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.trunc(number) : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toPoints(value: unknown): LineChartPoint[] {
  if (!Array.isArray(value)) return [];
  return value.map((point) => ({
    label: typeof point?.label === 'string' ? point.label : '',
    value: toNullableNumber(point?.value),
  }));
}

function isRange(value: unknown): value is ProgressRange {
  return PROGRESS_RANGES.some((range) => range.value === value);
}

export function parseProgress(payload: unknown): Progress {
  const source = (payload ?? {}) as Record<string, any>;
  const days: WeekDay[] = Array.isArray(source.week?.days)
    ? source.week.days.map((day: any) => ({
        label: typeof day?.label === 'string' ? day.label : '',
        active: day?.active === true,
        future: day?.future === true,
      }))
    : [];

  return {
    week: {
      days,
      activeDays: toCount(source.week?.activeDays),
    },
    pausesThisMonth: toCount(source.pausesThisMonth),
    pain: {
      range: isRange(source.pain?.range) ? source.pain.range : 'week',
      points: toPoints(source.pain?.points),
      trend: toNullableNumber(source.pain?.trend),
    },
    hydration: {
      points: toPoints(source.hydration?.points),
      average: toNullableNumber(source.hydration?.average),
      goal: toCount(source.hydration?.goal) || DEFAULT_GOAL,
    },
  };
}

/** Une courbe sans aucune valeur n'est pas tracée : on affiche un message. */
export function hasValues(points: LineChartPoint[]): boolean {
  return points.some((point) => point.value !== null);
}

/** « ≈ 3,9 / 5 », au format français. */
export function formatAverage(average: number | null, goal: number): string | null {
  if (average === null) return null;
  return `≈ ${average.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / ${goal}`;
}
