import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import ProgressionScreen from '@/app/(tabs)/statsChart';

const mockGet = jest.fn();

jest.mock('@/services/api', () => ({
  __esModule: true,
  default: { get: (...args: unknown[]) => mockGet(...args) },
  baseURL: 'http://example.test/',
}));

jest.mock('expo-router/react-navigation', () => {
  const React = require('react');
  return {
    useFocusEffect: (effect: () => void) => React.useEffect(effect, [effect]),
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

const GOALS = {
  points: 85,
  week: { number: 51, done: 3, target: 5, points: 50 },
  badges: [
    {
      id: 'regular',
      title: 'Régulier',
      description: 'Faire 5 pauses avant midi',
      points: 20,
      progress: 5,
      target: 5,
      done: true,
    },
    {
      id: 'persistent',
      title: 'Persévérant',
      description: '7 jours consécutifs',
      points: 30,
      progress: 3,
      target: 7,
      done: false,
    },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockImplementation((url: string) =>
    Promise.resolve({ data: url === '/health/goals' ? GOALS : {} }),
  );
});

describe('onglet Objectifs', () => {
  it('affiche les points, l’objectif de la semaine et les badges', async () => {
    await render(<ProgressionScreen />);
    await fireEvent.press(screen.getByText('Objectifs'));

    await waitFor(() => expect(screen.getByTestId('goals-points')).toBeTruthy());
    expect(mockGet).toHaveBeenCalledWith('/health/goals');
    expect(screen.getByText('85')).toBeTruthy();
    expect(screen.getByText('Sem. 51')).toBeTruthy();
    expect(screen.getByText('3 / 5 complétées · plus que 2 !')).toBeTruthy();
    expect(screen.getByTestId('badge-regular').props.accessibilityLabel).toMatch(/obtenu/);
    expect(screen.getByTestId('badge-persistent').props.accessibilityLabel).toMatch(/3 sur 7/);
  });

  it('laisse Récompenses « à faire »', async () => {
    await render(<ProgressionScreen />);
    await fireEvent.press(screen.getByText('Récompenses'));
    expect(screen.getByTestId('todo-rewards')).toBeTruthy();
  });

  it('signale un échec de chargement', async () => {
    mockGet.mockImplementation((url: string) =>
      url === '/health/goals' ? Promise.reject(new Error('réseau')) : Promise.resolve({ data: {} }),
    );
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await render(<ProgressionScreen />);
    await fireEvent.press(screen.getByText('Objectifs'));

    await waitFor(() =>
      expect(screen.getByText('Impossible de charger vos objectifs.')).toBeTruthy(),
    );
  });
});
