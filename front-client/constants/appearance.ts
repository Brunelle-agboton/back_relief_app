import type { ThemeMode } from '@/theme';

/**
 * Choix d'apparence proposés dans le compte. « Automatique » suit le réglage
 * du téléphone (`system`) ; le choix est mémorisé par le `ThemeProvider`.
 */
export const APPEARANCE_OPTIONS: readonly { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'system', label: 'Automatique' },
];
