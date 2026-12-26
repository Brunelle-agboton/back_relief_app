import { initSentry, Sentry } from '../utils/sentry';
import { HealthDisclaimerGate } from '@/components/HealthDisclaimerGate';
import { notificationTarget } from '@/utils/notificationTarget';
import { ThemeProvider as NavigationThemeProvider } from 'expo-router/react-navigation';

initSentry();
import {
  Platform,
  TouchableOpacity,
  Image,
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable
} from 'react-native';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import 'react-native-reanimated';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import NotificationService from '../services/NotificationService';
import BackButton from '../components/BackButton';


import { AppFrame } from '@/components/AppFrame';
import { ThemeProvider, toNavigationTheme, useTheme } from '@/theme';

/**
 * Relaie le thème applicatif vers React Navigation (fonds d'écran, en-têtes,
 * transitions) et vers la barre d'état système.
 *
 * Ce composant est distinct de `RootLayout` parce qu'il doit être *sous* le
 * `ThemeProvider` pour pouvoir appeler `useTheme()`.
 */
function ThemedChrome({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <NavigationThemeProvider value={toNavigationTheme(theme)}>
      {children}
      <StatusBar style={theme.statusBarStyle} />
    </NavigationThemeProvider>
  );
}

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

/**
 * Délai au-delà duquel l'app démarre sans attendre les polices.
 *
 * `useFonts` peut ne jamais se résoudre — fichier illisible par la plateforme,
 * module natif absent d'un build de développement obsolète. Sans cette borne,
 * l'écran de démarrage reste affiché indéfiniment et l'app paraît figée sans
 * qu'aucune erreur n'apparaisse dans le terminal.
 */
const FONT_LOADING_TIMEOUT_MS = 4000;

/** Notifications déjà ouvertes : un même toucher ne navigue qu'une fois. */
const handledNotifications = new Set<string>();

function RootLayout() {
    const router = useRouter();
    const [lastNotification, setLastNotification] = useState<Notifications.Notification | null>(null);

  // Les clés doivent correspondre exactement aux familles déclarées dans
  // `theme/tokens/typography.ts`. Lexend est fourni en police variable : les
  // quatre instances statiques en sont extraites, React Native ne sachant pas
  // sélectionner une graisse dans un fichier variable.
  const [fontsLoaded, fontError] = useFonts({
    'Lexend-Regular': require('../assets/fonts/Lexend-Regular.ttf'),
    'Lexend-Medium': require('../assets/fonts/Lexend-Medium.ttf'),
    'Lexend-SemiBold': require('../assets/fonts/Lexend-SemiBold.ttf'),
    'Lexend-Bold': require('../assets/fonts/Lexend-Bold.ttf'),
    'AtkinsonHyperlegible-Regular': require('../assets/fonts/AtkinsonHyperlegible-Regular.ttf'),
    'AtkinsonHyperlegible-Bold': require('../assets/fonts/AtkinsonHyperlegible-Bold.ttf'),
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  const [fontTimeout, setFontTimeout] = useState(false);

  // Les polices sont un enrichissement, jamais un prérequis : chaque variante
  // typographique porte aussi sa graisse, si bien qu'un repli sur la police
  // système reste lisible et correctement hiérarchisé.
  const ready = fontsLoaded || !!fontError || fontTimeout;

  useEffect(() => {
    if (fontsLoaded) {
      return;
    }
    const timer = setTimeout(() => setFontTimeout(true), FONT_LOADING_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [fontsLoaded]);

  useEffect(() => {
    if (fontError) {
      console.error(
        '[polices] chargement impossible, repli sur les polices système :',
        fontError,
      );
    }
  }, [fontError]);

  useEffect(() => {
    if (!fontsLoaded && ready) {
      console.warn(
        `[polices] démarrage sans les polices après ${FONT_LOADING_TIMEOUT_MS} ms.`,
      );
    }
  }, [fontsLoaded, ready]);

  useEffect(() => {
    if (ready) {
      // Rejette si l'écran est déjà masqué : sans garde, l'exception remonte
      // et masque la vraie cause d'un démarrage anormal.
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready]);

  useEffect(() => {
    let responseSub: Notifications.EventSubscription | undefined;
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn("Permission notifications non accordée");
        return;
      }

      Notifications.setNotificationHandler({
        // `shouldShowAlert` est déprécié par expo-notifications : il est
        // remplacé par `shouldShowBanner` et `shouldShowList`, déjà fournis.
        handleNotification: async () => ({
          shouldPlaySound: false,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }

      const settings = await NotificationService.loadSettings();
      if (settings) {
        await NotificationService.scheduleReminders(settings);}
      
      /*
       * Toucher une notification : un rappel de pause ouvre « C'est l'heure
       * de votre pause », un rappel d'hydratation l'accueil. Le type était
       * codé en dur à « pause », si bien que tout rappel menait au catalogue.
       *
       * La notification qui a lancé l'application fermée est lue à part :
       * l'écouteur, enregistré après les réglages ci-dessus, la manquait. Un
       * même toucher n'est traité qu'une fois.
       */
      const openFromNotification = (response: Notifications.NotificationResponse) => {
        const id = response.notification.request.identifier;
        if (handledNotifications.has(id)) return;
        handledNotifications.add(id);
        router.push(notificationTarget(response.notification.request.content.data) as never);
      };

      responseSub = Notifications.addNotificationResponseReceivedListener(openFromNotification);
      const launch = await Notifications.getLastNotificationResponseAsync();
      if (launch) openFromNotification(launch);
    })();

    const sub = Notifications.addNotificationReceivedListener(notification => {
      setLastNotification(notification);
      setTimeout(() => setLastNotification(null), 5000);
    });
    return () => {
      sub.remove();
      responseSub?.remove();
    };
    // Cet effet n'a plus à dépendre du chargement des polices : il s'exécutait
    // deux fois, enregistrant deux fois l'écouteur de notification tapée.
  }, [router]);

  if (!ready) {
    return null;
  }

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AppFrame>
        <ThemedChrome>
        <AuthProvider>
          <SocketProvider>
          {/* Bandeaux sans ombre : ils se fondent dans le fond des pages. */}
          <Stack screenOptions={{ headerShadowVisible: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(patient)" options={{ headerShown: false }} />   
            <Stack.Screen name="(pro)" options={{ headerShown: false }} />

            <Stack.Screen name="_home/index" options={{ headerShown: false }} />
            <Stack.Screen name="screens/mine" options={{ headerLeft:  () => <BackButton />, headerTitle: 'Compte', headerTitleAlign: 'center' }}/>
            <Stack.Screen 
              name="screens/UserInfos1" 
              options={{
                headerLeft: () => <BackButton />,
                headerTitle: 'Compte', 
                headerTitleAlign: 'center' }}/>
            <Stack.Screen 
              name="screens/UserInfos2" 
              options={{
                headerLeft: () => <BackButton />,
                headerTitle: 'Informations', 
                headerTitleAlign: 'center' }}/>
            <Stack.Screen
              name="screens/DeleteAccountScreen"
              options={{
                headerLeft: () => <BackButton />,
                headerTitle: 'Compte',
                headerTitleAlign: 'center' }}/>
            <Stack.Screen name="screens/ReminderSettingsScreen" 
              options={{ 
                headerLeft: () => <BackButton />,
                headerTitle: 'Notifications', 
                headerTitleAlign: 'center' }}/>      
            <Stack.Screen 
              name="screens/ArticlePauseActive" 
              options={{ 
                headerLeft:  () => <BackButton />, 
                headerTitle: 'Articles', 
                headerTitleAlign: 'center',
                }}
            />
            <Stack.Screen 
              name="screens/ArticleHydratation" 
              options={{ 
                headerLeft:  () => <BackButton />, 
                headerTitle: 'Articles', 
                headerTitleAlign: 'center',
                }}
            />
            <Stack.Screen name="+not-found" />
          </Stack>
          {/* CONF-04 : avertissement santé au premier lancement. */}
          <HealthDisclaimerGate />
        </SocketProvider>
        </AuthProvider>
        </ThemedChrome>
        </AppFrame>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default Sentry.wrap(RootLayout);