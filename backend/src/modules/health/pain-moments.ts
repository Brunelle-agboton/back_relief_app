/**
 * Moment auquel la douleur est ressentie, par rapport à la séance.
 *
 * Valeurs stockées en clair dans une colonne texte plutôt que dans un type
 * énuméré PostgreSQL : l'ajout d'une valeur ne demandera alors qu'un
 * déploiement, pas une migration de type.
 */
export const PAIN_MOMENTS = ['avant', 'pendant', 'apres'] as const;

export type PainMoment = (typeof PAIN_MOMENTS)[number];

export function isPainMoment(value: unknown): value is PainMoment {
  return (
    typeof value === 'string' &&
    (PAIN_MOMENTS as readonly string[]).includes(value)
  );
}
