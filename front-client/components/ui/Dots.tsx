import React from 'react';
import { View } from 'react-native';

import { makeStyles, px } from '@/theme';

const useStyles = makeStyles((theme) => ({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(4),
  },
  // `.pa-dot` : 6 px, plein à l'accent une fois atteint.
  dot: {
    width: px(6),
    height: px(6),
    borderRadius: px(3),
    backgroundColor: theme.colors.line,
  },
  on: {
    backgroundColor: theme.colors.accent,
  },
}));

export interface DotsProps {
  count: number;
  /** Nombre de points allumés, depuis le premier. */
  active: number;
}

/** Suite de points d'étape, transcrite de `.pa-dot`. */
export function Dots({ count, active }: DotsProps) {
  const styles = useStyles();

  return (
    <View style={styles.root} accessible={false} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.dot, index < active && styles.on]} />
      ))}
    </View>
  );
}
