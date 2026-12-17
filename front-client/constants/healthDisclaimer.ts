/**
 * CONF-04 : avertissement santé.
 *
 * Back Relief reste dans le registre de la prévention et du bien-être. Toute
 * allégation de diagnostic ou de traitement ferait entrer l'application dans
 * le champ du règlement (UE) 2017/745 sur les dispositifs médicaux : ces textes
 * ne promettent donc aucun résultat. La version complète est publiée sur la
 * page publique /legal/avertissement.
 */
export const HEALTH_DISCLAIMER = {
  title: 'Avant de commencer',
  meta: 'Prévention et bien-être',
  paragraphs: [
    'Back Relief vous aide à faire des pauses actives et à garder une trace de votre ressenti. C’est un outil de prévention et de bien-être.',
    'L’application ne pose pas de diagnostic et ne remplace pas l’avis d’un professionnel de santé.',
    'Arrêtez tout exercice qui provoque une douleur. En cas de douleur persistante, aiguë ou qui s’aggrave, consultez un professionnel de santé.',
  ],
  /** Rappel court, sur les écrans d'exercices. */
  reminder:
    'Bougez à votre rythme et arrêtez si un mouvement provoque une douleur. Ces exercices ne remplacent pas un avis médical.',
} as const;

/**
 * Clé de stockage de la prise de connaissance. Elle porte la version du texte :
 * une modification substantielle de l'avertissement le fait réapparaître.
 */
export const HEALTH_DISCLAIMER_STORAGE_KEY = 'healthDisclaimer.acknowledged.2026-12-17';
