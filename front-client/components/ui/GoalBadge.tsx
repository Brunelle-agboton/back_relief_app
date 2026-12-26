import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';

import { ProgressBar } from './ProgressBar';
import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  root: {
    flexDirection: 'row',
    gap: px(10),
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: px(12),
  },
  // Pastille de 34 pt, rayon 11 : coche une fois obtenu, médaille sinon.
  medal: {
    width: px(34),
    height: px(34),
    borderRadius: px(11),
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalDone: {
    backgroundColor: theme.colors.accent,
  },
  medalPending: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.line,
  },
  body: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  description: {
    marginTop: px(2),
    marginBottom: px(7),
  },
}));

export interface GoalBadgeProps {
  title: string;
  description: string;
  points: number;
  progress: number;
  target: number;
  done: boolean;
  testID?: string;
}

/** Badge de l'onglet Objectifs : intitulé, règle, points et jauge. */
export function GoalBadge({
  title,
  description,
  points,
  progress,
  target,
  done,
  testID,
}: GoalBadgeProps) {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <View
      style={styles.root}
      testID={testID}
      accessible
      accessibilityLabel={`Badge ${title}, ${description}, ${points} points, ${
        done ? 'obtenu' : `${progress} sur ${target}`
      }`}
    >
      <View style={[styles.medal, done ? styles.medalDone : styles.medalPending]}>
        <Ionicons
          name={done ? 'checkmark' : 'ribbon-outline'}
          size={px(16)}
          color={done ? theme.colors.onAccent : theme.colors.muted}
        />
      </View>
      <View style={styles.body}>
        <View style={styles.header}>
          <Text variant="h3">{title}</Text>
          <Text variant="meta" color="accentDeep">
            {`+${points} pts`}
          </Text>
        </View>
        <Text variant="caption" color="muted" style={styles.description}>
          {description}
        </Text>
        <ProgressBar value={target > 0 ? progress / target : 0} />
      </View>
    </View>
  );
}
