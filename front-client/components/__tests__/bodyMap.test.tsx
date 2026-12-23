import { act, render, screen } from '@testing-library/react-native';
import { readFileSync } from 'fs';
import { join } from 'path';
import React from 'react';

import BodyMapBack from '@/components/BodyMapBack';
import BodyMapFront from '@/components/BodyMapFront';

const MAPS = [
  ['dos', BodyMapBack],
  ['face', BodyMapFront],
] as const;

type Node = { props: Record<string, any> };

/** Vues natives des zones : elles portent les gestionnaires tactiles. */
function nativeZones(): Node[] {
  return screen.UNSAFE_root.findAll(
    (node: any) => typeof node.type === 'string' && node.type === 'RNSVGPath',
  );
}

const touch = (pageX: number, pageY: number) => ({
  persist: () => {},
  // Avec la nouvelle architecture, un `Path` mesure 0 × 0 à l'origine du dessin.
  currentTarget: { measure: (done: (...n: number[]) => void) => done(0, 0, 0, 0, 88, 300) },
  nativeEvent: { pageX, pageY, touches: [{ pageX, pageY }], changedTouches: [] },
});

describe.each(MAPS)('silhouette de %s', (_name, BodyMap) => {
  it('enregistre l’appui sur chaque zone même si le doigt bouge un peu', () => {
    const onSelect = jest.fn();
    render(<BodyMap onSelect={onSelect} />);
    const zones = nativeZones();
    expect(zones.length).toBeGreaterThan(20);

    zones.forEach((zone, index) => {
      act(() => {
        zone.props.onResponderGrant(touch(200, 450));
        zone.props.onResponderMove(touch(202, 451));
        zone.props.onResponderRelease(touch(202, 451));
      });
      expect(onSelect).toHaveBeenCalledTimes(index + 1);
    });
  });

  it('colore chaque zone notée sans tomber', () => {
    const names = zoneNames(BodyMap);
    for (const name of names) {
      const { unmount } = render(
        <BodyMap onSelect={jest.fn()} pains={{ [name]: { level: 7 } }} colorForLevel={() => '#ff0000'} />,
      );
      const painted = screen.UNSAFE_root.findAll(
        (node: any) => typeof node.props.d === 'string' && node.props.fill === '#ff0000',
      );
      expect({ name, painted: painted.length > 0 }).toEqual({ name, painted: true });
      unmount();
    }
  });

  it('n’envoie que des zones acceptées par l’API et dotées d’un aperçu', () => {
    const read = (path: string) => readFileSync(join(__dirname, '../..', path), 'utf8');
    const quoted = (source: string) => [...source.matchAll(/["']([^"'\n]+)["']/g)].map((m) => m[1]);
    const api = quoted(read('../backend/src/utils/painLocations.ts').split('painLocations = [')[1]);
    const previews = quoted(read('utils/musclesData.ts').split('MuscleSVGs')[1].split('};')[0]);

    const names = zoneNames(BodyMap);
    expect(names.filter((name) => !api.includes(name))).toEqual([]);
    expect(names.filter((name) => !previews.includes(name))).toEqual([]);
  });
});

function zoneNames(BodyMap: (typeof MAPS)[number][1]): string[] {
  const names = new Set<string>();
  const { unmount } = render(<BodyMap onSelect={(zone: string) => names.add(zone)} />);
  screen.UNSAFE_root
    .findAll((node: any) => typeof node.props.d === 'string' && typeof node.props.onPress === 'function')
    .forEach((node: any) => node.props.onPress());
  unmount();
  return [...names];
}
