/**
 * Exercices des pauses en vidéo.
 *
 * Ils ne sont pas en base : l'application embarque leur catalogue
 * (`front-client/constants/videoPauses.json`) et les désigne par
 * « <pause>/<rang> » dans `metadata.videoId`. Un test vérifie que les deux
 * listes restent identiques.
 */
const EXERCISE_TITLES: Record<string, readonly string[]> = {
  mur: ['Squat au mur', 'Pompes au mur', 'Élévation des bras'],
  mur2: ['Squat au mur', 'Bras en W', 'Ouverture des bras'],
  mur3: ['Squat au mur', 'Pompes au mur', 'Bras en W'],
  chaise: ['Assis-debout', 'Rotation du buste', 'Bras au ciel'],
  chaise2: ['Extension du genou', 'Coude-genou', 'Montée de genou'],
  chaise3: ['Montée sur pointes', 'Extension du genou', 'Rotation du buste'],
  chaise4: ['Assis-debout', 'Coude-genou', 'Bras au ciel'],
  bureau: ['Montées de genou', 'Gainage au bureau', 'Pompes au bureau'],
  bureau2: ['Montées de genou', 'Gainage bras levé', 'Pompes au bureau'],
  bureau3: ['Gainage au bureau', 'Gainage bras levé', 'Pompes au bureau'],
  mix1: ['Montée sur pointes', 'Rotation du buste', 'Pompes au mur'],
  mix2: ['Squat au mur', 'Gainage au bureau', 'Élévation des bras'],
  mix3: ['Montées de genou', 'Coude-genou', 'Bras en W'],
};

/** Durée commune à toutes les vidéos, en secondes. */
export const VIDEO_EXERCISE_SECONDS = 60;

export interface VideoExercise {
  videoId: string;
  /**
   * Identifiant du mouvement. Un même exercice figure dans plusieurs pauses :
   * il ne compte qu'une fois comme « exercice différent ».
   */
  exerciseKey: string;
  title: string;
}

function slug(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}

export const VIDEO_EXERCISES: ReadonlyMap<string, VideoExercise> = new Map(
  Object.entries(EXERCISE_TITLES).flatMap(([pauseId, titles]) =>
    titles.map((title, index): [string, VideoExercise] => {
      const videoId = `${pauseId}/${index + 1}`;
      return [videoId, { videoId, exerciseKey: `video-${slug(title)}`, title }];
    }),
  ),
);
