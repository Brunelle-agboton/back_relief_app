import * as Sentry from '@sentry/react-native';
// Import de types seulement, effacé à la compilation : aucun code de
// @sentry/core n'est ajouté au paquet.
import type { Breadcrumb, ErrorEvent } from '@sentry/core';

/**
 * Supervision des erreurs (Sentry).
 *
 * CONF-03 : Sentry est un sous-traitant situé hors du Québec. La politique de
 * confidentialité s'engage à ne lui transmettre que des informations
 * techniques sur les plantages, jamais de données de santé ni d'identifiant.
 * Les fonctions ci-dessous font de cet engagement une réalité : auparavant,
 * `beforeSend` renvoyait l'événement tel quel, et l'intégration par défaut
 * joignait aux rapports les `console.log` récents — dont un journalisait
 * l'historique d'activité complet de l'utilisateur.
 */

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const EMAIL = /[^\s@/?#]+@[^\s@/?#]+\.[^\s@/?#]+/g;

/** Retire identifiants, adresses e-mail et paramètres de requête d'une URL. */
export function scrubUrl(url: string): string {
  return url.split(/[?#]/)[0].replace(UUID, ':id').replace(EMAIL, ':email');
}

/**
 * Filtre les traces jointes aux rapports. Les journaux de console sont
 * supprimés — ils peuvent contenir n'importe quelle donnée —, et les requêtes
 * réseau ne gardent que leur méthode, leur chemin anonymisé et leur statut.
 */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.category === 'console') {
    return null;
  }
  if (breadcrumb.data && typeof breadcrumb.data.url === 'string') {
    const { url, method, status_code } = breadcrumb.data;
    return { ...breadcrumb, data: { url: scrubUrl(url), method, status_code } };
  }
  return breadcrumb;
}

/** Retire de l'événement tout ce qui peut identifier la personne. */
export function scrubEvent<T extends ErrorEvent>(event: T): T {
  delete event.user;
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.query_string;
    if (event.request.url) {
      event.request.url = scrubUrl(event.request.url);
    }
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs
      .map(scrubBreadcrumb)
      .filter((breadcrumb): breadcrumb is Breadcrumb => breadcrumb !== null);
  }
  return event;
}

export function initSentry() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

  // Ne pas initialiser si le DSN n'est pas configuré (ex: développement local)
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: __DEV__ ? 'development' : 'production',
    // Envoyer 20% des transactions pour le monitoring de performance
    tracesSampleRate: 0.2,
    // Désactiver les logs Sentry dans la console
    debug: false,
    // Ne pas envoyer d'erreurs en mode dev (sauf si DSN explicitement défini)
    enabled: !__DEV__,
    // Ni adresse IP, ni identité de l'utilisateur.
    sendDefaultPii: false,
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
  });
}

export { Sentry };
