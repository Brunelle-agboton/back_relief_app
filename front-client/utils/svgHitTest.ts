/**
 * Détection de la zone touchée sur une silhouette SVG, en JavaScript.
 *
 * Sur Android avec la nouvelle architecture, le toucher porté par un tracé
 * react-native-svg (`<Path onPress>`) n'arrive pas : la silhouette du bilan
 * restait inerte. La silhouette entière devient donc une seule zone tactile
 * ordinaire, et l'on cherche ici quel tracé contient le point touché.
 *
 * Seules les commandes absolues M, L, H, V, C et Z sont prises en charge :
 * ce sont les seules qu'emploient les silhouettes. Une commande inconnue
 * fait ignorer le tracé plutôt que de produire une forme fausse.
 */
export type Point = [number, number];
export type Polygon = Point[];

/** Points intermédiaires par courbe de Bézier : largement assez pour un doigt. */
const CURVE_STEPS = 12;

function bezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

/** Convertit un attribut `d` en polygones (un par sous-tracé), ou `null`. */
export function pathToPolygons(d: string): Polygon[] | null {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens) return null;

  const polygons: Polygon[] = [];
  let current: Polygon = [];
  let x = 0;
  let y = 0;
  let command = '';
  let index = 0;

  const number = () => {
    const value = Number(tokens[index]);
    index += 1;
    return value;
  };
  const hasNumber = () => index < tokens.length && !/^[A-Za-z]$/.test(tokens[index]);
  const close = () => {
    if (current.length > 2) polygons.push(current);
    current = [];
  };

  while (index < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[index])) {
      command = tokens[index];
      index += 1;
    } else if (!command) {
      return null;
    }

    switch (command) {
      case 'M':
        close();
        x = number();
        y = number();
        current.push([x, y]);
        // Après un M, les paires suivantes sont des L implicites.
        command = 'L';
        break;
      case 'L':
        x = number();
        y = number();
        current.push([x, y]);
        break;
      case 'H':
        x = number();
        current.push([x, y]);
        break;
      case 'V':
        y = number();
        current.push([x, y]);
        break;
      case 'C': {
        const x1 = number();
        const y1 = number();
        const x2 = number();
        const y2 = number();
        const x3 = number();
        const y3 = number();
        for (let step = 1; step <= CURVE_STEPS; step += 1) {
          const t = step / CURVE_STEPS;
          current.push([bezier(x, x1, x2, x3, t), bezier(y, y1, y2, y3, t)]);
        }
        x = x3;
        y = y3;
        break;
      }
      case 'Z':
      case 'z':
        close();
        break;
      default:
        return null;
    }

    if (Number.isNaN(x) || Number.isNaN(y)) return null;
    // Une commande sans valeur (Z) ne doit pas boucler sur la suivante.
    if ((command === 'Z' || command === 'z') && hasNumber()) return null;
  }

  close();
  return polygons;
}

/** Règle pair-impair, comme le remplissage SVG par défaut. */
export function pointInPolygons([px, py]: Point, polygons: Polygon[]): boolean {
  let inside = false;
  for (const polygon of polygons) {
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      const crosses = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
      if (crosses) inside = !inside;
    }
  }
  return inside;
}

export interface HitRegion<T> {
  polygons: Polygon[];
  value: T;
}

/**
 * Région touchée. Les tracés dessinés en dernier sont au-dessus : on les
 * teste donc en premier, comme l'œil les voit.
 */
export function hitTest<T>(point: Point, regions: HitRegion<T>[]): T | undefined {
  for (let i = regions.length - 1; i >= 0; i -= 1) {
    if (pointInPolygons(point, regions[i].polygons)) return regions[i].value;
  }
  return undefined;
}
