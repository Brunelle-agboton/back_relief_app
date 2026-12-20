import {
  averagePerBucket,
  countPerBucket,
  isProgressRange,
  meanOfKnown,
  rangeBuckets,
  startOfWeek,
  trendPercent,
  weekActivity,
  weekBuckets,
} from './progress';

// Mercredi 16 décembre 2026, 15 h (heure du serveur).
const NOW = new Date(2026, 11, 16, 15, 0, 0);
const at = (day: number, hour = 10) => new Date(2026, 11, day, hour, 0, 0);

describe('progress', () => {
  it('fait commencer la semaine le lundi', () => {
    expect(startOfWeek(NOW)).toEqual(new Date(2026, 11, 14));
    // Un dimanche appartient à la semaine qui a commencé six jours plus tôt.
    expect(startOfWeek(new Date(2026, 11, 20, 23))).toEqual(
      new Date(2026, 11, 14),
    );
  });

  it('marque les jours à venir de la semaine', () => {
    const days = weekBuckets(NOW);
    expect(days.map((day) => day.label)).toEqual([
      'L',
      'M',
      'M',
      'J',
      'V',
      'S',
      'D',
    ]);
    expect(days.map((day) => day.future)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ]);
  });

  it('découpe le mois en quatre semaines glissantes finissant aujourd’hui', () => {
    const weeks = rangeBuckets('month', NOW);
    expect(weeks).toHaveLength(4);
    expect(weeks[3].end).toEqual(new Date(2026, 11, 17));
    expect(weeks[0].start).toEqual(new Date(2026, 10, 19));
  });

  it('découpe l’année en douze mois finissant sur le mois en cours', () => {
    const months = rangeBuckets('year', NOW);
    expect(months).toHaveLength(12);
    expect(months[0].label).toBe('jan');
    expect(months[11].label).toBe('déc');
  });

  it('moyenne la douleur par jour et laisse vides les jours sans relevé', () => {
    const values = averagePerBucket(weekBuckets(NOW), [
      { at: at(14), value: 8 },
      { at: at(14, 18), value: 6 },
      { at: at(16), value: 4 },
    ]);
    expect(values).toEqual([7, null, 4, null, null, null, null]);
  });

  it('compte les verres par jour, sans valeur pour les jours à venir', () => {
    // Un jour passé sans verre vaut 0 ; un jour à venir n'a pas encore de
    // valeur, ce qui évite de faire plonger la courbe vers zéro.
    const values = countPerBucket(weekBuckets(NOW), [at(14), at(14), at(16)]);
    expect(values).toEqual([2, 0, 1, null, null, null, null]);
    expect(meanOfKnown(values)).toBe(1);
  });

  it('calcule l’évolution entre la première et la dernière valeur connues', () => {
    expect(trendPercent([10, null, 8, 7])).toBe(-30);
    expect(trendPercent([4, null, 6])).toBe(50);
  });

  it('ne donne pas d’évolution sans deux valeurs ou depuis zéro', () => {
    expect(trendPercent([null, 5, null])).toBeNull();
    expect(trendPercent([0, 5])).toBeNull();
  });

  it('marque actif un jour qui compte au moins une pause', () => {
    const days = weekActivity(NOW, [at(14), at(16), at(16, 11)]);
    expect(days.map((day) => day.active)).toEqual([
      true,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(days[0].label).toBe('Lu');
  });

  it('reconnaît les périodes acceptées', () => {
    expect(isProgressRange('month')).toBe(true);
    expect(isProgressRange('decade')).toBe(false);
    expect(isProgressRange(undefined)).toBe(false);
  });
});
