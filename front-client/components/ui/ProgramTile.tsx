import React from 'react';
import { Pressable, View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';
import type { TintName } from '@/theme';

import { Heart } from './Heart';
import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  /**
   * `.pa-grid2` + carte de programme : aplat teinté de 96 pt, titre et
   * sous-titre en pied. La maquette n'y place pas d'illustration — l'image du
   * programme reste visible sur son écran de détail.
   */
  root: {
    flex: 1,
    height: px(96),
    borderRadius: theme.radius.lg,
    padding: px(12),
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.9,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    minHeight: px(26),
  },
  meta: {
    marginTop: px(3),
  },
}));

export interface ProgramTileProps {
  title: string;
  /** Sous-titre — « 5 exercices · 8 min ». */
  meta?: string;
  tint?: TintName;
  onPress?: () => void;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  testID?: string;
}

/** Vignette de programme de l'écran Pause Active. */
export function ProgramTile({
  title,
  meta,
  tint = 't2',
  onPress,
  favorite = false,
  onToggleFavorite,
  testID,
}: ProgramTileProps) {
  const styles = useStyles();
  const theme = useTheme();

  const content = (
    <>
      <View style={styles.header}>
        {onToggleFavorite ? (
          <Heart active={favorite} onPress={onToggleFavorite} label={title} />
        ) : null}
      </View>
      <View>
        <Text variant="h3" numberOfLines={2}>
          {title}
        </Text>
        {meta ? (
          <Text variant="caption" color="ink2" style={styles.meta}>
            {meta}
          </Text>
        ) : null}
      </View>
    </>
  );

  const background = { backgroundColor: theme.colors.tints[tint] };

  if (!onPress) {
    return (
      <View style={[styles.root, background]} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[title, meta].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.root, background, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}
