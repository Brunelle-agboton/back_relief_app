import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { useWindowInsets } from '@/components/AppFrame';
import { makeStyles, px, useTheme } from '@/theme';

import { Button, MIN_HIT_TARGET } from './Button';
import { FormMessage } from './FormMessage';
import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  // `.pa-overlay` : la feuille est plaquée en bas de l'écran.
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  // `.pa-scrim` — voile cliquable qui ferme la feuille.
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.overlay,
  },
  /**
   * `.pa-sheet` : rayon 24 px en haut, rembourrage 8 / 18 / 22 px.
   *
   * L'ombre du design monte (`0 -8px 40px`) là où `shadows.pop` descend ;
   * posée sur le voile, la différence est imperceptible et l'on évite une
   * ombre codée en dur hors du thème.
   */
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    paddingTop: px(8),
    paddingHorizontal: px(18),
    paddingBottom: px(22),
    maxWidth: theme.layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    // La feuille ne couvre jamais tout l'écran : le voile reste atteignable.
    maxHeight: '90%',
    ...theme.shadows.pop,
  },
  // `.pa-grabber` : 38 × 4, centré.
  grabber: {
    width: px(38),
    height: px(4),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.line,
    alignSelf: 'center',
    marginTop: px(6),
    marginBottom: px(12),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
    marginBottom: px(4),
  },
  title: {
    flex: 1,
  },
  // Croix de fermeture : 26 pt dans le design, `hitSlop` jusqu'à 44 pt.
  close: {
    width: px(26),
    height: px(26),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bg,
  },
  closePressed: {
    opacity: 0.7,
  },
  meta: {
    marginBottom: px(14),
  },
  /**
   * Le corps défile si la feuille atteint sa hauteur maximale : `flexShrink`
   * laisse la place au titre et au bouton de validation, qui restent visibles.
   */
  body: {
    flexGrow: 0,
    flexShrink: 1,
  },
}));

export interface BottomSheetProps {
  /** Pilote l'affichage : la feuille n'est montée que lorsqu'elle est visible. */
  visible: boolean;
  title: string;
  /** Ligne de contexte sous le titre — « Aujourd'hui · objectif 5 verres ». */
  meta?: string;
  onClose: () => void;
  /** Sans ce gestionnaire, la feuille n'affiche pas de bouton de validation. */
  onSave?: () => void;
  saveLabel?: string;
  saving?: boolean;
  /**
   * Échec de l'enregistrement. Affiché dans la feuille : un message posé sur
   * l'écran resterait caché derrière elle.
   */
  error?: string;
  children?: React.ReactNode;
  testID?: string;
}

/**
 * Feuille de saisie glissée depuis le bas — `.pa-sheet` du design system.
 *
 * Le contenu défile si la feuille dépasse la hauteur disponible (petit écran,
 * grande police système), ce qui évite qu'un bouton de validation sorte de
 * l'écran. La gouttière du bas respecte l'encoche de l'appareil.
 */
export function BottomSheet({
  visible,
  title,
  meta,
  onClose,
  onSave,
  saveLabel = 'Enregistrer',
  saving = false,
  error,
  children,
  testID,
}: BottomSheetProps) {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useWindowInsets();

  const closeHitSlop = Math.max(0, (MIN_HIT_TARGET - px(26)) / 2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay} testID={testID}>
        <Pressable
          style={styles.scrim}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Fermer"
        />

        <View style={[styles.sheet, { paddingBottom: px(22) + insets.bottom }]}>
          <View style={styles.grabber} />

          <View style={styles.titleRow}>
            <Text variant="h2" style={styles.title}>
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              hitSlop={closeHitSlop}
              style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
            >
              <Ionicons name="close" size={px(13)} color={theme.colors.muted} />
            </Pressable>
          </View>

          {meta ? (
            <Text variant="meta" color="muted" style={styles.meta}>
              {meta}
            </Text>
          ) : null}

          <ScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>

          <FormMessage message={error} testID="sheet-error" />

          {onSave ? (
            <Button
              title={saveLabel}
              variant="primary"
              size="lg"
              block
              loading={saving}
              onPress={onSave}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
