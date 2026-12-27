import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AccountEmailService } from './account-email.service';
import { AuthService } from './auth.service';
import {
  EmailDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/account-email.dto';
import { LoginUserDto } from '../user/dto/login-user.dto';
import { RegisterPractitionerDto } from './dto/register-practitioner.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard } from './jwt.guard';
import { AuthenticatedRequest } from '../../common/types/authenticated-request.interface';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly accountEmailService: AccountEmailService,
  ) {}

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() dto: LoginUserDto) {
    const user = await this.authService.validateUser(dto.email, dto.password);
    if (!user) throw new UnauthorizedException();
    return this.authService.login(user);
  }

  /** SEC-08 : renouvelle l'access token sans redemander les identifiants. */
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refresh_token);
  }

  /** SEC-08 : révoque côté serveur tous les jetons de l'appelant. */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  async logout(@Req() req: AuthenticatedRequest) {
    return this.authService.logout(req.user.userId);
  }

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Post('register-practitioner')
  async registerPractitioner(@Body() dto: RegisterPractitionerDto) {
    return this.authService.registerPractitioner(dto);
  }

  /* ------------------------------------------------- Codes par e-mail */

  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.accountEmailService.verifyEmail(dto.email, dto.code);
    return { message: 'Adresse e-mail confirmée' };
  }

  /**
   * Les deux demandes d'envoi répondent immédiatement et à l'identique, que le
   * compte existe ou non : l'envoi se poursuit en arrière-plan.
   */
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @HttpCode(HttpStatus.OK)
  @Post('resend-verification')
  resendVerification(@Body() dto: EmailDto) {
    void this.accountEmailService.resendVerification(dto.email);
    return { message: 'Si un compte est à confirmer, un code a été envoyé' };
  }

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  forgotPassword(@Body() dto: EmailDto) {
    void this.accountEmailService.sendPasswordReset(dto.email);
    return { message: 'Si un compte existe, un code a été envoyé' };
  }

  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.accountEmailService.resetPassword(
      dto.email,
      dto.code,
      dto.newPassword,
    );
    return { message: 'Mot de passe modifié, veuillez vous reconnecter' };
  }
}
