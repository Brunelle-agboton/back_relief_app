import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { LineChart } from '@/components/ui';

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

function setup(values: (number | null)[]) {
  render(
    <LineChart
      points={values.map((value, index) => ({ label: `J${index}`, value }))}
      max={10}
      accessibilityLabel="Douleur"
      testID="chart"
    />,
  );
  fireEvent(screen.getByTestId('chart'), 'layout', { nativeEvent: { layout: { width: 320 } } });
  // Seul le tracé porte `strokeLinejoin`.
  const lines = screen.UNSAFE_root.findAll(
    (node: any) => typeof node.props.points === 'string' && node.props.strokeLinejoin === 'round',
  );
  return lines.length ? (lines[0].props.points as string).split(' ') : [];
}

describe('LineChart', () => {
  it('relie des relevés séparés par des jours sans valeur', () => {
    expect(setup([4, null, 6, null, 3, null, null])).toHaveLength(3);
  });

  it('ne trace rien pour un relevé unique', () => {
    expect(setup([null, 5, null])).toHaveLength(0);
  });
});
