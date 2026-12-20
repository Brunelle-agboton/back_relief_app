import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import NotFoundScreen from '@/app/+not-found';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn(), back: jest.fn() }),
  Stack: { Screen: () => null },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.unmock('@react-navigation/native');

describe('NotFoundScreen', () => {
  it('explique la situation en français et ramène à l’accueil', () => {
    render(<NotFoundScreen />);

    expect(screen.getByText('Page introuvable')).toBeTruthy();
    fireEvent.press(screen.getByTestId('not-found-home'));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
