import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View } from 'react-native';

import { BottomSheet, Segmented, Text, TextField } from '@/components/ui';
import { PAIN_MOMENT_OPTIONS } from '@/constants/painMoments';
import type { PainMoment } from '@/constants/painMoments';
import { makeStyles, px, useTheme } from '@/theme';
import { painTone } from '@/utils/painScale';

const MIN_LEVEL = 1;
const MAX_LEVEL = 10;

const useStyles = makeStyles((theme) => ({
  moment: {
    gap: theme.spacing.xxs,
    marginBottom: theme.spacing.sm,
  },
  preview: {
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  levelHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  levelValue: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: px(4),
  },
  /**
   * Piste du curseur : le dégradé vert-orange-rouge du design, tiré des
   * couleurs du thème plutôt que de valeurs en dur.
   */
  track: {
    height: px(14),
    borderRadius: theme.radius.pill,
    marginTop: theme.spacing.xs,
  },
  slider: {
    marginTop: -px(28),
    marginHorizontal: -px(8),
    height: px(40),
  },
  bounds: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  description: {
    marginTop: theme.spacing.md,
  },
}));

export interface PainSheetProps {
  visible: boolean;
  /** Zone touchée, telle que la silhouette la nomme. */
  zone: string;
  /** Aperçu du muscle concerné, fourni par `MuscleSVGs`. */
  SvgPreview?: React.FC<{ width?: number; height?: number; preserveAspectRatio?: string }>;
  level: number;
  description: string;
  /** Moment de la douleur ; `null` tant qu'il n'a pas été choisi. */
  moment: PainMoment | null;
  onChangeLevel: (level: number) => void;
  onChangeDescription: (description: string) => void;
  onChangeMoment: (moment: PainMoment) => void;
  onClose: () => void;
  onSave: () => void;
  saving?: boolean;
  /** Échec du dernier enregistrement. */
  error?: string;
}

/**
 * Saisie d'une douleur par zone.
 *
 * La silhouette et le champ de description sont conservés tels quels — c'est
 * la demande métier : la maquette propose une silhouette à points libres, mais
 * elle perdrait le nommage précis des muscles sur lequel l'historique repose,
 * et n'offre aucun champ de description.
 */
export function PainSheet({
  visible,
  zone,
  SvgPreview,
  level,
  description,
  moment,
  onChangeLevel,
  onChangeDescription,
  onChangeMoment,
  onClose,
  onSave,
  saving = false,
  error,
}: PainSheetProps) {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <BottomSheet
      visible={visible}
      title={zone}
      meta="Où avez-vous mal précisément ?"
      onClose={onClose}
      onSave={onSave}
      saving={saving}
      error={error}
      testID="pain-sheet"
    >
      <View style={styles.moment}>
        <Text variant="meta" color="muted">
          Quand ?
        </Text>
        <Segmented<PainMoment>
          options={PAIN_MOMENT_OPTIONS}
          value={moment}
          onChange={onChangeMoment}
          accessibilityLabel="Moment de la douleur"
        />
      </View>

      {SvgPreview ? (
        <View style={styles.preview}>
          <SvgPreview width={px(200)} height={px(150)} preserveAspectRatio="xMidYMid meet" />
        </View>
      ) : null}

      <View style={styles.levelHeader}>
        <Text variant="bodySm" color="ink2">
          Intensité de la douleur
        </Text>
        <View style={styles.levelValue}>
          <Text variant="h2" color={painTone(level)} testID="pain-level">
            {String(level)}
          </Text>
          <Text variant="caption" color="muted">
            / {MAX_LEVEL}
          </Text>
        </View>
      </View>

      <LinearGradient
        colors={[theme.colors.good, theme.colors.warn, theme.colors.danger]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.track}
      />
      <Slider
        value={level}
        onValueChange={onChangeLevel}
        minimumValue={MIN_LEVEL}
        maximumValue={MAX_LEVEL}
        step={1}
        minimumTrackTintColor="transparent"
        maximumTrackTintColor="transparent"
        thumbTintColor={theme.colors.surface}
        style={styles.slider}
        accessibilityLabel="Intensité de la douleur"
      />

      <View style={styles.bounds}>
        <Text variant="caption" color="muted">
          {MIN_LEVEL}
        </Text>
        <Text variant="caption" color="muted">
          {MAX_LEVEL}
        </Text>
      </View>

      <View style={styles.description}>
        <TextField
          label="Description"
          value={description}
          onChangeText={onChangeDescription}
          placeholder="Décrivez la douleur (type, moment, déclencheur)"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          testID="pain-description"
        />
      </View>
    </BottomSheet>
  );
}
