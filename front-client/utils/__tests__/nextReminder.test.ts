import { DEFAULT_REMINDER_SETTINGS, type ReminderSettings } from '@/constants/reminderSettings';
import { formatCountdown, minutesUntilNextReminder } from '../nextReminder';

jest.mock('expo-notifications', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

function settings(overrides: Partial<ReminderSettings> = {}): ReminderSettings {
  return { ...DEFAULT_REMINDER_SETTINGS, ...overrides };
}

/** 09:00 – 18:00 toutes les 2 h : créneaux à 9, 11, 13, 15 et 17 h. */
const at = (hours: number, minutes = 0) => new Date(2026, 0, 15, hours, minutes);

describe('prochaine pause', () => {
  it('compte les minutes jusqu’au créneau suivant', () => {
    expect(minutesUntilNextReminder(settings(), at(10, 48))).toBe(12);
    expect(minutesUntilNextReminder(settings(), at(8, 30))).toBe(30);
  });

  it('saute le créneau en cours une fois passé', () => {
    // À 11 h pile, le rappel de 11 h vient de partir : le suivant est à 13 h.
    expect(minutesUntilNextReminder(settings(), at(11))).toBe(120);
  });

  it('ne promet rien après le dernier créneau', () => {
    // Afficher un compte à rebours le soir annoncerait une pause qui ne
    // viendra pas avant le lendemain.
    expect(minutesUntilNextReminder(settings(), at(17, 30))).toBeNull();
    expect(minutesUntilNextReminder(settings(), at(23))).toBeNull();
  });

  it('ne promet rien quand les rappels sont coupés', () => {
    expect(minutesUntilNextReminder(settings({ enabled: false }), at(10))).toBeNull();
    expect(minutesUntilNextReminder(settings({ pause: false }), at(10))).toBeNull();
  });

  it('ne promet rien sans réglage enregistré', () => {
    expect(minutesUntilNextReminder(null, at(10))).toBeNull();
  });
});

describe('mise en forme du compte à rebours', () => {
  it('reste en minutes sous l’heure', () => {
    expect(formatCountdown(12)).toEqual({ value: '12', unit: 'min' });
    expect(formatCountdown(59)).toEqual({ value: '59', unit: 'min' });
  });

  it('bascule en heures au-delà', () => {
    // « 95 min » se lit mal ; « 1 h 35 » se lit d'un coup d'œil.
    expect(formatCountdown(60)).toEqual({ value: '1 h 00', unit: '' });
    expect(formatCountdown(95)).toEqual({ value: '1 h 35', unit: '' });
  });
});
