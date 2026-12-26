import { usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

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
 * Confirmation avant de quitter une pause commencée.
 * `usePreventRemove` couvre le bouton « Retour » de l'écran, mais aussi le
 * retour Android et le geste de retour d'iOS. (Il remplace l'événement
 * `beforeRemove`, qu'expo-router n'émet plus depuis le SDK 58.) La lecture est suspendue le
 * temps de la question, puis reprend si l'on continue.
 */
export function usePauseExit({
  inProgress,
  running,
  setRunning,
  onQuit,
}: PauseExitOptions): PauseExit {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const repeatRef = useRef<(() => void) | null>(null);
  const resumeRef = useRef(false);

  const latest = useRef({ setRunning, onQuit });
  latest.current = { setRunning, onQuit };

  const disablePrevention = usePreventRemove(inProgress && !leaving, ({ repeat }) => {
    repeatRef.current = repeat;
    // Un second retour pendant la question ne doit pas oublier la reprise.
    resumeRef.current = resumeRef.current || running;
    setRunning(false);
    setVisible(true);
  });

  const resume = useCallback(() => {
    setVisible(false);
    if (resumeRef.current) latest.current.setRunning(true);
    resumeRef.current = false;
  }, []);

  // `disablePrevention` agit tout de suite : une navigation lancée dans la
  // foulée passe, sans attendre le rendu qui suit `setLeaving`.
  const allowLeave = useCallback(() => {
    setLeaving(true);
    disablePrevention();
  }, [disablePrevention]);

  const quit = useCallback(() => {
    allowLeave();
    setVisible(false);
    latest.current.onQuit?.();
    if (repeatRef.current) repeatRef.current();
    else router.back();
  }, [allowLeave, router]);

  return { visible, resume, quit, allowLeave };
}
