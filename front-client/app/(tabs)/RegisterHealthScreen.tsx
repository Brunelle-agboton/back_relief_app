import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { HydrationSheet } from '@/components/HydrationSheet';
import { PainSheet } from '@/components/PainSheet';
import BodyMapBack from '@/components/BodyMapBack';
import BodyMapFront from '@/components/BodyMapFront';
import {
  Card,
  ExTile,
  FormMessage,
  IconButton,
  ProgressBar,
  ScrollScreen,
  Segmented,
  StatTile,
  Text,
} from '@/components/ui';
import type { PainMoment } from '@/constants/painMoments';
import { parsePainMoment } from '@/constants/painMoments';
import type { DailyCounters } from '@/constants/dailyCounters';
import {
  EMPTY_DAILY_COUNTERS,
  counterDisplay,
  counterRatio,
  parseDailyCounters,
} from '@/constants/dailyCounters';
import api, { baseURL } from '@/services/api';
import { makeStyles, px, useTheme } from '@/theme';
import { painTone } from '@/utils/painScale';
import { tintForIndex } from '@/utils/pauseActive';
import { MuscleSVGs } from '@/utils/musclesData';

type CompletedExercise = {
  id: number | string;
  title: string;
  image: string;
};

type PainByZone = Record<
  string,
  { level: number; desc: string; moment: PainMoment | null }
>;

const SIDES = [
  { value: 'back', label: 'Dos' },
  { value: 'front', label: 'Face' },
] as const;

const useStyles = makeStyles((theme) => ({
  grid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  gridCell: {
    width: '48%',
  },
  bodyMap: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  bodyMapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  arrow: {
    padding: theme.spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    justifyContent: 'center',
  },
  exercises: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
}));

export default function RegisterHealthScreen() {
  const styles = useStyles();
  const theme = useTheme();

  const [exercises, setExercises] = useState<CompletedExercise[]>([]);
  const [painByZone, setPainByZone] = useState<PainByZone>({});
  const [side, setSide] = useState<'front' | 'back'>('back');
  const [zone, setZone] = useState<string | null>(null);
  const [level, setLevel] = useState(5);
  const [description, setDescription] = useState('');
  const [moment, setMoment] = useState<PainMoment | null>(null);
  const [savingPain, setSavingPain] = useState(false);
  const [error, setError] = useState('');

  const [daily, setDaily] = useState<DailyCounters>(EMPTY_DAILY_COUNTERS);
  const [hydrationOpen, setHydrationOpen] = useState(false);
  const [savingHydration, setSavingHydration] = useState(false);

  const loadHealth = useCallback(async () => {
    try {
      const [{ data: pains }, { data: today }] = await Promise.all([
        api.get('/health/pains-latest'),
        api.get('/health/today'),
      ]);
      const zones: PainByZone = Object.fromEntries(
        Object.entries(
          (pains?.lastPainByLocation ?? {}) as Record<string, Record<string, unknown>>,
        ).map(([key, value]) => [
          key,
          {
            level: Number(value?.level ?? 0),
            desc: typeof value?.desc === 'string' ? value.desc : '',
            moment: parsePainMoment(value?.moment),
          },
        ]),
      );
      setPainByZone(zones);
      /*
       * La route renvoyait un `null` par activité dont l'exercice avait
       * disparu du catalogue, et l'écran tombait en lisant `exercise.id`.
       * C'est corrigé côté API ; le filtre reste ici pour qu'une version
       * antérieure du serveur ne refasse pas tomber l'écran.
       */
      setExercises(
        (Array.isArray(pains?.exercises) ? pains.exercises : []).filter(
          (exercise: CompletedExercise | null): exercise is CompletedExercise =>
            Boolean(exercise && exercise.id != null),
        ),
      );
      setDaily(parseDailyCounters(today));
      setError('');
    } catch (err) {
      console.error(err);
      setError('Impossible de charger votre bilan.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHealth();
    }, [loadHealth]),
  );

  /** Ouvre la feuille de saisie sur la zone touchée, pré-remplie si déjà notée. */
  const openZone = useCallback(
    (nextZone: string) => {
      const existing = painByZone[nextZone];
      setLevel(existing?.level ?? 5);
      setDescription(existing?.desc ?? '');
      setMoment(existing?.moment ?? null);
      setZone(nextZone);
    },
    [painByZone],
  );

  const savePain = useCallback(async () => {
    if (!zone) return;
    setSavingPain(true);
    try {
      /**
       * L'utilisateur n'est plus transmis dans le corps de requête : l'API le
       * tire du jeton. L'envoyer ici ne servait à rien et laissait croire
       * qu'on pouvait noter la douleur de quelqu'un d'autre.
       */
      await api.post('/health/pain', {
        painLocation: zone,
        painLevel: level,
        description,
        // Facultatif côté API : on n'envoie rien tant que rien n'est choisi.
        ...(moment ? { painMoment: moment } : {}),
      });
      setPainByZone((current) => ({
        ...current,
        [zone]: { level, desc: description, moment },
      }));
      setZone(null);
      setError('');
    } catch (err) {
      console.error(err);
      setError("L'enregistrement de la douleur a échoué.");
    } finally {
      setSavingPain(false);
    }
  }, [zone, level, description, moment]);

  const saveHydration = useCallback(async (glasses: number) => {
    setSavingHydration(true);
    try {
      const { data } = await api.put('/health/hydration/today', { glasses });
      setDaily((current) => ({
        ...current,
        hydration: {
          done: Number(data?.done ?? glasses),
          goal: Number(data?.goal ?? current.hydration.goal),
        },
      }));
      setHydrationOpen(false);
    } catch (err) {
      console.error(err);
      setError("L'enregistrement de l'hydratation a échoué.");
    } finally {
      setSavingHydration(false);
    }
  }, []);

  const uniqueExercises = useMemo(() => {
    const seen = new Set<string>();
    return exercises.filter((exercise) => {
      const id = String(exercise.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [exercises]);

  /** Niveaux de douleur, pour colorer la silhouette. */
  const painLevels = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(painByZone).map(([key, value]) => [key, { level: value.level }]),
      ),
    [painByZone],
  );

  // La silhouette reprend les trois paliers du thème, comme l'accueil.
  const colorForLevel = useCallback(
    (value: number) => {
      const tone = painTone(value);
      return theme.colors[tone];
    },
    [theme],
  );

  const bodyMapProps = {
    onSelect: openZone,
    pains: painLevels,
    idleFill: theme.colors.line,
    idleFillStrong: theme.colors.muted,
    colorForLevel,
  };

  return (
    <ScrollScreen>
      <Text variant="h1">Votre bilan</Text>

      <FormMessage message={error} tone="error" />

      {/*
        L'hydratation passe par le compteur de verres de la maquette. Le
        sélecteur de bouteilles est retiré : il enregistrait une taille qui
        comptait tout de même pour un verre dans le compteur du jour.
      */}
      <View style={styles.grid}>
        <View style={styles.gridCell}>
          <StatTile
            testID="health-hydration"
            label="Hydratation"
            value={String(counterDisplay(daily.hydration))}
            unit={`/ ${daily.hydration.goal}`}
            icon={<Ionicons name="water-outline" size={px(16)} color={theme.colors.accent} />}
            action={
              <IconButton
                accessibilityLabel="Enregistrer un verre"
                variant="soft"
                size={26}
                onPress={() => setHydrationOpen(true)}
              >
                <Ionicons name="add" size={px(13)} color={theme.colors.accent} />
              </IconButton>
            }
            footer={
              <ProgressBar
                value={counterRatio(daily.hydration)}
                accessibilityLabel="Avancement de l'hydratation du jour"
              />
            }
          />
        </View>
        <View style={styles.gridCell}>
          <StatTile
            testID="health-pauses"
            label="Pauses du jour"
            value={String(counterDisplay(daily.pauses))}
            unit={`/ ${daily.pauses.goal}`}
            icon={<Ionicons name="checkmark" size={px(16)} color={theme.colors.accent} />}
            footer={
              <ProgressBar
                value={counterRatio(daily.pauses)}
                accessibilityLabel="Avancement des pauses du jour"
              />
            }
          />
        </View>
      </View>

      <Text variant="h2">Douleur</Text>
      <Text variant="sub" color="muted">
        Touchez une zone de la silhouette pour la noter.
      </Text>

      <Card>
        <View style={styles.bodyMap}>
          <Segmented<'front' | 'back'>
            options={SIDES}
            value={side}
            onChange={setSide}
            accessibilityLabel="Face de la silhouette"
          />

          <View style={styles.bodyMapRow}>
            <Pressable
              onPress={() => setSide(side === 'front' ? 'back' : 'front')}
              accessibilityRole="button"
              accessibilityLabel="Face précédente"
              style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-back" size={px(28)} color={theme.colors.muted} />
            </Pressable>

            {side === 'front' ? (
              <BodyMapFront {...bodyMapProps} />
            ) : (
              <BodyMapBack {...bodyMapProps} />
            )}

            <Pressable
              onPress={() => setSide(side === 'front' ? 'back' : 'front')}
              accessibilityRole="button"
              accessibilityLabel="Face suivante"
              style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-forward" size={px(28)} color={theme.colors.muted} />
            </Pressable>
          </View>
        </View>
      </Card>

      {uniqueExercises.length > 0 ? (
        <>
          <Text variant="h2">Exercices réalisés</Text>
          <View style={styles.exercises}>
            {uniqueExercises.map((exercise, index) => (
              <View key={String(exercise.id)} style={styles.gridCell}>
                <ExTile
                  title={exercise.title}
                  tint={tintForIndex(index)}
                  source={
                    exercise.image
                      ? {
                          uri: `${baseURL}images/pausesActives/${encodeURIComponent(
                            exercise.image,
                          )}`,
                        }
                      : undefined
                  }
                  testID={`done-${exercise.id}`}
                />
              </View>
            ))}
          </View>
        </>
      ) : null}

      <PainSheet
        visible={zone !== null}
        zone={zone ?? ''}
        SvgPreview={zone ? MuscleSVGs[zone] : undefined}
        level={level}
        description={description}
        moment={moment}
        onChangeLevel={setLevel}
        onChangeDescription={setDescription}
        onChangeMoment={setMoment}
        onClose={() => setZone(null)}
        onSave={savePain}
        saving={savingPain}
      />

      <HydrationSheet
        visible={hydrationOpen}
        value={counterDisplay(daily.hydration)}
        goal={daily.hydration.goal}
        saving={savingHydration}
        onClose={() => setHydrationOpen(false)}
        onSave={saveHydration}
      />
    </ScrollScreen>
  );
}
