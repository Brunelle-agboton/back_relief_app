import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import api, { setOnUnauthorized } from '../api';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

const onUnauthorized = jest.fn();
let refresh: jest.SpyInstance;

const failure = (status: number, config: InternalAxiosRequestConfig) =>
  new AxiosError(`status ${status}`, undefined, config, null, {
    status,
    data: {},
    statusText: '',
    headers: {},
    config,
  });

/** Serveur factice : n'accepte que le jeton `valide`. */
const server = jest.fn(async (config: InternalAxiosRequestConfig) => {
  if (config.headers.Authorization !== 'Bearer valide') throw failure(401, config);
  return { status: 200, data: 'ok', statusText: '', headers: {}, config };
});

beforeEach(() => {
  jest.clearAllMocks();
  mockStore.clear();
  mockStore.set('auth_token', 'expiré');
  mockStore.set('auth_refresh_token', 'r1');
  api.defaults.adapter = server;
  setOnUnauthorized(onUnauthorized);
  refresh = jest.spyOn(axios, 'post').mockResolvedValue({
    data: { access_token: 'valide', refresh_token: 'r2' },
  });
});

afterEach(() => refresh.mockRestore());

describe('session expirée', () => {
  it('renouvelle le jeton une seule fois pour deux requêtes simultanées', async () => {
    const results = await Promise.all([api.get('/summary/details'), api.get('/health/today')]);

    expect(results.map((result) => result.data)).toEqual(['ok', 'ok']);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh.mock.calls[0].slice(0, 2)).toEqual(['/auth/refresh', { refresh_token: 'r1' }]);
    expect(mockStore.get('auth_token')).toBe('valide');
    expect(mockStore.get('auth_refresh_token')).toBe('r2');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('renvoie le corps de la requête à l’identique', async () => {
    await api.post('/activity', { type: 'pause_started' });
    expect(server).toHaveBeenCalledTimes(2);
    expect(JSON.parse(server.mock.calls[1][0].data)).toEqual({ type: 'pause_started' });
  });

  it('déconnecte quand le renouvellement est refusé', async () => {
    refresh.mockRejectedValue(failure(401, {} as InternalAxiosRequestConfig));
    await expect(api.get('/health/today')).rejects.toThrow('status 401');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(mockStore.size).toBe(0);
  });

  it('garde la session si le renouvellement échoue faute de réseau', async () => {
    refresh.mockRejectedValue(new AxiosError('Network Error'));
    await expect(api.get('/health/today')).rejects.toThrow('Network Error');
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(mockStore.get('auth_refresh_token')).toBe('r1');
  });

  it('ne boucle pas si le nouveau jeton est lui aussi refusé', async () => {
    refresh.mockResolvedValue({ data: { access_token: 'refusé', refresh_token: 'r2' } });
    await expect(api.get('/health/today')).rejects.toThrow('status 401');
    expect(server).toHaveBeenCalledTimes(2);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('laisse l’écran de connexion traiter un mauvais mot de passe', async () => {
    await expect(api.post('/user/login', {})).rejects.toThrow('status 401');
    expect(refresh).not.toHaveBeenCalled();
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
