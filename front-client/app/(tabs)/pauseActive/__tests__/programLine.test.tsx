import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import ProgramLineScreen from '@/app/(tabs)/pauseActive/ProgramLineScreen';
import { setProgramLines } from '@/utils/ProgramStore';
import { getPauseSession } from '@/utils/pauseSession';

const mockPost = jest.fn((..._args: unknown[]) => Promise.resolve({ data: {} }));
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({ currentStep: '0' }),
}));

jest.mock('@/services/api', () => ({
  __esModule: true,
  default: { post: (...args: unknown[]) => mockPost(...args) },
  baseURL: 'http://example.test/',
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  multiGet: jest.fn(() => Promise.resolve([])),
}));

jest.unmock('@react-navigation/native');

const LINES = [
  { order: 1, duration: 3, exercise: { id: 'a', title: 'Étirement cervical', image: '', category: 'assis' } },
  { order: 2, duration: 3, exercise: { id: 'b', title: 'Rotation du tronc', image: '', category: 'assis' } },
  { order: 3, duration: 3, exercise: { id: 'c', title: 'Assis-Debout', image: '', category: 'assis' } },
];

function completedPosts() {
  return mockPost.mock.calls.filter(
    ([, body]) => (body as { type?: string })?.type === 'pause_completed',
  );
}

async function runTimer(seconds: number) {
  for (let i = 0; i < seconds; i += 1) {
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
  }
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  setProgramLines(LINES as never);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('ProgramLineScreen', () => {
  it("n'offre pas de sortie tant qu'aucun exercice n'est réalisé", async () => {
    render(<ProgramLineScreen />);
    await act(async () => {});

    expect(screen.queryByTestId('timer-end')).toBeNull();
    expect(screen.queryByText('Exercice suivant')).toBeNull();
  });

  it('affiche « Pause terminée » dès que le premier exercice est réalisé', async () => {
    render(<ProgramLineScreen />);
    await act(async () => {});

    fireEvent.press(screen.getByTestId('timer-play'));
    await runTimer(3);

    // L'exercice est enregistré au moment où le décompte atteint zéro, sans
    // geste supplémentaire, et la sortie apparaît aussitôt.
    expect(completedPosts()).toHaveLength(1);
    expect(screen.getByText('Pause terminée')).toBeTruthy();
    expect(getPauseSession().map((entry) => entry.title)).toEqual(['Étirement cervical']);

    fireEvent.press(screen.getByTestId('timer-end'));
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/pauseActive/PauseDoneScreen');
  });

  it('enchaîne les exercices avec les flèches', async () => {
    render(<ProgramLineScreen />);
    await act(async () => {});

    expect(screen.getByText('Étirement cervical')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Exercice suivant'));
    expect(screen.getByText('Rotation du tronc')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Exercice précédent'));
    expect(screen.getByText('Étirement cervical')).toBeTruthy();
  });

  it("n'enregistre pas deux fois un exercice refait", async () => {
    render(<ProgramLineScreen />);
    await act(async () => {});

    fireEvent.press(screen.getByTestId('timer-play'));
    await runTimer(3);
    fireEvent.press(screen.getByLabelText('Exercice suivant'));
    fireEvent.press(screen.getByLabelText('Exercice précédent'));
    fireEvent.press(screen.getByTestId('timer-play'));
    await runTimer(3);

    expect(completedPosts()).toHaveLength(1);
  });
});
