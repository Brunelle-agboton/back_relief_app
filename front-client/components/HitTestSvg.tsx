import React, { cloneElement, isValidElement, useMemo } from 'react';
import { Pressable, type GestureResponderEvent } from 'react-native';

import { hitTest, pathToPolygons, type HitRegion } from '@/utils/svgHitTest';

type PressHandler = () => void;

interface PathProps {
  d?: unknown;
  onPress?: unknown;
}

export interface HitTestSvgProps {
  /** L'élément `<Svg>` à rendre touchable ; ses `<Path onPress>` sont les zones. */
  children: React.ReactElement<{
    children?: React.ReactNode;
    viewBox?: string;
    width?: number | string;
    height?: number | string;
  }>;
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Rend les zones d'un dessin SVG touchables sur toutes les plateformes.
 *
 * Les `onPress` portés par les tracés sont retirés et confiés à une seule
 * zone `Pressable` qui entoure le dessin : au toucher, on cherche le tracé
 * qui contient le point. Sur Android avec la nouvelle architecture, le
 * toucher des tracés react-native-svg n'arrivait pas ; un `Pressable`, lui,
 * est un composant ordinaire.
 */
export function HitTestSvg({ children: svg, accessibilityLabel, testID }: HitTestSvgProps) {
  const { regions, drawing, scale } = useMemo(() => {
    const found: HitRegion<PressHandler>[] = [];
    const stripped = React.Children.map(svg.props.children, (child) => {
      if (!isValidElement<PathProps>(child)) return child;
      const { d, onPress } = child.props;
      if (typeof d !== 'string' || typeof onPress !== 'function') return child;
      const polygons = pathToPolygons(d);
      if (polygons) found.push({ polygons, value: onPress as PressHandler });
      return cloneElement(child, { onPress: undefined } as PathProps);
    });

    // Le point touché est en points d'écran ; les tracés, en unités du viewBox.
    const viewBoxWidth = Number(String(svg.props.viewBox ?? '').split(/[\s,]+/)[2]);
    const width = Number(svg.props.width);
    const ratio = viewBoxWidth > 0 && width > 0 ? viewBoxWidth / width : 1;

    return { regions: found, drawing: cloneElement(svg, {}, stripped), scale: ratio };
  }, [svg]);

  const onPress = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    hitTest([locationX * scale, locationY * scale], regions)?.();
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {drawing}
    </Pressable>
  );
}
