import {
  BADGES,
  WEEKLY_GOAL,
  bestStreak,
  computeGoals,
  isoWeekNumber,
} from './goals';

// Mercredi 16 décembre 2026, 15 h (heure du serveur).
const NOW = new Date(2026, 11, 16, 15);
const at = (month: number, day: number, hour = 10) =>
  new Date(2026, month, day, hour);
const pause = (date: Date, exerciseId = 'a') => ({ at: date, exerciseId });

const badge = (result: ReturnType<typeof computeGoals>, id: string) =>
  result.badges.find((entry) => entry.id === id)!;

describe('isoWeekNumber', () => {
  it('suit la norme ISO 8601', () => {
    expect(isoWeekNumber(new Date(2026, 11, 16))).toBe(51);
    // Le 1er janvier 2027 est un vendredi : il appartient à la semaine 53 de 2026.
    expect(isoWeekNumber(new Date(2027, 0, 1))).toBe(53);
    expect(isoWeekNumber(new Date(2027, 0, 4))).toBe(1);
  });
});

describe('bestStreak', () => {
  it('retient la plus longue suite de jours consécutifs', () => {
    const pauses = [
      pause(at(11, 1)),
      pause(at(11, 2)),
      pause(at(11, 2, 16)), // deux pauses le même jour comptent pour un jour
      pause(at(11, 3)),
      pause(at(11, 10)),
      pause(at(11, 11)),
    ];
    expect(bestStreak(pauses)).toBe(3);
  });

  it('enchaîne les jours par-dessus un changement de mois', () => {
    expect(bestStreak([pause(at(10, 30)), pause(at(11, 1))])).toBe(2);
  });

  it('vaut zéro sans pause', () => {
    expect(bestStreak([])).toBe(0);
  });
});

describe('computeGoals', () => {
  it('compte les pauses de la semaine en cours pour l’objectif', () => {
    const result = computeGoals(
      [
        pause(at(11, 7)),
        pause(at(11, 14)),
        pause(at(11, 15)),
        pause(at(11, 16)),
      ],
      NOW,
    );
    expect(result.week).toEqual({
      number: 51,
      done: 3,
      target: WEEKLY_GOAL.target,
      points: WEEKLY_GOAL.points,
    });
  });

  it('fait progresser chaque badge selon sa règle', () => {
    const result = computeGoals(
      [
        pause(at(11, 14, 9), 'a'),
        pause(at(11, 15, 9), 'b'),
        pause(at(11, 16, 14), 'b'), // après midi : ne compte pas pour Régulier
      ],
      NOW,
    );
    expect(badge(result, 'regular')).toMatchObject({
      progress: 2,
      target: 5,
      done: false,
    });
    expect(badge(result, 'persistent')).toMatchObject({
      progress: 3,
      target: 7,
      done: false,
    });
    expect(badge(result, 'explorer')).toMatchObject({
      progress: 2,
      target: 3,
      done: false,
    });
  });

  it('additionne les points des badges obtenus et des semaines réussies', () => {
    // Cinq pauses du matin la semaine dernière, sur trois exercices.
    const lastWeek = [1, 2, 3, 4, 5].map((offset, index) =>
      pause(at(11, 6 + offset, 9), ['a', 'b', 'c'][index % 3]),
    );
    const result = computeGoals(lastWeek, NOW);

    const regular = BADGES.find((entry) => entry.id === 'regular')!.points;
    const explorer = BADGES.find((entry) => entry.id === 'explorer')!.points;
    expect(badge(result, 'regular').done).toBe(true);
    expect(badge(result, 'explorer').done).toBe(true);
    expect(badge(result, 'persistent').done).toBe(false);
    expect(result.points).toBe(regular + explorer + WEEKLY_GOAL.points);
  });

  it('plafonne la progression affichée à la cible', () => {
    const many = Array.from({ length: 9 }, (_, index) =>
      pause(at(11, 14, 8 + (index % 3))),
    );
    const result = computeGoals(many, NOW);
    expect(result.week.done).toBe(WEEKLY_GOAL.target);
    expect(badge(result, 'regular').progress).toBe(5);
  });

  it('part de zéro sans historique', () => {
    const result = computeGoals([], NOW);
    expect(result.points).toBe(0);
    expect(result.week.done).toBe(0);
    expect(
      result.badges.every((entry) => entry.progress === 0 && !entry.done),
    ).toBe(true);
  });
});
