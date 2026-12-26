import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';

import { Button, Dialog } from '@/components/ui';
import type { PauseExit } from '@/hooks/usePauseExit';
import { px, useTheme } from '@/theme';
import { quitMessage } from '@/utils/pauseSession';

interface QuitPauseDialogProps {
  exit: PauseExit;
  /** Exercices déjà réalisés, et total de la pause. */
  done: number;
  total: number;
  currentUnfinished: boolean;
}

/** « Quitter la pause ? », commun au minuteur et au lecteur vidéo. */
export function QuitPauseDialog({ exit, done, total, currentUnfinished }: QuitPauseDialogProps) {
  const theme = useTheme();

  return (
    <Dialog
      visible={exit.visible}
      title="Quitter la pause ?"
      message={quitMessage(done, total, currentUnfinished)}
      icon={<Ionicons name="warning-outline" size={px(22)} color={theme.colors.danger} />}
      iconTint="t4"
      onDismiss={exit.resume}
      actions={
        <>
          <Button
            title="Continuer la pause"
            variant="primary"
            block
            onPress={exit.resume}
            testID="quit-continue"
          />
          <Button
            title="Quitter quand même"
            variant="ghost"
            tone="danger"
            block
            onPress={exit.quit}
            testID="quit-confirm"
          />
        </>
      }
      testID="quit-dialog"
    />
  );
}
