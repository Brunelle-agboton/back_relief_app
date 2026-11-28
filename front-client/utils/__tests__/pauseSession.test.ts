import {
  clearPauseSession,
  formatClock,
  getPauseSession,
  pauseSessionSeconds,
  recordCompletedExercise,
  startPauseSession,
} from '@/utils/pauseSession';

beforeEach(() => clearPauseSession());

describe('session de pause', () => {
  it('accumule les exercices terminés dans l’ordre', () => {
    startPauseSession();
    recordCompletedExercise({ id: 'a', title: 'Étirement cervical', seconds: 30 });
    recordCompletedExercise({ id: 'b', title: 'Rotation du tronc', seconds: 45 });

    expect(getPauseSession().map((entry) => entry.title)).toEqual([
      'Étirement cervical',
      'Rotation du tronc',
    ]);
    expect(pauseSessionSeconds(getPauseSession())).toBe(75);
  });

  it('ne compte pas deux fois un exercice repris', () => {
    // Les flèches permettent de revenir en arrière : un exercice refait ne
    // doit pas gonfler le bilan de la séance.
    startPauseSession();
    recordCompletedExercise({ id: 'a', title: 'Étirement cervical', seconds: 30 });
    recordCompletedExercise({ id: 'a', title: 'Étirement cervical', seconds: 45 });

    expect(getPauseSession()).toHaveLength(1);
    expect(pauseSessionSeconds(getPauseSession())).toBe(45);
  });

  it('repart à zéro au début d’une séance', () => {
    recordCompletedExercise({ id: 'a', title: 'Étirement cervical', seconds: 30 });
    startPauseSession();
    expect(getPauseSession()).toEqual([]);
  });
});

describe('formatClock', () => {
  it('écrit les minutes et les secondes', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(75)).toBe('1:15');
    expect(formatClock(180)).toBe('3:00');
  });

  it('ne rend pas de durée négative ni invalide', () => {
    expect(formatClock(-10)).toBe('0:00');
    expect(formatClock(Number.NaN)).toBe('0:00');
  });
});
