/**
 * Favoris d'exercices et de programmes.
 *
 * La même logique de lecture/bascule était recopiée dans trois écrans, avec
 * trois façons de traiter un contenu stocké corrompu. Elle est rassemblée ici
 * et tolère une valeur illisible en repartant d'une liste vide plutôt qu'en
 * faisant tomber l'écran.
 */
export const FAV_EXERCISES_KEY = '@fav_exercises';
export const FAV_PROGRAMS_KEY = '@fav_programs';

export type FavoriteKey = typeof FAV_EXERCISES_KEY | typeof FAV_PROGRAMS_KEY;

interface FavoriteStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

let cachedStorage: FavoriteStorage | null | undefined;

/**
 * Chargement différé du stockage : l'importer au niveau du module ferait
 * échouer tout test qui rend un écran en isolation.
 */
function getStorage(): FavoriteStorage | null {
  if (cachedStorage === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const mod = require('@react-native-async-storage/async-storage');
      cachedStorage = (mod?.default ?? mod) as FavoriteStorage;
    } catch {
      cachedStorage = null;
    }
  }
  return cachedStorage;
}

/** Normalise une liste d'identifiants lue du stockage. */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Les identifiants d'exercice sont des UUID côté API mais ont longtemps
    // été stockés en nombres : on compare toujours sous forme de chaîne.
    return parsed
      .filter((id) => typeof id === 'string' || typeof id === 'number')
      .map((id) => String(id));
  } catch {
    return [];
  }
}

export async function loadFavorites(key: FavoriteKey): Promise<string[]> {
  const storage = getStorage();
  if (!storage) return [];
  try {
    return parseFavorites(await storage.getItem(key));
  } catch {
    return [];
  }
}

/** Bascule un identifiant et renvoie la liste enregistrée. */
export async function toggleFavorite(
  key: FavoriteKey,
  id: string | number,
): Promise<string[]> {
  const target = String(id);
  const current = await loadFavorites(key);
  const next = current.includes(target)
    ? current.filter((entry) => entry !== target)
    : [...current, target];

  const storage = getStorage();
  if (storage) {
    try {
      await storage.setItem(key, JSON.stringify(next));
    } catch {
      // Un stockage indisponible ne doit pas empêcher la bascule à l'écran.
    }
  }
  return next;
}
