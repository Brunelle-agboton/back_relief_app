import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { PainInputDto } from './dto/pain-input.dto';
import { HydrationInputDto } from './dto/hydration-input.dto';
import { HydrationDailyDto } from './dto/hydration-daily.dto';
import { UserService } from '../user/user.service';
import { AuthenticatedRequest } from '../../common/types/authenticated-request.interface';
import { isProgressRange } from './progress';

/**
 * Données de santé au sens de l'article 9 du RGPD : toutes les routes exigent
 * une authentification et ne portent que sur l'utilisateur du jeton.
 *
 * SEC-04 : les routes de scaffolding `GET /health`, `GET /health/:id`,
 * `PATCH /health/:id` et `DELETE /health/:id` ont été supprimées. Elles
 * n'implémentaient rien (elles renvoyaient des chaînes littérales), n'étaient
 * protégées par aucun guard, et `GET /health` entrait en conflit avec la sonde
 * de disponibilité déclarée dans AppController. Le conflit de route est donc
 * levé : `GET /health` désigne sans ambiguïté la sonde.
 */
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('health')
export class HealthController {
  constructor(
    private readonly healthService: HealthService,
    private readonly userService: UserService,
  ) {}

  @Get('pain-options')
  getPainOptions() {
    return this.healthService.getPainOptions();
  }

  @Post('pain')
  async submitPain(
    @Req() req: AuthenticatedRequest,
    @Body() dto: PainInputDto,
  ) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.submitPain(dto, user);
  }

  @Get('pains-latest')
  async getPainsLatest(@Req() req: AuthenticatedRequest) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.getPainsLatest(user);
  }

  @Post('hydration')
  async setHydratation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: HydrationInputDto,
  ) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.setHydratation(dto.size, user);
  }

  @Get('hydration-latest')
  async latestHydratation(@Req() req: AuthenticatedRequest) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.latestHydratation(user);
  }

  /**
   * Compteurs du jour de l'accueil patient : pauses terminées et verres bus.
   * `GET /health` reste la sonde de disponibilité ; `GET /health/today` ne
   * crée donc aucun conflit de route.
   */
  @Get('today')
  async dailyCounters(@Req() req: AuthenticatedRequest) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.getDailyCounters(user);
  }

  /**
   * Données de l'écran Progression. `range` vaut `week`, `month` ou `year` ;
   * une valeur absente ou inconnue retombe sur la semaine plutôt que
   * d'échouer, l'écran restant utilisable.
   */
  @Get('progress')
  async progress(
    @Req() req: AuthenticatedRequest,
    @Query('range') range?: string,
  ) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.getProgress(
      user,
      isProgressRange(range) ? range : 'week',
    );
  }

  /** Objectifs de la semaine, badges et points de l'onglet Objectifs. */
  @Get('goals')
  async goals(@Req() req: AuthenticatedRequest) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.getGoals(user);
  }

  /** Règle le total d'hydratation du jour (compteur absolu de la maquette). */
  @Put('hydration/today')
  async setDailyHydration(
    @Req() req: AuthenticatedRequest,
    @Body() dto: HydrationDailyDto,
  ) {
    const user = await this.userService.findOne(req.user.userId);
    return this.healthService.setDailyHydration(dto.glasses, user);
  }
}
