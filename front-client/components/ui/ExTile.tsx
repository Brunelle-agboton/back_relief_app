import React from 'react';
import { Pressable, View, type ImageSourcePropType } from 'react-native';

import { makeStyles, px } from '@/theme';
import type { TintName } from '@/theme';

import { Chip } from './Chip';
import { Heart } from './Heart';
import { MediaFrame } from './MediaFrame';
import { Tag } from './Tag';
import { Text } from './Text';

// Hauteur du cadre média d'une vignette dans la maquette.
const MEDIA_HEIGHT = 86;

const useStyles = makeStyles((theme) => ({
  root: {
    flex: 1,
    gap: px(7),
  },
  pressed: {
    opacity: 0.9,
  },
  caption: {
    gap: theme.spacing.xxs,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(6),
  },
}));

export interface ExTileProps {
  title: string;
  /** Durée libellée — « 45 s ». */
  duration?: string;
  /** Catégorie affichée en puce — « Assis », « Lombaire ». */
  category?: string;
  /** Difficulté ou autre précision, en retrait derrière la puce. */
  level?: string;
  tint?: TintName;
  source?: ImageSourcePropType;
  onPress?: () => void;
  /** Sans `onToggleFavorite`, la vignette n'affiche pas de cœur. */
  favorite?: boolean;
  onToggleFavorite?: () => void;
  testID?: string;
}

/**
 * Vignette d'exercice — `ExTile` du design system.
 *
 * Le cœur est un bouton dans un bouton : il est posé en superposition, et son
 * `onPress` n'atteint pas la vignette, de sorte qu'un favori ne lance pas
 * l'exercice par mégarde.
 */
export function ExTile({
  title,
  duration,
  category,
  level,
  tint = 't1',
  source,
  onPress,
  favorite = false,
  onToggleFavorite,
  testID,
}: ExTileProps) {
  const styles = useStyles();

  const media = (
    <MediaFrame
      height={MEDIA_HEIGHT}
      tint={tint}
      source={source}
      overlayTopLeft={duration ? <Tag label={duration} /> : null}
      overlayTopRight={
        onToggleFavorite ? (
          <Heart active={favorite} onPress={onToggleFavorite} label={title} />
        ) : null
      }
    />
  );

  const caption = (
    <View style={styles.caption}>
      <Text variant="h3" numberOfLines={2}>
        {title}
      </Text>
      {category || level ? (
        <View style={styles.meta}>
          {category ? <Chip label={category} variant="cat" /> : null}
          {level ? (
            <Text variant="caption" color="muted">
              {level}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  if (!onPress) {
    return (
      <View style={styles.root} testID={testID}>
        {media}
        {caption}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[title, category, duration].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      {media}
      {caption}
    </Pressable>
  );
}
