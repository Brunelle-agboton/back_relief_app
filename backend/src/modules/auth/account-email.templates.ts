import { MailMessage } from '../mail/mail.service';
import { EmailCodePurpose } from './entities/email-code.entity';

const COPY: Record<
  EmailCodePurpose,
  { subject: string; intro: string; ignore: string }
> = {
  [EmailCodePurpose.VERIFY_EMAIL]: {
    subject: 'Confirmez votre adresse e-mail',
    intro:
      'Bienvenue sur Back Relief ! Saisissez ce code dans l’application pour confirmer votre adresse e-mail :',
    ignore:
      'Si vous n’avez pas créé de compte Back Relief, ignorez cet e-mail.',
  },
  [EmailCodePurpose.RESET_PASSWORD]: {
    subject: 'Réinitialisation de votre mot de passe',
    intro:
      'Saisissez ce code dans l’application pour choisir un nouveau mot de passe :',
    ignore:
      'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail : votre mot de passe reste inchangé. Ne communiquez ce code à personne.',
  },
};

/**
 * Le nom d'utilisateur est volontairement absent : choisi librement à
 * l'inscription, il permettrait de faire envoyer un texte arbitraire à
 * l'adresse d'un tiers.
 */
export function buildCodeMail(
  purpose: EmailCodePurpose,
  code: string,
  ttlMinutes: number,
): Omit<MailMessage, 'to'> {
  const { subject, intro, ignore } = COPY[purpose];
  const validity = `Ce code est valable ${ttlMinutes} minutes.`;

  return {
    subject: `${subject} — Back Relief`,
    text: `${intro}\n\n${code}\n\n${validity}\n\n${ignore}`,
    html: `<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#1f2933">
    <div style="max-width:480px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px">
      <h1 style="margin:0 0 16px;font-size:20px">${subject}</h1>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.5">${intro}</p>
      <p style="margin:0 0 24px;padding:16px;background:#f4f6f8;border-radius:8px;text-align:center;font-size:30px;font-weight:bold;letter-spacing:8px">${code}</p>
      <p style="margin:0 0 16px;font-size:14px">${validity}</p>
      <p style="margin:0;font-size:13px;line-height:1.5;color:#616e7c">${ignore}</p>
    </div>
  </body>
</html>`,
  };
}
