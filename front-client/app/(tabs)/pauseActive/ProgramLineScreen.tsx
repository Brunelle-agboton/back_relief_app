import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  Button,
  Chip,
  Dialog,
  Dots,
  Heart,
  MediaFrame,
  Ring,
  ScrollScreen,
  Text,
} from '@/components/ui';
import api, { baseURL } from '@/services/api';
import { makeStyles, px, useTheme } from '@/theme';
import { FAV_EXERCISES_KEY, loadFavorites, toggleFavorite } from '@/utils/favorites';
import { formatSeconds, tintForIndex } from '@/utils/pauseActive';
import { clearProgramLines, getProgramLines } from '@/utils/ProgramStore';
import {
  formatClock,
  getPauseSession,
  quitMessage,
  recordCompletedExercise,
  startPauseSession,
} from '@/utils/pauseSession';
import { toNumber } from '@/utils/searchParams';

// Hauteur du média vertical de la maquette, et pas de réglage de la durée.
const MEDIA_HEIGHT = 218;
const ADJUST_STEP = 15;
const MIN_DURATION = 15;

const useStyles = makeStyles((theme) => ({
  root: {
    gap: px(11),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(5),
    paddingVertical: theme.spacing.xs,
    paddingRight: theme.spacing.sm,
  },
  mediaCaption: {
    gap: px(6),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: px(5),
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: px(6),
  },
  ringWrapper: {
    alignItems: 'center',
    marginTop: px(2),
  },
  ringLabel: {
    alignItems: 'center',
  },
  adjust: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: px(18),
  },
  sideButton: {
    width: px(44),
    height: px(44),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bg,
  },
  mainButton: {
    width: px(58),
    height: px(58),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.accent,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.85,
  },
  footer: {
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
  },
}));

export default function ProgramLineScreen() {
  const router = useRouter();
  const styles = useStyles();
  const theme = useTheme();

  const params = useLocalSearchParams();
  const programLines = useMemo(() => getProgramLines(), []);

  /**
   * L'écran précédent indique par quel exercice commencer : la liste du
   * catalogue transmet l'ensemble des exercices visibles et l'index de celui
   * qu'on a touché, de sorte que les flèches puissent parcourir le reste.
   */
  const initialStep = Math.min(
    Math.max(0, toNumber(params.currentStep) ?? 0),
    Math.max(0, programLines.length - 1),
  );
  const [step, setStep] = useState(initialStep);
  const line = programLines[step];

  const exerciseId = String(line?.exercise?.id ?? '');
  const [favorite, setFavorite] = useState(false);
  const [duration, setDuration] = useState(line?.duration ?? 60);
  const [remaining, setRemaining] = useState(line?.duration ?? 60);
  const [running, setRunning] = useState(false);
  /**
   * Étape dont le décompte est arrivé à zéro. Un simple booléen restait vrai
   * le temps du rendu qui suit un changement d'exercice : l'exercice suivant
   * était alors enregistré comme réalisé sans avoir été joué.
   */
  const [finishedStep, setFinishedStep] = useState<number | null>(null);
  const finished = finishedStep === step;
  /** Nombre d'exercices déjà validés : il ouvre la sortie vers le bilan. */
  const [completedCount, setCompletedCount] = useState(0);
  const startedRef = useRef(false);
  /** Vrai dès qu'un exercice a été lancé : quitter demande alors confirmation. */
  const [sessionStarted, setSessionStarted] = useState(false);

  const navigation = useNavigation();
  const [quitVisible, setQuitVisible] = useState(false);
  /** Sortie autorisée : fin de séance, ou « Quitter quand même » confirmé. */
  const leavingRef = useRef(false);
  const pendingLeaveRef = useRef<unknown>(null);
  const resumeAfterDialogRef = useRef(false);
  const inProgressRef = useRef(false);

  // Chaque exercice repart de sa propre durée, minuteur à l'arrêt.
  useEffect(() => {
    const next = line?.duration ?? 60;
    setDuration(next);
    setRemaining(next);
    setRunning(false);
    setFinishedStep(null);
    startedRef.current = false;
  }, [line?.duration, step]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const favs = await loadFavorites(FAV_EXERCISES_KEY);
      if (!cancelled) setFavorite(favs.includes(exerciseId));
    })();
    return () => {
      cancelled = true;
    };
  }, [exerciseId]);

  // Une seule séance par entrée dans le minuteur, quel que soit le point
  // de départ choisi dans le catalogue.
  useEffect(() => {
    startPauseSession();
    setCompletedCount(0);
  }, []);

  /**
   * Décompte à la seconde. L'intervalle n'existe que pendant la lecture :
   * une mise en pause l'arrête au lieu de le laisser tourner à vide.
   */
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemaining((current) => {
        if (current <= 1) {
          setRunning(false);
          setFinishedStep(step);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, step]);

  const onToggleFavorite = useCallback(async () => {
    if (!exerciseId) return;
    const favs = await toggleFavorite(FAV_EXERCISES_KEY, exerciseId);
    setFavorite(favs.includes(exerciseId));
  }, [exerciseId]);

  const logActivity = useCallback(
    async (type: 'pause_started' | 'pause_completed') => {
      if (!line) return;
      try {
        await api.post('/activity', {
          type,
          metadata: {
            exerciceId: line.exercise?.id,
            lineOrder: line.order,
          },
        });
      } catch (err) {
        console.error(err);
      }
    },
    [line],
  );

  const togglePlay = useCallback(() => {
    if (finished) return;
    if (!startedRef.current) {
      startedRef.current = true;
      setSessionStarted(true);
      logActivity('pause_started');
    }
    setRunning((current) => !current);
  }, [finished, logActivity]);

  inProgressRef.current = sessionStarted || completedCount > 0;
  // Lu par l'écouteur de navigation, abonné une seule fois.
  const runningRef = useRef(running);
  runningRef.current = running;

  /**
   * Confirmation avant de quitter une pause commencée. L'événement
   * `beforeRemove` couvre le bouton « Retour » de l'écran, mais aussi le
   * retour Android et le geste de retour d'iOS. Le minuteur est suspendu le
   * temps de la question, puis reprend si l'on continue.
   */
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (event) => {
      if (leavingRef.current || !inProgressRef.current) return;
      event.preventDefault();
      pendingLeaveRef.current = event.data.action;
      resumeAfterDialogRef.current = runningRef.current;
      setRunning(false);
      setQuitVisible(true);
    });
    return unsubscribe;
  }, [navigation]);

  const continuePause = useCallback(() => {
    setQuitVisible(false);
    if (resumeAfterDialogRef.current) setRunning(true);
  }, []);

  const quitPause = useCallback(() => {
    leavingRef.current = true;
    setQuitVisible(false);
    clearProgramLines();
    const action = pendingLeaveRef.current;
    if (action) navigation.dispatch(action as Parameters<typeof navigation.dispatch>[0]);
    else router.back();
  }, [navigation, router]);

  const goToStep = useCallback(
    (next: number) => {
      if (next < 0 || next >= programLines.length) return;
      setStep(next);
    },
    [programLines.length],
  );

  const endSession = useCallback(() => {
    // Fin de séance voulue : la confirmation de sortie ne doit pas s'ouvrir.
    leavingRef.current = true;
    clearProgramLines();
    router.replace('/(tabs)/pauseActive/PauseDoneScreen');
  }, [router]);

  /**
   * Un exercice est réalisé quand son décompte arrive à zéro : il est alors
   * enregistré sans autre geste. On le note une seule fois par étape, de
   * sorte que revenir sur un exercice déjà fait ne gonfle pas le compteur
   * du jour.
   */
  const recordedSteps = useRef(new Set<number>());

  useEffect(() => {
    if (!finished || !line || recordedSteps.current.has(step)) return;
    recordedSteps.current.add(step);

    logActivity('pause_completed');
    recordCompletedExercise({
      id: String(line.exercise?.id ?? step),
      title: line.exercise?.title ?? 'Exercice',
      seconds: duration,
    });
    setCompletedCount(getPauseSession().length);
  }, [finished, line, step, duration, logActivity]);

  /**
   * Réglage de la durée avant le départ. Les deux états sont mis à jour côte
   * à côte plutôt que l'un depuis la fonction de mise à jour de l'autre, qui
   * peut être rejouée par React.
   */
  const adjust = useCallback(
    (delta: number) => {
      const next = Math.max(MIN_DURATION, duration + delta);
      setDuration(next);
      setRemaining(next);
    },
    [duration],
  );

  if (!line) {
    return (
      <ScrollScreen>
        <Text variant="sub" color="muted">
          Aucun exercice à afficher.
        </Text>
      </ScrollScreen>
    );
  }

  const progress = duration > 0 ? (duration - remaining) / duration : 0;
  const isLast = step === programLines.length - 1;
  const chips = [
    line.exercise?.category,
    formatSeconds(duration),
    line.repetitions ? `×${line.repetitions}` : undefined,
    line.calories ? `${line.calories} kcal` : undefined,
  ].filter((value): value is string => Boolean(value));

  return (
    <ScrollScreen contentContainerStyle={styles.root}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Revenir à la liste"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={px(15)} color={theme.colors.ink} />
          <Text variant="button">Retour</Text>
        </Pressable>
        <Heart
          active={favorite}
          onPress={onToggleFavorite}
          label={line.exercise?.title ?? 'cet exercice'}
          testID="exercise-favorite"
        />
      </View>

      <MediaFrame
        height={MEDIA_HEIGHT}
        tint={tintForIndex(step)}
        source={
          line.exercise?.image
            ? {
                uri: `${baseURL}images/pausesActives/${encodeURIComponent(
                  line.exercise.image,
                )}`,
              }
            : undefined
        }
        overlayBottom={
          <View style={styles.mediaCaption}>
            <Text variant="h2">{line.exercise?.title ?? 'Exercice'}</Text>
            <View style={styles.chips}>
              {chips.map((label) => (
                <Chip key={label} label={label} variant="soft" />
              ))}
            </View>
          </View>
        }
      />

      <View style={styles.progress}>
        <Dots count={programLines.length} active={step + 1} current={step} />
        <Text variant="meta" color="muted">
          {step + 1} / {programLines.length}
        </Text>
      </View>

      <View style={styles.ringWrapper}>
        <Ring
          value={progress}
          accessibilityLabel={`Avancement de ${line.exercise?.title ?? "l'exercice"}`}
        >
          <View style={styles.ringLabel}>
            <Text variant="h1" testID="timer-clock">
              {formatClock(remaining)}
            </Text>
            <Text variant="meta" color="muted">
              {finished ? 'terminé' : 'restantes'}
            </Text>
          </View>
        </Ring>
      </View>

      {!running && !finished && remaining === duration ? (
        <View style={styles.adjust}>
          <Chip
            label={`− ${ADJUST_STEP} s`}
            onPress={() => adjust(-ADJUST_STEP)}
            accessibilityLabel={`Retirer ${ADJUST_STEP} secondes`}
          />
          <Chip
            label={`+ ${ADJUST_STEP} s`}
            onPress={() => adjust(ADJUST_STEP)}
            accessibilityLabel={`Ajouter ${ADJUST_STEP} secondes`}
          />
        </View>
      ) : null}

      <View style={styles.controls}>
        <Pressable
          onPress={() => goToStep(step - 1)}
          disabled={step === 0}
          accessibilityRole="button"
          accessibilityLabel="Exercice précédent"
          accessibilityState={{ disabled: step === 0 }}
          style={({ pressed }) => [
            styles.sideButton,
            step === 0 && styles.disabled,
            pressed && step > 0 && styles.pressed,
          ]}
        >
          <Ionicons name="play-skip-back" size={px(18)} color={theme.colors.ink} />
        </Pressable>

        <Pressable
          onPress={togglePlay}
          disabled={finished}
          accessibilityRole="button"
          accessibilityLabel={running ? 'Mettre en pause' : 'Lancer l’exercice'}
          accessibilityState={{ disabled: finished }}
          style={({ pressed }) => [
            styles.mainButton,
            finished && styles.disabled,
            pressed && !finished && styles.pressed,
          ]}
          testID="timer-play"
        >
          <Ionicons
            name={running ? 'pause' : 'play'}
            size={px(20)}
            color={theme.colors.onAccent}
          />
        </Pressable>

        <Pressable
          onPress={() => goToStep(step + 1)}
          disabled={isLast}
          accessibilityRole="button"
          accessibilityLabel="Exercice suivant"
          accessibilityState={{ disabled: isLast }}
          style={({ pressed }) => [
            styles.sideButton,
            isLast && styles.disabled,
            pressed && !isLast && styles.pressed,
          ]}
        >
          <Ionicons name="play-skip-forward" size={px(18)} color={theme.colors.ink} />
        </Pressable>
      </View>

      {/*
        On passe d'un exercice à l'autre avec les flèches ; dès qu'un exercice
        est réalisé, on peut clore la pause sans dérouler toute la liste.
      */}
      {completedCount > 0 ? (
        <View style={styles.footer}>
          <Button
            title="Pause terminée"
            variant="primary"
            size="lg"
            block
            onPress={endSession}
            testID="timer-end"
          />
        </View>
      ) : null}

      <Dialog
        visible={quitVisible}
        title="Quitter la pause ?"
        message={quitMessage(completedCount, programLines.length, sessionStarted && !finished)}
        icon={<Ionicons name="warning-outline" size={px(22)} color={theme.colors.danger} />}
        iconTint="t4"
        onDismiss={continuePause}
        actions={
          <>
            <Button
              title="Continuer la pause"
              variant="primary"
              block
              onPress={continuePause}
              testID="quit-continue"
            />
            <Button
              title="Quitter quand même"
              variant="ghost"
              tone="danger"
              block
              onPress={quitPause}
              testID="quit-confirm"
            />
          </>
        }
        testID="quit-dialog"
      />
    </ScrollScreen>
  );
}
