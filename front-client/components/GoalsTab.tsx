import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Card, FormMessage, GoalBadge, ProgressBar, Text } from '@/components/ui';
import type { Goals } from '@/constants/goals';
import { parseGoals, weekGoalMessage } from '@/constants/goals';
import api from '@/services/api';
import { makeStyles, px } from '@/theme';

const useStyles = makeStyles((theme) => ({
  points: {
    alignItems: 'center',
    gap: px(2),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
    marginBottom: px(9),
  },
  // `.pa-streak` : pastille chaude des points.
  reward: {
    borderRadius: theme.radius.pill,
    paddingVertical: px(3),
    paddingHorizontal: px(9),
    backgroundColor: theme.colors.streakBg,
  },
  goalMessage: {
    marginTop: px(7),
  },
  badges: {
    gap: px(10),
  },
}));

/**
 * Onglet Objectifs de l'écran Progression : points accumulés, objectif de la
 * semaine et badges. Tout est calculé par le serveur à partir de
 * l'historique des pauses (`GET /health/goals`).
 */
export function GoalsTab() {
  const styles = useStyles();
  const [goals, setGoals] = useState<Goals | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get('/health/goals');
        if (!cancelled) {
          setGoals(parseGoals(data));
          setError('');
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setError('Impossible de charger vos objectifs.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!goals) {
    return error ? (
      <FormMessage message={error} tone="error" />
    ) : (
      <Text variant="sub" color="muted">
        Chargement…
      </Text>
    );
  }

  const { week } = goals;

  return (
    <>
      <Card variant="soft" style={styles.points} testID="goals-points">
        <Text variant="num" color="accentDeep">
          {String(goals.points)}
        </Text>
        <Text variant="meta" color="ink2">
          points accumulés
        </Text>
      </Card>

      <View>
        <View style={styles.sectionHeader}>
          <Text variant="h2" accessibilityRole="header">
            Objectif de la semaine
          </Text>
          {week.number ? (
            <Text variant="meta" color="muted">
              {`Sem. ${week.number}`}
            </Text>
          ) : null}
        </View>
        <Card testID="goals-week">
          <View style={styles.goalHeader}>
            <Text variant="h3">{`Compléter ${week.target} pauses actives`}</Text>
            <View style={styles.reward}>
              <Text variant="label" color="streak">
                {`+${week.points} pts`}
              </Text>
            </View>
          </View>
          <ProgressBar
            value={week.target > 0 ? week.done / week.target : 0}
            accessibilityLabel="Avancement de l'objectif de la semaine"
          />
          <Text variant="sub" color="ink2" style={styles.goalMessage}>
            {weekGoalMessage(week.done, week.target)}
          </Text>
        </Card>
      </View>

      <Text variant="h2" accessibilityRole="header">
        Prochains badges
      </Text>
      <View style={styles.badges}>
        {goals.badges.map((badge) => (
          <GoalBadge key={badge.id} {...badge} testID={`badge-${badge.id}`} />
        ))}
      </View>
    </>
  );
}
