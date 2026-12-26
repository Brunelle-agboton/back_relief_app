import { isAxiosError, type AxiosError } from 'axios';

type ApiError = AxiosError & { userMessage?: string };

/**
 * Retourne le message d'erreur le plus pertinent pour l'utilisateur.
 *
 * Priorité :
 * 1. `error.userMessage` enrichi par l'intercepteur axios (réseau, timeout, 5xx)
 * 2. `fallback` fourni par l'appelant
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback;
  const apiError = error as ApiError;
  if (apiError.userMessage) return apiError.userMessage;
  return fallback;
}
