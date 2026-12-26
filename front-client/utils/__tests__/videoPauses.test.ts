import { videoMediaUrl } from '@/config/videos';
import { VIDEO_PAUSES, findVideoPause, videoPauseMeta, videoPosterUrl } from '@/utils/videoPauses';

describe('catalogue des pauses en vidéo', () => {
  it('contient 13 pauses de 3 exercices, aux identifiants uniques', () => {
    expect(VIDEO_PAUSES).toHaveLength(13);
    const ids = VIDEO_PAUSES.flatMap((pause) => pause.exercises.map((item) => item.id));
    expect(new Set(ids).size).toBe(39);
  });

  it('classe les pauses dans les catégories du catalogue', () => {
    expect(findVideoPause('mur')?.category).toBe('mur');
    expect(findVideoPause('chaise')?.category).toBe('assis');
    expect(findVideoPause('bureau')?.category).toBe('debout');
    expect(findVideoPause('mix1')?.category).toBeUndefined();
    expect(findVideoPause('inconnue')).toBeUndefined();
  });

  it('retrouve l’aperçu d’un exercice', () => {
    expect(videoPosterUrl('mur/2')).toMatch(/Recharge-au-mur\/2-Pompes-au-mur\.jpg$/);
    expect(videoPosterUrl('mur/9')).toBeUndefined();
    expect(videoPosterUrl(undefined)).toBeUndefined();
  });

  it('résume une pause', () => {
    expect(videoPauseMeta(VIDEO_PAUSES[0])).toBe('3 exercices · 3 min · Mur');
  });

  it('construit la même URL avec ou sans `/` final', () => {
    expect(videoMediaUrl('a/b.mp4', 'https://x.test/v1')).toBe('https://x.test/v1/a/b.mp4');
    expect(videoMediaUrl('a/b.mp4', 'https://x.test/v1/')).toBe('https://x.test/v1/a/b.mp4');
  });
});
