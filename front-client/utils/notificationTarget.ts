/**
 * Destination d'une notification touchée.
 *
 * Les rappels portent leur type dans `data.type`. Ceux qui ont été planifiés
 * avant l'ajout de ce champ n'en ont pas : ils étaient tous traités comme
 * des rappels de pause, et le restent.
 */
export const PAUSE_TIME_ROUTE = '/(tabs)/pauseActive/PauseTimeScreen';
export const HOME_ROUTE = '/(tabs)';

export type ReminderKind = 'pause' | 'water';

export function notificationTarget(data: unknown): string {
  const type = (data as { type?: unknown } | null | undefined)?.type;
  // Un rappel d'hydratation mène à l'accueil, où se saisissent les verres.
  if (type === 'water') return HOME_ROUTE;
  return PAUSE_TIME_ROUTE;
}
