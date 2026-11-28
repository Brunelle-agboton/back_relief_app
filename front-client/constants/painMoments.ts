/**
 * Moment de la douleur par rapport à la séance.
 *
 * Les valeurs sont celles que l'API accepte (`painMoment`) ; les libellés
 * sont ceux de la maquette. `null` signifie « non renseigné », ce que portent
 * tous les relevés enregistrés avant l'ajout de ce champ.
 */
export const PAIN_MOMENTS = ['avant', 'pendant', 'apres'] as const;

export type PainMoment = (typeof PAIN_MOMENTS)[number];

export const PAIN_MOMENT_OPTIONS: readonly { value: PainMoment; label: string }[] = [
  { value: 'avant', label: 'Avant' },
  { value: 'pendant', label: 'Pendant' },
  { value: 'apres', label: 'Après' },
];

export function isPainMoment(value: unknown): value is PainMoment {
  return typeof value === 'string' && (PAIN_MOMENTS as readonly string[]).includes(value);
}

/** Lit le moment d'un relevé renvoyé par l'API, sans jamais inventer de valeur. */
export function parsePainMoment(value: unknown): PainMoment | null {
  return isPainMoment(value) ? value : null;
}
