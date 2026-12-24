import { parseGoals, weekGoalMessage } from '@/constants/goals';

describe('parseGoals', () => {
  it('lit la réponse de GET /health/goals', () => {
    const goals = parseGoals({
      points: 85,
      week: { number: 51, done: 3, target: 5, points: 50 },
      badges: [
        {
          id: 'regular',
          title: 'Régulier',
          description: 'Faire 5 pauses avant midi',
          points: 20,
          progress: 5,
          target: 5,
          done: true,
        },
      ],
    });
    expect(goals.points).toBe(85);
    expect(goals.week).toEqual({ number: 51, done: 3, target: 5, points: 50 });
    expect(goals.badges[0]).toMatchObject({ title: 'Régulier', done: true });
  });

  it('résiste à une réponse vide ou incomplète', () => {
    const goals = parseGoals(null);
    expect(goals.points).toBe(0);
    expect(goals.week.target).toBe(5);
    expect(goals.badges).toEqual([]);

    // Un badge sans titre ne peut pas être affiché : il est écarté.
    expect(parseGoals({ badges: [{ id: 'x' }] }).badges).toEqual([]);
  });

  it('borne la progression à la cible', () => {
    const goals = parseGoals({
      week: { done: 9, target: 5 },
      badges: [{ title: 'Explorateur', progress: 7, target: 3 }],
    });
    expect(goals.week.done).toBe(5);
    expect(goals.badges[0]).toMatchObject({ progress: 3, done: true });
  });
});

describe('weekGoalMessage', () => {
  it('encourage tant que l’objectif n’est pas atteint', () => {
    expect(weekGoalMessage(3, 5)).toBe('3 / 5 complétées · plus que 2 !');
  });

  it('salue l’objectif atteint', () => {
    expect(weekGoalMessage(5, 5)).toBe('5 / 5 complétées · objectif atteint !');
  });
});
