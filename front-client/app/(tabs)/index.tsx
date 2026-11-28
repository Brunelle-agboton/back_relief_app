import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { Redirect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Animated, Image, View } from 'react-native';

import {
  Card,
  Dots,
  IconButton,
  ScrollScreen,
  StatTile,
  Streak,
  Text,
} from '@/components/ui';
import type { TextColor } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import NotificationService from '@/services/NotificationService';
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
  const [nbExercises, setNbExercises] = useState<number>();
  const [streakDays, setStreakDays] = useState<number>();
  const [reminders, setReminders] = useState<ReminderSettings | null>(null);

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get('/summary/details');
      setPainLevel(data.painLevel);
      setNbExercises(data.nbExercises);
      setStreakDays(data.streakDays);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadReminders = useCallback(async () => {
    setReminders(await NotificationService.loadSettings());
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
        loadReminders();
        animateScore();
      }
    }, [authState.isAuthenticated, isLoading, loadStats, loadReminders, animateScore]),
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
          <Dots count={5} active={Math.min(nbExercises ?? 0, 5)} />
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

      <View style={styles.grid}>
        <StatTile
          testID="stat-exercises"
          label="Exercices"
          value={String(nbExercises ?? 0)}
          icon={
            <Ionicons name="checkmark" size={px(16)} color={theme.colors.accent} />
          }
        />
        <StatTile
          testID="stat-streak"
          label="Jours consécutifs"
          value={String(streakDays ?? 0)}
          icon={<Ionicons name="time-outline" size={px(16)} color={theme.colors.accent} />}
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
    </ScrollScreen>
  );
}
