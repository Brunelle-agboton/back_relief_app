import { fireEvent, render, screen } from '@testing-library/react-native';
import { readFileSync } from 'fs';
import { join } from 'path';
import React from 'react';
import { processColor } from 'react-native';

import BodyMapBack from '@/components/BodyMapBack';
import BodyMapFront from '@/components/BodyMapFront';
import { pathToPolygons, pointInPolygons } from '@/utils/svgHitTest';

const MAPS = [
  ['dos', BodyMapBack],
  ['face', BodyMapFront],
] as const;

type Node = { props: Record<string, any> };

/** Tracés natifs des zones, dans l'ordre où ils sont dessinés. */
function nativeZones(): Node[] {
  return screen.container.queryAll(
    (node: any) => typeof node.type === 'string' && node.type === 'RNSVGPath',
  );
}

/**
 * Point d'une zone qu'aucun tracé dessiné après elle ne recouvre : c'est là
 * qu'un doigt la touche sans ambiguïté.
 */
function visiblePoint(index: number, all: string[]): { locationX: number; locationY: number } {
  const own = pathToPolygons(all[index])!;
  const above = all.slice(index + 1).map((d) => pathToPolygons(d)!);
  const xs = own.flat().map(([x]) => x);
  const ys = own.flat().map(([, y]) => y);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.5) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 0.5) {
      if (pointInPolygons([x, y], own) && !above.some((poly) => pointInPolygons([x, y], poly))) {
        return { locationX: x, locationY: y };
      }
    }
  }
  throw new Error(`zone ${index} entièrement recouverte`);
}

/**
 * Touche chaque zone de la silhouette et renvoie la zone que reçoit
 * `onSelect`, une entrée par tracé.
 *
 * Les tracés ne portent plus le toucher eux-mêmes : sur Android, celui-ci ne
 * leur parvenait pas. La silhouette entière est une zone tactile
 * (`HitTestSvg`) qui retrouve la zone d'après le point touché ; c'est ce
 * mécanisme que le test emprunte.
 */
async function pressEachZone(BodyMap: (typeof MAPS)[number][1], props: Record<string, unknown> = {}) {
  const selected: (string | undefined)[] = [];
  let last: string | undefined;
  const { unmount } = await render(
    <BodyMap
      onSelect={(zone: string) => {
        last = zone;
      }}
      {...props}
    />,
  );
  const paths = nativeZones().map((node) => node.props.d as string);
  const surface = screen.getByTestId('body-map-svg');
  for (let index = 0; index < paths.length; index += 1) {
    last = undefined;
    await fireEvent.press(surface, { nativeEvent: visiblePoint(index, paths) });
    selected.push(last);
  }
  await unmount();
  return { paths, selected };
}

describe.each(MAPS)('silhouette de %s', (_name, BodyMap) => {
  it('ouvre la zone touchée, pour chacune des zones', async () => {
    // Le test d'origine simulait l'appui sur chaque tracé, doigt légèrement
    // déplacé compris. Le toucher passe désormais par une seule zone
    // `Pressable`, qui tolère ce léger déplacement nativement.
    const { paths, selected } = await pressEachZone(BodyMap);
    expect(paths.length).toBeGreaterThan(20);
    selected.forEach((zone, index) => {
      expect({ index, zone: typeof zone }).toEqual({ index, zone: 'string' });
    });
  });

  it('colore chaque zone notée sans tomber', async () => {
    const names = await zoneNames(BodyMap);
    for (const name of names) {
      const { unmount } = await render(
        <BodyMap onSelect={jest.fn()} pains={{ [name]: { level: 7 } }} colorForLevel={() => '#ff0000'} />,
      );
      const painted = screen.container.queryAll(
        (node: any) =>
          node.type === 'RNSVGPath' && node.props.fill?.payload === processColor('#ff0000'),
      );
      expect({ name, painted: painted.length > 0 }).toEqual({ name, painted: true });
      await unmount();
    }
  });

  it('n’envoie que des zones acceptées par l’API et dotées d’un aperçu', async () => {
    const read = (path: string) => readFileSync(join(__dirname, '../..', path), 'utf8');
    const quoted = (source: string) => [...source.matchAll(/["']([^"'\n]+)["']/g)].map((m) => m[1]);
    const api = quoted(read('../backend/src/utils/painLocations.ts').split('painLocations = [')[1]);
    const previews = quoted(read('utils/musclesData.ts').split('MuscleSVGs')[1].split('};')[0]);

    const names = await zoneNames(BodyMap);
    expect(names.filter((name) => !api.includes(name))).toEqual([]);
    expect(names.filter((name) => !previews.includes(name))).toEqual([]);
  });
});

async function zoneNames(BodyMap: (typeof MAPS)[number][1]): Promise<string[]> {
  const names = (await pressEachZone(BodyMap)).selected.filter((zone): zone is string => Boolean(zone));
  // Garde-fou : une liste vide ferait passer les vérifications à vide.
  expect(names.length).toBeGreaterThan(20);
  return [...new Set(names)];
}
