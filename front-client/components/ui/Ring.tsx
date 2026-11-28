import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { makeStyles, px, useTheme } from '@/theme';

const useStyles = makeStyles(() => ({
  root: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export interface RingProps {
  /** Avancement entre 0 et 1. Les valeurs hors bornes sont ramenées. */
  value: number;
  /** Diamètre en mesures du design, mis à l'échelle. Le design emploie 112 et 132. */
  size?: number;
  /** Épaisseur du trait, en mesures du design. */
  stroke?: number;
  accessibilityLabel?: string;
  children?: React.ReactNode;
}

/**
 * Anneau de progression du minuteur — `Ring` du design system.
 *
 * Le décompte s'affiche au centre ; l'anneau porte le rôle `progressbar`
 * afin qu'un lecteur d'écran annonce l'avancement, que la couleur seule ne
 * transmet pas.
 */
export function Ring({
  value,
  size = 112,
  stroke = 8,
  accessibilityLabel,
  children,
}: RingProps) {
  const styles = useStyles();
  const theme = useTheme();

  const diameter = px(size);
  const strokeWidth = px(stroke);
  const radius = diameter / 2 - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

  return (
    <View
      style={[styles.root, { width: diameter, height: diameter }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      {/* L'anneau démarre à midi : la rotation de −90° du design. */}
      <Svg width={diameter} height={diameter} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={diameter / 2}
          cy={diameter / 2}
          r={radius}
          fill="none"
          stroke={theme.colors.bg}
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={diameter / 2}
          cy={diameter / 2}
          r={radius}
          fill="none"
          stroke={theme.colors.accent}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference * clamped} ${circumference}`}
        />
      </Svg>

      <View style={styles.center} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}
