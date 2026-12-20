import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable } from 'react-native';

import { useTheme } from '@/theme';

/** Flèche de retour des bandeaux, à la couleur d'encre du thème. */
export default function BackButton() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel="Retour"
      hitSlop={8}
    >
      <MaterialIcons name="chevron-left" size={36} color={theme.colors.ink} />
    </Pressable>
  );
}
