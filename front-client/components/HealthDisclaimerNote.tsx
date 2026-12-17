import React from 'react';

import { Card, Text } from '@/components/ui';
import { openLegalPage } from '@/config/legal';
import { HEALTH_DISCLAIMER } from '@/constants/healthDisclaimer';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  card: {
    gap: theme.spacing.xxs,
  },
  link: {
    textDecorationLine: 'underline',
  },
}));

/** CONF-04 : rappel de l'avertissement sur les écrans d'exercices. */
export function HealthDisclaimerNote({ testID = 'health-disclaimer-note' }: { testID?: string }) {
  const styles = useStyles();

  return (
    <Card variant="soft" style={styles.card} testID={testID}>
      <Text variant="bodySm" color="ink2">
        {HEALTH_DISCLAIMER.reminder}
      </Text>
      <Text
        variant="bodySm"
        color="accent"
        style={styles.link}
        accessibilityRole="link"
        onPress={() => openLegalPage('disclaimer')}
      >
        Avertissement santé
      </Text>
    </Card>
  );
}
