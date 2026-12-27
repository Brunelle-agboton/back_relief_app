import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import { configService } from '../../config/config.service';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Envoi des e-mails transactionnels par SMTP.
 *
 * Sans serveur configuré, le message est écrit dans les journaux : pratique en
 * développement, et impossible en production, où `getMailConfig` fait échouer
 * le démarrage (un code à usage unique n'a rien à faire dans un journal).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor() {
    const config = configService.getMailConfig();
    this.from = config?.from ?? '';
    this.transporter = config ? createTransport(config.smtp) : null;
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(
        `SMTP non configuré, e-mail non envoyé à ${message.to} — ${message.subject}\n${message.text}`,
      );
      return;
    }
    await this.transporter.sendMail({ from: this.from, ...message });
  }
}
