import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { UserService } from '../user/user.service';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { PainInputDto } from './dto/pain-input.dto';
import { User } from '../user/entities/user.entity';
import { UserRole } from '../../common/enums/user-role.enum';
import { AuthenticatedRequest } from '../../common/types/authenticated-request.interface';
import {
  UUID_A,
  UUID_B,
  UUID_C,
  UUID_D,
  UUID_E,
  UUID_MISSING,
} from '../../common/testing/uuid.fixtures';

const asUser = (userId: string) =>
  ({
    user: { userId, email: 'a@a.com', role: UserRole.USER },
  }) as AuthenticatedRequest;

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: HealthService;
  let userService: UserService;

  const mockHealthService = {
    getPainOptions: jest.fn(),
    submitPain: jest.fn(),
    getPainsLatest: jest.fn(),
    setHydratation: jest.fn(),
    latestHydratation: jest.fn(),
    getDailyCounters: jest.fn(),
    setDailyHydration: jest.fn(),
    getProgress: jest.fn(),
    getGoals: jest.fn(),
  };

  const mockUserService = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthService, useValue: mockHealthService },
        { provide: UserService, useValue: mockUserService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context) => {
          const req = context.switchToHttp().getRequest();
          req.user = { userId: UUID_A, email: 'a@a.com', role: UserRole.USER };
          return true;
        },
      })
      .compile();

    controller = module.get<HealthController>(HealthController);
    healthService = module.get<HealthService>(HealthService);
    userService = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  /**
   * SEC-04 : les routes de scaffolding GET/PATCH/DELETE /health/:id et
   * GET /health ont été supprimées ; elles étaient publiques et entraient en
   * conflit avec la sonde de disponibilité.
   */
  it("n'expose plus les routes CRUD de scaffolding", () => {
    expect((controller as any).findAll).toBeUndefined();
    expect((controller as any).findOne).toBeUndefined();
    expect((controller as any).update).toBeUndefined();
    expect((controller as any).remove).toBeUndefined();
  });

  describe('getPainOptions', () => {
    it('should return pain options', () => {
      const painOptions = ['Haut du dos', 'Bas du dos'];
      mockHealthService.getPainOptions.mockReturnValue(painOptions);
      expect(controller.getPainOptions()).toEqual(painOptions);
      expect(healthService.getPainOptions).toHaveBeenCalled();
    });
  });

  describe('submitPain', () => {
    const dto: PainInputDto = {
      painLocation: 'Bas du dos',
      painLevel: 5,
      painDescription: '',
    };

    it("rattache le relevé à l'utilisateur du jeton", async () => {
      const user = new User();
      mockUserService.findOne.mockResolvedValue(user);
      mockHealthService.submitPain.mockResolvedValue({ ...dto, user });

      const result = await controller.submitPain(asUser(UUID_A), dto);

      expect(userService.findOne).toHaveBeenCalledWith(UUID_A);
      expect(healthService.submitPain).toHaveBeenCalledWith(dto, user);
      expect(result).toEqual({ ...dto, user });
    });

    it("propage l'erreur si le compte du jeton n'existe plus", async () => {
      mockUserService.findOne.mockRejectedValue(
        new NotFoundException('User with id 1 not found'),
      );
      await expect(controller.submitPain(asUser(UUID_A), dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getPainsLatest', () => {
    it('should get latest pains for a user', async () => {
      const user = new User();
      mockUserService.findOne.mockResolvedValue(user);
      mockHealthService.getPainsLatest.mockResolvedValue([]);
      await controller.getPainsLatest(asUser(UUID_A));
      expect(healthService.getPainsLatest).toHaveBeenCalledWith(user);
    });
  });

  describe('setHydratation', () => {
    it("rattache le relevé d'hydratation à l'utilisateur du jeton", async () => {
      const user = new User();
      mockUserService.findOne.mockResolvedValue(user);
      await controller.setHydratation(asUser(UUID_A), { size: '500ml' });
      expect(healthService.setHydratation).toHaveBeenCalledWith('500ml', user);
    });
  });

  describe('latestHydratation', () => {
    it('should get latest hydratation for a user', async () => {
      const user = new User();
      mockUserService.findOne.mockResolvedValue(user);
      await controller.latestHydratation(asUser(UUID_A));
      expect(healthService.latestHydratation).toHaveBeenCalledWith(user);
    });
  });
  describe('dailyCounters', () => {
    it('résout le user du jeton puis délègue au service', async () => {
      const user = { id: UUID_A } as User;
      mockUserService.findOne.mockResolvedValue(user);
      mockHealthService.getDailyCounters.mockResolvedValue({
        date: '2026-11-28',
        pauses: { done: 1, goal: 5 },
        hydration: { done: 2, goal: 5 },
      });

      const result = await controller.dailyCounters(asUser(UUID_A));

      expect(userService.findOne).toHaveBeenCalledWith(UUID_A);
      expect(healthService.getDailyCounters).toHaveBeenCalledWith(user);
      expect(result.hydration).toEqual({ done: 2, goal: 5 });
    });
  });

  describe('setDailyHydration', () => {
    it("transmet le total du corps de requête, jamais l'utilisateur", async () => {
      const user = { id: UUID_A } as User;
      mockUserService.findOne.mockResolvedValue(user);
      mockHealthService.setDailyHydration.mockResolvedValue({
        done: 4,
        goal: 5,
      });

      const result = await controller.setDailyHydration(asUser(UUID_A), {
        glasses: 4,
      });

      expect(healthService.setDailyHydration).toHaveBeenCalledWith(4, user);
      expect(result).toEqual({ done: 4, goal: 5 });
    });
  });
  describe('progress', () => {
    it('transmet la période demandée', async () => {
      const user = { id: UUID_A } as User;
      mockUserService.findOne.mockResolvedValue(user);

      await controller.progress(asUser(UUID_A), 'month');

      expect(healthService.getProgress).toHaveBeenCalledWith(user, 'month');
    });

    it('retombe sur la semaine pour une période absente ou inconnue', async () => {
      const user = { id: UUID_A } as User;
      mockUserService.findOne.mockResolvedValue(user);

      await controller.progress(asUser(UUID_A), 'decade');
      await controller.progress(asUser(UUID_A));

      expect(mockHealthService.getProgress).toHaveBeenNthCalledWith(
        1,
        user,
        'week',
      );
      expect(mockHealthService.getProgress).toHaveBeenNthCalledWith(
        2,
        user,
        'week',
      );
    });
  });
  describe('goals', () => {
    it("délègue au service pour l'utilisateur du jeton", async () => {
      const user = { id: UUID_A } as User;
      mockUserService.findOne.mockResolvedValue(user);

      await controller.goals(asUser(UUID_A));

      expect(healthService.getGoals).toHaveBeenCalledWith(user);
    });
  });
});
