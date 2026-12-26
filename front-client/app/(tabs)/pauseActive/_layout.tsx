import { Stack } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { makeStyles, useTheme } from '@/theme';

const useStyles = makeStyles((theme) => ({
  // Bandeau de la pile : surface du thème et liseré bas, comme `.pa-tabbar`.
  headerBg: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
}));

/**
 * Les trois écrans portent leur propre titre dans le corps de la page, comme
 * la maquette : le bandeau natif ne garde donc que la flèche de retour, et
 * disparaît là où l'écran propose déjà son propre retour.
 */
export default function PauseActiveLayout() {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        title: '',
        headerTitleAlign: 'center',
        headerBackground: () => <View style={styles.headerBg} />,
        headerTintColor: theme.colors.ink,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="ProgramDetailScreen" />
      <Stack.Screen name="ProgramLineScreen" options={{ headerShown: false }} />
      <Stack.Screen name="PauseVideoScreen" options={{ headerShown: false }} />
      {/* Fin de séance : pas de retour en arrière vers le minuteur. */}
      <Stack.Screen name="PauseDoneScreen" options={{ headerShown: false }} />
      {/* Ouvert en touchant un rappel de pause : il porte son propre titre. */}
      <Stack.Screen name="PauseTimeScreen" options={{ headerShown: false }} />
    </Stack>
  );
}
