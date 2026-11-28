import { useFocusEffect } from '@react-navigation/native';
import { Redirect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Animated, Image, View } from 'react-native';

import { Button, Card, ScrollScreen, StatTile, Streak, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { makeStyles, px } from '@/theme';
import type { TextColor } from '@/components/ui';

const characters = {
  low: require('@/assets/images/char-8-10.png'),
  midLow: require('@/assets/images/char-6-7.png'),
  midHigh: require('@/assets/images/char-4-5.png'),
  high: require('@/assets/images/char-1-3.png'),
};

/** Choix du personnage selon la douleur déclarée. */
function pickCharacter(level: number) {
  if (level <= 3) return characters.low;
  if (level <= 5) return characters.midLow;
  if (level <= 7) return characters.midHigh;
  return characters.high;
}

/**
 * Couleur du score de douleur.
 *
 * L'écran calculait jusqu'ici un dégradé rouge-vert continu, hors de toute
 * palette. Les trois paliers du thème disent la même chose et restent lisibles
 * dans les deux schémas — un vert vif sur fond clair ne l'était pas.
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
    justifyContent: 'flex-end',
  },
  // `.pa-card-soft` : l'aplat de marque porte la donnée principale.
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  heroText: {
    flex: 1,
  },
  score: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: px(2),
  },
  scoreMax: {
    marginBottom: px(6),
  },
  character: {
    width: px(84),
    height: px(84),
    resizeMode: 'contain',
  },
  grid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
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
  const { authState, isLoading } = useAuth();

  const [painLevel, setPainLevel] = useState<number>();
  const [nbExercises, setNbExercises] = useState<number>();
  const [streakDays, setStreakDays] = useState<number>();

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
        animateScore();
      }
    }, [authState.isAuthenticated, isLoading, loadStats, animateScore]),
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

  return (
    <ScrollScreen>
      <View style={styles.header}>
        <Streak days={streakDays ?? 0} />
      </View>

      <Card variant="soft" style={styles.hero}>
        <View style={styles.heroText}>
          <Text variant="meta" color="accentDeep">
            Votre douleur aujourd&apos;hui
          </Text>
          <Animated.View style={[styles.score, { transform: [{ scale: scaleAnim }] }]}>
            <Text variant="num" color={painColor(pain)}>
              {pain}
            </Text>
            <Text variant="h3" color="ink2" style={styles.scoreMax}>
              {' '}
              / 10
            </Text>
          </Animated.View>
          <Text variant="sub">
            {pain <= 3 ? 'Belle journée pour bouger.' : 'Une pause active peut vous soulager.'}
          </Text>
        </View>

        <Image source={pickCharacter(pain)} style={styles.character} accessibilityRole="image" />
      </Card>

      <View style={styles.grid}>
        <StatTile
          testID="stat-exercises"
          label="Exercices"
          value={String(nbExercises ?? 0)}
        />
        <StatTile
          testID="stat-streak"
          label="Jours consécutifs"
          value={String(streakDays ?? 0)}
        />
      </View>

      <Button
        accessibilityLabel="Accéder aux exercices"
        title="Accéder aux exercices"
        size="lg"
        block
        onPress={() => router.push('/(tabs)/pauseActive')}
      />
    </ScrollScreen>
  );
}
