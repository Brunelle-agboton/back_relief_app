import { formatAverage, hasValues, parseProgress } from '@/constants/progress';

describe('parseProgress', () => {
  it('lit la réponse de GET /health/progress', () => {
    const parsed = parseProgress({
      week: {
        days: [{ label: 'Lu', active: true, future: false }],
        activeDays: 1,
      },
      pausesThisMonth: 18,
      pain: { range: 'month', points: [{ label: 'S-3', value: 6.5 }], trend: -30 },
      hydration: { points: [{ label: 'L', value: 4 }], average: 3.9, goal: 5 },
    });

    expect(parsed.week.activeDays).toBe(1);
    expect(parsed.pausesThisMonth).toBe(18);
    expect(parsed.pain).toEqual({
      range: 'month',
      points: [{ label: 'S-3', value: 6.5 }],
      trend: -30,
    });
    expect(parsed.hydration.average).toBe(3.9);
  });

  it('garde les périodes sans valeur comme vides, pas comme zéro', () => {
    // Un jour sans relevé de douleur n'est pas un jour sans douleur.
    const parsed = parseProgress({
      pain: { points: [{ label: 'L', value: null }, { label: 'M', value: 0 }] },
    });
    expect(parsed.pain.points.map((point) => point.value)).toEqual([null, 0]);
  });

  it('résiste à une réponse vide', () => {
    const parsed = parseProgress(null);
    expect(parsed.week.days).toEqual([]);
    expect(parsed.pain.range).toBe('week');
    expect(parsed.pain.trend).toBeNull();
    expect(parsed.hydration.goal).toBe(5);
  });
});

describe('affichage', () => {
  it('écrit la moyenne au format français', () => {
    expect(formatAverage(3.9, 5)).toBe('≈ 3,9 / 5');
    expect(formatAverage(null, 5)).toBeNull();
  });

  it('repère une courbe entièrement vide', () => {
    expect(hasValues([{ label: 'L', value: null }])).toBe(false);
    expect(hasValues([{ label: 'L', value: 0 }])).toBe(true);
  });
});
