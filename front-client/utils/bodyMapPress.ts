type ZoneProps = { fill: string; onPress: () => void };

/**
 * `react-native-svg` décide si le doigt est resté sur une zone à partir de ses
 * dimensions mesurées. Avec la nouvelle architecture, un `Path` mesure toujours
 * 0 × 0, posé à l'origine du dessin : le moindre mouvement du doigt sort de la
 * zone et l'appui est annulé sans rien signaler. Les écrans tactiles sensibles
 * émettent un tel mouvement à chaque appui — d'où une silhouette inerte sur
 * certains téléphones seulement.
 *
 * Cette marge couvre tout l'écran, ce qui neutralise le contrôle. Le
 * défilement annule toujours l'appui : c'est la `ScrollView` qui s'en charge.
 */
const OFFSET = 10000;
export const PRESS_RETENTION = { top: OFFSET, left: OFFSET, right: OFFSET, bottom: OFFSET };

/** Ajoute la marge de maintien à toutes les zones d'une silhouette. */
export function withPressRetention(zones: Record<string, ZoneProps>) {
  return Object.fromEntries(
    Object.entries(zones).map(([id, zone]) => [
      id,
      { ...zone, pressRetentionOffset: PRESS_RETENTION },
    ]),
  );
}
