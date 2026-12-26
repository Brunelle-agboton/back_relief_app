import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import PauseTimeScreen from '@/app/(tabs)/pauseActive/PauseTimeScreen';
import { getProgramLines } from '@/utils/ProgramStore';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockGet = jest.fn();
const mockSnooze = jest.fn((_minutes: number) => Promise.resolve());

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: jest.fn() }),
}));

jest.mock('expo-router/react-navigation', () => {
  const React = require('react');
  return {
    useFocusEffect: (effect: () => void) => React.useEffect(effect, [effect]),
  };
});

jest.mock('@/services/api', () => ({
  __esModule: true,
  default: { get: (...args: unknown[]) => mockGet(...args) },
  baseURL: 'http://example.test/',
}));

jest.mock('@/services/NotificationService', () => ({
  __esModule: true,
  default: { snooze: (minutes: number) => mockSnooze(minutes) },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  multiGet: jest.fn(() => Promise.resolve([])),
}));

const line = (id: string, title: string) => ({
  order: 1,
  duration: 45,
  exercise: { id, title, image: '', category: 'assis' },
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockResolvedValue({
    data: [
      {
        id: 7,
        title: 'Soulagement du bas du dos',
        image: '',
        lines: [line('a', 'Étirement cervical'), line('b', 'Rotation du tronc')],
      },
    ],
  });
});

describe('PauseTimeScreen', () => {
  it('propose un programme prêt à lancer, avec ses exercices', async () => {
    await render(<PauseTimeScreen />);

    await waitFor(() => expect(screen.getByText('Soulagement du bas du dos')).toBeTruthy());
    expect(screen.getByText('C’est l’heure de votre pause active !')).toBeTruthy();
    expect(screen.getByText('Rotation du tronc')).toBeTruthy();
    expect(screen.getByText('2 exercices · 2 min · Assis')).toBeTruthy();
  });

  it('lance la pause avec les exercices du programme', async () => {
    await render(<PauseTimeScreen />);
    await waitFor(() => expect(screen.getByTestId('suggested-program')).toBeTruthy());

    await fireEvent.press(screen.getByTestId('pause-start'));

    expect(getProgramLines()).toHaveLength(2);
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(tabs)/pauseActive/ProgramLineScreen',
      params: { currentStep: 0 },
    });
  });

  it('reporte le rappel de la durée choisie, bornée de 5 à 60 minutes', async () => {
    await render(<PauseTimeScreen />);
    await waitFor(() => expect(screen.getByTestId('suggested-program')).toBeTruthy());

    expect(screen.getByTestId('snooze-value').props.children).toBe('15 min');
    await fireEvent.press(screen.getByLabelText('Reporter plus longtemps'));
    expect(screen.getByTestId('snooze-value').props.children).toBe('20 min');
    for (let i = 0; i < 10; i += 1) await fireEvent.press(screen.getByLabelText('Reporter moins longtemps'));
    expect(screen.getByTestId('snooze-value').props.children).toBe('5 min');

    await act(async () => {
      await fireEvent.press(screen.getByTestId('pause-snooze'));
    });
    expect(mockSnooze).toHaveBeenCalledWith(5);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
  });

  it('renvoie au catalogue pour choisir un autre programme', async () => {
    await render(<PauseTimeScreen />);
    await waitFor(() => expect(screen.getByTestId('suggested-program')).toBeTruthy());

    await fireEvent.press(screen.getByTestId('pause-other'));
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/pauseActive');
  });

  it('désactive le lancement quand aucun programme n’est disponible', async () => {
    mockGet.mockResolvedValue({ data: [] });
    await render(<PauseTimeScreen />);

    await waitFor(() =>
      expect(screen.getByText('Aucun programme n’est disponible pour le moment.')).toBeTruthy(),
    );
    expect(screen.getByTestId('pause-start').props.accessibilityState.disabled).toBe(true);
  });
});
