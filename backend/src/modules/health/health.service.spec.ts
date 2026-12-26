import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PainRecord, HydrationRecord } from './entities/health.entity';
import { Activity, ActivityType } from '../activity/entities/activity.entity';
import { Exercise } from '../exercise/entities/exercise.entity';
import { User } from '../user/entities/user.entity';
import { Repository } from 'typeorm';
import { PainInputDto } from './dto/pain-input.dto';
import {
  DAILY_HYDRATION_GOAL,
  DAILY_HYDRATION_MAX,
  DAILY_PAUSE_GOAL,
  GLASS_SIZE,
} from './daily-goals';
import {
  UUID_A,
  UUID_B,
  UUID_C,
  UUID_D,
  UUID_E,
  UUID_MISSING,
} from '../../common/testing/uuid.fixtures';

describe('HealthService', () => {
  let service: HealthService;
  let painRecordRepository: Repository<PainRecord>;
  let hydrationRecordRepository: Repository<HydrationRecord>;
  let activityRepository: Repository<Activity>;
  let exerciseRepository: Repository<Exercise>;

  const mockPainRecordRepository = {
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockHydrationRecordRepository = {
    save: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
    delete: jest.fn(),
  };

  const mockActivityRepository = {
    find: jest.fn(),
    count: jest.fn(),
  };

  const mockExerciseRepository = {
    findOne: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: getRepositoryToken(PainRecord),
          useValue: mockPainRecordRepository,
        },
        {
          provide: getRepositoryToken(HydrationRecord),
          useValue: mockHydrationRecordRepository,
        },
        {
          provide: getRepositoryToken(Activity),
          useValue: mockActivityRepository,
        },
        {
          provide: getRepositoryToken(Exercise),
          useValue: mockExerciseRepository,
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
    painRecordRepository = module.get<Repository<PainRecord>>(
      getRepositoryToken(PainRecord),
    );
    hydrationRecordRepository = module.get<Repository<HydrationRecord>>(
      getRepositoryToken(HydrationRecord),
    );
    activityRepository = module.get<Repository<Activity>>(
      getRepositoryToken(Activity),
    );
    exerciseRepository = module.get<Repository<Exercise>>(
      getRepositoryToken(Exercise),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getPainOptions', () => {
    it('should return pain locations', () => {
      expect(service.getPainOptions()).toBeDefined();
    });
  });

  describe('submitPain', () => {
    it("rattache le relevé à l'utilisateur fourni par le contrôleur", async () => {
      const dto: PainInputDto = {
        painLocation: 'Bas du dos',
        painLevel: 5,
        painDescription: '',
      };
      const user = new User();
      user.id = UUID_C;

      await service.submitPain(dto, user);

      expect(painRecordRepository.save).toHaveBeenCalledWith({
        ...dto,
        user,
        recordedAt: expect.any(Date),
      });
    });
  });

  describe('getPainsLatest', () => {
    it('should return latest pains', async () => {
      const user = new User();
      const painRecord = new PainRecord();
      painRecord.painLocation = 'head';
      painRecord.painLevel = 5;
      painRecord.painDescription = 'headache';
      mockPainRecordRepository.find.mockResolvedValue([painRecord]);
      mockActivityRepository.find.mockResolvedValue([]);
      mockExerciseRepository.findOne.mockResolvedValue(null);

      const result = await service.getPainsLatest(user);

      expect(painRecordRepository.find).toHaveBeenCalled();
      expect(activityRepository.find).toHaveBeenCalled();
      expect(result.lastPainByLocation).toEqual({
        // `moment` s'ajoute à la forme renvoyée ; il est nul tant que le
        // relevé n'en porte pas, pour ne pas laisser croire à « avant ».
        head: { level: 5, desc: 'headache', moment: null },
      });
    });

    it('utilise une chaîne vide quand painDescription est null', async () => {
      const user = new User();
      const painRecord = new PainRecord();
      painRecord.painLocation = 'épaule';
      painRecord.painLevel = 3;
      painRecord.painDescription = null;
      mockPainRecordRepository.find.mockResolvedValue([painRecord]);
      mockActivityRepository.find.mockResolvedValue([]);

      const result = await service.getPainsLatest(user);

      expect(result.lastPainByLocation['épaule'].desc).toBe('');
    });

    it('renvoie le moment enregistré, et nul si la valeur est inconnue', async () => {
      const user = new User();
      const withMoment = new PainRecord();
      withMoment.painLocation = 'Lombaires';
      withMoment.painLevel = 6;
      withMoment.painMoment = 'apres';
      const bogus = new PainRecord();
      bogus.painLocation = 'Épaules';
      bogus.painLevel = 2;
      bogus.painMoment = 'n’importe quoi' as never;

      mockPainRecordRepository.find.mockResolvedValue([withMoment, bogus]);
      mockActivityRepository.find.mockResolvedValue([]);

      const result = await service.getPainsLatest(user);

      expect(result.lastPainByLocation['Lombaires'].moment).toBe('apres');
      expect(result.lastPainByLocation['Épaules'].moment).toBeNull();
    });

    it('retourne un objet vide quand aucune douleur enregistrée', async () => {
      const user = new User();
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([]);

      const result = await service.getPainsLatest(user);

      expect(result.lastPainByLocation).toEqual({});
    });

    it("écarte l'activité dont l'exercice n'existe plus", async () => {
      // Cette assertion vérifiait auparavant que la route renvoyait `null`
      // dans la liste. Le client lisait alors `exercise.id` sur ce `null` et
      // l'écran de bilan tombait : la route ne renvoie plus de trou.
      const user = new User();
      const activity = new Activity();
      activity.metadata = JSON.stringify({ exerciceId: UUID_A });
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([activity]);
      // MET-11 : une seule requête groupée remplace le findOne par activité.
      mockExerciseRepository.find.mockResolvedValue([]);

      const result = await service.getPainsLatest(user);

      expect(result.exercises).toEqual([]);
    });

    it("écarte une activité sans identifiant d'exercice", async () => {
      const user = new User();
      const activity = new Activity();
      activity.metadata = JSON.stringify({ lineOrder: 1 });
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([activity]);
      mockExerciseRepository.find.mockResolvedValue([]);

      const result = await service.getPainsLatest(user);

      expect(result.exercises).toEqual([]);
    });

    it('renvoie les exercices des pauses en vidéo, absents de la base', async () => {
      const activity = new Activity();
      activity.metadata = JSON.stringify({ videoId: 'mur/1', lineOrder: 1 });
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([activity]);

      const result = await service.getPainsLatest(new User());

      expect(result.exercises).toEqual([
        { id: 'video-squat-au-mur', title: 'Squat au mur', videoId: 'mur/1' },
      ]);
      expect(mockExerciseRepository.find).not.toHaveBeenCalled();
    });

    it('ne garde que les activités dont l’exercice est retrouvé', async () => {
      const user = new User();
      const known = new Activity();
      known.metadata = JSON.stringify({ exerciceId: UUID_A });
      const orphan = new Activity();
      orphan.metadata = JSON.stringify({ exerciceId: UUID_MISSING });
      const exercise = new Exercise();
      exercise.id = UUID_A;
      exercise.title = 'Étirement cervical';
      exercise.image = 'cervical.jpg';

      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([orphan, known]);
      mockExerciseRepository.find.mockResolvedValue([exercise]);

      const result = await service.getPainsLatest(user);

      expect(result.exercises).toEqual([
        { id: UUID_A, title: 'Étirement cervical', image: 'cervical.jpg' },
      ]);
    });

    it('should return exercise details if found', async () => {
      const user = new User();
      const activity = new Activity();
      activity.metadata = JSON.stringify({ exerciceId: UUID_A });
      const exercise = new Exercise();
      exercise.id = UUID_A;
      exercise.title = 'test exercise';
      exercise.image = 'test.jpg';
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([activity]);
      mockExerciseRepository.find.mockResolvedValue([exercise]);

      const result = await service.getPainsLatest(user);

      // Une seule requête, quel que soit le nombre d'activités.
      expect(mockExerciseRepository.find).toHaveBeenCalledTimes(1);
      expect(result.exercises).toEqual([
        { id: UUID_A, title: 'test exercise', image: 'test.jpg' },
      ]);
    });

    // Depuis les clés uuid : un exerciceId qui n'est pas un UUID atteindrait
    // une colonne uuid et ferait échouer la requête PostgreSQL en 500.
    it("ignore un exerciceId qui n'est pas un UUID", async () => {
      const user = new User();
      const activity = new Activity();
      activity.metadata = JSON.stringify({ exerciceId: 'abc' });
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([activity]);
      mockExerciseRepository.find.mockResolvedValue([]);

      const result = await service.getPainsLatest(user);

      expect(result.exercises).toEqual([]);
      expect(mockExerciseRepository.find).not.toHaveBeenCalled();
    });

    // MET-11 : une métadonnée corrompue ne doit plus faire tomber la route.
    it('ignore une métadonnée JSON malformée sans lever', async () => {
      const user = new User();
      const activity = new Activity();
      activity.metadata = '{ ceci nest pas du json';
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockActivityRepository.find.mockResolvedValue([activity]);
      mockExerciseRepository.find.mockResolvedValue([]);

      const result = await service.getPainsLatest(user);

      expect(result.exercises).toEqual([]);
      expect(mockExerciseRepository.find).not.toHaveBeenCalled();
    });
  });

  describe('setHydratation', () => {
    it('should save a hydration record', async () => {
      const size = '500ml';
      const hydrationRecord = new HydrationRecord();
      mockHydrationRecordRepository.save.mockResolvedValue(hydrationRecord);

      const user = new User();
      user.id = UUID_C;

      const result = await service.setHydratation(size, user);

      // Le relevé était enregistré sans utilisateur : il n'était jamais relu.
      expect(hydrationRecordRepository.save).toHaveBeenCalledWith({
        bottleSize: size,
        user,
        recordedAt: expect.any(Date),
      });
      expect(result).toEqual(hydrationRecord);
    });
  });

  describe('latestHydratation', () => {
    it('should return latest hydratation', async () => {
      const user = new User();
      const hydrationRecord = new HydrationRecord();
      hydrationRecord.bottleSize = '500ml';
      mockHydrationRecordRepository.find.mockResolvedValue([hydrationRecord]);

      const result = await service.latestHydratation(user);

      expect(hydrationRecordRepository.find).toHaveBeenCalledWith({
        where: { user: { id: user.id } },
        order: { recordedAt: 'DESC' },
        take: 2,
      });
      expect(result).toEqual('500ml');
    });

    it('should return null if no hydration record is found', async () => {
      const user = new User();
      mockHydrationRecordRepository.find.mockResolvedValue([]);

      const result = await service.latestHydratation(user);

      expect(hydrationRecordRepository.find).toHaveBeenCalled();
      expect(result).toBeNull();
    });
  });

  // SEC-04 : les méthodes de scaffolding (findAll / findOne / update / remove,
  // qui renvoyaient des chaînes littérales sur des routes publiques) ont été
  // supprimées avec les routes qu'elles servaient.
  describe('surface du service', () => {
    it("n'expose plus les méthodes de scaffolding", () => {
      expect((service as any).create).toBeUndefined();
      expect((service as any).findAll).toBeUndefined();
      expect((service as any).findOne).toBeUndefined();
      expect((service as any).update).toBeUndefined();
      expect((service as any).remove).toBeUndefined();
    });
  });
  describe('getDailyCounters', () => {
    it('compte les pauses terminées et les verres de la journée en cours', async () => {
      const user = { id: UUID_A } as User;
      mockActivityRepository.count.mockResolvedValue(2);
      mockHydrationRecordRepository.count.mockResolvedValue(3);

      const result = await service.getDailyCounters(user);

      expect(result).toEqual({
        date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        pauses: { done: 2, goal: DAILY_PAUSE_GOAL },
        hydration: { done: 3, goal: DAILY_HYDRATION_GOAL },
      });

      const activityWhere = mockActivityRepository.count.mock.calls[0][0].where;
      expect(activityWhere.user).toEqual({ id: UUID_A });
      expect(activityWhere.type).toBe(ActivityType.PAUSE_COMPLETED);
      expect(activityWhere.createdAt).toBeDefined();

      const hydrationWhere =
        mockHydrationRecordRepository.count.mock.calls[0][0].where;
      expect(hydrationWhere.user).toEqual({ id: UUID_A });
      expect(hydrationWhere.recordedAt).toBeDefined();
    });

    it("ne plafonne pas un historique antérieur supérieur à l'objectif", async () => {
      mockActivityRepository.count.mockResolvedValue(0);
      mockHydrationRecordRepository.count.mockResolvedValue(9);

      const result = await service.getDailyCounters({ id: UUID_A } as User);

      expect(result.hydration.done).toBe(9);
    });
  });

  describe('setDailyHydration', () => {
    const user = { id: UUID_A } as User;

    it('ajoute les verres manquants sans toucher aux relevés existants', async () => {
      mockHydrationRecordRepository.find.mockResolvedValue([
        { id: UUID_B, bottleSize: GLASS_SIZE, recordedAt: new Date() },
      ]);

      const result = await service.setDailyHydration(3, user);

      expect(result).toEqual({ done: 3, goal: DAILY_HYDRATION_GOAL });
      expect(mockHydrationRecordRepository.delete).not.toHaveBeenCalled();
      const saved = mockHydrationRecordRepository.save.mock.calls[0][0];
      expect(saved).toHaveLength(2);
      expect(saved[0]).toMatchObject({ bottleSize: GLASS_SIZE, user });
    });

    it('retire les relevés les plus récents en trop', async () => {
      mockHydrationRecordRepository.find.mockResolvedValue([
        { id: UUID_B, recordedAt: new Date('2026-01-01T08:00:00Z') },
        { id: UUID_C, recordedAt: new Date('2026-01-01T10:00:00Z') },
        { id: UUID_D, recordedAt: new Date('2026-01-01T12:00:00Z') },
      ]);

      const result = await service.setDailyHydration(1, user);

      expect(result).toEqual({ done: 1, goal: DAILY_HYDRATION_GOAL });
      expect(mockHydrationRecordRepository.save).not.toHaveBeenCalled();
      expect(mockHydrationRecordRepository.delete).toHaveBeenCalledWith([
        UUID_C,
        UUID_D,
      ]);
    });

    it("n'écrit rien quand le total demandé est déjà atteint", async () => {
      mockHydrationRecordRepository.find.mockResolvedValue([
        { id: UUID_B, recordedAt: new Date() },
        { id: UUID_C, recordedAt: new Date() },
      ]);

      await service.setDailyHydration(2, user);

      expect(mockHydrationRecordRepository.save).not.toHaveBeenCalled();
      expect(mockHydrationRecordRepository.delete).not.toHaveBeenCalled();
    });

    it("accepte un total au-delà de l'objectif", async () => {
      mockHydrationRecordRepository.find.mockResolvedValue([]);

      const result = await service.setDailyHydration(8, user);

      expect(result).toEqual({ done: 8, goal: DAILY_HYDRATION_GOAL });
      expect(mockHydrationRecordRepository.save.mock.calls[0][0]).toHaveLength(
        8,
      );
    });

    it('borne la valeur reçue au plafond de saisie', async () => {
      mockHydrationRecordRepository.find.mockResolvedValue([]);

      const result = await service.setDailyHydration(42, user);

      expect(result.done).toBe(DAILY_HYDRATION_MAX);
      expect(mockHydrationRecordRepository.save.mock.calls[0][0]).toHaveLength(
        DAILY_HYDRATION_MAX,
      );
    });
  });
  describe('getProgress', () => {
    const NOW = new Date(2026, 11, 16, 15, 0, 0);
    const at = (day: number, hour = 10) => new Date(2026, 11, day, hour);

    it('assemble assiduité, pauses du mois, douleur et hydratation', async () => {
      const user = { id: UUID_A } as User;
      mockActivityRepository.find.mockResolvedValue([
        { id: UUID_B, createdAt: at(2) },
        { id: UUID_C, createdAt: at(14) },
        { id: UUID_D, createdAt: at(16) },
      ]);
      mockPainRecordRepository.find.mockResolvedValue([
        { id: UUID_B, painLevel: 8, recordedAt: at(14) },
        { id: UUID_C, painLevel: 6, recordedAt: at(16) },
      ]);
      mockHydrationRecordRepository.find.mockResolvedValue([
        { id: UUID_B, recordedAt: at(14) },
        { id: UUID_C, recordedAt: at(14) },
        { id: UUID_D, recordedAt: at(15) },
      ]);

      const result = await service.getProgress(user, 'week', NOW);

      expect(result.week.activeDays).toBe(2);
      expect(result.pausesThisMonth).toBe(3);
      expect(result.pain.points.map((point) => point.value)).toEqual([
        8,
        null,
        6,
        null,
        null,
        null,
        null,
      ]);
      expect(result.pain.trend).toBe(-25);
      expect(result.hydration.points.map((point) => point.value)).toEqual([
        2,
        1,
        0,
        null,
        null,
        null,
        null,
      ]);
      expect(result.hydration.average).toBe(1);
      expect(result.hydration.goal).toBe(DAILY_HYDRATION_GOAL);

      // Les trois requêtes restent limitées à l'utilisateur du jeton.
      for (const repo of [
        mockActivityRepository,
        mockPainRecordRepository,
        mockHydrationRecordRepository,
      ]) {
        expect(repo.find.mock.calls[0][0].where.user).toEqual({ id: UUID_A });
      }
    });

    it('découpe la douleur selon la période demandée', async () => {
      mockActivityRepository.find.mockResolvedValue([]);
      mockPainRecordRepository.find.mockResolvedValue([]);
      mockHydrationRecordRepository.find.mockResolvedValue([]);

      const year = await service.getProgress(
        { id: UUID_A } as User,
        'year',
        NOW,
      );

      expect(year.pain.points).toHaveLength(12);
      expect(year.pain.trend).toBeNull();
      expect(year.week.activeDays).toBe(0);
    });
  });
  describe('getGoals', () => {
    it("lit les pauses terminées de l'utilisateur et en déduit les objectifs", async () => {
      const user = { id: UUID_A } as User;
      mockActivityRepository.find.mockResolvedValue([
        {
          id: UUID_B,
          createdAt: new Date(2026, 11, 14, 9),
          metadata: JSON.stringify({ exerciceId: UUID_C }),
        },
      ]);

      const result = await service.getGoals(user, new Date(2026, 11, 16, 15));

      const where = mockActivityRepository.find.mock.calls[0][0].where;
      expect(where.user).toEqual({ id: UUID_A });
      expect(where.type).toBe(ActivityType.PAUSE_COMPLETED);
      expect(result.week.done).toBe(1);
      expect(
        result.badges.find((entry) => entry.id === 'explorer')?.progress,
      ).toBe(1);
    });

    it('compte les exercices vidéo différents, sans doublon entre pauses', async () => {
      const ids = ['mur/1', 'mur2/1', 'mur/2'];
      mockActivityRepository.find.mockResolvedValue(
        ids.map((videoId, index) => ({
          id: `${index}`,
          createdAt: new Date(2026, 11, 14, 9 + index),
          metadata: JSON.stringify({ videoId, lineOrder: 1 }),
        })),
      );

      const result = await service.getGoals(
        { id: UUID_A } as User,
        new Date(2026, 11, 16, 15),
      );

      expect(result.week.done).toBe(3);
      expect(
        result.badges.find((entry) => entry.id === 'explorer')?.progress,
      ).toBe(2);
    });
  });
});
