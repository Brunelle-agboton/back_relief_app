import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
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

const DAYS = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];

function payload(range = 'week') {
  return {
    week: {
      days: DAYS.map((label, index) => ({ label, active: index < 2, future: index > 2 })),
      activeDays: 2,
    },
    pausesThisMonth: 18,
    pain: {
      range,
      points: [
        { label: 'L', value: 8 },
        { label: 'M', value: null },
        { label: 'M', value: 6 },
      ],
      trend: -25,
    },
    hydration: {
      points: [
        { label: 'L', value: 4 },
        { label: 'M', value: 3 },
      ],
      average: 3.5,
      goal: 5,
    },
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockImplementation((_url: string, config?: { params?: { range?: string } }) =>
    Promise.resolve({ data: payload(config?.params?.range) }),
  );
});

describe('ProgressionScreen', () => {
  it('affiche l’assiduité, les pauses du mois et les tendances', async () => {
    await render(<ProgressionScreen />);

    await waitFor(() => expect(screen.getByText('18')).toBeTruthy());
    expect(mockGet).toHaveBeenCalledWith('/health/progress', { params: { range: 'week' } });
    expect(screen.getByText('Jours actifs')).toBeTruthy();
    expect(screen.getByLabelText('Lu : pause faite')).toBeTruthy();
    expect(screen.getByLabelText('Je : à venir')).toBeTruthy();
    expect(screen.getByText('25 %')).toBeTruthy();
    expect(screen.getByText('≈ 3,5 / 5')).toBeTruthy();
  });

  it('recharge la courbe de douleur sur la période choisie', async () => {
    await render(<ProgressionScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));

    await act(async () => {
      await fireEvent.press(screen.getByText('Mois'));
    });

    expect(mockGet).toHaveBeenLastCalledWith('/health/progress', {
      params: { range: 'month' },
    });
  });

  it('marque Récompenses « à faire »', async () => {
    // Objectifs était aussi marqué « à faire » : il est désormais rempli
    // (voir goals.test.tsx).
    await render(<ProgressionScreen />);
    await waitFor(() => expect(mockGet).toHaveBeenCalled());

    await fireEvent.press(screen.getByText('Récompenses'));
    expect(screen.getByTestId('todo-rewards')).toBeTruthy();
    expect(screen.getByText('À faire')).toBeTruthy();
  });

  it('explique une période sans relevé au lieu de tracer une courbe vide', async () => {
    mockGet.mockResolvedValue({
      data: { ...payload(), pain: { range: 'week', points: [{ label: 'L', value: null }], trend: null } },
    });

    await render(<ProgressionScreen />);

    await waitFor(() =>
      expect(screen.getByText('Aucune douleur notée sur cette période.')).toBeTruthy(),
    );
    expect(screen.queryByTestId('pain-trend')).toBeNull();
  });
});
