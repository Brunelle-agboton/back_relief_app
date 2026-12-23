import { IsInt, Max, Min } from 'class-validator';

import { DAILY_HYDRATION_MAX } from '../daily-goals';

/**
 * Total journalier d'hydratation, tel que la feuille de saisie de la maquette
 * l'envoie : l'utilisateur règle un compteur absolu, pas un incrément.
 */
export class HydrationDailyDto {
  @IsInt()
  @Min(0)
  @Max(DAILY_HYDRATION_MAX)
  glasses: number;
}
