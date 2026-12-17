import { Equals, IsBoolean } from 'class-validator';
import { ToOptionalBoolean } from '../../../common/transforms/coerce';

/**
 * CONF-01 : les deux consentements exigés à la création d'un compte.
 *
 * Ils sont distincts et doivent valoir exactement `true` : une case absente,
 * décochée ou envoyée à `false` fait rejeter l'inscription par le
 * ValidationPipe (400). C'est la base légale du traitement — RGPD art. 6 et 9,
 * PIPEDA, Loi 25.
 *
 * La preuve (date, version du texte) est enregistrée par UserService à partir
 * de LEGAL_VERSIONS : le client ne choisit pas la version qu'il prétend avoir
 * acceptée.
 */
export class RegistrationConsentDto {
  /** CGU et politique de confidentialité. */
  @ToOptionalBoolean()
  @IsBoolean({ message: 'acceptTerms doit être un booléen' })
  @Equals(true, {
    message:
      'Les CGU et la politique de confidentialité doivent être acceptées',
  })
  acceptTerms: boolean;

  /** Traitement des données de santé (douleur, hydratation, mensurations). */
  @ToOptionalBoolean()
  @IsBoolean({ message: 'consentHealthData doit être un booléen' })
  @Equals(true, {
    message: 'Le consentement au traitement des données de santé est requis',
  })
  consentHealthData: boolean;
}

/** Champs de consentement, à exclure de toute mise à jour ultérieure du profil. */
export const CONSENT_FIELDS = ['acceptTerms', 'consentHealthData'] as const;
