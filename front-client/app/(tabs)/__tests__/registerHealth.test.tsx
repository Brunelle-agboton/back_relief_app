import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import RegisterHealthScreen from '@/app/(tabs)/RegisterHealthScreen';

const mockGet = jest.fn();
const mockPost = jest.fn((..._args: unknown[]) => Promise.resolve({ data: {} }));

jest.mock('@/services/api', () => ({
  __esModule: true,
  default: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    put: jest.fn(() => Promise.resolve({ data: {} })),
  },
  baseURL: 'http://example.test/',
}));

jest.mock('expo-router/react-navigation', () => {
  const React = require('react');
  return {
    // Un écran testé en isolation n'a pas de navigateur : l'effet de focus
    // est rejoué comme un effet de montage.
    useFocusEffect: (effect: () => void) => React.useEffect(effect, [effect]),
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

// Jest ne passe pas les SVG par react-native-svg-transformer comme Metro :
// l'aperçu de muscle est remplacé par un composant neutre.
jest.mock('@/utils/musclesData', () => {
  const { View } = require('react-native');
  const Preview = () => <View testID="muscle-preview" />;
  return {
    MuscleSVGs: new Proxy({}, { get: () => Preview }),
    MuscleNames: {},
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockImplementation((url: string) => {
    if (url === '/health/pains-latest') {
      return Promise.resolve({ data: { lastPainByLocation: {}, exercises: [null] } });
    }
    return Promise.resolve({
      data: { date: '2026-11-28', pauses: { done: 0, goal: 5 }, hydration: { done: 0, goal: 5 } },
    });
  });
});

/**
 * Point situé à l'intérieur du premier tracé de la silhouette de dos, pris
 * dans le fichier lui-même : le test touche une vraie zone.
 */
function pointInsideFirstZone(): { locationX: number; locationY: number } {
  const fs = require('fs');
  const path = require('path');
  const { pathToPolygons, pointInPolygons } = require('@/utils/svgHitTest');
  const source = fs.readFileSync(
    path.join(__dirname, '../../../components/BodyMapBack.tsx'),
    'utf8',
  );
  const d = /\sd="([^"]+)"/.exec(source)![1];
  const polygons = pathToPolygons(d);
  const xs = polygons.flat().map(([x]: number[]) => x);
  const ys = polygons.flat().map(([, y]: number[]) => y);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.5) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 0.5) {
      if (pointInPolygons([x, y], polygons)) return { locationX: x, locationY: y };
    }
  }
  throw new Error('aucun point intérieur trouvé');
}

describe('RegisterHealthScreen', () => {
  it('ne tombe pas sur un exercice nul renvoyé par une ancienne API', async () => {
    await render(<RegisterHealthScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalledWith('/health/pains-latest'));
    expect(screen.getByText('Votre bilan')).toBeTruthy();
  });

  it('ouvre la saisie de douleur quand on touche une zone', async () => {
    await render(<RegisterHealthScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalled());

    // La silhouette entière est une zone tactile : la zone touchée est
    // retrouvée d'après le point, les tracés SVG ne recevant pas le toucher
    // sur Android.
    await act(async () => {
      await fireEvent.press(screen.getByTestId('body-map-svg'), { nativeEvent: pointInsideFirstZone() });
    });

    expect(screen.getByText('Quand ?')).toBeTruthy();
  });

  it('ne fait rien quand on touche à côté de la silhouette', async () => {
    await render(<RegisterHealthScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalled());

    await act(async () => {
      await fireEvent.press(screen.getByTestId('body-map-svg'), {
        nativeEvent: { locationX: 1, locationY: 1 },
      });
    });

    expect(screen.queryByText('Quand ?')).toBeNull();
  });
});
