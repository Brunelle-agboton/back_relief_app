import { Injectable } from '@nestjs/common';
import { Between, In, Repository } from 'typeorm';
import { PainInputDto } from './dto/pain-input.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { PainRecord, HydrationRecord } from './entities/health.entity';
import { painLocations } from '../../utils/painLocations';
import { User } from '../user/entities/user.entity';
import { Activity, ActivityType } from '../activity/entities/activity.entity';
import { Exercise } from '../exercise/entities/exercise.entity';
import { parseActivityMetadata } from '../activity/activity-metadata';
import { PainMoment, isPainMoment } from './pain-moments';
import { computeGoals } from './goals';
import {
  ProgressRange,
  averagePerBucket,
  countPerBucket,
  meanOfKnown,
  rangeBuckets,
  startOfMonth,
  startOfWeek,
  trendPercent,
  weekActivity,
  weekBuckets,
} from './progress';
import {
  DAILY_HYDRATION_GOAL,
  DAILY_HYDRATION_MAX,
  DAILY_PAUSE_GOAL,
  GLASS_SIZE,
  dayKey,
  dayRange,
} from './daily-goals';

@Injectable()
export class HealthService {
  constructor(
    @InjectRepository(PainRecord)
    private painRecordRepository: Repository<PainRecord>,

    @InjectRepository(HydrationRecord)
    private hydrationRecordRepository: Repository<HydrationRecord>,

    @InjectRepository(Activity)
    private actRepo: Repository<Activity>,

    @InjectRepository(Exercise)
    private readonly exerciseRepo: Repository<Exercise>,
  ) {}

  getPainOptions() {
    return painLocations;
  }

  /**
   * L'utilisateur provient du jeton, jamais du corps de requête (SEC-04/05).
   */
  submitPain(dto: PainInputDto, user: User) {
    return this.painRecordRepository.save({
      ...dto,
      user,
      recordedAt: new Date(),
    });
  }

  async getPainsLatest(user: User) {
    // 1️- Douleurs
    const healths = await this.painRecordRepository.find({
      where: { user: { id: user.id } },
      order: { recordedAt: 'DESC' },
      take: 10,
    });

    type LastPain = {
      level: number;
      desc: string;
      /** Nul tant que le relevé ne porte pas de moment. */
      moment: PainMoment | null;
    };

    let lastPainByLocation: Record<string, LastPain> = {};

    // Dernier niveau de douleur
    if (healths.length > 0) {
      lastPainByLocation = healths.reduce(
        (acc, pain) => {
          if (pain.painLocation !== undefined) {
            acc[pain.painLocation] = {
              level: pain.painLevel,
              desc: pain.painDescription ?? '',
              moment: isPainMoment(pain.painMoment) ? pain.painMoment : null,
            };
          }
          return acc;
        },
        {} as Record<string, LastPain>,
      );
    }

    // 2️- Exercices réalisés
    const completed = await this.actRepo.find({
      where: { user: { id: user.id }, type: ActivityType.PAUSE_COMPLETED },
      order: { createdAt: 'DESC' },
      take: 10,
    });

    /**
     * MET-11 : une seule requête au lieu d'un findOne par activité, et lecture
     * défensive de la métadonnée — un JSON malformé faisait tomber la route.
     */
    const exerciseIds = [
      ...new Set(
        completed
          .map((act) => parseActivityMetadata(act.metadata).exerciceId)
          .filter((id): id is string => id !== undefined && id !== null),
      ),
    ];

    const foundExercises = exerciseIds.length
      ? await this.exerciseRepo.find({ where: { id: In(exerciseIds) } })
      : [];
    const exerciseById = new Map(foundExercises.map((e) => [e.id, e]));

    /**
     * Une activité dont l'exercice a disparu du catalogue, ou dont la
     * métadonnée ne porte pas d'identifiant, ne produit rien : ces trous
     * étaient auparavant renvoyés tels quels sous forme de `null`, et le
     * client tombait dessus en lisant `exercise.id`.
     */
    const exercises = completed.flatMap((act) => {
      const { exerciceId, video } = parseActivityMetadata(act.metadata);
      if (video) {
        // Pas d'illustration servie par l'API : l'application retrouve
        // l'aperçu de la vidéo à partir de `videoId`.
        return [
          {
            id: video.exerciseKey,
            title: video.title,
            image: undefined,
            videoId: video.videoId,
          },
        ];
      }
      const exercise = exerciceId ? exerciseById.get(exerciceId) : undefined;
      if (!exercise) {
        return [];
      }
      return [
        {
          id: exercise.id,
          title: exercise.title,
          image: exercise.image,
        },
      ];
    });
    return {
      lastPainByLocation,
      exercises,
    };
  }

  /**
   * Le relevé était enregistré sans rattachement à un utilisateur : il
   * n'était donc jamais relu par latestHydratation(), qui filtre par user.
   */
  setHydratation(size: string, user: User) {
    return this.hydrationRecordRepository.save({
      bottleSize: size,
      user,
      recordedAt: new Date(),
    });
  }

  async latestHydratation(user: User) {
    const healths = await this.hydrationRecordRepository.find({
      where: { user: { id: user.id } },
      order: { recordedAt: 'DESC' },
      take: 2,
    });

    // Dernier niveau de d'ydrataion
    const lastBottle = healths.length > 0 ? healths[0].bottleSize : null;
    return lastBottle;
  }

  /**
   * Compteurs du jour affichés sur l'accueil patient. Les deux valeurs sont
   * de simples comptages de lignes existantes sur la journée en cours : aucune
   * colonne ni table supplémentaire n'est nécessaire.
   *
   * `done` n'est pas plafonné : l'ancienne saisie d'hydratation pouvait
   * enregistrer plus de cinq relevés dans la journée, et il vaut mieux que
   * l'interface décide de l'affichage que de perdre l'information ici.
   */
  async getDailyCounters(user: User) {
    const { start, end } = dayRange();

    const [pauses, hydration] = await Promise.all([
      this.actRepo.count({
        where: {
          user: { id: user.id },
          type: ActivityType.PAUSE_COMPLETED,
          createdAt: Between(start, end),
        },
      }),
      this.hydrationRecordRepository.count({
        where: {
          user: { id: user.id },
          recordedAt: Between(start, end),
        },
      }),
    ]);

    return {
      date: dayKey(start),
      pauses: { done: pauses, goal: DAILY_PAUSE_GOAL },
      hydration: { done: hydration, goal: DAILY_HYDRATION_GOAL },
    };
  }

  /**
   * Règle le total d'hydratation du jour sur `glasses`. La maquette présente
   * un compteur absolu (« 3 / 5 verres ») : on réconcilie donc les lignes de
   * la journée, en ajoutant celles qui manquent ou en retirant les plus
   * récentes en trop, ce qui permet de corriger une saisie accidentelle.
   */
  async setDailyHydration(glasses: number, user: User) {
    const target = Math.max(
      0,
      Math.min(Math.trunc(glasses), DAILY_HYDRATION_MAX),
    );
    const { start, end } = dayRange();

    const todayRecords = await this.hydrationRecordRepository.find({
      where: { user: { id: user.id }, recordedAt: Between(start, end) },
      order: { recordedAt: 'ASC' },
    });

    if (target > todayRecords.length) {
      const recordedAt = new Date();
      await this.hydrationRecordRepository.save(
        Array.from({ length: target - todayRecords.length }, () => ({
          bottleSize: GLASS_SIZE,
          user,
          recordedAt,
        })),
      );
    } else if (target < todayRecords.length) {
      const surplus = todayRecords.slice(target).map((record) => record.id);
      await this.hydrationRecordRepository.delete(surplus);
    }

    return { done: target, goal: DAILY_HYDRATION_GOAL };
  }
  /**
   * Données de l'écran Progression : assiduité de la semaine, pauses du mois,
   * courbe de douleur sur la période choisie et courbe d'hydratation de la
   * semaine. Tout est dérivé des relevés existants, sans colonne nouvelle.
   */
  async getProgress(user: User, range: ProgressRange, now: Date = new Date()) {
    const week = weekBuckets(now);
    const weekStart = startOfWeek(now);
    const weekEnd = week[week.length - 1].end;
    const monthStart = startOfMonth(now);
    const painBuckets = rangeBuckets(range, now);

    const pausesFrom = weekStart < monthStart ? weekStart : monthStart;
    const pausesTo = weekEnd > now ? weekEnd : now;

    const [pauses, pains, glasses] = await Promise.all([
      this.actRepo.find({
        where: {
          user: { id: user.id },
          type: ActivityType.PAUSE_COMPLETED,
          createdAt: Between(pausesFrom, pausesTo),
        },
        select: { id: true, createdAt: true },
      }),
      this.painRecordRepository.find({
        where: {
          user: { id: user.id },
          recordedAt: Between(
            painBuckets[0].start,
            painBuckets[painBuckets.length - 1].end,
          ),
        },
        select: { id: true, painLevel: true, recordedAt: true },
      }),
      this.hydrationRecordRepository.find({
        where: {
          user: { id: user.id },
          recordedAt: Between(weekStart, weekEnd),
        },
        select: { id: true, recordedAt: true },
      }),
    ]);

    const pauseDates = pauses.map((activity) => activity.createdAt);
    const days = weekActivity(now, pauseDates);
    const painValues = averagePerBucket(
      painBuckets,
      pains.map((pain) => ({ at: pain.recordedAt, value: pain.painLevel })),
    );
    const glassValues = countPerBucket(
      week,
      glasses.map((glass) => glass.recordedAt),
    );

    return {
      week: {
        days: days.map((day) => ({
          label: day.label,
          active: day.active,
          future: day.future,
        })),
        activeDays: days.filter((day) => day.active).length,
      },
      pausesThisMonth: pauseDates.filter((at) => at >= monthStart).length,
      pain: {
        range,
        points: painBuckets.map((bucket, index) => ({
          label: bucket.label,
          value: painValues[index],
        })),
        trend: trendPercent(painValues),
      },
      hydration: {
        points: week.map((bucket, index) => ({
          label: bucket.label,
          value: glassValues[index],
        })),
        average: meanOfKnown(glassValues),
        goal: DAILY_HYDRATION_GOAL,
      },
    };
  }
  /**
   * Objectifs et badges : déduits de l'historique des pauses terminées,
   * sans rien stocker (voir `goals.ts`).
   */
  async getGoals(user: User, now: Date = new Date()) {
    const pauses = await this.actRepo.find({
      where: { user: { id: user.id }, type: ActivityType.PAUSE_COMPLETED },
      select: { id: true, createdAt: true, metadata: true },
      order: { createdAt: 'ASC' },
    });
    return computeGoals(
      pauses.map((activity) => {
        const meta = parseActivityMetadata(activity.metadata);
        return {
          at: activity.createdAt,
          exerciseId: meta.exerciceId ?? meta.video?.exerciseKey,
        };
      }),
      now,
    );
  }
}
