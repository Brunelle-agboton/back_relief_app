import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockLogout = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));
jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ authState: { user: { email: 'a@a.com' } }, logout: mockLogout }),
}));
jest.mock('@/services/api', () => ({
  __esModule: true,
  default: { delete: jest.fn() },
  baseURL: 'https://api.example.test/',
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));

import api from '@/services/api';
import * as WebBrowser from 'expo-web-browser';
import DeleteAccountScreen from '../DeleteAccountScreen';
import UserProfileScreen from '../mine';

/** Simule l'appui sur le bouton « Supprimer » de la confirmation native. */
const confirmDeletion = () => {
  const [, , buttons] = (Alert.alert as jest.Mock).mock.calls[0];
  const destructive = buttons.find((b: { style?: string }) => b.style === 'destructive');
  return destructive.onPress();
};

describe('CONF-02 — suppression de compte', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it('demande une confirmation avant toute suppression', async () => {
    await render(<DeleteAccountScreen />);
    await fireEvent.press(screen.getByTestId('delete-account'));

    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(api.delete).not.toHaveBeenCalled();
  });

  it('supprime le compte puis déconnecte immédiatement', async () => {
    (api.delete as jest.Mock).mockResolvedValue({ status: 204 });
    await render(<DeleteAccountScreen />);

    await fireEvent.press(screen.getByTestId('delete-account'));
    await confirmDeletion();

    expect(api.delete).toHaveBeenCalledWith('/user/me');
    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
  });

  it("reste connecté et affiche une erreur si l'API échoue", async () => {
    (api.delete as jest.Mock).mockRejectedValue(new Error('network'));
    await render(<DeleteAccountScreen />);

    await fireEvent.press(screen.getByTestId('delete-account'));
    await confirmDeletion();

    await waitFor(() => expect(screen.getByTestId('delete-account-error')).toBeTruthy());
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('est atteignable depuis les réglages', async () => {
    await render(<UserProfileScreen />);
    await fireEvent.press(screen.getByTestId('row-delete-account'));
    expect(mockPush).toHaveBeenCalledWith('/screens/DeleteAccountScreen');
  });
});

describe('CONF-03 / CONF-04 — pages légales depuis les réglages', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ['row-privacy', 'https://api.example.test/legal/confidentialite'],
    ['row-terms', 'https://api.example.test/legal/cgu'],
    ['row-disclaimer', 'https://api.example.test/legal/avertissement'],
  ])('%s ouvre la page publique %s', async (testID, url) => {
    await render(<UserProfileScreen />);
    await fireEvent.press(screen.getByTestId(testID));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(url);
  });

  it("n'affiche plus aucune mention « Bientôt »", async () => {
    await render(<UserProfileScreen />);
    expect(screen.queryByText('Bientôt')).toBeNull();
  });
});
