import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';

import { MIN_HIT_TARGET } from './Button';
import { Text } from './Text';

// `BigStepper` : deux boutons de 42 pt de part et d'autre du total.
const BUTTON_SIZE = 42;

const useStyles = makeStyles((theme) => ({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: px(22),
  },
  button: {
    width: px(BUTTON_SIZE),
    height: px(BUTTON_SIZE),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Le « − » reprend `.pa-btn-soft`, le « + » le bouton primaire.
  decrement: {
    backgroundColor: theme.colors.bg,
  },
  increment: {
    backgroundColor: theme.colors.accent,
  },
  pressed: {
    opacity: 0.85,
  },
  /**
   * Le design atténue les boutons en butée au lieu de les masquer : l'écart
   * annoncé est de 0,4 pour le « − » et 0,5 pour le « + ».
   */
  limitReached: {
    opacity: 0.4,
  },
  value: {
    alignItems: 'center',
    gap: px(1),
  },
}));

export interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max: number;
  /** Objectif affiché après le total, s'il diffère du maximum. */
  goal?: number;
  /** Unité affichée après le total — « verres », « pauses ». */
  unit?: string;
  /** Nommé pour les technologies d'assistance : « Hydratation », par exemple. */
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Compteur à gros chiffre des feuilles de saisie — `BigStepper` du design.
 *
 * Le chiffre lui-même porte le rôle `adjustable` : un lecteur d'écran annonce
 * « 3 sur 5 » et permet d'incrémenter sans viser les boutons de 42 pt.
 */
export function Stepper({
  value,
  onChange,
  min = 0,
  max,
  goal = max,
  unit,
  accessibilityLabel,
  testID,
}: StepperProps) {
  const styles = useStyles();
  const theme = useTheme();

  const atMin = value <= min;
  const atMax = value >= max;
  const hitSlop = Math.max(0, (MIN_HIT_TARGET - px(BUTTON_SIZE)) / 2);

  return (
    <View style={styles.root} testID={testID}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - 1))}
        disabled={atMin}
        hitSlop={hitSlop}
        accessibilityRole="button"
        accessibilityLabel="Retirer"
        accessibilityState={{ disabled: atMin }}
        style={({ pressed }) => [
          styles.button,
          styles.decrement,
          atMin && styles.limitReached,
          pressed && !atMin && styles.pressed,
        ]}
      >
        <Ionicons name="remove" size={px(22)} color={theme.colors.ink} />
      </Pressable>

      <View
        style={styles.value}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ min, max, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'increment') onChange(Math.min(max, value + 1));
          if (nativeEvent.actionName === 'decrement') onChange(Math.max(min, value - 1));
        }}
      >
        <Text variant="num" color="accentDeep">
          {String(value)}
        </Text>
        <Text variant="bodySm" color="muted">
          / {goal}
          {unit ? ` ${unit}` : ''}
        </Text>
      </View>

      <Pressable
        onPress={() => onChange(Math.min(max, value + 1))}
        disabled={atMax}
        hitSlop={hitSlop}
        accessibilityRole="button"
        accessibilityLabel="Ajouter"
        accessibilityState={{ disabled: atMax }}
        style={({ pressed }) => [
          styles.button,
          styles.increment,
          atMax && styles.limitReached,
          pressed && !atMax && styles.pressed,
        ]}
      >
        <Ionicons name="add" size={px(22)} color={theme.colors.onAccent} />
      </Pressable>
    </View>
  );
}
