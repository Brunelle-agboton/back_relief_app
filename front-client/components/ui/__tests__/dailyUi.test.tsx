import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import {
  Avatar,
  IconButton,
  ProgressBar,
  SettingRow,
  StatTile,
  Streak,
  initialsOf,
} from '@/components/ui';
import { MIN_HIT_TARGET } from '@/components/ui';
import { Text } from '@/components/ui';
import { defaultAmbiance, getTheme } from '@/theme';

jest.unmock('@react-navigation/native');

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

describe('Avatar', () => {
  it('ne retient que deux initiales', () => {
    // Au-delà, la pastille devient illisible à 66 pt.
    expect(initialsOf('Marie Dupont')).toBe('MD');
    expect(initialsOf('Jean Pierre Martin')).toBe('JP');
    expect(initialsOf('marie')).toBe('M');
  });

  it('reste lisible sans nom', () => {
    expect(initialsOf(undefined)).toBe('?');
    expect(initialsOf('   ')).toBe('?');
  });

  it('pose les initiales sur l’aplat de marque', () => {
    const theme = getTheme(defaultAmbiance, 'light');
    render(<Avatar name="Marie Dupont" testID="avatar" />);

    expect(screen.getByTestId('avatar')).toHaveStyle({ backgroundColor: theme.colors.accent });
    expect(screen.getByText('MD')).toHaveStyle({ color: theme.colors.onAccent });
  });
});

describe('ProgressBar', () => {
  it('annonce son avancement', () => {
    render(<ProgressBar value={0.6} accessibilityLabel="Pauses du jour" />);

    expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 60,
    });
  });

  it('ramène les valeurs hors bornes', () => {
    // Un ratio calculé peut déborder — 6 pauses sur 5 — ou valoir NaN si le
    // dénominateur manque : la jauge ne doit pas déborder de sa piste.
    const { rerender } = render(<ProgressBar value={1.8} />);
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(100);

    rerender(<ProgressBar value={-1} />);
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(0);

    rerender(<ProgressBar value={NaN} />);
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(0);
  });
});

describe('Streak', () => {
  it('accorde le pluriel', () => {
    const { rerender } = render(<Streak days={1} />);
    expect(screen.getByText('1 jour')).toBeTruthy();

    rerender(<Streak days={3} />);
    expect(screen.getByText('3 jours')).toBeTruthy();
  });
});

describe('SettingRow', () => {
  it('ne promet une navigation que lorsqu’elle existe', () => {
    // Le chevron sur une ligne inerte annonce un écran qui n'existe pas.
    const onPress = jest.fn();
    const { rerender } = render(
      <SettingRow label="Mon compte" onPress={onPress} testID="row" />,
    );

    fireEvent.press(screen.getByTestId('row'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('row').props.accessibilityRole).toBe('button');

    rerender(<SettingRow label="CGV" value="Bientôt" testID="row" />);
    expect(screen.getByTestId('row').props.accessibilityRole).toBeUndefined();
  });

  it('réunit libellé et valeur pour les lecteurs d’écran', () => {
    render(<SettingRow label="Fréquence" value="Toutes les 2 h" onPress={jest.fn()} testID="row" />);
    expect(screen.getByTestId('row').props.accessibilityLabel).toBe('Fréquence : Toutes les 2 h');
  });

  it('respecte la zone tactile minimale', () => {
    render(<SettingRow label="Mon compte" onPress={jest.fn()} testID="row" />);
    expect(screen.getByTestId('row')).toHaveStyle({ minHeight: MIN_HIT_TARGET });
  });
});

describe('StatTile', () => {
  it('réunit la mesure pour les lecteurs d’écran', () => {
    render(<StatTile label="Exercices" value="4" testID="tile" />);
    expect(screen.getByTestId('tile').props.accessibilityLabel).toBe('Exercices : 4');
  });

  it('laisse l’action porter son propre libellé', () => {
    // Avec un bouton à l'intérieur, regrouper la vignette masquerait ce bouton
    // aux technologies d'assistance.
    render(
      <StatTile
        label="Pauses du jour"
        value="3"
        testID="tile"
        action={
          <IconButton accessibilityLabel="Ajouter une pause" size={26}>
            <Text variant="label" color="onAccent">
              +
            </Text>
          </IconButton>
        }
      />,
    );

    expect(screen.getByTestId('tile').props.accessibilityLabel).toBeUndefined();
    expect(screen.getByLabelText('Ajouter une pause')).toBeTruthy();
  });
});

describe('IconButton', () => {
  it('compense les petits diamètres par sa zone tactile', () => {
    // Le design dessine ces boutons à 26 pt, bien en deçà des 44 pt qu'il exige.
    render(
      <IconButton accessibilityLabel="Ajouter" size={26} testID="btn">
        <Text>+</Text>
      </IconButton>,
    );

    const button = screen.getByTestId('btn');
    expect(button.props.hitSlop).toBeGreaterThan(0);
  });

  it('refuse les appuis lorsqu’il est désactivé', () => {
    const onPress = jest.fn();
    render(
      <IconButton accessibilityLabel="Ajouter" disabled onPress={onPress} testID="btn">
        <Text>+</Text>
      </IconButton>,
    );

    fireEvent.press(screen.getByTestId('btn'));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByTestId('btn')).toHaveAccessibilityState({ disabled: true });
  });
});
