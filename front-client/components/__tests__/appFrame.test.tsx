import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { ThemeProvider } from '@/theme';

import { AppFrame, useWindowInsets } from '../AppFrame';

jest.mock('react-native-safe-area-context', () => {
  const { createContext, useContext, createElement } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const Insets = createContext({ top: 24, bottom: 48, left: 0, right: 0 });
  return {
    initialWindowMetrics: {
      frame: { x: 0, y: 0, width: 400, height: 800 },
      insets: { top: 24, bottom: 48, left: 0, right: 0 },
    },
    SafeAreaView: View,
    SafeAreaProvider: ({ initialMetrics, children }: any) =>
      createElement(Insets.Provider, { value: initialMetrics.insets }, children),
    useSafeAreaInsets: () => useContext(Insets),
  };
});

const { useSafeAreaInsets } = jest.requireMock('react-native-safe-area-context');

function Probe() {
  const local = useSafeAreaInsets();
  const root = useWindowInsets();
  return <Text testID="probe">{`${local.top}/${local.bottom} ${root.top}/${root.bottom}`}</Text>;
}

describe('AppFrame', () => {
  it('annule les marges dans le cadre et conserve celles de la fenêtre pour les modales', async () => {
    const { getByTestId } = await render(
      <ThemeProvider>
        <AppFrame>
          <Probe />
        </AppFrame>
      </ThemeProvider>,
    );
    expect(getByTestId('probe').props.children).toBe('0/0 24/48');
  });

  it('retombe sur les marges locales hors du cadre', async () => {
    const { getByTestId } = await render(<Probe />);
    expect(getByTestId('probe').props.children).toBe('24/48 24/48');
  });
});
