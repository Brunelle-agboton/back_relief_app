import { Stack } from 'expo-router';
import React from 'react';

import BackButton from '@/components/BackButton';

/**
 * Pile de l'espace patient. Les couleurs du bandeau viennent du thème de
 * navigation (`toNavigationTheme`) : l'aplat vert codé en dur est retiré, et
 * les déclarations d'écrans inexistants (`history`, `profile`) aussi.
 */
export default function PatientLayout() {
  return (
    <Stack screenOptions={{ headerTitleAlign: 'center', headerShadowVisible: false }}>
      <Stack.Screen
        name="content-catalog"
        options={{
          title: 'Articles',
          // Premier écran de cette pile : le retour ramène à l'onglet d'origine.
          headerLeft: () => <BackButton />,
        }}
      />
    </Stack>
  );
}
