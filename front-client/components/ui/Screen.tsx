import React from 'react';
import { ScrollView, View, type ScrollViewProps, type ViewProps } from 'react-native';

import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  // `.pa-screen` : fond `--bg`, marge horizontale de 16 px et gouttière
  // verticale de 13 px dans le design, mises à l'échelle de l'appareil.
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  /**
   * Colonne de contenu : plafonnée et centrée. Sur téléphone la largeur
   * disponible est toujours inférieure au plafond, donc le rendu est
   * inchangé ; sur grand écran le contenu se centre au lieu de s'étirer,
   * et c'est le fond du thème qui occupe les côtés.
   */
  column: {
    flex: 1,
    width: '100%',
    maxWidth: theme.layout.maxContentWidth,
    alignSelf: 'center',
  },
  padded: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xs,
    gap: theme.spacing.md,
  },
  /** Écrans d'authentification : contenu centré verticalement. */
  centered: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  /**
   * Même plafond pour la variante défilante, appliqué au conteneur de
   * contenu : dans un `ScrollView` vertical, `alignSelf` joue sur l'axe
   * horizontal, donc la colonne se centre sans casser le défilement.
   */
  scrollColumn: {
    width: '100%',
    maxWidth: theme.layout.maxContentWidth,
    alignSelf: 'center',
  },
}));

export interface ScreenProps extends ViewProps {
  /** Retire la marge et la gouttière — pour un écran qui gère sa propre mise en page. */
  flush?: boolean;
  /** Centre le contenu verticalement, comme les écrans d'authentification. */
  centered?: boolean;
}

/** Conteneur d'écran : applique le fond et le rythme définis par `.pa-screen`. */
export function Screen({
  flush = false,
  centered = false,
  style,
  children,
  ...rest
}: ScreenProps) {
  const styles = useStyles();

  return (
    <View style={styles.root} {...rest}>
      <View
        style={[styles.column, !flush && styles.padded, centered && styles.centered, style]}
      >
        {children}
      </View>
    </View>
  );
}

export interface ScrollScreenProps extends ScrollViewProps {
  centered?: boolean;
}

/** Variante défilante, pour les écrans dont le contenu dépasse la hauteur. */
export function ScrollScreen({ centered = false, contentContainerStyle, ...rest }: ScrollScreenProps) {
  const styles = useStyles();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.scrollContent,
        styles.scrollColumn,
        centered && styles.centered,
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      {...rest}
    />
  );
}
