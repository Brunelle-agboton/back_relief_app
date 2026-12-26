import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import {
  ExStep,
  ExTile,
  Heart,
  MediaFrame,
  ProgramTile,
  Ring,
  SearchField,
  Tag,
} from '@/components/ui';
import { PainSheet } from '@/components/PainSheet';
import { defaultAmbiance, getTheme } from '@/theme';

jest.unmock('expo-router/react-navigation');

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(() => Promise.resolve([])),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const theme = getTheme(defaultAmbiance, 'light');

function flatten(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return style.reduce<Record<string, unknown>>(
      (acc, entry) => ({ ...acc, ...flatten(entry) }),
      {},
    );
  }
  return (style ?? {}) as Record<string, unknown>;
}

describe('Tag', () => {
  it('affiche la durée sur la surface du thème', async () => {
    await render(<Tag label="45 s" testID="tag" />);
    expect(screen.getByText('45 s')).toBeTruthy();
    expect(flatten(screen.getByTestId('tag').props.style).backgroundColor).toBe(
      theme.colors.surface,
    );
  });
});

describe('Heart', () => {
  it('nomme ce qu’il met en favori', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(
      <Heart active={false} onPress={onPress} label="Rotation du tronc" testID="heart" />,
    );

    // Le cœur est le seul repère : sans intitulé, un lecteur d'écran
    // n'annoncerait qu'un bouton sans objet.
    const heart = screen.getByTestId('heart');
    expect(heart.props.accessibilityLabel).toBe('Ajouter Rotation du tronc aux favoris');
    expect(heart.props.accessibilityState.selected).toBe(false);

    await fireEvent.press(heart);
    expect(onPress).toHaveBeenCalled();

    await rerender(
      <Heart active onPress={onPress} label="Rotation du tronc" testID="heart" />,
    );
    expect(screen.getByTestId('heart').props.accessibilityLabel).toBe(
      'Retirer Rotation du tronc des favoris',
    );
  });
});

describe('Ring', () => {
  it('expose l’avancement et borne les valeurs hors échelle', async () => {
    const { rerender } = await render(<Ring value={0.25} accessibilityLabel="Minuteur" />);
    expect(screen.getByLabelText('Minuteur').props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 25,
    });

    await rerender(<Ring value={4} accessibilityLabel="Minuteur" />);
    expect(screen.getByLabelText('Minuteur').props.accessibilityValue.now).toBe(100);

    await rerender(<Ring value={Number.NaN} accessibilityLabel="Minuteur" />);
    expect(screen.getByLabelText('Minuteur').props.accessibilityValue.now).toBe(0);
  });
});

describe('ExStep', () => {
  it('annonce le rang, le titre et l’état', async () => {
    await render(<ExStep index={2} title="Rotation du tronc" duration="45 s" done testID="step" />);

    expect(screen.getByTestId('step').props.accessibilityLabel).toBe(
      'Exercice 2, Rotation du tronc, 45 s, terminé',
    );
  });

  it('montre le numéro tant que l’exercice n’est pas fait', async () => {
    await render(<ExStep index={3} title="Assis-Debout" />);
    expect(screen.getByText('3')).toBeTruthy();
  });
});

describe('MediaFrame', () => {
  it('pose l’aplat teinté même sans illustration', async () => {
    // C'est le substitut de la maquette : l'écran reste juste sans vidéo
    // ni image.
    await render(<MediaFrame height={86} tint="t3" testID="media" />);
    expect(flatten(screen.getByTestId('media').props.style).backgroundColor).toBe(
      theme.colors.tints.t3,
    );
  });
});

describe('ExTile', () => {
  it('lance l’exercice sans que le cœur ne déclenche la vignette', async () => {
    const onPress = jest.fn();
    const onToggleFavorite = jest.fn();
    await render(
      <ExTile
        title="Assis-Debout"
        duration="45 s"
        category="Assis"
        onPress={onPress}
        favorite={false}
        onToggleFavorite={onToggleFavorite}
        testID="tile"
      />,
    );

    await fireEvent.press(screen.getByLabelText('Ajouter Assis-Debout aux favoris'));
    expect(onToggleFavorite).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('tile'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('n’affiche pas de cœur sans gestionnaire de favori', async () => {
    await render(<ExTile title="Assis-Debout" testID="tile" />);
    expect(screen.queryByLabelText(/favoris/)).toBeNull();
  });
});

describe('ProgramTile', () => {
  it('annonce le titre et le sous-titre', async () => {
    await render(
      <ProgramTile
        title="Soulagement du bas du dos"
        meta="5 exercices · 8 min"
        onPress={jest.fn()}
        testID="program"
      />,
    );

    expect(screen.getByTestId('program').props.accessibilityLabel).toBe(
      'Soulagement du bas du dos, 5 exercices · 8 min',
    );
  });
});

describe('SearchField', () => {
  it('n’affiche la croix d’effacement que lorsqu’il y a du texte', async () => {
    const onChangeText = jest.fn();
    const { rerender } = await render(
      <SearchField value="" onChangeText={onChangeText} testID="search" />,
    );
    expect(screen.queryByLabelText('Effacer la recherche')).toBeNull();

    await rerender(<SearchField value="yoga" onChangeText={onChangeText} testID="search" />);
    await fireEvent.press(screen.getByLabelText('Effacer la recherche'));
    expect(onChangeText).toHaveBeenCalledWith('');
  });
});

describe('PainSheet', () => {
  const setup = async (props: Partial<React.ComponentProps<typeof PainSheet>> = {}) => {
    const onSave = jest.fn();
    await render(
      <PainSheet
        visible
        zone="Lombaires"
        level={7}
        description="Tire au réveil"
        moment={null}
        onChangeLevel={jest.fn()}
        onChangeDescription={jest.fn()}
        onChangeMoment={jest.fn()}
        onClose={jest.fn()}
        onSave={onSave}
        {...props}
      />,
    );
    return { onSave };
  };

  it('conserve la note et le champ de description', async () => {
    // Contrainte métier : la silhouette nommée et la description restent.
    await setup();

    expect(screen.getByText('Lombaires')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByDisplayValue('Tire au réveil')).toBeTruthy();
  });

  it('colore la note selon le palier du thème', async () => {
    await setup({ level: 2 });
    expect(flatten(screen.getByTestId('pain-level').props.style).color).toBe(
      theme.colors.goodDeep,
    );
  });

  it('propose les trois moments sans en présélectionner', async () => {
    // Un relevé antérieur au champ ne porte pas de moment : le présélectionner
    // inventerait une donnée de santé.
    const onChangeMoment = jest.fn();
    await setup({ onChangeMoment });

    expect(screen.getByText('Quand ?')).toBeTruthy();
    await fireEvent.press(screen.getByText('Après'));
    expect(onChangeMoment).toHaveBeenCalledWith('apres');
  });

  it('enregistre depuis la feuille', async () => {
    const { onSave } = await setup();
    await fireEvent.press(screen.getByText('Enregistrer'));
    expect(onSave).toHaveBeenCalled();
  });
});
