import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { ErrorBoundary } from '@/components/ErrorBoundary';

const mockCapture = jest.fn();

jest.mock('../../utils/sentry', () => ({
  Sentry: { captureException: (...args: unknown[]) => mockCapture(...args) },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.unmock('expo-router/react-navigation');

let mockShouldThrow = true;

function Fragile() {
  if (mockShouldThrow) throw new Error('boum');
  return <Text>contenu rétabli</Text>;
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    mockShouldThrow = true;
    mockCapture.mockClear();
    // React journalise l'erreur interceptée : sans intérêt pour le test.
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it("affiche l'écran de repli et signale l'erreur", async () => {
    await render(
      <ErrorBoundary>
        <Fragile />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Quelque chose s’est mal passé')).toBeTruthy();
    expect(mockCapture).toHaveBeenCalledWith(expect.any(Error), expect.any(Object));
  });

  it('rend le contenu quand on réessaie après correction', async () => {
    await render(
      <ErrorBoundary>
        <Fragile />
      </ErrorBoundary>,
    );

    mockShouldThrow = false;
    await fireEvent.press(screen.getByTestId('error-retry'));
    expect(screen.getByText('contenu rétabli')).toBeTruthy();
  });
});
