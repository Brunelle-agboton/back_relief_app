import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { useTheme } from '@/theme';

/**
 * Logo BackRelief, dans la variante qui reste lisible sur le fond actif.
 *
 * Les fichiers d'origine ont un texte noir sur fond transparent : sur le fond
 * sombre du thème, il disparaissait. Les variantes `-dark` en sont dérivées —
 * texte à la couleur d'encre claire du thème, colonne colorée inchangée. Une
 * version claire fournie par le graphiste pourra les remplacer à l'identique.
 */
const SOURCES = {
  wordmark: {
    light: require('@/assets/images/back-relief-logo.png'),
    dark: require('@/assets/images/back-relief-logo-dark.png'),
  },
  icon: {
    light: require('@/assets/images/icon.png'),
    dark: require('@/assets/images/icon-dark.png'),
  },
} as const;

export interface BrandLogoProps {
  /** `wordmark` : logo de l'accueil ; `icon` : pastille de connexion et de bienvenue. */
  variant: 'wordmark' | 'icon';
  style?: StyleProp<ImageStyle>;
  testID?: string;
}

export function BrandLogo({ variant, style, testID }: BrandLogoProps) {
  const theme = useTheme();
  return (
    <Image
      source={SOURCES[variant][theme.scheme === 'dark' ? 'dark' : 'light']}
      style={style}
      accessibilityRole="image"
      accessibilityLabel="BackRelief"
      testID={testID}
    />
  );
}
