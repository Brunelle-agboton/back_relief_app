import type { TextColor } from '@/components/ui';

/**
 * Palier de couleur d'une note de douleur.
 *
 * Trois paliers du thème, là où l'application calculait un dégradé
 * rouge-vert hors palette : le dégradé n'était contrôlé nulle part et
 * devenait illisible en schéma sombre. L'accueil et la silhouette
 * s'appuient désormais sur la même règle.
 */
export function painTone(level: number): TextColor {
  if (!Number.isFinite(level) || level <= 0) return 'muted';
  if (level <= 3) return 'goodDeep';
  if (level <= 6) return 'warn';
  return 'dangerDeep';
}
