import React from 'react';
import { View } from 'react-native';

import { makeStyles, px } from '@/theme';

import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  // Vignette de l'accueil : `.pa-card` resserrée à 12 px de rembourrage.
  root: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: px(12),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  value: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: px(6),
  },
  unit: {
    marginBottom: px(2),
  },
  bar: {
    marginTop: px(8),
  },
}));

export interface StatTileProps {
  /** Intitulé de la mesure. */
  label: string;
  value: string;
  /** Unité ou total, en plus petit à côté de la valeur — « / 5 », « m ». */
  unit?: string;
  /** Icône ou pastille affichée en tête. */
  icon?: React.ReactNode;
  /** Action alignée à droite de l'intitulé — le bouton « + » de l'accueil. */
  action?: React.ReactNode;
  /** Jauge sous la valeur. */
  footer?: React.ReactNode;
  testID?: string;
}

/** Vignette de statistique de l'écran d'accueil. */
export function StatTile({ label, value, unit, icon, action, footer, testID }: StatTileProps) {
  const styles = useStyles();

  return (
    <View
      style={styles.root}
      testID={testID}
      accessible={!action}
      accessibilityLabel={action ? undefined : `${label} : ${value}${unit ? ` ${unit}` : ''}`}
    >
      <View style={styles.header}>
        {icon}
        <Text variant="bodySm" color="ink2" style={{ flex: 1 }} numberOfLines={1}>
          {label}
        </Text>
        {action}
      </View>

      <View style={styles.value}>
        <Text variant="h2">{value}</Text>
        {unit ? (
          <Text variant="caption" color="muted" style={styles.unit}>
            {' '}
            {unit}
          </Text>
        ) : null}
      </View>

      {footer ? <View style={styles.bar}>{footer}</View> : null}
    </View>
  );
}
