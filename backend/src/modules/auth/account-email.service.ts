import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { MailService } from '../mail/mail.service';
import { User } from '../user/entities/user.entity';
import { UserService } from '../user/user.service';
import { buildCodeMail } from './account-email.templates';
import { CODE_TTL_MINUTES, EmailCodeService } from './email-code.service';
import { EmailCodePurpose } from './entities/email-code.entity';

/**
 * Vérification de l'adresse e-mail et réinitialisation du mot de passe.
 *
 * Les méthodes d'envoi ne lèvent jamais d'erreur et leurs appelants ne les
 * attendent pas : ni la réponse, ni son délai ne révèlent si un compte existe,
 * et une panne SMTP ne fait pas échouer une inscription (un nouveau code peut
 * être demandé).
 */
@Injectable()
export class AccountEmailService {
  private readonly logger = new Logger(AccountEmailService.name);

  constructor(
    @Inject(forwardRef(() => UserService))
    private readonly userService: UserService,
    private readonly codes: EmailCodeService,
    private readonly mail: MailService,
  ) {}

  async sendVerification(user: Pick<User, 'id' | 'email'>): Promise<void> {
    await this.sendCode(user, EmailCodePurpose.VERIFY_EMAIL);
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.findQuietly(email);
    if (user && !user.emailVerifiedAt) {
      await this.sendCode(user, EmailCodePurpose.VERIFY_EMAIL);
    }
  }

  async sendPasswordReset(email: string): Promise<void> {
    const user = await this.findQuietly(email);
    if (user) {
      await this.sendCode(user, EmailCodePurpose.RESET_PASSWORD);
    }
  }

  async verifyEmail(email: string, code: string): Promise<void> {
    const user = await this.consume(email, EmailCodePurpose.VERIFY_EMAIL, code);
    await this.userService.markEmailVerified(user.id);
  }

  async resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.consume(
      email,
      EmailCodePurpose.RESET_PASSWORD,
      code,
    );
    await this.userService.resetPassword(user.id, newPassword);
  }

  /** Même erreur pour un compte inconnu et un code faux : pas d'énumération. */
  private async consume(
    email: string,
    purpose: EmailCodePurpose,
    code: string,
  ): Promise<User> {
    const user = await this.userService.findByEmail(email);
    if (!user || !(await this.codes.consume(user.id, purpose, code))) {
      throw new BadRequestException('Code invalide ou expiré');
    }
    return user;
  }

  private async findQuietly(email: string): Promise<User | null> {
    try {
      return await this.userService.findByEmail(email);
    } catch (error) {
      this.logger.error("Recherche du compte impossible avant l'envoi", error);
      return null;
    }
  }

  private async sendCode(
    user: Pick<User, 'id' | 'email'>,
    purpose: EmailCodePurpose,
  ): Promise<void> {
    try {
      const code = await this.codes.issue(user.id, purpose);
      if (!code) {
        this.logger.warn(`Limite d'envoi atteinte (${purpose}) : ${user.id}`);
        return;
      }
      await this.mail.send({
        to: user.email,
        ...buildCodeMail(purpose, code, CODE_TTL_MINUTES),
      });
    } catch (error) {
      this.logger.error(`Envoi impossible (${purpose}) : ${user.id}`, error);
    }
  }
}
