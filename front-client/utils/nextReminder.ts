import { reminderSlots } from '@/services/NotificationService';
import type { ReminderSettings } from '@/constants/reminderSettings';

/**
 * Minutes restantes avant le prochain rappel de pause.
 *
 * Le design annonce « prochaine pause active dans 12 min ». L'app ne planifie
 * pas de programme, mais l'utilisateur a choisi sa fréquence et sa plage
 * horaire : le compte à rebours s'en déduit, sans rien inventer.
 *
 * Renvoie `null` quand plus aucun créneau ne reste dans la journée, ou quand
 * les rappels sont coupés — l'écran affiche alors autre chose plutôt qu'un
 * compte à rebours faux.
 */
export function minutesUntilNextReminder(
  settings: ReminderSettings | null,
  now: Date = new Date(),
): number | null {
  if (!settings || !settings.enabled || !settings.pause) {
    return null;
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const upcoming = reminderSlots(settings)
    .map((slot) => slot.hour * 60 + slot.minute)
    .filter((minutes) => minutes > nowMinutes);

  if (upcoming.length === 0) {
    return null;
  }
  return Math.min(...upcoming) - nowMinutes;
}

/** Met en forme une durée en minutes : « 12 min » ou « 1 h 05 ». */
export function formatCountdown(minutes: number): { value: string; unit: string } {
  if (minutes < 60) {
    return { value: String(minutes), unit: 'min' };
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return { value: `${hours} h ${String(rest).padStart(2, '0')}`, unit: '' };
}
