import React from 'react';
import { Pressable, type PressableProps } from 'react-native';

import { makeStyles, px } from '@/theme';

/** Variantes utilisées par le design pour ses boutons ronds. */
export type IconButtonVariant = 'primary' | 'soft' | 'surface';

const useStyles = makeStyles((theme) => ({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: theme.colors.accent,
  },
  soft: {
    backgroundColor: theme.colors.accentSoft,
  },
  surface: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.line,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.45,
  },
}));

export interface IconButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  /** Obligatoire : rien à l'écran ne nomme ce bouton. */
  accessibilityLabel: string;
  children: React.ReactNode;
  variant?: IconButtonVariant;
  /** Diamètre en mesures du design, mis à l'échelle. Le design emploie 26, 38 et 40. */
  size?: number;
}

/**
 * Bouton rond — le « + » des vignettes, la lecture de l'accueil.
 *
 * Le design les dessine à 26 pt, bien en deçà des 44 pt qu'il exige par
 * ailleurs : `hitSlop` comble l'écart sans grossir le repère visuel.
 */
export function IconButton({
  accessibilityLabel,
  children,
  variant = 'primary',
  size = 38,
  disabled,
  ...rest
}: IconButtonProps) {
  const styles = useStyles();
  // `PressableProps` autorise `null` là où `accessibilityState` ne l'accepte pas.
  const isDisabled = disabled === true;
  const diameter = px(size);
  const slop = Math.max(0, Math.ceil((44 - diameter) / 2));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      hitSlop={slop}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        { width: diameter, height: diameter, borderRadius: diameter / 2 },
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
      {...rest}
    >
      {children}
    </Pressable>
  );
}
