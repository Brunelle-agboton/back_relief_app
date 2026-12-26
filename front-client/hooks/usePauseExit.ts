import { useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

interface PauseExitOptions {
  /** Vrai dès qu'un exercice a été lancé : quitter demande alors confirmation. */
  inProgress: boolean;
  running: boolean;
  setRunning: (running: boolean) => void;
  /** Nettoyage à faire quand la sortie est confirmée. */
  onQuit?: () => void;
}

export interface PauseExit {
  visible: boolean;
  /** Referme la question et reprend la lecture si elle était en cours. */
  resume: () => void;
  /** Quitte réellement la pause. */
  quit: () => void;
  /** Autorise la prochaine sortie sans question — fin de séance voulue. */
  allowLeave: () => void;
}

/**
 * Confirmation avant de quitter une pause commencée. L'événement
 * `beforeRemove` couvre le bouton « Retour » de l'écran, mais aussi le
 * retour Android et le geste de retour d'iOS. La lecture est suspendue le
 * temps de la question, puis reprend si l'on continue.
 */
export function usePauseExit({
  inProgress,
  running,
  setRunning,
  onQuit,
}: PauseExitOptions): PauseExit {
  const navigation = useNavigation();
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const leavingRef = useRef(false);
  const pendingRef = useRef<unknown>(null);
  const resumeRef = useRef(false);

  // Lu par l'écouteur de navigation, abonné une seule fois.
  const latest = useRef({ inProgress, running, setRunning, onQuit });
  latest.current = { inProgress, running, setRunning, onQuit };

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (leavingRef.current || !latest.current.inProgress) return;
        event.preventDefault();
        pendingRef.current = event.data.action;
        // Un second retour pendant la question ne doit pas oublier la reprise.
        resumeRef.current = resumeRef.current || latest.current.running;
        latest.current.setRunning(false);
        setVisible(true);
      }),
    [navigation],
  );

  const resume = useCallback(() => {
    setVisible(false);
    if (resumeRef.current) latest.current.setRunning(true);
    resumeRef.current = false;
  }, []);

  const quit = useCallback(() => {
    leavingRef.current = true;
    setVisible(false);
    latest.current.onQuit?.();
    const action = pendingRef.current;
    if (action) navigation.dispatch(action as Parameters<typeof navigation.dispatch>[0]);
    else router.back();
  }, [navigation, router]);

  const allowLeave = useCallback(() => {
    leavingRef.current = true;
  }, []);

  return { visible, resume, quit, allowLeave };
}
