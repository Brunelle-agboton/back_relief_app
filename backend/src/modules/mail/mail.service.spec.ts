import { ConfigService } from '../../config/config.service';

const SMTP = {
  SMTP_HOST: 'smtp.example.test',
  SMTP_USER: 'user',
  SMTP_PASSWORD: 'pass',
  MAIL_FROM: 'Back Relief <no-reply@example.test>',
};

describe('ConfigService.getMailConfig', () => {
  it('renvoie null en développement sans serveur SMTP', () => {
    expect(new ConfigService({ MODE: 'DEV' }).getMailConfig()).toBeNull();
  });

  it.each(Object.keys(SMTP))('exige %s en production', (key) => {
    const env = { MODE: 'PROD', ...SMTP, [key]: '' };
    expect(() => new ConfigService(env).getMailConfig()).toThrow(key);
  });

  it.each([
    [undefined, { port: 587, secure: false, requireTLS: true }],
    ['465', { port: 465, secure: true, requireTLS: false }],
  ])('chiffre toujours la connexion en production (port %s)', (port, smtp) => {
    const env = { MODE: 'PROD', ...SMTP, SMTP_PORT: port };
    expect(new ConfigService(env).getMailConfig()).toMatchObject({
      from: SMTP.MAIL_FROM,
      smtp,
    });
  });
});
