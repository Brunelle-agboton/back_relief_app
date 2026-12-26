import { render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import UserInfos2 from '../UserInfos2';

const mockGet = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, back: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/context/AuthContext', () => ({
  // Les identifiants sont des UUID : c'est ce que `parseInt` cassait.
  getUserId: jest.fn(() => Promise.resolve('3f9c1e2a-7b4d-4c1e-9a2b-1c2d3e4f5a6b')),
}));

jest.mock('@/services/api', () => ({
  __esModule: true,
  default: {
    get: (...args: unknown[]) => mockGet(...args),
    put: jest.fn(() => Promise.resolve({ data: {} })),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.unmock('expo-router/react-navigation');

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockResolvedValue({
    data: { sexe: 'Femme', age: 34, taille: 1.68, poids: 61, hourSit: 9, isExercise: false },
  });
});

describe('Mes informations', () => {
  it('lit le profil sur /user/me, sans identifiant dans l’URL', async () => {
    await render(<UserInfos2 />);

    await waitFor(() => expect(mockGet).toHaveBeenCalledWith('/user/me'));
    expect(mockGet.mock.calls[0][0]).not.toMatch(/NaN|user\/me\/\d/);
  });

  it('préremplit les champs avec le profil', async () => {
    await render(<UserInfos2 />);

    await waitFor(() => expect(screen.getByDisplayValue('34')).toBeTruthy());
    expect(screen.getByDisplayValue('1.68')).toBeTruthy();
    expect(screen.getByDisplayValue('61')).toBeTruthy();
    expect(screen.queryByText('Impossible de charger vos informations.')).toBeNull();
  });

  it('affiche un message si le profil ne peut pas être lu', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGet.mockRejectedValue(new Error('réseau'));

    await render(<UserInfos2 />);

    await waitFor(() =>
      expect(screen.getByText('Impossible de charger vos informations.')).toBeTruthy(),
    );
  });
});
