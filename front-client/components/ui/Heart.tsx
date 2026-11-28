import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';

import { MIN_HIT_TARGET } from './Button';

// `.pa-heart` : pastille de 26 pt posée en haut à droite d'une vignette.
const SIZE = 26;

const useStyles = makeStyles((theme) => ({
  root: {
    width: px(SIZE),
    height: px(SIZE),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  /** Variante posée sur un aplat de marque : la pastille s'efface. */
  onColor: {
    backgroundColor: 'transparent',
  },
  pressed: {
    opacity: 0.7,
  },
}));

export interface HeartProps {
  /** Vrai si l'élément est en favori. */
  active: boolean;
  onPress: () => void;
  /** Ce que le cœur met en favori — « Étirement cervical », par exemple. */
  label: string;
  /** Pose le cœur sur un fond coloré plutôt que sur une vignette claire. */
  onColor?: boolean;
  testID?: string;
}

/**
 * Bouton favori des vignettes.
 *
 * Le cœur est le seul repère : il porte donc un intitulé explicite, et son
 * état est annoncé par `selected` plutôt que par la seule couleur.
 */
export function Heart({ active, onPress, label, onColor = false, testID }: HeartProps) {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={
        active ? `Retirer ${label} des favoris` : `Ajouter ${label} aux favoris`
      }
      accessibilityState={{ selected: active }}
      hitSlop={Math.max(0, (MIN_HIT_TARGET - px(SIZE)) / 2)}
      style={({ pressed }) => [
        styles.root,
        onColor && styles.onColor,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={active ? 'heart' : 'heart-outline'}
        size={px(14)}
        color={active ? theme.colors.danger : onColor ? theme.colors.onAccent : theme.colors.ink2}
      />
    </Pressable>
  );
}
