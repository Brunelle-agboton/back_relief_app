import {
  DEFAULT_DAILY_GOAL,
  counterDisplay,
  counterRatio,
  parseDailyCounters,
} from '@/constants/dailyCounters';

describe('counterDisplay', () => {
  it("plafonne l'affichage à l'objectif", () => {
    // L'ancienne saisie d'hydratation pouvait écrire plus de cinq relevés
    // dans la journée : l'API les compte, l'accueil ne les affiche pas.
    expect(counterDisplay({ done: 9, goal: 5 })).toBe(5);
  });

  it('ramène une valeur négative à zéro', () => {
    expect(counterDisplay({ done: -2, goal: 5 })).toBe(0);
  });

  it('laisse passer une valeur dans les bornes', () => {
    expect(counterDisplay({ done: 3, goal: 5 })).toBe(3);
  });
});

describe('counterRatio', () => {
  it('rend un avancement entre 0 et 1', () => {
    expect(counterRatio({ done: 0, goal: 5 })).toBe(0);
    expect(counterRatio({ done: 2, goal: 5 })).toBeCloseTo(0.4);
    expect(counterRatio({ done: 7, goal: 5 })).toBe(1);
  });

  it('ne divise pas par un objectif nul', () => {
    expect(counterRatio({ done: 3, goal: 0 })).toBe(0);
  });
});

describe('parseDailyCounters', () => {
  it('lit la réponse de GET /health/today', () => {
    expect(
      parseDailyCounters({
        date: '2026-11-28',
        pauses: { done: 2, goal: 5 },
        hydration: { done: 3, goal: 5 },
      }),
    ).toEqual({
      date: '2026-11-28',
      pauses: { done: 2, goal: 5 },
      hydration: { done: 3, goal: 5 },
    });
  });

  it("retombe sur l'objectif par défaut quand la charge utile est incomplète", () => {
    // Une réponse tronquée ne doit pas faire tomber l'accueil sur
    // `undefined.done`.
    expect(parseDailyCounters({})).toEqual({
      date: '',
      pauses: { done: 0, goal: DEFAULT_DAILY_GOAL },
      hydration: { done: 0, goal: DEFAULT_DAILY_GOAL },
    });
    expect(parseDailyCounters(null).hydration.goal).toBe(DEFAULT_DAILY_GOAL);
  });

  it('ignore des valeurs non numériques', () => {
    const parsed = parseDailyCounters({
      pauses: { done: 'trois', goal: 'cinq' },
      hydration: { done: 2.7, goal: 5 },
    });

    expect(parsed.pauses).toEqual({ done: 0, goal: DEFAULT_DAILY_GOAL });
    expect(parsed.hydration.done).toBe(2);
  });
});
