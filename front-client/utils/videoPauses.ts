import { videoMediaUrl } from '@/config/videos';
import data from '@/constants/videoPauses.json';

export interface VideoExercise {
  /** Identifiant stable, distinct des UUID d'exercice de l'API. */
  id: string;
  title: string;
  zone: string;
  videoUrl: string;
  posterUrl: string;
  seconds: number;
  /** Consignes courtes, également incrustées dans la vidéo. */
  cues: string[];
  /** Description complète du mouvement, pour le lecteur d'écran. */
  altText: string;
}

export interface VideoPause {
  id: string;
  /** Identifiant dans les favoris, partagés avec les programmes de l'API. */
  favoriteId: string;
  title: string;
  theme: string;
  /** Catégorie du catalogue ; absente pour une pause mixte, visible sous « Tout ». */
  category?: string;
  exercises: VideoExercise[];
}

const CATEGORY_BY_THEME: Record<string, string> = {
  Mur: 'mur',
  Chaise: 'assis',
  Bureau: 'debout',
};

/** Pauses en vidéo, dans l'ordre du pack. */
export const VIDEO_PAUSES: VideoPause[] = data.map((pause) => ({
  id: pause.id,
  favoriteId: `video-${pause.id}`,
  title: pause.title,
  theme: pause.theme,
  category: CATEGORY_BY_THEME[pause.theme],
  exercises: pause.exercises.map(({ video, poster, ...exercise }, index) => ({
    ...exercise,
    id: `${pause.id}/${index + 1}`,
    videoUrl: videoMediaUrl(video),
    posterUrl: videoMediaUrl(poster),
  })),
}));

export function findVideoPause(id: string | undefined): VideoPause | undefined {
  return VIDEO_PAUSES.find((pause) => pause.id === id);
}

/** Aperçu d'un exercice vidéo désigné par son identifiant (« mur/1 »). */
export function videoPosterUrl(exerciseId: string | undefined): string | undefined {
  return VIDEO_PAUSES.flatMap((pause) => pause.exercises).find(
    (exercise) => exercise.id === exerciseId,
  )?.posterUrl;
}

/** « 3 exercices · 3 min · Mur ». */
export function videoPauseMeta(pause: VideoPause): string {
  const seconds = pause.exercises.reduce((sum, exercise) => sum + exercise.seconds, 0);
  return `${pause.exercises.length} exercices · ${Math.round(seconds / 60)} min · ${pause.theme}`;
}
