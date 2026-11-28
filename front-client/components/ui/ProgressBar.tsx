import React from 'react';
import { View } from 'react-native';

import { makeStyles, px } from '@/theme';

const useStyles = makeStyles((theme) => ({
  // `.pa-progress` : 8 px de haut, rayon pilule, contour `--line` en `inset`.
  track: {
    height: px(8),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.line,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.accent,
  },
}));

export interface ProgressBarProps {
  /** Avancement entre 0 et 1. Les valeurs hors bornes sont ramenées. */
  value: number;
  accessibilityLabel?: string;
}

/** Jauge de progression, transcrite de `Bar`. */
export function ProgressBar({ value, accessibilityLabel }: ProgressBarProps) {
  const styles = useStyles();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

  return (
    <View
      style={styles.track}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <View style={[styles.fill, { width: `${clamped * 100}%` }]} />
    </View>
  );
}
