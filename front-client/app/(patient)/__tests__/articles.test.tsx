import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Linking } from 'react-native';

import ContentCatalog from '@/app/(patient)/content-catalog';
import { ArticleView } from '@/components/ArticleView';
import { findArticle } from '@/constants/articles';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.unmock('expo-router/react-navigation');

beforeEach(() => jest.clearAllMocks());

describe('catalogue', () => {
  it('ouvre l’article touché sur sa route, avec son identifiant', async () => {
    await render(<ContentCatalog />);

    expect(screen.getByText('Hydratation')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('article-110'));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/screens/ArticleHydratation',
      params: { article: '110' },
    });
  });
});

describe('ArticleView', () => {
  it('affiche une affiche avec sa description', async () => {
    await render(<ArticleView article={findArticle('5')} />);

    expect(screen.getByText('Pourquoi prendre des pauses actives ?')).toBeTruthy();
    expect(screen.getByTestId('article-poster').props.accessibilityLabel).toMatch(
      /Pourquoi prendre Paus’Active/,
    );
  });

  it('ne laisse pas l’affiche prendre la hauteur de son fichier', async () => {
    await render(<ArticleView article={findArticle('0')} />);

    // Sans hauteur explicite, le cadre mesurait 1168 points et semblait vide.
    expect(screen.getByTestId('article-poster')).toHaveStyle({ width: '100%', height: '100%' });
  });

  it('met en forme un article rédigé et ouvre ses sources', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<ArticleView article={findArticle('109')} />);

    expect(screen.getByText('Calcul basé sur le poids corporel')).toBeTruthy();
    expect(screen.getByText(/boire entre 1,3 litre et 2 litres/)).toBeTruthy();

    await fireEvent.press(screen.getByText('Cieau'));
    expect(openURL).toHaveBeenCalledWith(expect.stringContaining('cieau.com'));
  });

  it('affiche les sous-listes de l’article sur les moments où boire', async () => {
    await render(<ArticleView article={findArticle('110')} />);
    expect(screen.getByText(/Boire 200 à 300 ml toutes les 20 minutes/)).toBeTruthy();
  });

  it('signale un article introuvable au lieu de rendre un écran vide', async () => {
    await render(<ArticleView article={undefined} />);
    expect(screen.getByText('Cet article est introuvable.')).toBeTruthy();
  });
});
