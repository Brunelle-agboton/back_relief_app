import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { Redirect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Animated, Image, View } from 'react-native';

import { HydrationSheet } from '@/components/HydrationSheet';
import {
  Card,
  Dots,
  IconButton,
  ProgressBar,
  ScrollScreen,
  StatTile,
  Streak,
  Text,
} from '@/components/ui';
import type { TextColor } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import NotificationService from '@/services/NotificationService';
import type { DailyCounters } from '@/constants/dailyCounters';
import {
  EMPTY_DAILY_COUNTERS,
  counterDisplay,
  counterRatio,
  parseDailyCounters,
} from '@/constants/dailyCounters';
import type { ReminderSettings } from '@/constants/reminderSettings';
import { makeStyles, px, useTheme } from '@/theme';
import { formatCountdown, minutesUntilNextReminder } from '@/utils/nextReminder';

const characters = {
  low: require('@/assets/images/char-8-10.png'),
  midLow: require('@/assets/images/char-6-7.png'),
  midHigh: require('@/assets/images/char-4-5.png'),
  high: require('@/assets/images/char-1-3.png'),
};

function pickCharacter(level: number) {
  if (level <= 3) return characters.low;
  if (level <= 5) return characters.midLow;
  if (level <= 7) return characters.midHigh;
  return characters.high;
}

/**
 * Couleur du score de douleur : les trois paliers du thème, là où l'écran
 * calculait un dégradé rouge-vert hors palette, illisible en schéma sombre.
 */
function painColor(level: number): TextColor {
  if (level <= 3) return 'goodDeep';
  if (level <= 6) return 'warn';
  return 'dangerDeep';
}

const useStyles = makeStyles((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    height: px(30),
    width: px(72),
    resizeMode: 'contain',
  },
  // `.pa-card-soft` : l'aplat de marque porte le prochain rendez-vous.
  hero: {
    gap: px(2),
  },
  countdown: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: px(6),
  },
  countdownUnit: {
    marginBottom: px(7),
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  heroAction: {
    marginLeft: 'auto',
  },
  grid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  // Carte de note de douleur : teinte dédiée, sans ombre.
  painCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.tints.t4,
    borderColor: 'transparent',
  },
  painText: {
    flex: 1,
  },
  character: {
    width: px(52),
    height: px(69),
    resizeMode: 'contain',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default function ConnectedHome() {
  const router = useRouter();
  const styles = useStyles();
  const theme = useTheme();
  const { authState, isLoading } = useAuth();

  const [painLevel, setPainLevel] = useState<number>();
  const [streakDays, setStreakDays] = useState<number>();
  const [reminders, setReminders] = useState<ReminderSettings | null>(null);
  const [daily, setDaily] = useState<DailyCounters>(EMPTY_DAILY_COUNTERS);
  const [hydrationOpen, setHydrationOpen] = useState(false);
  const [savingHydration, setSavingHydration] = useState(false);
  const [hydrationError, setHydrationError] = useState('');

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get('/summary/details');
      setPainLevel(data.painLevel);
      setStreakDays(data.streakDays);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadDaily = useCallback(async () => {
    try {
      const { data } = await api.get('/health/today');
      setDaily(parseDailyCounters(data));
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadReminders = useCallback(async () => {
    setReminders(await NotificationService.loadSettings());
  }, []);

  /**
   * La feuille règle un total journalier : l'API réconcilie les relevés du
   * jour et renvoie le total retenu, qu'on affiche sans nouvel aller-retour.
   */
  const saveHydration = useCallback(async (glasses: number) => {
    setSavingHydration(true);
    setHydrationError('');
    try {
      const { data } = await api.put('/health/hydration/today', { glasses });
      setDaily((current) => ({
        ...current,
        hydration: {
          done: Number(data?.done ?? glasses),
          goal: Number(data?.goal ?? current.hydration.goal),
        },
      }));
      setHydrationOpen(false);
    } catch (err) {
      console.error(err);
      setHydrationError("L'enregistrement de l'hydratation a échoué.");
    } finally {
      setSavingHydration(false);
    }
  }, []);

  const animateScore = useCallback(() => {
    scaleAnim.setValue(1);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [scaleAnim]);

  useFocusEffect(
    useCallback(() => {
      if (authState.isAuthenticated && !isLoading) {
        loadStats();
        loadDaily();
        loadReminders();
        animateScore();
      }
    }, [
      authState.isAuthenticated,
      isLoading,
      loadStats,
      loadDaily,
      loadReminders,
      animateScore,
    ]),
  );

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <Text variant="sub">Chargement…</Text>
      </View>
    );
  }

  if (!authState.isAuthenticated) {
    return <Redirect href="/_home" />;
  }

  const pain = painLevel ?? 0;
  const minutes = minutesUntilNextReminder(reminders);
  const countdown = minutes !== null ? formatCountdown(minutes) : null;

  return (
    <ScrollScreen>
      <View style={styles.header}>
        <Image
          source={require('@/assets/images/back-relief-logo.png')}
          style={styles.logo}
          accessibilityLabel="BackRelief"
        />
        <Streak days={streakDays ?? 0} />
      </View>

      <Card variant="soft" style={styles.hero}>
        <Text variant="meta" color="accentDeep">
          {countdown ? 'Prochaine pause active dans' : 'Pause active'}
        </Text>

        {countdown ? (
          <View style={styles.countdown}>
            <Text variant="num" color="accentDeep">
              {countdown.value}
            </Text>
            {countdown.unit ? (
              <Text variant="h2" color="accentDeep" style={styles.countdownUnit}>
                {countdown.unit}
              </Text>
            ) : null}
          </View>
        ) : (
          <Text variant="h2" color="accentDeep">
            Quand vous voulez
          </Text>
        )}

        <Text variant="sub">
          {/*
            Le design annonce ici le programme du jour — « Étirements du dos ·
            5 exercices ». L'app ne planifie pas de séance : on renvoie au
            catalogue plutôt que d'afficher un programme qui n'existe pas.
          */}
          {countdown
            ? 'Préparez-vous, votre prochaine pause approche.'
            : 'Lancez une pause quand cela vous arrange.'}
        </Text>

        <View style={styles.heroFooter}>
          {/*
            La maquette compte ici les exercices de la séance à venir ; faute
            de séance planifiée, les points suivent les pauses du jour, ce qui
            reste une progression lisible plutôt qu'un décor.
          */}
          <Dots count={daily.pauses.goal} active={counterDisplay(daily.pauses)} />
          <View style={styles.heroAction}>
            <IconButton
              accessibilityLabel="Accéder aux exercices"
              size={40}
              onPress={() => router.push('/(tabs)/pauseActive')}
            >
              <Ionicons name="play" size={px(15)} color={theme.colors.onAccent} />
            </IconButton>
          </View>
        </View>
      </Card>

      {/*
        Les deux compteurs du jour de la maquette. Le « + » de l'hydratation
        ouvre la feuille de saisie ; celui des pauses renvoie à Pause Active,
        où une pause se déroule et s'enregistre réellement.
      */}
      <View style={styles.grid}>
        <StatTile
          testID="stat-pauses"
          label="Pauses du jour"
          value={String(counterDisplay(daily.pauses))}
          unit={`/ ${daily.pauses.goal}`}
          icon={<Ionicons name="checkmark" size={px(16)} color={theme.colors.accent} />}
          action={
            <IconButton
              accessibilityLabel="Faire une pause"
              variant="soft"
              size={26}
              onPress={() => router.push('/(tabs)/pauseActive')}
            >
              <Ionicons name="add" size={px(13)} color={theme.colors.accent} />
            </IconButton>
          }
          footer={
            <ProgressBar
              value={counterRatio(daily.pauses)}
              accessibilityLabel="Avancement des pauses du jour"
            />
          }
        />
        <StatTile
          testID="stat-hydration"
          label="Hydratation"
          value={String(counterDisplay(daily.hydration))}
          unit={`/ ${daily.hydration.goal}`}
          icon={<Ionicons name="water-outline" size={px(16)} color={theme.colors.accent} />}
          action={
            <IconButton
              accessibilityLabel="Enregistrer un verre"
              variant="soft"
              size={26}
              onPress={() => {
                setHydrationError('');
                setHydrationOpen(true);
              }}
            >
              <Ionicons name="add" size={px(13)} color={theme.colors.accent} />
            </IconButton>
          }
          footer={
            <ProgressBar
              value={counterRatio(daily.hydration)}
              accessibilityLabel="Avancement de l'hydratation du jour"
            />
          }
        />
      </View>

      <Card style={styles.painCard} testID="pain-card">
        <Image source={pickCharacter(pain)} style={styles.character} />

        <View style={styles.painText}>
          <Text variant="h3">Votre douleur du jour</Text>
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <Text variant="bodySm" color={painColor(pain)}>
              {painLevel === undefined ? 'Pas encore notée' : `${pain} / 10`}
            </Text>
          </Animated.View>
        </View>

        <IconButton
          accessibilityLabel="Noter ma douleur"
          size={38}
          onPress={() => router.push('/(tabs)/RegisterHealthScreen')}
        >
          <Ionicons
            name={painLevel === undefined ? 'add' : 'checkmark'}
            size={px(18)}
            color={theme.colors.onAccent}
          />
        </IconButton>
      </Card>

      <HydrationSheet
        visible={hydrationOpen}
        value={counterDisplay(daily.hydration)}
        goal={daily.hydration.goal}
        saving={savingHydration}
        error={hydrationError}
        onClose={() => setHydrationOpen(false)}
        onSave={saveHydration}
      />
    </ScrollScreen>
  );
}
