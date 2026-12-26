import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockStorage: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) => Promise.resolve(mockStorage[key] ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      mockStorage[key] = value;
      return Promise.resolve();
    }),
  },
}));
jest.mock('@/services/api', () => ({ baseURL: 'https://api.example.test/' }));
// Fourni par expo-router dans l'application ; même simulation que sheets.test.tsx.
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { HEALTH_DISCLAIMER, HEALTH_DISCLAIMER_STORAGE_KEY } from '@/constants/healthDisclaimer';
import { HealthDisclaimerGate } from '../HealthDisclaimerGate';
import { HealthDisclaimerNote } from '../HealthDisclaimerNote';

describe('CONF-04 — avertissement santé', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    for (const key of Object.keys(mockStorage)) delete mockStorage[key];
  });

  it("s'affiche au premier lancement", async () => {
    await render(<HealthDisclaimerGate />);
    expect(await screen.findByText(HEALTH_DISCLAIMER.title)).toBeTruthy();
    expect(screen.getByText(/ne remplace pas l’avis d’un professionnel de santé/)).toBeTruthy();
  });

  it('ne réapparaît plus une fois pris en compte', async () => {
    const { unmount } = await render(<HealthDisclaimerGate />);
    await fireEvent.press(await screen.findByText('J’ai compris'));

    await waitFor(() =>
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        HEALTH_DISCLAIMER_STORAGE_KEY,
        expect.any(String),
      ),
    );
    await unmount();

    await render(<HealthDisclaimerGate />);
    await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalledTimes(2));
    expect(screen.queryByText(HEALTH_DISCLAIMER.title)).toBeNull();
  });

  it("s'affiche si le stockage est illisible", async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('indisponible'));
    await render(<HealthDisclaimerGate />);
    expect(await screen.findByText(HEALTH_DISCLAIMER.title)).toBeTruthy();
  });

  it("ouvre l'avertissement complet", async () => {
    await render(<HealthDisclaimerGate />);
    await fireEvent.press(await screen.findByTestId('health-disclaimer-more'));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      'https://api.example.test/legal/avertissement',
    );
  });

  it('le rappel des écrans d’exercices renvoie à l’avertissement', async () => {
    await render(<HealthDisclaimerNote />);
    expect(screen.getByText(HEALTH_DISCLAIMER.reminder)).toBeTruthy();
    await fireEvent.press(screen.getByText('Avertissement santé'));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
      'https://api.example.test/legal/avertissement',
    );
  });

  // Ne jamais promettre de diagnostic ni de résultat (règlement UE 2017/745).
  it('ne contient aucune allégation de diagnostic ou de guérison', () => {
    const all = [...HEALTH_DISCLAIMER.paragraphs, HEALTH_DISCLAIMER.reminder].join(' ');
    expect(all).not.toMatch(/\b(guérit|guérir|soigne|traite vos|diagnostique vos)\b/i);
  });
});
