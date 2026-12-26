/**
 * Objectifs journaliers du quotidien patient, tels que la maquette
 * « Pause Active × Companion » les affiche (« Pauses du jour 3/5 »,
 * « Hydratation 3/5 verres »).
 *
 * Ces compteurs sont dérivés des lignes déjà écrites en base — une activité
 * `PAUSE_COMPLETED` par pause terminée, une ligne `hydration_record` par
 * verre — et ne demandent donc aucune migration : il suffit de compter les
 * lignes du jour.
 */
export const DAILY_PAUSE_GOAL = 5;
export const DAILY_HYDRATION_GOAL = 5;

/**
 * Plus grand total saisissable, soit 5 litres. L'objectif n'est pas une limite :
 * ce plafond écarte seulement les erreurs de saisie. L'app applique le même
 * (`MAX_DAILY_GLASSES`).
 */
export const DAILY_HYDRATION_MAX = 20;

/**
 * Un « verre » de la maquette vaut 25 cl ; c'est la taille enregistrée par la
 * saisie rapide d'hydratation, à côté des tailles de bouteille (33cl, 50cl…)
 * que propose l'ancien sélecteur.
 */
export const GLASS_SIZE = '25cl';

/**
 * Bornes de la journée en cours. La journée est celle du serveur : tant que
 * l'application ne transmet pas le fuseau du client, un utilisateur en
 * déplacement verra le découpage du serveur, ce qui reste cohérent avec le
 * calcul de série (`streakDays`) déjà en place.
 */
export function dayRange(now: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  end.setMilliseconds(end.getMilliseconds() - 1);
  return { start, end };
}

/** Date du jour au format `AAAA-MM-JJ`, dans le fuseau du serveur. */
export function dayKey(now: Date = new Date()): string {
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
