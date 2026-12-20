import React, { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Polygon, Polyline, Stop } from 'react-native-svg';

import { makeStyles, px, useTheme } from '@/theme';

import { Text } from './Text';

// Mesures de la maquette (`PainChart`, `HydroChart`), mises à l'échelle.
const HEIGHT = 92;
const PAD = 6;
const TOP = 8;
const BOTTOM = 12;
const LABEL_WIDTH = 32;

const useStyles = makeStyles((theme) => ({
  root: {
    width: '100%',
  },
  labels: {
    position: 'relative',
    height: px(14),
    marginTop: theme.spacing.xxs,
  },
  label: {
    position: 'absolute',
    width: px(LABEL_WIDTH),
    textAlign: 'center',
  },
  goalLabel: {
    position: 'absolute',
    right: px(PAD),
  },
}));

export interface LineChartPoint {
  label: string;
  /** `null` : pas de valeur pour cette période — la courbe s'interrompt. */
  value: number | null;
}

export interface LineChartProps {
  points: LineChartPoint[];
  /** Valeur du haut de l'échelle — 10 pour la douleur, l'objectif pour l'hydratation. */
  max: number;
  /** Trace une ligne d'objectif pointillée à cette valeur. */
  goal?: number;
  goalLabel?: string;
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Courbe d'évolution de l'écran Progression : aire dégradée, trait de marque,
 * point final accentué.
 *
 * Une période sans valeur interrompt le trait au lieu de le faire plonger à
 * zéro : relier deux relevés par-dessus une semaine vide laisserait croire à
 * une évolution qu'on n'a pas mesurée.
 */
export function LineChart({
  points,
  max,
  goal,
  goalLabel,
  accessibilityLabel,
  testID,
}: LineChartProps) {
  const styles = useStyles();
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const height = px(HEIGHT);
  const pad = px(PAD);
  const top = px(TOP);
  const bottom = px(BOTTOM);
  const safeMax = max > 0 ? max : 1;

  const x = (index: number) =>
    points.length <= 1 ? width / 2 : pad + (index * (width - pad * 2)) / (points.length - 1);
  const y = (value: number) =>
    top + (1 - Math.min(Math.max(value, 0), safeMax) / safeMax) * (height - top - bottom);

  // Tronçons de valeurs consécutives : chacun est tracé séparément.
  const runs: { index: number; value: number }[][] = [];
  points.forEach((point, index) => {
    if (point.value === null) {
      if (runs.length && runs[runs.length - 1].length) runs.push([]);
      return;
    }
    if (!runs.length) runs.push([]);
    runs[runs.length - 1].push({ index, value: point.value });
  });
  const segments = runs.filter((run) => run.length > 0);

  const lastKnown = points.reduce<number>(
    (found, point, index) => (point.value !== null ? index : found),
    -1,
  );

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View
      style={styles.root}
      onLayout={onLayout}
      testID={testID}
      accessible
      accessibilityLabel={`${accessibilityLabel} : ${points
        .map((point) => `${point.label} ${point.value ?? 'aucune valeur'}`)
        .join(', ')}`}
    >
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.colors.accent} stopOpacity={0.28} />
              <Stop offset="1" stopColor={theme.colors.accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>

          {[0.25, 0.5, 0.75].map((ratio) => (
            <Line
              key={ratio}
              x1={pad}
              x2={width - pad}
              y1={top + ratio * (height - top - bottom)}
              y2={top + ratio * (height - top - bottom)}
              stroke={theme.colors.line}
              strokeWidth={1}
            />
          ))}

          {goal !== undefined ? (
            <Line
              x1={pad}
              x2={width - pad}
              y1={y(goal)}
              y2={y(goal)}
              stroke={theme.colors.accent}
              strokeOpacity={0.4}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          ) : null}

          {segments.map((run, runIndex) => {
            const line = run.map((point) => `${x(point.index)},${y(point.value)}`).join(' ');
            const first = x(run[0].index);
            const last = x(run[run.length - 1].index);
            const base = height - bottom;
            return (
              <React.Fragment key={runIndex}>
                {run.length > 1 ? (
                  <>
                    <Polygon
                      points={`${first},${base} ${line} ${last},${base}`}
                      fill="url(#chartArea)"
                    />
                    <Polyline
                      points={line}
                      fill="none"
                      stroke={theme.colors.accent}
                      strokeWidth={px(2.4)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                ) : null}
              </React.Fragment>
            );
          })}

          {points.map((point, index) =>
            point.value === null ? null : (
              <Circle
                key={index}
                cx={x(index)}
                cy={y(point.value)}
                r={index === lastKnown ? px(4) : px(2.6)}
                fill={theme.colors.surface}
                stroke={theme.colors.accent}
                strokeWidth={px(2)}
              />
            ),
          )}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}

      {goal !== undefined && goalLabel && width > 0 ? (
        <Text
          variant="caption"
          color="muted"
          style={[styles.goalLabel, { top: Math.max(0, y(goal) - px(14)) }]}
        >
          {goalLabel}
        </Text>
      ) : null}

      <View style={styles.labels}>
        {width > 0
          ? points.map((point, index) => (
              <Text
                key={index}
                variant="caption"
                color="muted"
                style={[styles.label, { left: x(index) - px(LABEL_WIDTH) / 2 }]}
                numberOfLines={1}
              >
                {point.label}
              </Text>
            ))
          : null}
      </View>
    </View>
  );
}
