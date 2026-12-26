import { useFocusEffect } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';

import { HealthDisclaimerNote } from '@/components/HealthDisclaimerNote';

import {
  Chip,
  ExTile,
  FormMessage,
  ProgramTile,
  ScrollScreen,
  SearchField,
  Text,
} from '@/components/ui';
import type { CategorizedPrograms, Program, ProgramLine } from '@/interfaces/types';
import api, { baseURL } from '@/services/api';
import { makeStyles, px } from '@/theme';
import {
  FAV_EXERCISES_KEY,
  FAV_PROGRAMS_KEY,
  loadFavorites,
  toggleFavorite,
} from '@/utils/favorites';
import {
  formatSeconds,
  matchesQuery,
  programMeta,
  tintForIndex,
} from '@/utils/pauseActive';
import { setProgramLines } from '@/utils/ProgramStore';
import { VIDEO_PAUSES, videoPauseMeta, type VideoPause } from '@/utils/videoPauses';

export const options = {
  headerShown: false,
};

/** Catégories du catalogue, telles que l'API les renvoie. */
const CATEGORIES = [
  { id: 'all', label: 'Tout' },
  { id: 'mur', label: 'Mur' },
  { id: 'assis', label: 'Assis' },
  { id: 'debout', label: 'Debout' },
] as const;

const useStyles = makeStyles((theme) => ({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: px(6),
  },
  // `.pa-grid2` : deux colonnes d'égale largeur.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  gridCell: {
    // Deux colonnes : la moitié de la largeur, moins la moitié de la gouttière.
    width: '48%',
  },
}));

/** Image d'un exercice, quand le catalogue en fournit une. */
function mediaSource(image: string | undefined) {
  if (!image) return undefined;
  return { uri: `${baseURL}images/pausesActives/${encodeURIComponent(image)}` };
}

export default function PauseActiveScreen() {
  const router = useRouter();
  const styles = useStyles();

  const [programsByCat, setProgramsByCat] = useState<CategorizedPrograms>({});
  const [linesByCat, setLinesByCat] = useState<Record<string, ProgramLine[]>>({});
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [favExercises, setFavExercises] = useState<string[]>([]);
  const [favPrograms, setFavPrograms] = useState<string[]>([]);
  const [error, setError] = useState('');

  /**
   * Le catalogue était rechargé en boucle : l'effet dépendait de l'état qu'il
   * écrivait lui-même. Il est désormais chargé une fois par mise au premier
   * plan, indépendamment des favoris.
   */
  const loadCatalog = useCallback(async () => {
    try {
      const { data: programs } = await api.get<Program[]>('/program');

      const categorized = programs.reduce<CategorizedPrograms>(
        (acc, program) => {
          const lines = program.lines ?? [];
          const cat = lines[0]?.exercise?.category ?? 'all';
          acc[cat] = [...(acc[cat] ?? []), program];
          acc.all = [...(acc.all ?? []), program];
          return acc;
        },
        { all: [] },
      );

      const lines: Record<string, ProgramLine[]> = {};
      Object.keys(categorized).forEach((cat) => {
        const seen = new Set<string>();
        lines[cat] = categorized[cat]
          .flatMap((program) => program.lines ?? [])
          .filter((line) => {
            const id = String(line.exercise?.id ?? '');
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
          });
      });

      setProgramsByCat(categorized);
      setLinesByCat(lines);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Impossible de charger les programmes.');
    }
  }, []);

  const loadFavs = useCallback(async () => {
    const [exercises, programs] = await Promise.all([
      loadFavorites(FAV_EXERCISES_KEY),
      loadFavorites(FAV_PROGRAMS_KEY),
    ]);
    setFavExercises(exercises);
    setFavPrograms(programs);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCatalog();
      loadFavs();
    }, [loadCatalog, loadFavs]),
  );

  const exercises = useMemo(() => {
    const list = linesByCat[category] ?? [];
    return list.filter((line) =>
      matchesQuery(query, line.exercise?.title, line.exercise?.category),
    );
  }, [linesByCat, category, query]);

  const programs = useMemo(() => {
    const list = programsByCat[category] ?? [];
    return list.filter((program) => matchesQuery(query, program.title, program.description));
  }, [programsByCat, category, query]);

  // Pauses en vidéo : catalogue embarqué, disponible même sans l'API.
  const videoPauses = useMemo(
    () =>
      VIDEO_PAUSES.filter(
        (pause) =>
          (category === 'all' || pause.category === category) &&
          matchesQuery(
            query,
            pause.title,
            pause.theme,
            ...pause.exercises.map((exercise) => exercise.title),
          ),
      ),
    [category, query],
  );

  const favoriteVideoPauses = useMemo(
    () => VIDEO_PAUSES.filter((pause) => favPrograms.includes(pause.favoriteId)),
    [favPrograms],
  );

  const favoriteExercises = useMemo(
    () =>
      (linesByCat.all ?? []).filter((line) =>
        favExercises.includes(String(line.exercise?.id ?? '')),
      ),
    [linesByCat, favExercises],
  );

  const favoritePrograms = useMemo(
    () => (programsByCat.all ?? []).filter((program) => favPrograms.includes(String(program.id))),
    [programsByCat, favPrograms],
  );

  const toggleExercise = useCallback(async (id: string) => {
    setFavExercises(await toggleFavorite(FAV_EXERCISES_KEY, id));
  }, []);

  const toggleProgram = useCallback(async (id: string) => {
    setFavPrograms(await toggleFavorite(FAV_PROGRAMS_KEY, id));
  }, []);

  /**
   * Le minuteur reçoit toute la liste affichée, pas le seul exercice touché :
   * ses flèches permettent alors d'enchaîner les exercices sans revenir ici.
   */
  const startExercise = useCallback(
    (lines: ProgramLine[], index: number) => {
      setProgramLines(lines);
      router.push({
        pathname: '/(tabs)/pauseActive/ProgramLineScreen',
        params: { currentStep: index },
      });
    },
    [router],
  );

  const openProgram = useCallback(
    (program: Program) => {
      router.push({
        pathname: '/(tabs)/pauseActive/ProgramDetailScreen',
        params: { programId: program.id },
      });
    },
    [router],
  );

  const renderExercises = (lines: ProgramLine[], keyPrefix: string) => (
    <View style={styles.grid}>
      {lines.map((line, index) => {
        const id = String(line.exercise?.id ?? index);
        return (
          <View key={`${keyPrefix}-${id}`} style={styles.gridCell}>
            <ExTile
              title={line.exercise?.title ?? 'Exercice'}
              duration={formatSeconds(line.duration)}
              category={line.exercise?.category}
              tint={tintForIndex(index)}
              source={mediaSource(line.exercise?.image)}
              favorite={favExercises.includes(id)}
              onToggleFavorite={() => toggleExercise(id)}
              onPress={() => startExercise(lines, index)}
              testID={`${keyPrefix}-${id}`}
            />
          </View>
        );
      })}
    </View>
  );

  const renderPrograms = (list: Program[], keyPrefix: string) => (
    <View style={styles.grid}>
      {list.map((program, index) => {
        const id = String(program.id);
        return (
          <View key={`${keyPrefix}-${id}`} style={styles.gridCell}>
            <ProgramTile
              title={program.title}
              meta={programMeta(program)}
              tint={tintForIndex(index + 1)}
              favorite={favPrograms.includes(id)}
              onToggleFavorite={() => toggleProgram(id)}
              onPress={() => openProgram(program)}
              testID={`${keyPrefix}-${id}`}
            />
          </View>
        );
      })}
    </View>
  );

  const renderVideoPauses = (list: VideoPause[], keyPrefix: string) => (
    <View style={styles.grid}>
      {list.map((pause, index) => (
        <View key={`${keyPrefix}-${pause.id}`} style={styles.gridCell}>
          <ProgramTile
            title={pause.title}
            meta={videoPauseMeta(pause)}
            tint={tintForIndex(index)}
            favorite={favPrograms.includes(pause.favoriteId)}
            onToggleFavorite={() => toggleProgram(pause.favoriteId)}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/pauseActive/PauseVideoScreen',
                params: { pauseId: pause.id },
              })
            }
            testID={`${keyPrefix}-${pause.id}`}
          />
        </View>
      ))}
    </View>
  );

  return (
    <ScrollScreen>
      <Text variant="h1">Pause Active</Text>

      {/* CONF-04 : rappel de l'avertissement dans la bibliothèque d'exercices. */}
      <HealthDisclaimerNote />

      <SearchField value={query} onChangeText={setQuery} testID="pause-search" />

      <View style={styles.categories}>
        {CATEGORIES.map((entry) => (
          <Chip
            key={entry.id}
            label={entry.label}
            variant={entry.id === category ? 'on' : 'cat'}
            selected={entry.id === category}
            onPress={() => setCategory(entry.id)}
          />
        ))}
      </View>

      <FormMessage message={error} tone="error" />

      {favoriteExercises.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <Text variant="h2">Favoris</Text>
          </View>
          {renderExercises(favoriteExercises, 'fav-ex')}
        </>
      ) : null}

      {videoPauses.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <Text variant="h2">Pauses en vidéo</Text>
          </View>
          {renderVideoPauses(videoPauses, 'video')}
        </>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text variant="h2">Programmes</Text>
      </View>
      {programs.length > 0 ? (
        renderPrograms(programs, 'prog')
      ) : (
        <Text variant="bodySm" color="muted">
          Aucun programme pour cette sélection.
        </Text>
      )}

      {favoritePrograms.length + favoriteVideoPauses.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <Text variant="h2">Mes programmes favoris</Text>
          </View>
          {favoriteVideoPauses.length > 0
            ? renderVideoPauses(favoriteVideoPauses, 'fav-video')
            : null}
          {favoritePrograms.length > 0 ? renderPrograms(favoritePrograms, 'fav-prog') : null}
        </>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text variant="h2">Exercices</Text>
      </View>
      {exercises.length > 0 ? (
        renderExercises(exercises, 'ex')
      ) : (
        <Text variant="bodySm" color="muted">
          Aucun exercice pour cette sélection.
        </Text>
      )}
    </ScrollScreen>
  );
}
