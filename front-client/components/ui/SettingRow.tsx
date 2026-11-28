import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';

import { MIN_HIT_TARGET } from './Button';
import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  // `SetRow` : 11 px de rembourrage vertical, filet bas sauf sur la dernière.
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    minHeight: MIN_HIT_TARGET,
    paddingVertical: px(11),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  last: {
    borderBottomWidth: 0,
  },
  value: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(6),
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.7,
  },
}));

export interface SettingRowProps {
  label: string;
  /** Valeur courante, affichée à droite du libellé. */
  value?: string;
  /** Dernière ligne d'un groupe : son filet est retiré. */
  last?: boolean;
  /** Sans gestionnaire, la ligne est une simple lecture et perd son chevron. */
  onPress?: () => void;
  testID?: string;
}

/**
 * Ligne de réglage, transcrite de `SetRow`.
 *
 * Le chevron n'apparaît que lorsque la ligne mène quelque part : l'afficher sur
 * une ligne inerte promet une navigation qui n'existe pas.
 */
export function SettingRow({ label, value, last = false, onPress, testID }: SettingRowProps) {
  const styles = useStyles();
  const theme = useTheme();

  const content = (
    <>
      <Text variant="body">{label}</Text>
      <View style={styles.value}>
        {value ? (
          <Text variant="bodySm" color="ink2" numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {onPress ? (
          <Ionicons name="chevron-forward" size={px(14)} color={theme.colors.muted} />
        ) : null}
      </View>
    </>
  );

  if (!onPress) {
    return (
      <View style={[styles.root, last && styles.last]} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label} : ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.root, last && styles.last, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}
