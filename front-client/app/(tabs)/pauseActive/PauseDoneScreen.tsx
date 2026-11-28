import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Share, View } from 'react-native';

import { Button, Card, ExStep, ScrollScreen, Text } from '@/components/ui';
import api from '@/services/api';
import { makeStyles, px, useTheme } from '@/theme';
import {
  clearPauseSession,
  formatClock,
  getPauseSession,
  pauseSessionSeconds,
} from '@/utils/pauseSession';

const useStyles = makeStyles((theme) => ({
  hero: {
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    gap: px(3),
  },
  badge: {
    width: px(70),
    height: px(70),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.accent,
    marginBottom: px(14),
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: theme.spacing.xxs,
  },
  stat: {
    alignItems: 'center',
    gap: px(2),
  },
  steps: {
    gap: px(9),
    marginTop: px(10),
  },
  share: {
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  footer: {
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
  },
}));

export default function PauseDoneScreen() {
  const router = useRouter();
  const styles = useStyles();
  const theme = useTheme();

  // La séance est lue une fois : l'écran la vide au départ, pour qu'un
  // retour arrière ne présente pas une séance déjà close comme nouvelle.
  const exercises = useMemo(() => getPauseSession(), []);
  const [streakDays, setStreakDays] = useState<number>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get('/summary/details');
        if (!cancelled) setStreakDays(Number(data?.streakDays ?? 0));
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const seconds = pauseSessionSeconds(exercises);

  const goHome = useCallback(() => {
    clearPauseSession();
    router.replace('/(tabs)');
  }, [router]);

  /**
   * La maquette aligne des boutons Instagram et Messenger ; le partage passe
   * ici par la feuille du système, qui atteint les mêmes applications sans
   * intégration propre à chacune ni dépendance supplémentaire.
   */
  const share = useCallback(async () => {
    try {
      await Share.share({
        message: `Je viens de faire ma pause active : ${exercises.length} exercice${
          exercises.length > 1 ? 's' : ''
        } en ${formatClock(seconds)}. Mon dos me remercie.`,
      });
    } catch (err) {
      console.error(err);
    }
  }, [exercises.length, seconds]);

  return (
    <ScrollScreen>
      <View style={styles.hero}>
        <View style={styles.badge}>
          <Ionicons name="checkmark" size={px(30)} color={theme.colors.onAccent} />
        </View>
        <Text variant="h1">Bravo !</Text>
        <Text variant="sub" color="ink2">
          Votre dos vous remercie
        </Text>
      </View>

      {/*
        La maquette affiche ici des points de gamification ; l'application
        n'en attribue pas. Le nombre d'exercices les remplace — c'est la
        mesure que la séance produit réellement.
      */}
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text variant="h2" testID="done-duration">
            {formatClock(seconds)}
          </Text>
          <Text variant="meta" color="muted">
            Durée
          </Text>
        </View>
        <View style={styles.stat}>
          <Text variant="h2" color="accentDeep" testID="done-count">
            {String(exercises.length)}
          </Text>
          <Text variant="meta" color="muted">
            {exercises.length > 1 ? 'Exercices' : 'Exercice'}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text variant="h2" testID="done-streak">
            {streakDays === undefined ? '—' : `${streakDays} j`}
          </Text>
          <Text variant="meta" color="muted">
            Série
          </Text>
        </View>
      </View>

      {exercises.length > 0 ? (
        <Card variant="soft">
          <Text variant="h3">Exercices effectués</Text>
          <View style={styles.steps}>
            {exercises.map((exercise, index) => (
              <ExStep
                key={exercise.id}
                index={index + 1}
                title={exercise.title}
                duration={`${exercise.seconds} s`}
                done
                testID={`done-step-${index}`}
              />
            ))}
          </View>
        </Card>
      ) : null}

      <View style={styles.share}>
        <Text variant="meta" color="muted">
          Partager ma pause
        </Text>
        <Button
          title="Partager"
          variant="outlined"
          icon={
            <Ionicons name="share-outline" size={px(16)} color={theme.colors.accent} />
          }
          onPress={share}
          testID="done-share"
        />
      </View>

      <View style={styles.footer}>
        <Button
          title="Retour à l'accueil"
          variant="primary"
          size="lg"
          block
          onPress={goHome}
          testID="done-home"
        />
      </View>
    </ScrollScreen>
  );
}
