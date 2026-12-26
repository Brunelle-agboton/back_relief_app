import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import {
  Button,
  Card,
  Divider,
  ExStep,
  FormMessage,
  IconButton,
  ScrollScreen,
  Text,
} from '@/components/ui';
import { SNOOZE_MINUTES } from '@/constants/reminderSettings';
import type { Program } from '@/interfaces/types';
import api from '@/services/api';
import NotificationService from '@/services/NotificationService';
import { makeStyles, px, useTheme } from '@/theme';
import { FAV_PROGRAMS_KEY, loadFavorites } from '@/utils/favorites';
import { formatSeconds, programSummary, suggestProgram } from '@/utils/pauseActive';
import { setProgramLines } from '@/utils/ProgramStore';

const useStyles = makeStyles((theme) => ({
  hero: {
    alignItems: 'center',
    marginTop: px(2),
  },
  character: {
    width: px(78),
    height: px(138),
    resizeMode: 'contain',
  },
  title: {
    textAlign: 'center',
  },
  programHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(11),
  },
  programText: {
    flex: 1,
    gap: px(1),
  },
  divider: {
    marginVertical: px(11),
  },
  steps: {
    gap: px(9),
  },
  // Pilule de report : `.pa-card-line` arrondie.
  snooze: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.line,
    paddingVertical: px(8),
    paddingLeft: px(14),
    paddingRight: px(10),
  },
  snoozeAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(6),
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  stepButton: {
    width: px(28),
    height: px(28),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bg,
  },
  stepValue: {
    minWidth: px(52),
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
  other: {
    alignSelf: 'center',
    paddingVertical: theme.spacing.xs,
  },
}));

/**
 * « C'est l'heure de votre pause active ! » — l'écran ouvert en touchant un
 * rappel de pause. Il propose un programme prêt à lancer, permet de reporter
 * le rappel, ou de choisir un autre programme dans le catalogue.
 */
export default function PauseTimeScreen() {
  const router = useRouter();
  const styles = useStyles();
  const theme = useTheme();

  const [program, setProgram] = useState<Program | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [snooze, setSnooze] = useState<number>(SNOOZE_MINUTES.initial);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          const [{ data }, favorites] = await Promise.all([
            api.get<Program[]>('/program'),
            loadFavorites(FAV_PROGRAMS_KEY),
          ]);
          if (cancelled) return;
          setProgram(suggestProgram(Array.isArray(data) ? data : [], favorites) ?? null);
          setError('');
        } catch (err) {
          console.error(err);
          if (!cancelled) setError('Impossible de charger les programmes.');
        } finally {
          if (!cancelled) setLoaded(true);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const start = useCallback(() => {
    if (!program) return;
    setProgramLines(program.lines ?? []);
    router.push({
      pathname: '/(tabs)/pauseActive/ProgramLineScreen',
      params: { currentStep: 0 },
    });
  }, [program, router]);

  const postpone = useCallback(async () => {
    try {
      await NotificationService.snooze(snooze);
      router.replace('/(tabs)');
    } catch (err) {
      console.error(err);
      setError('Le rappel n’a pas pu être reporté.');
    }
  }, [snooze, router]);

  const atMin = snooze <= SNOOZE_MINUTES.min;
  const atMax = snooze >= SNOOZE_MINUTES.max;
  const lines = program?.lines ?? [];

  return (
    <ScrollScreen>
      <View style={styles.hero}>
        <Image
          source={require('@/assets/images/char-8-10.png')}
          style={styles.character}
          accessible={false}
        />
      </View>
      <Text variant="h1" style={styles.title} accessibilityRole="header">
        C’est l’heure de votre pause active !
      </Text>

      <FormMessage message={error} tone="error" />

      {program ? (
        <Card testID="suggested-program">
          <View style={styles.programHeader}>
            <IconButton accessibilityLabel={`Commencer ${program.title}`} onPress={start}>
              <Ionicons name="play" size={px(14)} color={theme.colors.onAccent} />
            </IconButton>
            <View style={styles.programText}>
              <Text variant="h3">{program.title}</Text>
              <Text variant="caption" color="muted">
                {programSummary(program)}
              </Text>
            </View>
          </View>
          <Divider style={styles.divider} />
          <View style={styles.steps}>
            {lines.map((line, index) => (
              <ExStep
                key={`${line.exercise?.id ?? index}-${line.order}`}
                index={index + 1}
                title={line.exercise?.title ?? 'Exercice'}
                duration={formatSeconds(line.duration)}
              />
            ))}
          </View>
        </Card>
      ) : loaded && !error ? (
        <Text variant="sub" color="muted" style={styles.title}>
          Aucun programme n’est disponible pour le moment.
        </Text>
      ) : null}

      <Button
        title="Commencer la pause"
        variant="primary"
        size="lg"
        block
        disabled={!program}
        onPress={start}
        testID="pause-start"
      />

      <View style={styles.snooze}>
        <Pressable
          onPress={postpone}
          accessibilityRole="button"
          accessibilityLabel={`Reporter la pause de ${snooze} minutes`}
          style={({ pressed }) => [styles.snoozeAction, pressed && styles.pressed]}
          testID="pause-snooze"
        >
          <Ionicons name="alarm-outline" size={px(16)} color={theme.colors.ink2} />
          <Text variant="h3" color="ink2">
            Reporter de
          </Text>
        </Pressable>

        <View style={styles.stepper}>
          <Pressable
            onPress={() => setSnooze((value) => Math.max(SNOOZE_MINUTES.min, value - SNOOZE_MINUTES.step))}
            disabled={atMin}
            accessibilityRole="button"
            accessibilityLabel="Reporter moins longtemps"
            accessibilityState={{ disabled: atMin }}
            hitSlop={8}
            style={[styles.stepButton, atMin && styles.disabled]}
          >
            <Ionicons name="remove" size={px(16)} color={theme.colors.ink2} />
          </Pressable>
          <Text variant="bodyStrong" style={styles.stepValue} testID="snooze-value">
            {`${snooze} min`}
          </Text>
          <Pressable
            onPress={() => setSnooze((value) => Math.min(SNOOZE_MINUTES.max, value + SNOOZE_MINUTES.step))}
            disabled={atMax}
            accessibilityRole="button"
            accessibilityLabel="Reporter plus longtemps"
            accessibilityState={{ disabled: atMax }}
            hitSlop={8}
            style={[styles.stepButton, atMax && styles.disabled]}
          >
            <Ionicons name="add" size={px(16)} color={theme.colors.ink2} />
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={() => router.replace('/(tabs)/pauseActive')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.other, pressed && styles.pressed]}
        testID="pause-other"
      >
        <Text variant="h3" color="muted">
          Choisir un autre programme
        </Text>
      </Pressable>
    </ScrollScreen>
  );
}
