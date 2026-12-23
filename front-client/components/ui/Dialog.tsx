import React from 'react';
import { Modal, Pressable, View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';
import type { TintName } from '@/theme';

import { Text } from './Text';

const useStyles = makeStyles((theme) => ({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  // `.pa-scrim`
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.overlay,
  },
  // `.pa-modal` : carte centrée, rayon 24.
  card: {
    width: '100%',
    maxWidth: px(320),
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: px(20),
    ...theme.shadows.pop,
  },
  // Pastille d'icône : 46 × 46, rayon 14.
  icon: {
    width: px(46),
    height: px(46),
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: px(13),
  },
  message: {
    marginTop: px(7),
  },
  body: {
    marginTop: px(14),
  },
  actions: {
    gap: theme.spacing.xs,
    marginTop: px(18),
  },
}));

export interface DialogProps {
  visible: boolean;
  title: string;
  message?: React.ReactNode;
  /** Pictogramme posé sur une pastille teintée, en tête de fenêtre. */
  icon?: React.ReactNode;
  iconTint?: TintName | 'accentSoft';
  /** Contenu entre le message et les actions — une case à cocher, par exemple. */
  children?: React.ReactNode;
  /** Les boutons, de l'action principale à la secondaire. */
  actions: React.ReactNode;
  /**
   * Retour Android et toucher du voile. Sans ce gestionnaire, la fenêtre ne
   * se ferme que par ses boutons : c'est voulu pour un avertissement qu'il
   * faut lire.
   */
  onDismiss?: () => void;
  testID?: string;
}

/** Fenêtre de confirmation ou d'information, centrée — `.pa-modal`. */
export function Dialog({
  visible,
  title,
  message,
  icon,
  iconTint = 'accentSoft',
  children,
  actions,
  onDismiss,
  testID,
}: DialogProps) {
  const styles = useStyles();
  const theme = useTheme();
  const iconBackground =
    iconTint === 'accentSoft' ? theme.colors.accentSoft : theme.colors.tints[iconTint];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss ?? (() => undefined)}
    >
      <View style={styles.overlay} testID={testID}>
        <Pressable
          style={styles.scrim}
          onPress={onDismiss}
          disabled={!onDismiss}
          accessibilityRole={onDismiss ? 'button' : undefined}
          accessibilityLabel={onDismiss ? 'Fermer' : undefined}
          importantForAccessibility={onDismiss ? 'auto' : 'no-hide-descendants'}
        />

        <View style={styles.card} accessibilityViewIsModal>
          {icon ? (
            <View style={[styles.icon, { backgroundColor: iconBackground }]}>{icon}</View>
          ) : null}

          <Text variant="h2" accessibilityRole="header">
            {title}
          </Text>

          {message ? (
            <Text variant="sub" color="ink2" style={styles.message}>
              {message}
            </Text>
          ) : null}

          {children ? <View style={styles.body}>{children}</View> : null}

          <View style={styles.actions}>{actions}</View>
        </View>
      </View>
    </Modal>
  );
}
