import * as WebBrowser from 'expo-web-browser';

import { baseURL } from '@/services/api';

/**
 * Pages légales publiques, servies par l'API sous `/legal/` (CONF-02 /
 * CONF-03).
 *
 * L'application ne recopie pas ces textes : elle ouvre les mêmes pages que
 * celles déclarées dans les fiches des stores. Il n'existe donc qu'une version
 * de chaque document, et un correctif ne demande pas de nouvelle version de
 * l'application.
 */
export const LEGAL_PAGES = {
  privacy: 'legal/confidentialite',
  terms: 'legal/cgu',
  disclaimer: 'legal/avertissement',
  accountDeletion: 'legal/suppression-compte',
} as const;

export type LegalPage = keyof typeof LEGAL_PAGES;

/** URL absolue d'une page légale, quel que soit le `/` final de l'URL d'API. */
export function legalUrl(page: LegalPage, base: string = baseURL ?? ''): string {
  const root = base.endsWith('/') ? base : `${base}/`;
  return `${root}${LEGAL_PAGES[page]}`;
}

/** Ouvre une page légale dans le navigateur intégré. */
export function openLegalPage(page: LegalPage): Promise<unknown> {
  return WebBrowser.openBrowserAsync(legalUrl(page));
}
