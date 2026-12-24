import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet, Chip, Stepper, Text } from '@/components/ui';
import { MAX_DAILY_GLASSES } from '@/constants/dailyCounters';
import { makeStyles, px, useTheme } from '@/theme';

/** Un verre vaut 25 cl — même convention que l'API (`GLASS_SIZE`). */
const GLASS_CL = 25;
/** La puce « + 500 ml » ajoute deux verres. */
const HALF_LITRE_GLASSES = 2;

const useStyles = makeStyles((theme) => ({
  glasses: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: px(9),
    marginTop: theme.spacing.md,
  },
  /**
   * Verre de la maquette : 34 × 44, coins hauts à 5 px et bas à 10 px, et un
   * liseré de 1,5 px (rendu par une bordure, `boxShadow: inset` n'existant
   * pas en React Native).
   */
  glass: {
    width: px(34),
    height: px(44),
    borderTopLeftRadius: px(5),
    borderTopRightRadius: px(5),
    borderBottomLeftRadius: px(10),
    borderBottomRightRadius: px(10),
    borderWidth: px(1.5),
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassFilled: {
    backgroundColor: theme.colors.accentSoft,
    borderColor: theme.colors.accent,
  },
  glassEmpty: {
    backgroundColor: theme.colors.bg,
    borderColor: theme.colors.line,
  },
  glassPressed: {
    opacity: 0.8,
  },
  chips: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: px(7),
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  goalReached: {
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
}));

export interface HydrationSheetProps {
  visible: boolean;
  /** Total déjà enregistré pour aujourd'hui. */
  value: number;
  /** Objectif journalier renvoyé par l'API. */
  goal: number;
  onClose: () => void;
  /** Reçoit le total à enregistrer, pas un incrément. */
  onSave: (glasses: number) => void;
  saving?: boolean;
  /** Échec du dernier enregistrement. */
  error?: string;
}

/**
 * Saisie d'hydratation : la maquette règle un **total journalier**, pas un
 * ajout. Le brouillon reste interne jusqu'à « Enregistrer », ce qui permet de
 * corriger une fausse manœuvre avant d'écrire.
 */
export function HydrationSheet({
  visible,
  value,
  goal,
  onClose,
  onSave,
  saving = false,
  error,
}: HydrationSheetProps) {
  const styles = useStyles();
  const theme = useTheme();
  const [draft, setDraft] = useState(Math.min(value, MAX_DAILY_GLASSES));

  // Réaligne le brouillon sur le total serveur chaque fois qu'on rouvre la
  // feuille : sans cela, une saisie abandonnée réapparaîtrait à l'ouverture
  // suivante.
  useEffect(() => {
    if (visible) setDraft(Math.min(value, MAX_DAILY_GLASSES));
  }, [visible, value]);

  const bump = (count: number) =>
    setDraft((current) => Math.min(MAX_DAILY_GLASSES, current + count));
  const maxReached = draft >= MAX_DAILY_GLASSES;
  const litres = ((goal * GLASS_CL) / 100).toLocaleString('fr-FR');

  return (
    <BottomSheet
      visible={visible}
      title="Hydratation"
      meta={`Aujourd'hui · objectif ${goal} verres (${litres} L)`}
      onClose={onClose}
      onSave={() => onSave(draft)}
      saving={saving}
      error={error}
      testID="hydration-sheet"
    >
      <Stepper
        value={draft}
        onChange={setDraft}
        max={MAX_DAILY_GLASSES}
        goal={goal}
        unit="verres"
        accessibilityLabel="Verres bus aujourd'hui"
        testID="hydration-stepper"
      />

      <View style={styles.glasses}>
        {Array.from({ length: goal }, (_, index) => {
          const filled = index < draft;
          return (
            <Pressable
              key={index}
              onPress={() => setDraft(index + 1)}
              accessibilityRole="button"
              accessibilityLabel={`Régler à ${index + 1} verre${index > 0 ? 's' : ''}`}
              accessibilityState={{ selected: filled }}
              style={({ pressed }) => [
                styles.glass,
                filled ? styles.glassFilled : styles.glassEmpty,
                pressed && styles.glassPressed,
              ]}
            >
              <Ionicons
                name={filled ? 'water' : 'water-outline'}
                size={px(16)}
                color={filled ? theme.colors.accent : theme.colors.muted}
              />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.chips}>
        {/*
          Les deux raccourcis ajoutent, aucun ne se sélectionne : une même
          apparence évite que « + 1 verre » passe pour le choix actif.
        */}
        <Chip
          label="+ 1 verre"
          variant="cat"
          disabled={maxReached}
          onPress={() => bump(1)}
          testID="chip-one-glass"
        />
        <Chip
          label="+ 500 ml"
          variant="cat"
          disabled={maxReached}
          onPress={() => bump(HALF_LITRE_GLASSES)}
          testID="chip-half-litre"
        />
      </View>

      {draft >= goal ? (
        <Text variant="bodySm" color="goodDeep" style={styles.goalReached}>
          {maxReached
            ? `Maximum de ${MAX_DAILY_GLASSES} verres atteint`
            : 'Objectif du jour atteint'}
        </Text>
      ) : null}
    </BottomSheet>
  );
}
