/**
 * CONF-01 / CONF-03 : version en vigueur de chaque document légal.
 *
 * Elle est enregistrée sur le compte au moment du consentement, ce qui permet
 * de prouver *quel* texte l'utilisateur a accepté. Elle doit être changée à
 * chaque modification substantielle du document correspondant, dans
 * backend/public/legal/ — un test (legal-versions.spec.ts) vérifie que chaque
 * page affiche bien la version déclarée ici.
 *
 * Format : date de publication AAAA-MM-JJ.
 */
export const LEGAL_VERSIONS = {
  /** Conditions générales d'utilisation — public/legal/cgu.html */
  terms: '2026-12-17',
  /** Politique de confidentialité — public/legal/confidentialite.html */
  privacy: '2026-12-17',
  /**
   * Texte du consentement explicite au traitement des données de santé,
   * présenté à l'inscription et repris dans la politique de confidentialité.
   */
  healthData: '2026-12-17',
} as const;

/** Page publique portant chaque document versionné. */
export const LEGAL_PAGE_FILES = {
  terms: 'cgu.html',
  privacy: 'confidentialite.html',
  healthData: 'confidentialite.html',
} as const;
