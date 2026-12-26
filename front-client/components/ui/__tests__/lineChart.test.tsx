import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { LineChart } from '@/components/ui';

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

async function setup(values: (number | null)[]) {
  await render(
    <LineChart
      points={values.map((value, index) => ({ label: `J${index}`, value }))}
      max={10}
      accessibilityLabel="Douleur"
      testID="chart"
    />,
  );
  await fireEvent(screen.getByTestId('chart'), 'layout', { nativeEvent: { layout: { width: 320 } } });
  // Seul le tracé porte `strokeLinejoin` (1 = `round` côté natif). Son attribut
  // `d` vaut « Mx y x y… » : deux nombres par point.
  const lines = screen.container.queryAll(
    (node: any) => node.type === 'RNSVGPath' && node.props.strokeLinejoin === 1,
  );
  const numbers = lines.length ? (lines[0].props.d as string).match(/-?[\d.]+/g) ?? [] : [];
  return numbers.filter((_, index) => index % 2 === 0);
}

describe('LineChart', () => {
  it('relie des relevés séparés par des jours sans valeur', async () => {
    expect(await setup([4, null, 6, null, 3, null, null])).toHaveLength(3);
  });

  it('ne trace rien pour un relevé unique', async () => {
    expect(await setup([null, 5, null])).toHaveLength(0);
  });
});
