import { ValidationPipe } from '@nestjs/common';

/**
 * SEC-05 : validation globale, partagée par main.ts et les tests
 * d'intégration pour que ceux-ci éprouvent exactement la chaîne de production.
 *
 *  - `whitelist`   : supprime tout champ non déclaré dans le DTO — c'est ce
 *    qui neutralise le mass assignment et l'escalade de privilèges via
 *    `role` (SEC-03).
 *  - `transform`   : instancie réellement le DTO, sans quoi les décorateurs
 *    @Type/@Transform et les coercitions ne s'appliquent pas.
 *  - `forbidNonWhitelisted` reste à false : les clients mobiles déjà publiés
 *    envoient des champs surnuméraires (`userId`, `adresse`…). Ils sont
 *    supprimés silencieusement plutôt que de provoquer un 400.
 */
export function buildValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: false,
    transformOptions: { enableImplicitConversion: false },
  });
}
