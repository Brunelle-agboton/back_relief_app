import axios from 'axios';
import {
  getRefreshToken,
  getToken,
  removeTokens,
  saveRefreshToken,
  saveToken,
} from '../utils/storage';

export const baseURL = process.env.EXPO_PUBLIC_API_URL ?? '';

const api = axios.create({
  baseURL,
  timeout: 15000,
});

// Callback déclenché quand la session est perdue (renouvellement impossible) — injecté par AuthContext
let onUnauthorized: (() => void) | null = null;
export const setOnUnauthorized = (fn: () => void) => {
  onUnauthorized = fn;
};

/** Renouvellement en cours, partagé par les requêtes refusées en même temps. */
let refreshing: Promise<string | null> | null = null;

/**
 * Échange le jeton de renouvellement contre un nouveau jeton d'accès.
 *
 * Renvoie `null` si la session est réellement terminée. Une panne réseau ou
 * serveur est propagée : elle ne doit pas déconnecter la personne.
 */
async function requestNewToken(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;
  try {
    // `axios` et non `api` : cet appel ne doit pas repasser par l'intercepteur.
    const { data } = await axios.post(
      '/auth/refresh',
      { refresh_token: refreshToken },
      { baseURL, timeout: 15000 },
    );
    // Déconnexion pendant l'échange : ne pas ressusciter la session.
    if ((await getRefreshToken()) !== refreshToken) return null;
    await saveToken(data.access_token);
    await saveRefreshToken(data.refresh_token);
    return data.access_token;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) return null;
    throw error;
  }
}

function refreshAccessToken(): Promise<string | null> {
  refreshing ??= requestNewToken().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

const LOGIN_URL = '/user/login';

api.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    // Un 401 à la connexion signifie « mauvais mot de passe », pas « session
    // expirée » : l'écran de connexion s'en charge.
    if (error.response?.status === 401 && request?.url !== LOGIN_URL) {
      if (request && !request.retriedAfterRefresh) {
        const current = await getToken();
        // Le jeton a pu être renouvelé pendant que cette requête était en vol.
        const alreadyRenewed =
          !!current && request.headers?.Authorization !== `Bearer ${current}`;
        const token = alreadyRenewed ? current : await refreshAccessToken();
        if (token) {
          // L'intercepteur de requête repose lui-même le nouveau jeton.
          return api({ ...request, retriedAfterRefresh: true } as typeof request);
        }
      }
      await removeTokens();
      onUnauthorized?.();
      return Promise.reject(error);
    }

    if (!error.response) {
      // Erreur réseau : pas de réponse du serveur
      error.userMessage =
        error.code === 'ECONNABORTED'
          ? 'La requête a pris trop de temps. Réessayez.'
          : 'Connexion impossible. Vérifiez votre connexion internet.';
    } else if (error.response.status >= 500) {
      error.userMessage = 'Une erreur serveur est survenue. Réessayez plus tard.';
    }

    return Promise.reject(error);
  }
);

export default api;
