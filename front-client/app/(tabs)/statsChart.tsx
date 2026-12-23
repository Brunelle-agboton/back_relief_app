import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  Card,
  FormMessage,
  LineChart,
  ScrollScreen,
  Segmented,
  Text,
} from '@/components/ui';
import type { Progress, ProgressRange } from '@/constants/progress';
import {
  PROGRESS_RANGES,
  formatAverage,
  hasValues,
  parseProgress,
} from '@/constants/progress';
import api from '@/services/api';
import { makeStyles, px, useTheme } from '@/theme';

type Tab = 'progress' | 'goals' | 'rewards';

const TABS = [
  { value: 'progress', label: 'Progression' },
  { value: 'goals', label: 'Objectifs' },
  { value: 'rewards', label: 'Récompenses' },
] as const;

const useStyles = makeStyles((theme) => ({
  title: {
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  tile: {
    flex: 1,
    gap: px(3),
  },
  value: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(7),
  },
  // Pastille de tendance : `.pa-chip` sur l'aplat doux de la marque.
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: px(3),
    borderRadius: theme.radius.pill,
    paddingVertical: px(3),
    paddingHorizontal: px(9),
    backgroundColor: theme.colors.accentSoft,
  },
  range: {
    marginBottom: theme.spacing.sm,
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
  day: {
    alignItems: 'center',
    gap: px(5),
  },
  dot: {
    width: px(26),
    height: px(26),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: {
    backgroundColor: theme.colors.accent,
  },
  dotOff: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.line,
  },
  todo: {
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xl,
  },
}));

export default function ProgressionScreen() {
  const styles = useStyles();
  const theme = useTheme();

  const [tab, setTab] = useState<Tab>('progress');
  const [range, setRange] = useState<ProgressRange>('week');
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async (nextRange: ProgressRange) => {
    try {
      const { data } = await api.get('/health/progress', { params: { range: nextRange } });
      setProgress(parseProgress(data));
      setError('');
    } catch (err) {
      console.error(err);
      setError('Impossible de charger votre progression.');
    }
  }, []);

  // Rechargé à chaque retour sur l'onglet : une pause ou un verre enregistré
  // entre-temps doit apparaître sans relancer l'application.
  useFocusEffect(
    useCallback(() => {
      load(range);
    }, [load, range]),
  );

  const trend = progress?.pain.trend ?? null;
  const hydrationAverage = progress
    ? formatAverage(progress.hydration.average, progress.hydration.goal)
    : null;

  return (
    <ScrollScreen>
      <Text variant="h1" style={styles.title}>
        Progression
      </Text>

      <Segmented<Tab>
        options={TABS}
        value={tab}
        onChange={setTab}
        accessibilityLabel="Rubrique de la progression"
      />

      {tab !== 'progress' ? (
        /*
          Objectifs et Récompenses reposent sur des points et des badges que
          l'application n'attribue pas encore : les onglets sont présents mais
          marqués « à faire », plutôt que remplis de valeurs inventées.
        */
        <Card testID={`todo-${tab}`}>
          <View style={styles.todo}>
            <Ionicons
              name={tab === 'goals' ? 'flag-outline' : 'trophy-outline'}
              size={px(28)}
              color={theme.colors.muted}
            />
            <Text variant="h3">À faire</Text>
            <Text variant="sub" color="muted" style={styles.title}>
              {tab === 'goals' ? 'Les objectifs' : 'Les récompenses'} arriveront dans une
              prochaine version.
            </Text>
          </View>
        </Card>
      ) : (
        <>
          <FormMessage message={error} tone="error" />

          <View style={styles.grid}>
            <Card variant="soft" style={styles.tile} testID="active-days">
              <View style={styles.value}>
                <Text variant="h1" color="accentDeep">
                  {String(progress?.week.activeDays ?? 0)}
                </Text>
                <Text variant="h3" color="accentDeep">
                  /7
                </Text>
              </View>
              <Text variant="meta" color="ink2">
                Jours actifs
              </Text>
            </Card>
            <Card style={styles.tile} testID="month-pauses">
              <Text variant="h1">{String(progress?.pausesThisMonth ?? 0)}</Text>
              <Text variant="meta" color="muted">
                Pauses ce mois
              </Text>
            </Card>
          </View>

          <Card>
            <Text variant="h3">Assiduité cette semaine</Text>
            <View style={styles.days}>
              {(progress?.week.days ?? []).map((day, index) => (
                <View
                  key={index}
                  style={styles.day}
                  accessible
                  accessibilityLabel={`${day.label} : ${
                    day.active ? 'pause faite' : day.future ? 'à venir' : 'aucune pause'
                  }`}
                  testID={`day-${index}`}
                >
                  <Text variant="meta" color="muted">
                    {day.label}
                  </Text>
                  <View style={[styles.dot, day.active ? styles.dotOn : styles.dotOff]}>
                    {day.active ? (
                      <Ionicons name="checkmark" size={px(13)} color={theme.colors.onAccent} />
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <View style={styles.cardHeader}>
              <Text variant="h3">Évolution douleur</Text>
              {trend !== null && trend !== 0 ? (
                <View style={styles.badge} testID="pain-trend">
                  <Ionicons
                    name={trend < 0 ? 'chevron-down' : 'chevron-up'}
                    size={px(11)}
                    color={theme.colors.accentDeep}
                  />
                  <Text variant="label" color="accentDeep">
                    {`${Math.abs(trend)} %`}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.range}>
              <Segmented<ProgressRange>
                options={PROGRESS_RANGES}
                value={range}
                onChange={setRange}
                accessibilityLabel="Période de la courbe de douleur"
              />
            </View>

            {progress && hasValues(progress.pain.points) ? (
              <LineChart
                points={progress.pain.points}
                max={10}
                accessibilityLabel="Évolution de la douleur"
                testID="pain-chart"
              />
            ) : (
              <Text variant="sub" color="muted">
                Aucune douleur notée sur cette période.
              </Text>
            )}
          </Card>

          <Card>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitle}>
                <Ionicons name="water-outline" size={px(15)} color={theme.colors.accent} />
                <Text variant="h3">Évolution hydratation</Text>
              </View>
              {hydrationAverage ? (
                <View style={styles.badge} testID="hydration-average">
                  <Text variant="label" color="accentDeep">
                    {hydrationAverage}
                  </Text>
                </View>
              ) : null}
            </View>

            {progress && hasValues(progress.hydration.points) ? (
              <LineChart
                points={progress.hydration.points}
                // L'objectif peut être dépassé : l'échelle suit le plus grand total.
                max={Math.max(
                  progress.hydration.goal,
                  ...progress.hydration.points.map((point) => point.value ?? 0),
                )}
                goal={progress.hydration.goal}
                goalLabel={`objectif ${progress.hydration.goal}`}
                accessibilityLabel="Verres bus par jour"
                testID="hydration-chart"
              />
            ) : (
              <Text variant="sub" color="muted">
                Aucun verre enregistré cette semaine.
              </Text>
            )}
          </Card>
        </>
      )}
    </ScrollScreen>
  );
}
