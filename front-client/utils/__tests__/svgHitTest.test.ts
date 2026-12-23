import fs from 'fs';
import path from 'path';

import { hitTest, pathToPolygons, pointInPolygons } from '@/utils/svgHitTest';

describe('pathToPolygons', () => {
  it('lit un carré tracé en M, L, H et Z', () => {
    expect(pathToPolygons('M0 0L10 0L10 10H0Z')).toEqual([
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ],
    ]);
  });

  it('suit une courbe de Bézier jusqu’à son point final', () => {
    const [polygon] = pathToPolygons('M0 0C0 10 10 10 10 0Z')!;
    expect(polygon[polygon.length - 1]).toEqual([10, 0]);
    // La courbe monte entre ses extrémités.
    expect(Math.max(...polygon.map(([, y]) => y))).toBeGreaterThan(5);
  });

  it('refuse une commande qu’il ne sait pas tracer', () => {
    // Mieux vaut une zone non détectée qu’une forme fausse.
    expect(pathToPolygons('M0 0A5 5 0 0 1 10 10Z')).toBeNull();
  });
});

describe('hitTest', () => {
  const square = pathToPolygons('M0 0L10 0L10 10L0 10Z')!;
  const inner = pathToPolygons('M4 4L6 4L6 6L4 6Z')!;

  it('trouve la zone qui contient le point', () => {
    expect(pointInPolygons([5, 5], square)).toBe(true);
    expect(pointInPolygons([15, 5], square)).toBe(false);
  });

  it('donne la priorité à la zone dessinée par-dessus', () => {
    const regions = [
      { polygons: square, value: 'dessous' },
      { polygons: inner, value: 'dessus' },
    ];
    expect(hitTest([5, 5], regions)).toBe('dessus');
    expect(hitTest([1, 1], regions)).toBe('dessous');
    expect(hitTest([50, 50], regions)).toBeUndefined();
  });
});

describe('silhouettes réelles', () => {
  // Chaque tracé des silhouettes doit être lisible par le module : sinon,
  // sa zone ne s'ouvrirait jamais.
  for (const file of ['BodyMapFront.tsx', 'BodyMapBack.tsx']) {
    it(`lit tous les tracés de ${file}`, () => {
      const source = fs.readFileSync(path.join(__dirname, '../../components', file), 'utf8');
      const paths = [...source.matchAll(/\sd="([^"]+)"/g)].map((match) => match[1]);
      expect(paths.length).toBeGreaterThan(20);
      for (const d of paths) {
        const polygons = pathToPolygons(d);
        expect(polygons).not.toBeNull();
        expect(polygons!.length).toBeGreaterThan(0);
      }
    });
  }
});
