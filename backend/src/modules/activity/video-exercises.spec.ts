import { readFileSync } from 'fs';
import { join } from 'path';
import { parseActivityMetadata } from './activity-metadata';
import { VIDEO_EXERCISES, VIDEO_EXERCISE_SECONDS } from './video-exercises';

interface AppPause {
  id: string;
  exercises: { title: string; seconds: number }[];
}

describe('exercices des pauses en vidéo', () => {
  it("reprend exactement le catalogue de l'application", () => {
    const pauses = JSON.parse(
      readFileSync(
        join(__dirname, '../../../../front-client/constants/videoPauses.json'),
        'utf-8',
      ),
    ) as AppPause[];
    const expected = pauses.flatMap((pause) =>
      pause.exercises.map((exercise, index) => [
        `${pause.id}/${index + 1}`,
        exercise.title,
        exercise.seconds,
      ]),
    );

    expect(
      [...VIDEO_EXERCISES.values()].map((exercise) => [
        exercise.videoId,
        exercise.title,
        VIDEO_EXERCISE_SECONDS,
      ]),
    ).toEqual(expected);
  });

  it('donne le même identifiant à un mouvement repris dans deux pauses', () => {
    expect(VIDEO_EXERCISES.get('mur/3')?.exerciseKey).toBe(
      'video-elevation-des-bras',
    );
    expect(VIDEO_EXERCISES.get('mur/1')?.exerciseKey).toBe(
      VIDEO_EXERCISES.get('mix2/1')?.exerciseKey,
    );
  });

  it('ignore un identifiant de vidéo inconnu ou mal formé', () => {
    const parse = (videoId: unknown) =>
      parseActivityMetadata(JSON.stringify({ videoId })).video;
    expect(parse('mur/1')?.title).toBe('Squat au mur');
    expect(parse('mur/9')).toBeUndefined();
    expect(parse('constructor')).toBeUndefined();
    expect(parse(3)).toBeUndefined();
  });
});
