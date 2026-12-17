import React from 'react';
import { View } from 'react-native';

import { BottomSheet, Text } from '@/components/ui';
import { openLegalPage } from '@/config/legal';
import { HEALTH_DISCLAIMER } from '@/constants/healthDisclaimer';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  body: {
    gap: theme.spacing.sm,
  },
  link: {
    textDecorationLine: 'underline',
  },
}));

export interface HealthDisclaimerSheetProps {
  visible: boolean;
  onAcknowledge: () => void;
}

/** CONF-04 : avertissement santé présenté au premier lancement. */
export function HealthDisclaimerSheet({ visible, onAcknowledge }: HealthDisclaimerSheetProps) {
  const styles = useStyles();

  return (
    <BottomSheet
      visible={visible}
      title={HEALTH_DISCLAIMER.title}
      meta={HEALTH_DISCLAIMER.meta}
      onClose={onAcknowledge}
      onSave={onAcknowledge}
      saveLabel="J’ai compris"
      testID="health-disclaimer"
    >
      <View style={styles.body}>
        {HEALTH_DISCLAIMER.paragraphs.map((paragraph) => (
          <Text key={paragraph} variant="body">
            {paragraph}
          </Text>
        ))}
        <Text
          variant="bodySm"
          color="accent"
          style={styles.link}
          accessibilityRole="link"
          testID="health-disclaimer-more"
          onPress={() => openLegalPage('disclaimer')}
        >
          Lire l’avertissement complet
        </Text>
      </View>
    </BottomSheet>
  );
}
