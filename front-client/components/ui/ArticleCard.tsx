import React from 'react';
import { Image, Pressable, View, type ImageSourcePropType } from 'react-native';

import { makeStyles, px } from '@/theme';

import { Text } from './Text';

// Les bannières du catalogue mesurent 360 × 121.
const COVER_RATIO = 360 / 121;

const useStyles = makeStyles((theme) => ({
  root: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.line,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.9,
  },
  cover: {
    width: '100%',
    aspectRatio: COVER_RATIO,
    backgroundColor: theme.colors.tints.t1,
    overflow: 'hidden',
  },
  // Sans hauteur explicite, une image embarquée garde celle de son fichier.
  image: {
    width: '100%',
    height: '100%',
  },
  caption: {
    padding: px(12),
    gap: px(2),
  },
}));

export interface ArticleCardProps {
  title: string;
  subtitle?: string;
  cover: ImageSourcePropType;
  onPress: () => void;
  testID?: string;
}

/** Carte d'article du catalogue : bannière, titre et sous-titre. */
export function ArticleCard({ title, subtitle, cover, onPress, testID }: ArticleCardProps) {
  const styles = useStyles();

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      {/* Illustration décorative : le titre suffit à nommer l'article. */}
      <View style={styles.cover}>
        <Image source={cover} style={styles.image} resizeMode="cover" accessible={false} />
      </View>
      <View style={styles.caption}>
        <Text variant="h3">{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
