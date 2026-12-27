import { IsEmail, IsString, Matches, MinLength } from 'class-validator';
import { NormalizeEmail } from '../../../common/transforms/coerce';

/** Demande d'envoi d'un code (vérification ou réinitialisation). */
export class EmailDto {
  @NormalizeEmail()
  @IsEmail()
  email: string;
}

export class VerifyEmailDto extends EmailDto {
  @Matches(/^\d{6}$/, { message: 'Le code comporte 6 chiffres' })
  code: string;
}

export class ResetPasswordDto extends VerifyEmailDto {
  @IsString()
  @MinLength(6)
  newPassword: string;
}
