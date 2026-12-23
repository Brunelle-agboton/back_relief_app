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

jest.mock('@react-navigation/native', () => {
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

/** Zones de la silhouette : les `Path` porteurs d'un `onPress`. */
function zones() {
  return screen.UNSAFE_root.findAll(
    (node: { props: Record<string, unknown> }) =>
      typeof node.props.onPress === 'function' && typeof node.props.d === 'string',
  );
}

describe('RegisterHealthScreen', () => {
  it('ne tombe pas sur un exercice nul renvoyé par une ancienne API', async () => {
    render(<RegisterHealthScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalledWith('/health/pains-latest'));
    expect(screen.getByText('Votre bilan')).toBeTruthy();
  });

  it('ouvre la saisie de douleur quand on touche une zone', async () => {
    render(<RegisterHealthScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalled());

    const touchable = zones();
    expect(touchable.length).toBeGreaterThan(0);

    await act(async () => {
      fireEvent.press(touchable[0]);
    });

    expect(screen.getByText('Quand ?')).toBeTruthy();
  });

  it('affiche l’échec d’enregistrement dans la feuille, qui reste ouverte', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockPost.mockRejectedValueOnce(new Error('400'));
    render(<RegisterHealthScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalled());

    await act(async () => {
      fireEvent.press(zones()[0]);
    });
    await act(async () => {
      fireEvent.press(screen.getByText('Enregistrer'));
    });

    expect(screen.getByTestId('sheet-error')).toBeTruthy();
    expect(screen.getByText('Quand ?')).toBeTruthy();
  });

  it('affiche le vrai total quand l’objectif d’hydratation est dépassé', async () => {
    mockGet.mockImplementation((url: string) =>
      Promise.resolve({
        data:
          url === '/health/pains-latest'
            ? { lastPainByLocation: {}, exercises: [] }
            : { date: '', pauses: { done: 0, goal: 5 }, hydration: { done: 7, goal: 5 } },
      }),
    );
    render(<RegisterHealthScreen />);

    expect(await screen.findByText('7')).toBeTruthy();
  });
});
