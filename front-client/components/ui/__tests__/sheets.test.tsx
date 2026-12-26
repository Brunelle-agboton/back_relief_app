import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text as RNText } from 'react-native';

import { HydrationSheet } from '@/components/HydrationSheet';
import { MAX_DAILY_GLASSES } from '@/constants/dailyCounters';
import { BottomSheet, Screen, ScrollScreen, Stepper } from '@/components/ui';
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

/** Aplatit un style React Native, qui peut être un tableau imbriqué. */
function flatten(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return style.reduce<Record<string, unknown>>(
      (acc, entry) => ({ ...acc, ...flatten(entry) }),
      {},
    );
  }
  return (style ?? {}) as Record<string, unknown>;
}

describe('Screen', () => {
  it('plafonne et centre la colonne de contenu', async () => {
    // Sans plafond, une tablette étire chaque ligne de texte sur toute la
    // largeur de l'écran.
    await render(
      <Screen testID="screen">
        <RNText>contenu</RNText>
      </Screen>,
    );

    const column = screen.getByTestId('screen').props.children.props.style;
    expect(flatten(column).maxWidth).toBe(theme.layout.maxContentWidth);
    expect(flatten(column).alignSelf).toBe('center');
  });

  it('laisse le fond du thème occuper toute la largeur', async () => {
    await render(<Screen testID="screen" />);

    const root = flatten(screen.getByTestId('screen').props.style);
    expect(root.backgroundColor).toBe(theme.colors.bg);
    expect(root.maxWidth).toBeUndefined();
  });

  it('applique le même plafond à la variante défilante', async () => {
    await render(
      <ScrollScreen testID="scroll">
        <RNText>contenu</RNText>
      </ScrollScreen>,
    );

    const content = flatten(screen.getByTestId('scroll').props.contentContainerStyle);
    expect(content.maxWidth).toBe(theme.layout.maxContentWidth);
    expect(content.alignSelf).toBe('center');
  });
});

describe('Stepper', () => {
  it('borne la valeur entre le minimum et le maximum', async () => {
    const onChange = jest.fn();
    await render(
      <Stepper value={5} onChange={onChange} max={5} accessibilityLabel="Verres" />,
    );

    await fireEvent.press(screen.getByLabelText('Ajouter'));
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText('Retirer'));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('désactive le retrait à zéro plutôt que de le masquer', async () => {
    const onChange = jest.fn();
    await render(
      <Stepper value={0} onChange={onChange} max={5} accessibilityLabel="Verres" />,
    );

    const minus = screen.getByLabelText('Retirer');
    expect(minus.props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(minus);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('expose le total au lecteur d’écran', async () => {
    await render(
      <Stepper value={3} onChange={jest.fn()} max={5} unit="verres" accessibilityLabel="Verres bus" />,
    );

    const value = screen.getByLabelText('Verres bus');
    expect(value.props.accessibilityValue).toEqual({ min: 0, max: 5, now: 3 });
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('/ 5 verres')).toBeTruthy();
  });
});

describe('BottomSheet', () => {
  it('ne monte rien tant qu’elle est fermée', async () => {
    await render(
      <BottomSheet visible={false} title="Hydratation" onClose={jest.fn()}>
        <RNText>corps</RNText>
      </BottomSheet>,
    );

    expect(screen.queryByText('corps')).toBeNull();
  });

  it('ferme par le voile comme par la croix', async () => {
    const onClose = jest.fn();
    await render(
      <BottomSheet visible title="Hydratation" meta="Aujourd'hui" onClose={onClose}>
        <RNText>corps</RNText>
      </BottomSheet>,
    );

    expect(screen.getByText('Hydratation')).toBeTruthy();
    expect(screen.getByText("Aujourd'hui")).toBeTruthy();

    // Le voile et la croix portent le même intitulé : les deux ferment.
    const closers = screen.getAllByLabelText('Fermer');
    expect(closers).toHaveLength(2);
    for (const node of closers) await fireEvent.press(node);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('n’affiche de bouton de validation que si on peut valider', async () => {
    const { rerender } = await render(
      <BottomSheet visible title="Hydratation" onClose={jest.fn()} />,
    );
    expect(screen.queryByText('Enregistrer')).toBeNull();

    await rerender(
      <BottomSheet visible title="Hydratation" onClose={jest.fn()} onSave={jest.fn()} />,
    );
    expect(screen.getByText('Enregistrer')).toBeTruthy();
  });
});

describe('HydrationSheet', () => {
  const setup = async (props: Partial<React.ComponentProps<typeof HydrationSheet>> = {}) => {
    const onSave = jest.fn();
    const utils = await render(
      <HydrationSheet
        visible
        value={3}
        goal={5}
        onClose={jest.fn()}
        onSave={onSave}
        {...props}
      />,
    );
    return { onSave, ...utils };
  };

  it('annonce l’objectif en verres et en litres', async () => {
    await setup();
    expect(screen.getByText("Aujourd'hui · objectif 5 verres (1,25 L)")).toBeTruthy();
  });

  it('enregistre un total, pas un incrément', async () => {
    const { onSave } = await setup();

    await fireEvent.press(screen.getByLabelText('Ajouter'));
    await fireEvent.press(screen.getByText('Enregistrer'));

    expect(onSave).toHaveBeenCalledWith(4);
  });

  it('règle le total en touchant un verre', async () => {
    const { onSave } = await setup();

    await fireEvent.press(screen.getByLabelText('Régler à 1 verre'));
    await fireEvent.press(screen.getByText('Enregistrer'));

    expect(onSave).toHaveBeenCalledWith(1);
  });

  it('laisse dépasser l’objectif', async () => {
    const { onSave } = await setup({ value: 5 });
    expect(screen.getByText('Objectif du jour atteint')).toBeTruthy();

    await fireEvent.press(screen.getByText('+ 500 ml'));
    await fireEvent.press(screen.getByLabelText('Ajouter'));
    await fireEvent.press(screen.getByText('Enregistrer'));

    expect(onSave).toHaveBeenCalledWith(8);
  });

  it('plafonne les raccourcis au maximum saisissable', async () => {
    const { onSave } = await setup({ value: 19 });

    await fireEvent.press(screen.getByText('+ 500 ml'));
    expect(screen.getByText('Maximum de 20 verres atteint')).toBeTruthy();
    expect(screen.getByRole('button', { name: '+ 500 ml' })).toBeDisabled();
    await fireEvent.press(screen.getByText('Enregistrer'));

    expect(onSave).toHaveBeenCalledWith(20);
  });

  it('ajoute deux verres avec « + 500 ml »', async () => {
    const { onSave } = await setup({ value: 1 });

    await fireEvent.press(screen.getByText('+ 500 ml'));
    await fireEvent.press(screen.getByText('Enregistrer'));

    expect(onSave).toHaveBeenCalledWith(3);
  });

  it('grise les raccourcis une fois le maximum du jour atteint', async () => {
    // Le total peut dépasser l'objectif (règle de c6c9035 / 78c2285) ; seules
    // les puces au maximum quotidien sont désactivées. Ce test vérifiait
    // auparavant une désactivation dès l'objectif, règle abandonnée.
    const { onSave } = await setup({ value: MAX_DAILY_GLASSES });

    for (const id of ['chip-one-glass', 'chip-half-litre']) {
      const chip = screen.getByTestId(id);
      expect(chip.props.accessibilityState.disabled).toBe(true);
      await fireEvent.press(chip);
    }

    await fireEvent.press(screen.getByText('Enregistrer'));
    expect(onSave).toHaveBeenCalledWith(MAX_DAILY_GLASSES);
  });

  it('borne « + 500 ml » au maximum du jour', async () => {
    const { onSave } = await setup({ value: MAX_DAILY_GLASSES - 1 });

    await fireEvent.press(screen.getByTestId('chip-half-litre'));
    await fireEvent.press(screen.getByText('Enregistrer'));
    expect(onSave).toHaveBeenCalledWith(MAX_DAILY_GLASSES);
  });

  it('repart du total serveur à chaque ouverture', async () => {
    const { onSave, rerender } = await setup();

    await fireEvent.press(screen.getByLabelText('Ajouter'));
    await rerender(
      <HydrationSheet
        visible={false}
        value={3}
        goal={5}
        onClose={jest.fn()}
        onSave={onSave}
      />,
    );
    await rerender(
      <HydrationSheet visible value={3} goal={5} onClose={jest.fn()} onSave={onSave} />,
    );

    await fireEvent.press(screen.getByText('Enregistrer'));
    expect(onSave).toHaveBeenCalledWith(3);
  });

  it('remplit autant de verres que le total', async () => {
    await setup({ value: 2 });

    const glasses = screen.getAllByLabelText(/Régler à \d verre/);
    expect(glasses).toHaveLength(5);

    const filled = glasses.filter(
      (glass) => glass.props.accessibilityState?.selected === true,
    );
    expect(filled).toHaveLength(2);
  });
});
