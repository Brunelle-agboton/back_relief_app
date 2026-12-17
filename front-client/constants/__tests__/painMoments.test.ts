import { PAIN_MOMENT_OPTIONS, isPainMoment, parsePainMoment } from '@/constants/painMoments';

describe('painMoments', () => {
  it('propose les trois moments de la maquette', () => {
    expect(PAIN_MOMENT_OPTIONS.map((option) => option.value)).toEqual([
      'avant',
      'pendant',
      'apres',
    ]);
  });

  it('n’invente pas de moment pour un relevé qui n’en porte pas', () => {
    // Tous les relevés antérieurs au champ valent `null` : les afficher
    // comme « Avant » serait une donnée de santé fausse.
    expect(parsePainMoment(undefined)).toBeNull();
    expect(parsePainMoment(null)).toBeNull();
    expect(parsePainMoment('après')).toBeNull();
    expect(parsePainMoment(3)).toBeNull();
  });

  it('reconnaît les valeurs de l’API', () => {
    expect(isPainMoment('apres')).toBe(true);
    expect(parsePainMoment('pendant')).toBe('pendant');
  });
});
