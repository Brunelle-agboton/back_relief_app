/**
 * Séance de pause active en cours.
 *
 * Le minuteur et l'écran de fin sont deux routes distinctes, et expo-router ne
 * transporte que des chaînes : la séance passe donc par ce relais en mémoire,
 * comme les lignes de programme. Elle ne survit pas volontairement au
 * redémarrage de l'application — une séance interrompue n'a pas à être
 * présentée comme terminée.
 */
export interface CompletedExercise {
  id: string;
  title: string;
  /** Durée réellement réglée pour cet exercice, en secondes. */
  seconds: number;
}

let completed: CompletedExercise[] = [];

export function startPauseSession(): void {
  completed = [];
}

/** Enregistre un exercice terminé ; une reprise du même exercice le remplace. */
export function recordCompletedExercise(entry: CompletedExercise): void {
  completed = [...completed.filter((item) => item.id !== entry.id), entry];
}

export function getPauseSession(): CompletedExercise[] {
  return completed;
}

export function clearPauseSession(): void {
  completed = [];
}

/** Temps d'exercice cumulé de la séance, en secondes. */
export function pauseSessionSeconds(entries: CompletedExercise[]): number {
  return entries.reduce((sum, entry) => sum + (entry.seconds || 0), 0);
}

/** `m:ss`, comme le décompte du minuteur. */
export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

/**
 * Message de confirmation. La maquette annonce que la séance « ne sera pas
 * comptée » ; ici, chaque exercice terminé est enregistré au moment où son
 * décompte arrive à zéro : seul l'exercice en cours est perdu.
 */
export function quitMessage(done: number, total: number, currentUnfinished: boolean): string {
  const current = currentUnfinished ? " L'exercice en cours ne sera pas compté." : '';
  if (done === 0) {
    return "Aucun exercice n'est encore terminé : l'exercice en cours ne sera pas compté.";
  }
  const plural = done > 1;
  return `Vous avez réalisé ${done} exercice${plural ? 's' : ''} sur ${total} : ${
    plural ? 'ils restent enregistrés' : 'il reste enregistré'
  }.${current}`;
}
