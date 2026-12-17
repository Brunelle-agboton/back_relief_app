import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { HealthDisclaimerNote } from '@/components/HealthDisclaimerNote';
import {
  Button,
  Card,
  Divider,
  ExStep,
  FormMessage,
  Heart,
  MediaFrame,
  ScrollScreen,
  Tag,
  Text,
} from '@/components/ui';
import type { Program } from '@/interfaces/types';
import api, { baseURL } from '@/services/api';
import { makeStyles, px } from '@/theme';
import { FAV_PROGRAMS_KEY, loadFavorites, toggleFavorite } from '@/utils/favorites';
import { formatSeconds, programMeta, programSeconds } from '@/utils/pauseActive';
import { setProgramLines } from '@/utils/ProgramStore';
import { toText } from '@/utils/searchParams';

// Hauteur du média de tête, reprise du minuteur de la maquette.
const HERO_HEIGHT = 218;

const useStyles = makeStyles((theme) => ({
  heading: {
    gap: px(2),
  },
  steps: {
    gap: px(9),
  },
  divider: {
    marginVertical: px(11),
  },
  footer: {
    marginTop: theme.spacing.xs,
  },
}));

export default function ProgramDetailScreen() {
  const router = useRouter();
  const styles = useStyles();
  const params = useLocalSearchParams();
  const programId = toText(params.programId);

  const [program, setProgram] = useState<Program | null>(null);
  const [favorite, setFavorite] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!programId) {
      setError('Programme introuvable.');
      return;
    }
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get<Program>(`/program/${programId}`);
        if (!cancelled) {
          setProgram(data);
          setError('');
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setError('Impossible de charger ce programme.');
      }
    })();

    (async () => {
      const favs = await loadFavorites(FAV_PROGRAMS_KEY);
      if (!cancelled) setFavorite(favs.includes(programId));
    })();

    return () => {
      cancelled = true;
    };
  }, [programId]);

  const onToggleFavorite = useCallback(async () => {
    if (!programId) return;
    const favs = await toggleFavorite(FAV_PROGRAMS_KEY, programId);
    setFavorite(favs.includes(programId));
  }, [programId]);

  const onStart = useCallback(() => {
    if (!program) return;
    setProgramLines(program.lines ?? []);
    router.push({
      pathname: '/(tabs)/pauseActive/ProgramLineScreen',
      params: { currentStep: 0 },
    });
  }, [program, router]);

  if (!program) {
    return (
      <ScrollScreen>
        <FormMessage message={error} tone="error" />
        {!error ? (
          <Text variant="sub" color="muted">
            Chargement…
          </Text>
        ) : null}
      </ScrollScreen>
    );
  }

  const lines = program.lines ?? [];
  const total = formatSeconds(programSeconds(lines));

  return (
    <ScrollScreen>
      <MediaFrame
        height={HERO_HEIGHT}
        tint="t1"
        source={
          program.image
            ? { uri: `${baseURL}images/pausesActives/${encodeURIComponent(program.image)}` }
            : undefined
        }
        overlayTopLeft={total ? <Tag label={total} /> : null}
        overlayTopRight={
          <Heart active={favorite} onPress={onToggleFavorite} label={program.title} />
        }
      />

      <View style={styles.heading}>
        <Text variant="h1">{program.title}</Text>
        <Text variant="sub" color="muted">
          {programMeta(program)}
        </Text>
      </View>

      {program.description ? <Text variant="body">{program.description}</Text> : null}

      <Card>
        <Text variant="h3">Au programme</Text>
        <Divider style={styles.divider} />
        <View style={styles.steps}>
          {lines.map((line, index) => (
            <ExStep
              key={`${line.exercise?.id ?? index}-${line.order}`}
              index={index + 1}
              title={line.exercise?.title ?? 'Exercice'}
              duration={formatSeconds(line.duration)}
              testID={`step-${index}`}
            />
          ))}
        </View>
      </Card>

      {/* CONF-04 : rappel de l'avertissement avant de lancer une pause. */}
      <HealthDisclaimerNote />

      <View style={styles.footer}>
        <Button
          title="Commencer la pause"
          variant="primary"
          size="lg"
          block
          onPress={onStart}
          disabled={lines.length === 0}
        />
      </View>
    </ScrollScreen>
  );
}
