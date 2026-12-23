/**
 * Compteurs du jour de l'accueil patient — « Pauses du jour 3/5 »,
 * « Hydratation 3/5 ».
 *
 * Ils proviennent de `GET /health/today`, qui compte les lignes déjà écrites
 * en base pour la journée : une activité `PAUSE_COMPLETED` par pause terminée,
 * une ligne d'hydratation par verre. L'objectif est renvoyé par l'API afin que
 * l'interface n'en détienne pas sa propre version.
 */
export interface DailyCounter {
  /** Nombre enregistré aujourd'hui. Peut dépasser l'objectif. */
  done: number;
  goal: number;
}

export interface DailyCounters {
  /** Journée de référence du serveur, au format `AAAA-MM-JJ`. */
  date: string;
  pauses: DailyCounter;
  hydration: DailyCounter;
}

/**
 * Valeurs affichées avant la première réponse de l'API, et en cas d'échec de
 * chargement : l'accueil montre « 0 / 5 » plutôt qu'un espace vide.
 */
export const DEFAULT_DAILY_GOAL = 5;

/**
 * Plus grand total d'hydratation saisissable (5 litres), même valeur que l'API
 * (`DAILY_HYDRATION_MAX`). L'objectif, lui, peut être dépassé.
 */
export const MAX_DAILY_GLASSES = 20;

export const EMPTY_DAILY_COUNTERS: DailyCounters = {
  date: '',
  pauses: { done: 0, goal: DEFAULT_DAILY_GOAL },
  hydration: { done: 0, goal: DEFAULT_DAILY_GOAL },
};

/** Valeur ramenée à l'objectif, pour les jauges et les pauses du jour. */
export function counterDisplay(counter: DailyCounter): number {
  return Math.min(Math.max(0, counter.done), counter.goal);
}

/** Avancement entre 0 et 1, pour la jauge. */
export function counterRatio(counter: DailyCounter): number {
  if (!counter.goal) return 0;
  return counterDisplay(counter) / counter.goal;
}

/**
 * Normalise la réponse de l'API : une charge utile incomplète ne doit pas
 * faire tomber l'accueil sur un `undefined.done`.
 */
export function parseDailyCounters(payload: unknown): DailyCounters {
  const source = (payload ?? {}) as Partial<DailyCounters>;
  return {
    date: typeof source.date === 'string' ? source.date : '',
    pauses: parseCounter(source.pauses),
    hydration: parseCounter(source.hydration),
  };
}

function parseCounter(counter: Partial<DailyCounter> | undefined): DailyCounter {
  const done = Number(counter?.done);
  const goal = Number(counter?.goal);
  return {
    done: Number.isFinite(done) && done > 0 ? Math.trunc(done) : 0,
    goal: Number.isFinite(goal) && goal > 0 ? Math.trunc(goal) : DEFAULT_DAILY_GOAL,
  };
}
