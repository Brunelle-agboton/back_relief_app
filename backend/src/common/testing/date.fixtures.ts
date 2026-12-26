/**
 * Dates de test relatives à l'instant d'exécution.
 *
 * Les services refusent les créneaux passés : une date écrite en dur finit
 * toujours par être dépassée et fait échouer la suite sans changement de code.
 */
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const SLOT_DURATION_MS = 30 * 60 * 1000;

/** Début d'un créneau à venir (dans une semaine). */
export const FUTURE_SLOT_START = new Date(Date.now() + ONE_WEEK_MS);

/** Fin du même créneau, 30 minutes plus tard. */
export const FUTURE_SLOT_END = new Date(
  FUTURE_SLOT_START.getTime() + SLOT_DURATION_MS,
);
