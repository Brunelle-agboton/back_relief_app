import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { BrandLogo } from '@/components/BrandLogo';
import UserProfileScreen from '@/app/screens/mine';
import { ThemeProvider, useThemeController } from '@/theme';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ authState: { user: { email: 'marie@example.test' } }, logout: jest.fn() }),
}));

jest.mock('@/config/legal', () => ({ openLegalPage: jest.fn() }));

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
  multiSet: jest.fn(() => Promise.resolve()),
}));

jest.unmock('@react-navigation/native');

/** Affiche le mode retenu par le contrôleur de thème. */
function ModeProbe() {
  const { mode, scheme } = useThemeController();
  const { Text } = require('react-native');
  return <Text testID="probe">{`${mode}/${scheme}`}</Text>;
}

describe('apparence', () => {
  it('bascule le thème depuis le compte', async () => {
    await render(
      <ThemeProvider persist={false}>
        <UserProfileScreen />
        <ModeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByText('Apparence')).toBeTruthy();
    expect(screen.getByTestId('probe').props.children).toBe('light/light');

    await fireEvent.press(screen.getByText('Sombre'));
    expect(screen.getByTestId('probe').props.children).toBe('dark/dark');

    await fireEvent.press(screen.getByText('Automatique'));
    expect(screen.getByTestId('probe').props.children).toMatch(/^system\//);
  });

  it('affiche le logo lisible sur le fond actif', async () => {
    const { rerender } = await render(
      <ThemeProvider persist={false} initialMode="light">
        <BrandLogo variant="wordmark" testID="logo" />
      </ThemeProvider>,
    );
    const lightSource = screen.getByTestId('logo').props.source;

    await rerender(
      <ThemeProvider persist={false} initialMode="dark" key="dark">
        <BrandLogo variant="wordmark" testID="logo" />
      </ThemeProvider>,
    );
    // En sombre, le texte noir d'origine disparaîtrait : la variante claire
    // est utilisée.
    expect(screen.getByTestId('logo').props.source).not.toEqual(lightSource);
  });
});
