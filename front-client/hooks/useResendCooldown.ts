import { useCallback, useEffect, useState } from 'react';

/** Délai imposé par l'API entre deux envois de code à la même adresse. */
export const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Compte à rebours avant de pouvoir redemander un code. Il démarre à
 * l'ouverture de l'écran, un code venant alors d'être envoyé.
 */
export function useResendCooldown() {
  const [availableAt, setAvailableAt] = useState(
    () => Date.now() + RESEND_COOLDOWN_SECONDS * 1000,
  );
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    // Calculé sur l'horloge : les minuteurs sont suspendus pendant que
    // l'utilisateur consulte sa messagerie.
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((availableAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [availableAt]);

  const restart = useCallback(() => {
    setAvailableAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
  }, []);

  return { secondsLeft, restart };
}
