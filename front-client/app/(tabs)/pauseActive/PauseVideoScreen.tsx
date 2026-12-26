import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router/react-navigation';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { VideoView } from 'expo-video';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Image,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';

import { HealthDisclaimerNote } from '@/components/HealthDisclaimerNote';
import { QuitPauseDialog } from '@/components/QuitPauseDialog';
import {
  Button,
  Card,
  Chip,
  Dots,
  ExStep,
  FormMessage,
  Heart,
  ScrollScreen,
  Text,
} from '@/components/ui';
import { usePauseExit } from '@/hooks/usePauseExit';
import { useVideoSequence } from '@/hooks/useVideoSequence';
import api from '@/services/api';
import { makeStyles, px, useTheme } from '@/theme';
import { FAV_PROGRAMS_KEY, loadFavorites, toggleFavorite } from '@/utils/favorites';
import { formatSeconds } from '@/utils/pauseActive';
import {
  getPauseSession,
  recordCompletedExercise,
  startPauseSession,
} from '@/utils/pauseSession';
import { toText } from '@/utils/searchParams';
import { findVideoPause, type VideoPause } from '@/utils/videoPauses';

/** Fond des vidéos, identique dans tous les thèmes puisqu'il y est incrusté. */
const VIDEO_BACKGROUND = '#F4F1EA';
/** Part de la hauteur d'écran laissée à la vidéo, pour garder les boutons visibles. */
const VIDEO_HEIGHT_RATIO = 0.56;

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
  // Format 3:4 des vidéos : la largeur suit la hauteur.
  frame: {
    aspectRatio: 3 / 4,
    maxWidth: '100%',
    alignSelf: 'center',
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: VIDEO_BACKGROUND,
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: px(6),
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
    backgroundColor: theme.colors.surface,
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: px(5),
  },
  steps: {
    gap: px(9),
    marginTop: px(10),
  },
}));

export default function PauseVideoScreen() {
  const params = useLocalSearchParams();
  const pause = findVideoPause(toText(params.pauseId));

  if (!pause) {
    return (
      <ScrollScreen>
        <Text variant="sub" color="muted">
          Pause introuvable.
        </Text>
      </ScrollScreen>
    );
  }
  return <PauseVideoPlayer key={pause.id} pause={pause} />;
}

/**
 * Lecteur d'une pause en vidéo : les exercices s'enchaînent sans autre geste.
 * L'anneau de temps, le décompte et l'exercice suivant sont incrustés dans
 * les vidéos ; l'écran ne les redessine pas.
 */
function PauseVideoPlayer({ pause }: { pause: VideoPause }) {
  const router = useRouter();
  const styles = useStyles();
  const theme = useTheme();
  const { height: windowHeight } = useWindowDimensions();

  const { exercises } = pause;
  const urls = useMemo(() => exercises.map((exercise) => exercise.videoUrl), [exercises]);

  const [favorite, setFavorite] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const startedSteps = useRef(new Set<number>());
  const recordedSteps = useRef(new Set<number>());
  const reduceMotion = useRef(false);

  useEffect(() => {
    startPauseSession();
    let cancelled = false;
    loadFavorites(FAV_PROGRAMS_KEY).then((favorites) => {
      if (!cancelled) setFavorite(favorites.includes(pause.favoriteId));
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        reduceMotion.current = enabled;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pause.favoriteId]);

  const logActivity = useCallback(
    async (type: 'pause_started' | 'pause_completed', index: number) => {
      try {
        // Pas d'`exerciceId` : ces exercices n'existent pas dans la base.
        await api.post('/activity', {
          type,
          metadata: { videoId: exercises[index].id, lineOrder: index + 1 },
        });
      } catch (err) {
        console.error(err);
      }
    },
    [exercises],
  );

  const onEnd = (index: number) => {
    if (!recordedSteps.current.has(index)) {
      recordedSteps.current.add(index);
      setDoneSteps([...recordedSteps.current]);
      logActivity('pause_completed', index);
      const { id, title, seconds } = exercises[index];
      recordCompletedExercise({ id, title, seconds });
    }
    if (index === exercises.length - 1) endSession();
    // « Réduire les animations » : chaque vidéo attend un appui sur Lecture.
    else sequence.goTo(index + 1, !reduceMotion.current);
  };

  const sequence = useVideoSequence(urls, onEnd);
  const { step, running, failed, play, pause: pauseVideo } = sequence;
  const exercise = exercises[step];
  const isLast = step === exercises.length - 1;

  useEffect(() => {
    if (!running) return;
    setSessionStarted(true);
    if (startedSteps.current.has(step)) return;
    startedSteps.current.add(step);
    logActivity('pause_started', step);
  }, [running, step, logActivity]);

  const setRunning = useCallback(
    (next: boolean) => (next ? play() : pauseVideo()),
    [play, pauseVideo],
  );
  const exit = usePauseExit({ inProgress: sessionStarted, running, setRunning });

  const endSession = () => {
    exit.allowLeave();
    router.replace('/(tabs)/pauseActive/PauseDoneScreen');
  };

  // Changer d'onglet ou d'application suspend la vidéo ; on la relance soi-même.
  useFocusEffect(useCallback(() => pauseVideo, [pauseVideo]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') pauseVideo();
    });
    return () => subscription.remove();
  }, [pauseVideo]);

  const skip = () => {
    if (!isLast) sequence.goTo(step + 1, running);
    else if (getPauseSession().length > 0) endSession();
    // Rien de réalisé : sortie ordinaire, avec sa confirmation.
    else router.back();
  };

  const onToggleFavorite = async () => {
    const favorites = await toggleFavorite(FAV_PROGRAMS_KEY, pause.favoriteId);
    setFavorite(favorites.includes(pause.favoriteId));
  };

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
          label={pause.title}
          testID="video-favorite"
        />
      </View>

      <View
        style={[styles.frame, { height: Math.round(windowHeight * VIDEO_HEIGHT_RATIO) }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${exercise.title}. ${exercise.altText}`}
        testID="video-frame"
      >
        <VideoView
          // Une vue neuve par étape : la dernière image de la précédente ne
          // réapparaît pas, et l'aperçu couvre le chargement.
          key={step}
          player={sequence.player}
          style={styles.fill}
          contentFit="contain"
          nativeControls={false}
          // Seule surface qu'Android sache découper aux coins arrondis.
          surfaceType="textureView"
          onFirstFrameRender={sequence.onFirstFrame}
        />
        {sequence.posterVisible ? (
          <Image
            source={{ uri: exercise.posterUrl }}
            style={styles.fill}
            resizeMode="contain"
            testID="video-poster"
          />
        ) : null}
      </View>

      <View style={styles.progress}>
        <Dots count={exercises.length} active={step + 1} current={step} />
        <Text variant="meta" color="muted">
          {step + 1} / {exercises.length}
        </Text>
      </View>

      {failed ? (
        <FormMessage
          message="La vidéo ne se charge pas. Vérifiez votre connexion, puis appuyez sur Lecture."
          tone="error"
        />
      ) : null}

      <View style={styles.controls}>
        <Pressable
          onPress={() => sequence.goTo(step - 1, running)}
          disabled={step === 0}
          accessibilityRole="button"
          accessibilityLabel="Exercice précédent"
          accessibilityState={{ disabled: step === 0 }}
          style={({ pressed }) => [
            styles.sideButton,
            step === 0 && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="play-skip-back" size={px(18)} color={theme.colors.ink} />
        </Pressable>
        <Pressable
          onPress={() => setRunning(!running)}
          accessibilityRole="button"
          accessibilityLabel={running ? 'Mettre en pause' : 'Lancer la vidéo'}
          style={({ pressed }) => [styles.mainButton, pressed && styles.pressed]}
          testID="video-play"
        >
          <Ionicons
            name={running ? 'pause' : 'play'}
            size={px(20)}
            color={theme.colors.onAccent}
          />
        </Pressable>
        <Pressable
          onPress={skip}
          accessibilityRole="button"
          accessibilityLabel={isLast ? 'Passer et terminer' : 'Passer cet exercice'}
          style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
          testID="video-skip"
        >
          <Ionicons name="play-skip-forward" size={px(18)} color={theme.colors.ink} />
        </Pressable>
      </View>

      {/* CONF-04 : rappel de l'avertissement avant de lancer une pause. */}
      {!sessionStarted ? <HealthDisclaimerNote /> : null}

      <Text variant="h2">{exercise.title}</Text>
      <View style={styles.chips}>
        {[exercise.zone, ...exercise.cues].map((label) => (
          <Chip key={label} label={label} variant="cat" />
        ))}
      </View>

      <Card>
        <Text variant="h3">{pause.title}</Text>
        <View style={styles.steps}>
          {exercises.map((item, index) => (
            <ExStep
              key={item.id}
              index={index + 1}
              title={item.title}
              duration={formatSeconds(item.seconds)}
              done={doneSteps.includes(index)}
              testID={`video-step-${index}`}
            />
          ))}
        </View>
      </Card>

      {doneSteps.length > 0 ? (
        <Button
          title="Pause terminée"
          variant="primary"
          size="lg"
          block
          onPress={endSession}
          testID="video-end"
        />
      ) : null}

      <QuitPauseDialog
        exit={exit}
        done={doneSteps.length}
        total={exercises.length}
        currentUnfinished={sessionStarted && !doneSteps.includes(step)}
      />
    </ScrollScreen>
  );
}
