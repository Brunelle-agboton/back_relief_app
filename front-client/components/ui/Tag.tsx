import React from 'react';
import { View, type ViewProps } from 'react-native';

import { makeStyles, px } from '@/theme';

import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  // `.pa-tag` : étiquette posée sur une vignette — rayon 6, très compacte.
  root: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xs,
    paddingVertical: px(2),
    paddingHorizontal: px(6),
  },
}));

export interface TagProps extends ViewProps {
  label: string;
}

/** Étiquette de durée des vignettes d'exercice. */
export function Tag({ label, style, ...rest }: TagProps) {
  const styles = useStyles();

  return (
    <View style={[styles.root, style]} {...rest}>
      <Text variant="caption" color="ink2">
        {label}
      </Text>
    </View>
  );
}
