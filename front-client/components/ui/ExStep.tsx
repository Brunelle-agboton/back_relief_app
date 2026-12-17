import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';

import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  // Pastille de 22 pt : numéro d'étape, ou coche une fois l'exercice fait.
  badge: {
    width: px(22),
    height: px(22),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePending: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.line,
  },
  badgeDone: {
    backgroundColor: theme.colors.accent,
  },
  title: {
    flex: 1,
  },
}));

export interface ExStepProps {
  /** Rang affiché, à partir de 1. */
  index: number;
  title: string;
  /** Durée libellée — « 45 s ». */
  duration?: string;
  done?: boolean;
  testID?: string;
}

/** Ligne numérotée d'un programme — `ExStep` du design system. */
export function ExStep({ index, title, duration, done = false, testID }: ExStepProps) {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <View
      style={styles.root}
      testID={testID}
      accessible
      accessibilityLabel={[
        `Exercice ${index}`,
        title,
        duration,
        done ? 'terminé' : undefined,
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <View style={[styles.badge, done ? styles.badgeDone : styles.badgePending]}>
        {done ? (
          <Ionicons name="checkmark" size={px(12)} color={theme.colors.onAccent} />
        ) : (
          <Text variant="caption" color="ink2">
            {String(index)}
          </Text>
        )}
      </View>

      <Text variant="bodySm" style={styles.title} numberOfLines={2}>
        {title}
      </Text>

      {duration ? (
        <Text variant="meta" color="muted">
          {duration}
        </Text>
      ) : null}
    </View>
  );
}
