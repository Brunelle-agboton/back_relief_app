import {
  FAV_EXERCISES_KEY,
  loadFavorites,
  parseFavorites,
  toggleFavorite,
} from '@/utils/favorites';

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
  setItem: jest.fn((key: string, value: string) => {
    mockStore.set(key, value);
    return Promise.resolve();
  }),
}));

beforeEach(() => mockStore.clear());

describe('parseFavorites', () => {
  it('tolère un contenu absent ou illisible', () => {
    // Les trois écrans traitaient ce cas différemment ; deux plantaient.
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites('pas du json')).toEqual([]);
    expect(parseFavorites('{"a":1}')).toEqual([]);
  });

  it('ramène les anciens identifiants numériques à des chaînes', () => {
    expect(parseFavorites('[1,"2",3]')).toEqual(['1', '2', '3']);
  });

  it('écarte les entrées qui ne sont pas des identifiants', () => {
    expect(parseFavorites('[1,null,{},"x"]')).toEqual(['1', 'x']);
  });
});

describe('toggleFavorite', () => {
  it('ajoute puis retire le même identifiant', async () => {
    expect(await toggleFavorite(FAV_EXERCISES_KEY, 7)).toEqual(['7']);
    expect(await loadFavorites(FAV_EXERCISES_KEY)).toEqual(['7']);
    expect(await toggleFavorite(FAV_EXERCISES_KEY, '7')).toEqual([]);
    expect(await loadFavorites(FAV_EXERCISES_KEY)).toEqual([]);
  });

  it('ne confond pas un identifiant numérique et son équivalent texte', async () => {
    await toggleFavorite(FAV_EXERCISES_KEY, 7);
    const next = await toggleFavorite(FAV_EXERCISES_KEY, 8);
    expect(next).toEqual(['7', '8']);
  });
});
