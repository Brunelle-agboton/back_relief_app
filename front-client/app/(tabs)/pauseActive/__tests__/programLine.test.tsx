import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import ProgramLineScreen from '@/app/(tabs)/pauseActive/ProgramLineScreen';
import { setProgramLines } from '@/utils/ProgramStore';
import { getPauseSession, quitMessage } from '@/utils/pauseSession';

const mockPost = jest.fn((..._args: unknown[]) => Promise.resolve({ data: {} }));
const mockReplace = jest.fn();

const mockBack = jest.fn();
const mockRepeat = jest.fn();

type PreventCallback = (options: { repeat: () => void }) => void;
/** Dernier appel de `usePreventRemove` par l'écran. */
const mockPrevention: { active: boolean; callback?: PreventCallback } = { active: false };

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn(), back: mockBack }),
  useLocalSearchParams: () => ({ currentStep: '0' }),
  usePreventRemove: (active: boolean, callback: PreventCallback) => {
    mockPrevention.active = active;
    mockPrevention.callback = callback;
    return () => {
      mockPrevention.active = false;
    };
  },
}));

/**
 * Simule une sortie de l'écran (bouton retour, geste, retour Android) et dit
 * si elle a été retenue. Le vrai routeur est exercé dans
 * `hooks/__tests__/usePauseExit.test.tsx`.
 */
async function leaveScreen(): Promise<boolean> {
  const prevented = mockPrevention.active;
  if (prevented) {
    await act(() => mockPrevention.callback?.({ repeat: mockRepeat }));
  }
  return prevented;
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

jest.unmock('expo-router/react-navigation');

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
  mockPrevention.active = false;
  setProgramLines(LINES as never);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('ProgramLineScreen', () => {
  it("n'offre pas de sortie tant qu'aucun exercice n'est réalisé", async () => {
    await render(<ProgramLineScreen />);
    await act(async () => {});

    expect(screen.queryByTestId('timer-end')).toBeNull();
    expect(screen.queryByText('Exercice suivant')).toBeNull();
  });

  it('affiche « Pause terminée » dès que le premier exercice est réalisé', async () => {
    await render(<ProgramLineScreen />);
    await act(async () => {});

    await fireEvent.press(screen.getByTestId('timer-play'));
    await runTimer(3);

    // L'exercice est enregistré au moment où le décompte atteint zéro, sans
    // geste supplémentaire, et la sortie apparaît aussitôt.
    expect(completedPosts()).toHaveLength(1);
    expect(screen.getByText('Pause terminée')).toBeTruthy();
    expect(getPauseSession().map((entry) => entry.title)).toEqual(['Étirement cervical']);

    await fireEvent.press(screen.getByTestId('timer-end'));
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/pauseActive/PauseDoneScreen');
  });

  it('enchaîne les exercices avec les flèches', async () => {
    await render(<ProgramLineScreen />);
    await act(async () => {});

    expect(screen.getByText('Étirement cervical')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Exercice suivant'));
    expect(screen.getByText('Rotation du tronc')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Exercice précédent'));
    expect(screen.getByText('Étirement cervical')).toBeTruthy();
  });

  it("n'enregistre pas deux fois un exercice refait", async () => {
    await render(<ProgramLineScreen />);
    await act(async () => {});

    await fireEvent.press(screen.getByTestId('timer-play'));
    await runTimer(3);
    await fireEvent.press(screen.getByLabelText('Exercice suivant'));
    await fireEvent.press(screen.getByLabelText('Exercice précédent'));
    await fireEvent.press(screen.getByTestId('timer-play'));
    await runTimer(3);

    expect(completedPosts()).toHaveLength(1);
  });
  describe('confirmation de sortie', () => {
    it('laisse partir sans question tant que rien n’a commencé', async () => {
      await render(<ProgramLineScreen />);
      await act(async () => {});

      const prevented = await leaveScreen();
      expect(prevented).toBe(false);
      expect(screen.queryByText('Quitter la pause ?')).toBeNull();
    });

    it('demande confirmation une fois la pause lancée, et la reprend si l’on continue', async () => {
      await render(<ProgramLineScreen />);
      await act(async () => {});

      await fireEvent.press(screen.getByTestId('timer-play'));
      await runTimer(1);
      const prevented = await leaveScreen();

      expect(prevented).toBe(true);
      expect(screen.getByText('Quitter la pause ?')).toBeTruthy();
      // Le minuteur est suspendu pendant la question.
      const frozen = screen.getByTestId('timer-clock').props.children;
      await runTimer(1);
      expect(screen.getByTestId('timer-clock').props.children).toBe(frozen);

      await fireEvent.press(screen.getByTestId('quit-continue'));
      await runTimer(1);
      expect(screen.getByTestId('timer-clock').props.children).not.toBe(frozen);
      expect(mockRepeat).not.toHaveBeenCalled();
    });

    it('quitte vraiment sur « Quitter quand même »', async () => {
      await render(<ProgramLineScreen />);
      await act(async () => {});

      await fireEvent.press(screen.getByTestId('timer-play'));
      await leaveScreen();
      await fireEvent.press(screen.getByTestId('quit-confirm'));

      expect(mockRepeat).toHaveBeenCalledTimes(1);
    });

    it('ne demande rien en allant au bilan de fin de séance', async () => {
      await render(<ProgramLineScreen />);
      await act(async () => {});

      await fireEvent.press(screen.getByTestId('timer-play'));
      await runTimer(3);
      await fireEvent.press(screen.getByTestId('timer-end'));
      const prevented = await leaveScreen();

      expect(prevented).toBe(false);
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
