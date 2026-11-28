import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';

import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  // `.pa-streak` : pilule sur l'aplat dédié, 5 px / 11 px de rembourrage.
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: px(4),
    paddingVertical: px(5),
    paddingLeft: px(9),
    paddingRight: px(11),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.streakBg,
  },
}));

export interface StreakProps {
  days: number;
}

/** Pastille de série de jours, transcrite de `Streak`. */
export function Streak({ days }: StreakProps) {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <View
      style={styles.root}
      accessible
      accessibilityLabel={`Série de ${days} jour${days > 1 ? 's' : ''}`}
    >
      <Ionicons name="flame" size={px(13)} color={theme.colors.streak} />
      <Text variant="label" color="streak">
        {days} jour{days > 1 ? 's' : ''}
      </Text>
    </View>
  );
}
