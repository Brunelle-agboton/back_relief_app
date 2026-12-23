import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import ProgramLineScreen from '@/app/(tabs)/pauseActive/ProgramLineScreen';
import { setProgramLines } from '@/utils/ProgramStore';
import { getPauseSession, quitMessage } from '@/utils/pauseSession';

const mockPost = jest.fn((..._args: unknown[]) => Promise.resolve({ data: {} }));
const mockReplace = jest.fn();

const mockBack = jest.fn();
const mockDispatch = jest.fn();
// Écouteurs `beforeRemove` enregistrés par l'écran, déclenchés à la main.
const mockListeners: ((event: unknown) => void)[] = [];

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn(), back: mockBack }),
  useLocalSearchParams: () => ({ currentStep: '0' }),
  useNavigation: () => ({
    addListener: (_name: string, listener: (event: unknown) => void) => {
      mockListeners.push(listener);
      return () => {
        const index = mockListeners.indexOf(listener);
        if (index >= 0) mockListeners.splice(index, 1);
      };
    },
    dispatch: mockDispatch,
  }),
}));

/** Simule une sortie de l'écran (bouton retour, geste, retour Android). */
function leaveScreen() {
  const event = {
    preventDefault: jest.fn(),
    data: { action: { type: 'GO_BACK' } },
  };
  act(() => {
    mockListeners.forEach((listener) => listener(event));
  });
  return event;
}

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
  mockListeners.length = 0;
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
  describe('confirmation de sortie', () => {
    it('laisse partir sans question tant que rien n’a commencé', async () => {
      render(<ProgramLineScreen />);
      await act(async () => {});

      const event = leaveScreen();
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(screen.queryByText('Quitter la pause ?')).toBeNull();
    });

    it('demande confirmation une fois la pause lancée, et la reprend si l’on continue', async () => {
      render(<ProgramLineScreen />);
      await act(async () => {});

      fireEvent.press(screen.getByTestId('timer-play'));
      await runTimer(1);
      const event = leaveScreen();

      expect(event.preventDefault).toHaveBeenCalled();
      expect(screen.getByText('Quitter la pause ?')).toBeTruthy();
      // Le minuteur est suspendu pendant la question.
      const frozen = screen.getByTestId('timer-clock').props.children;
      await runTimer(1);
      expect(screen.getByTestId('timer-clock').props.children).toBe(frozen);

      fireEvent.press(screen.getByTestId('quit-continue'));
      await runTimer(1);
      expect(screen.getByTestId('timer-clock').props.children).not.toBe(frozen);
      expect(mockDispatch).not.toHaveBeenCalled();
    });

    it('quitte vraiment sur « Quitter quand même »', async () => {
      render(<ProgramLineScreen />);
      await act(async () => {});

      fireEvent.press(screen.getByTestId('timer-play'));
      leaveScreen();
      fireEvent.press(screen.getByTestId('quit-confirm'));

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'GO_BACK' });
    });

    it('ne demande rien en allant au bilan de fin de séance', async () => {
      render(<ProgramLineScreen />);
      await act(async () => {});

      fireEvent.press(screen.getByTestId('timer-play'));
      await runTimer(3);
      fireEvent.press(screen.getByTestId('timer-end'));
      const event = leaveScreen();

      expect(event.preventDefault).not.toHaveBeenCalled();
    });
  });
});

describe('quitMessage', () => {
  it('dit ce qui reste enregistré et ce qui est perdu', () => {
    expect(quitMessage(2, 5, true)).toBe(
      "Vous avez réalisé 2 exercices sur 5 : ils restent enregistrés. L'exercice en cours ne sera pas compté.",
    );
    expect(quitMessage(1, 5, false)).toBe(
      'Vous avez réalisé 1 exercice sur 5 : il reste enregistré.',
    );
    expect(quitMessage(0, 5, true)).toMatch(/Aucun exercice/);
  });
});
