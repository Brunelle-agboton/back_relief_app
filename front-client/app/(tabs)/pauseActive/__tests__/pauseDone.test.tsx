import { render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import PauseDoneScreen from '@/app/(tabs)/pauseActive/PauseDoneScreen';
import {
  clearPauseSession,
  recordCompletedExercise,
  startPauseSession,
} from '@/utils/pauseSession';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn(), back: jest.fn() }),
}));

jest.mock('@/services/api', () => ({
  __esModule: true,
  default: { get: jest.fn(() => Promise.resolve({ data: { streakDays: 3 } })) },
  baseURL: 'http://example.test/',
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.unmock('expo-router/react-navigation');

beforeEach(() => {
  jest.clearAllMocks();
  clearPauseSession();
});

describe('PauseDoneScreen', () => {
  it('récapitule la séance qui vient de se terminer', async () => {
    startPauseSession();
    recordCompletedExercise({ id: 'a', title: 'Étirement cervical', seconds: 30 });
    recordCompletedExercise({ id: 'b', title: 'Rotation du tronc', seconds: 45 });

    await render(<PauseDoneScreen />);

    expect(screen.getByText('Bravo !')).toBeTruthy();
    expect(screen.getByTestId('done-duration').props.children).toBe('1:15');
    expect(screen.getByText('Étirement cervical')).toBeTruthy();
    expect(screen.getByText('Rotation du tronc')).toBeTruthy();

    // La série vient de l'API : elle reste en attente plutôt qu'affichée à 0.
    await waitFor(() =>
      expect(screen.getByTestId('done-streak').props.children).toBe('3 j'),
    );
  });

  it('reste lisible quand aucun exercice n’a été validé', async () => {
    await render(<PauseDoneScreen />);

    expect(screen.getByTestId('done-duration').props.children).toBe('0:00');
    expect(screen.queryByText('Exercices effectués')).toBeNull();
  });

  it("n'affiche ni points ni partage, faute de les gérer", async () => {
    // Plutôt qu'un substitut inventé, l'écran ne montre que ce qu'il sait.
    startPauseSession();
    recordCompletedExercise({ id: 'a', title: 'Étirement cervical', seconds: 30 });

    await render(<PauseDoneScreen />);

    expect(screen.queryByText(/points?/i)).toBeNull();
    expect(screen.queryByText(/partager/i)).toBeNull();
  });
});
