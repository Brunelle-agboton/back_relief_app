import { HOME_ROUTE, PAUSE_TIME_ROUTE, notificationTarget } from '@/utils/notificationTarget';

describe('notificationTarget', () => {
  it('ouvre l’écran « C’est l’heure de votre pause » pour un rappel de pause', () => {
    expect(notificationTarget({ type: 'pause' })).toBe(PAUSE_TIME_ROUTE);
  });

  it('mène à l’accueil pour un rappel d’hydratation', () => {
    // Tous les rappels menaient jusqu'ici au catalogue de pauses, y compris
    // celui qui invite à boire un verre d'eau.
    expect(notificationTarget({ type: 'water' })).toBe(HOME_ROUTE);
  });

  it('traite comme une pause un rappel planifié avant l’ajout du type', () => {
    expect(notificationTarget({})).toBe(PAUSE_TIME_ROUTE);
    expect(notificationTarget(undefined)).toBe(PAUSE_TIME_ROUTE);
  });
});
