import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Image, View, type ImageSourcePropType, type ViewProps } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';
import type { TintName } from '@/theme';

const useStyles = makeStyles((theme) => ({
  /**
   * Cadre média d'un exercice : aplat teinté arrondi, comme la maquette le
   * dessine. L'aplat reste visible derrière une image détourée et sert de
   * substitut lorsqu'il n'y a rien à montrer.
   */
  root: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  // Le chevron de lecture du design, posé en filigrane sur l'aplat.
  glyph: {
    opacity: 0.5,
  },
  // Pastille de lecture du minuteur : blanche, posée au centre du média.
  playBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    ...theme.shadows.raised,
  },
  topLeft: {
    position: 'absolute',
    top: px(7),
    left: px(7),
  },
  topRight: {
    position: 'absolute',
    top: px(6),
    right: px(6),
  },
  bottom: {
    position: 'absolute',
    left: px(12),
    right: px(12),
    bottom: px(11),
  },
}));

export interface MediaFrameProps extends ViewProps {
  /** Hauteur en mesures du design. Le design emploie 86 (vignette) et 218 (minuteur). */
  height: number;
  /** Teinte de l'aplat. La maquette alterne `t1`…`t5` d'une vignette à l'autre. */
  tint?: TintName;
  /** Illustration de l'exercice, quand le catalogue en fournit une. */
  source?: ImageSourcePropType;
  /**
   * Repère de lecture. `none` par défaut : tant que le catalogue ne sert que
   * des illustrations, un bouton de lecture laisse croire à une vidéo. Les
   * deux autres valeurs attendent les vidéos — `glyph` en filigrane sur une
   * vignette, `badge` au centre d'un média plein écran.
   */
  play?: 'none' | 'glyph' | 'badge';
  /** Contenu posé en haut à gauche — l'étiquette de durée. */
  overlayTopLeft?: React.ReactNode;
  /** Contenu posé en haut à droite — le cœur favori. */
  overlayTopRight?: React.ReactNode;
  /** Contenu posé en bas — titre et puces du minuteur. */
  overlayBottom?: React.ReactNode;
}

/**
 * Cadre média d'un exercice.
 *
 * **Vidéos.** La maquette elle-même représente ce cadre par un aplat teinté
 * surmonté d'un repère de lecture : aucune vidéo n'est nécessaire pour que
 * l'écran soit juste. Ce composant affiche donc, par ordre de préférence,
 * l'illustration du catalogue puis l'aplat seul. Quand les vidéos arriveront,
 * c'est le seul endroit à reprendre — le lecteur viendra se substituer à
 * l'`Image`, et les écrans n'auront pas à changer.
 */
export function MediaFrame({
  height,
  tint = 't1',
  source,
  play = 'none',
  overlayTopLeft,
  overlayTopRight,
  overlayBottom,
  style,
  children,
  ...rest
}: MediaFrameProps) {
  const styles = useStyles();
  const theme = useTheme();

  const badgeSize = px(58);

  return (
    <View
      style={[
        styles.root,
        { height: px(height), backgroundColor: theme.colors.tints[tint] },
        style,
      ]}
      {...rest}
    >
      {source ? <Image source={source} style={styles.image} resizeMode="contain" /> : null}

      {play === 'badge' ? (
        <View
          style={[styles.playBadge, { width: badgeSize, height: badgeSize }]}
          pointerEvents="none"
        >
          <Ionicons name="play" size={px(22)} color={theme.colors.accentDeep} />
        </View>
      ) : null}

      {play === 'glyph' ? (
        <Ionicons
          name="play"
          size={px(26)}
          color={theme.colors.ink2}
          style={styles.glyph}
        />
      ) : null}

      {overlayTopLeft ? <View style={styles.topLeft}>{overlayTopLeft}</View> : null}
      {overlayTopRight ? <View style={styles.topRight}>{overlayTopRight}</View> : null}
      {overlayBottom ? <View style={styles.bottom}>{overlayBottom}</View> : null}

      {children}
    </View>
  );
}
