import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AccountEmailService } from './account-email.service';
import { EmailCodeService } from './email-code.service';
import { EmailCode } from './entities/email-code.entity';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { MailModule } from '../mail/mail.module';
import { UserModule } from '../user/user.module';
import { PractitionerProfileModule } from '../practitioner_profile/practitioner_profile.module';
import { AppointmentModule } from '../appointment/appointment.module';
import { getAccessTokenTtl, getJwtSecret } from './jwt.constants';

@Module({
  imports: [
    TypeOrmModule.forFeature([EmailCode]),
    forwardRef(() => UserModule),
    forwardRef(() => PractitionerProfileModule),
    forwardRef(() => AppointmentModule),
    MailModule,
    PassportModule,
    // registerAsync : le secret est résolu au démarrage de l'application, ce qui
    // fait échouer le boot (et non une requête sur deux) si JWT_SECRET manque.
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: getJwtSecret(),
        signOptions: { expiresIn: getAccessTokenTtl() },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy, EmailCodeService, AccountEmailService],
  controllers: [AuthController],
  exports: [AuthService, AccountEmailService],
})
export class AuthModule {}
