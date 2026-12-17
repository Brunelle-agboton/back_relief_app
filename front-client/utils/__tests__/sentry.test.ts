jest.mock('@sentry/react-native', () => ({ init: jest.fn() }));

import { scrubBreadcrumb, scrubEvent, scrubUrl } from '../sentry';

const USER_ID = '2faa79e7-3dcc-4ad1-bb0a-d4eb2e034155';

/**
 * CONF-03 : la politique de confidentialité s'engage à ne transmettre à Sentry
 * aucune donnée de santé ni aucun identifiant.
 */
describe('Sentry — minimisation des données transmises', () => {
  it("retire identifiants, e-mails et paramètres d'une URL", () => {
    expect(scrubUrl(`https://api.test/user/me/${USER_ID}?token=abc#x`)).toBe(
      'https://api.test/user/me/:id',
    );
    expect(scrubUrl('https://api.test/practitioner-profile/by-email/jean@test.com')).toBe(
      'https://api.test/practitioner-profile/by-email/:email',
    );
  });

  it('supprime les journaux de console, qui peuvent contenir des données de santé', () => {
    expect(
      scrubBreadcrumb({ category: 'console', message: 'Activity data : [{ painLevel: 7 }]' }),
    ).toBeNull();
  });

  it("ne garde d'une requête que la méthode, le chemin anonymisé et le statut", () => {
    const crumb = scrubBreadcrumb({
      category: 'fetch',
      data: {
        url: `https://api.test/activity/${USER_ID}`,
        method: 'GET',
        status_code: 200,
        request_body: '{"painLevel":7}',
      },
    });
    expect(crumb?.data).toEqual({
      url: 'https://api.test/activity/:id',
      method: 'GET',
      status_code: 200,
    });
  });

  it("retire de l'événement l'utilisateur, le corps et les en-têtes de la requête", () => {
    const event = scrubEvent({
      type: undefined,
      user: { id: USER_ID, email: 'jean@test.com' },
      request: {
        url: `https://api.test/user/me/${USER_ID}`,
        data: '{"poids":70}',
        headers: { Authorization: 'Bearer secret' },
        cookies: { session: 'x' },
      },
      breadcrumbs: [{ category: 'console', message: 'secret' }, { category: 'navigation' }],
    });

    expect(event.user).toBeUndefined();
    expect(event.request).toEqual({ url: 'https://api.test/user/me/:id' });
    expect(event.breadcrumbs).toEqual([{ category: 'navigation' }]);
  });
});
