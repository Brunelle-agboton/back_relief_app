import React from 'react';
import { View } from 'react-native';

import { makeStyles, px } from '@/theme';

import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  root: {
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export interface AvatarProps {
  /** Nom complet : les initiales en sont dérivées. */
  name?: string;
  /** Diamètre en mesures du design, mis à l'échelle. Le profil l'utilise à 66. */
  size?: number;
  testID?: string;
}

/** Deux initiales au plus — au-delà, la pastille devient illisible. */
export function initialsOf(name: string | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

/** Pastille d'initiales sur l'aplat de marque, transcrite de l'écran Profil. */
export function Avatar({ name, size = 66, testID }: AvatarProps) {
  const styles = useStyles();
  const diameter = px(size);

  return (
    <View
      testID={testID}
      style={[styles.root, { width: diameter, height: diameter, borderRadius: diameter / 2 }]}
      accessible
      accessibilityLabel={name}
    >
      <Text variant="h3" color="onAccent">
        {initialsOf(name)}
      </Text>
    </View>
  );
}
