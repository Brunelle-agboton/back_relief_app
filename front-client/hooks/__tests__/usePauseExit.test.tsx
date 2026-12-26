import { useRouter, Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { usePauseExit } from '@/hooks/usePauseExit';

// Le vrai routeur, et non les doublures du dépôt : les écrans simulent la
// retenue de sortie, si bien qu'eux seuls ne verraient pas une API de
// navigation disparue lors d'une montée de version.
jest.unmock('expo-router');
jest.unmock('expo-router/react-navigation');

const mockQuit = jest.fn();

function PauseScreen() {
  const router = useRouter();
  const [inProgress, setInProgress] = useState(false);
  const [running, setRunning] = useState(false);
  const exit = usePauseExit({ inProgress, running, setRunning, onQuit: mockQuit });

  const button = (testID: string, onPress: () => void) => (
    <Pressable testID={testID} onPress={onPress} />
  );
  return (
    <>
      <Text>{running ? 'lecture' : 'arrêt'}</Text>
      {exit.visible && <Text>Quitter la pause ?</Text>}
      {button('start', () => {
        setInProgress(true);
        setRunning(true);
      })}
      {button('continue', exit.resume)}
      {button('quit', exit.quit)}
      {button('finish', () => {
        exit.allowLeave();
        router.replace('/bilan');
      })}
    </>
  );
}

async function openPause() {
  await renderRouter(
    {
      _layout: () => <Stack />,
      index: () => <Text>Accueil</Text>,
      pause: PauseScreen,
      bilan: () => <Text>Bilan</Text>,
    },
    { initialUrl: '/' },
  );
  await testRouter.push('/pause');
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));
async function goBack() {
  const { router } = require('expo-router');
  await act(async () => router.back());
}

describe('usePauseExit', () => {
  beforeEach(() => mockQuit.mockClear());

  it('laisse partir tant que rien n’est commencé', async () => {
    await openPause();
    await goBack();
    expect(screen).toHavePathname('/');
  });

  it('retient la sortie, suspend la lecture, puis la reprend', async () => {
    await openPause();
    await press('start');
    await goBack();

    expect(screen).toHavePathname('/pause');
    expect(screen.getByText('Quitter la pause ?')).toBeTruthy();
    expect(screen.getByText('arrêt')).toBeTruthy();

    await press('continue');
    expect(screen.queryByText('Quitter la pause ?')).toBeNull();
    expect(screen.getByText('lecture')).toBeTruthy();

    // La retenue reste active après un « Continuer ».
    await goBack();
    expect(screen).toHavePathname('/pause');
  });

  it('quitte vraiment une fois la sortie confirmée', async () => {
    await openPause();
    await press('start');
    await goBack();
    await press('quit');

    expect(screen).toHavePathname('/');
    expect(mockQuit).toHaveBeenCalledTimes(1);
  });

  it('ne demande rien en allant au bilan', async () => {
    await openPause();
    await press('start');
    await press('finish');
    expect(screen).toHavePathname('/bilan');
  });
});
