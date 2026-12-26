import { useEventListener } from 'expo';
import { useVideoPlayer, type VideoPlayer } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** La vidéo suivante se charge pendant les dernières secondes de la précédente. */
const PRELOAD_SECONDS = 10;

function configure(player: VideoPlayer) {
  player.loop = false;
  player.muted = true;
  // Vidéos sans son : ne pas couper la musique de la personne.
  player.audioMixingMode = 'mixWithOthers';
  player.timeUpdateEventInterval = 0.5;
}

/**
 * Lecture d'une suite de vidéos courtes, une à la fois.
 *
 * Deux lecteurs se relaient : l'un joue l'étape en cours pendant que l'autre
 * charge la suivante, pour enchaîner sans écran noir. L'étape `n` est toujours
 * sur le lecteur `n % 2`.
 */
export function useVideoSequence(urls: string[], onEnd: (step: number) => void) {
  const first = useVideoPlayer(null, configure);
  const second = useVideoPlayer(null, configure);
  const players = useMemo(() => [first, second], [first, second]);

  const [step, setStep] = useState(0);
  const [running, setRunningState] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Étape dont une image est affichée : l'aperçu peut alors s'effacer. */
  const [visibleStep, setVisibleStep] = useState<number | null>(null);

  const stepRef = useRef(step);
  stepRef.current = step;
  const runningRef = useRef(false);
  const mountedRef = useRef(true);
  const loadedRef = useRef<({ step: number; promise: Promise<void> } | null)[]>([null, null]);

  const setRunning = useCallback((next: boolean) => {
    runningRef.current = next;
    setRunningState(next);
  }, []);

  const load = useCallback(
    (target: number): Promise<void> => {
      const slot = target % 2;
      const current = loadedRef.current[slot];
      if (current?.step === target) return current.promise;
      const promise = players[slot].replaceAsync({ uri: urls[target], useCaching: true });
      loadedRef.current[slot] = { step: target, promise };
      return promise;
    },
    [players, urls],
  );

  const fail = useCallback(
    (target: number) => {
      const slot = target % 2;
      if (loadedRef.current[slot]?.step === target) loadedRef.current[slot] = null;
      // L'échec d'un préchargement se retente en arrivant sur l'étape.
      if (stepRef.current !== target || !mountedRef.current) return;
      setRunning(false);
      setFailed(true);
    },
    [setRunning],
  );

  /** Charge l'étape, puis la joue si la lecture est toujours demandée. */
  const start = useCallback(
    async (target: number) => {
      try {
        await load(target);
      } catch {
        fail(target);
        return;
      }
      if (mountedRef.current && stepRef.current === target && runningRef.current) {
        players[target % 2].play();
      }
    },
    [fail, load, players],
  );

  // Après le rendu, pour que la vue de la nouvelle étape soit déjà montée.
  useEffect(() => {
    void start(step);
  }, [start, step]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const pause = useCallback(() => {
    if (!runningRef.current) return;
    setRunning(false);
    try {
      players[stepRef.current % 2].pause();
    } catch {
      // Lecteur déjà libéré : l'écran se ferme.
    }
  }, [players, setRunning]);

  const play = useCallback(() => {
    setFailed(false);
    setRunning(true);
    void start(stepRef.current);
  }, [setRunning, start]);

  const goTo = useCallback(
    (target: number, autoplay: boolean) => {
      if (target < 0 || target >= urls.length || target === stepRef.current) return;
      players[stepRef.current % 2].pause();
      const next = players[target % 2];
      // Étape déjà vue et encore chargée : elle repart du début.
      if (loadedRef.current[target % 2]?.step === target && next.currentTime > 0) {
        next.currentTime = 0;
      }
      setFailed(false);
      setVisibleStep(null);
      setRunning(autoplay);
      stepRef.current = target;
      setStep(target);
    },
    [players, setRunning, urls.length],
  );

  const handleEnd = (slot: number) => {
    if (slot !== stepRef.current % 2 || !runningRef.current) return;
    setRunning(false);
    onEnd(stepRef.current);
  };

  const handleTime = (slot: number, currentTime: number) => {
    const current = stepRef.current;
    if (slot !== current % 2 || currentTime <= 0) return;
    setVisibleStep(current);
    const { duration } = players[slot];
    if (current + 1 < urls.length && duration > 0 && duration - currentTime <= PRELOAD_SECONDS) {
      load(current + 1).catch(() => fail(current + 1));
    }
  };

  const handleStatus = (slot: number, status: string) => {
    const loaded = loadedRef.current[slot];
    if (status === 'error' && loaded) fail(loaded.step);
  };

  useEventListener(first, 'playToEnd', () => handleEnd(0));
  useEventListener(second, 'playToEnd', () => handleEnd(1));
  useEventListener(first, 'timeUpdate', ({ currentTime }) => handleTime(0, currentTime));
  useEventListener(second, 'timeUpdate', ({ currentTime }) => handleTime(1, currentTime));
  useEventListener(first, 'statusChange', ({ status }) => handleStatus(0, status));
  useEventListener(second, 'statusChange', ({ status }) => handleStatus(1, status));

  return {
    player: players[step % 2],
    step,
    running,
    failed,
    posterVisible: visibleStep !== step,
    onFirstFrame: () => setVisibleStep(step),
    play,
    pause,
    goTo,
  };
}
