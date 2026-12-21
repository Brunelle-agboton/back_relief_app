import React, { createContext, useContext, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
  useSafeAreaInsets,
  type EdgeInsets,
} from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

const NO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

const WindowInsetsContext = createContext<EdgeInsets | null>(null);

/**
 * Marges système de la fenêtre entière, pour ce qui s'affiche hors du cadre
 * (`Modal`). À l'intérieur du cadre, `useSafeAreaInsets()` vaut zéro.
 */
export function useWindowInsets(): EdgeInsets {
  const windowInsets = useContext(WindowInsetsContext);
  const localInsets = useSafeAreaInsets();
  return windowInsets ?? localInsets;
}

/**
 * Cadre racine : tient l'app à l'écart des barres système et du clavier.
 *
 * Avec l'API 36, Android 16 impose l'affichage bord à bord : l'app s'étend sous
 * les barres système, et le clavier recouvre l'écran au lieu de le réduire.
 *
 * Le `SafeAreaProvider` interne mesure les marges *restantes*, soit zéro. Sans
 * lui, les en-têtes de navigation ajouteraient une seconde fois la hauteur de
 * la barre d'état.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <WindowInsetsContext.Provider value={insets}>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior="padding"
          enabled={Platform.OS === 'android'}
          keyboardVerticalOffset={insets.top}
        >
          <SafeAreaProvider
            initialMetrics={
              initialWindowMetrics && { frame: initialWindowMetrics.frame, insets: NO_INSETS }
            }
          >
            {children}
          </SafeAreaProvider>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </WindowInsetsContext.Provider>
  );
}
