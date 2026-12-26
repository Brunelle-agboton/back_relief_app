/**
 * Stockage public des vidéos de pause (OVH Object Storage).
 *
 * Le nom du conteneur est dans l'hôte : OVH refuse les lectures anonymes
 * quand il est placé dans le chemin. Pour changer de conteneur ou de version
 * sans toucher au code, définir `EXPO_PUBLIC_VIDEO_BASE_URL` au moment du build.
 */
export const VIDEO_BASE_URL =
  process.env.EXPO_PUBLIC_VIDEO_BASE_URL ||
  'https://br-video-pause-active-1.s3.bhs.io.cloud.ovh.net/pauses-actives/v1/';

/** URL absolue d'un média, quel que soit le `/` final de l'adresse de base. */
export function videoMediaUrl(path: string, base: string = VIDEO_BASE_URL): string {
  return `${base.replace(/\/+$/, '')}/${path.split('/').map(encodeURIComponent).join('/')}`;
}
