import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo } from 'react-native';

import PauseVideoScreen from '@/app/(tabs)/pauseActive/PauseVideoScreen';
import { getPauseSession } from '@/utils/pauseSession';

const mockPost = jest.fn((..._args: unknown[]) => Promise.resolve({ data: {} }));
const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockListeners: ((event: unknown) => void)[] = [];
let mockBlur: (() => void) | undefined;

jest.mock('expo-router', () => {
  const navigation = {
    addListener: (_name: string, listener: (event: unknown) => void) => {
      mockListeners.push(listener);
      return () => undefined;
    },
    dispatch: jest.fn(),
  };
  return {
    useRouter: () => ({ replace: mockReplace, back: mockBack }),
    useLocalSearchParams: () => ({ pauseId: 'mur' }),
    useNavigation: () => navigation,
  };
});

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => () => void) => {
    mockBlur = effect();
  },
}));

jest.mock('@/services/api', () => ({
  __esModule: true,
  default: { post: (...args: unknown[]) => mockPost(...args) },
  baseURL: 'http://example.test/',
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

/** Lecteur factice : on déclenche ses événements à la main. */
class MockPlayer {
  listeners: Record<string, ((payload?: unknown) => void)[]> = {};
  currentTime = 0;
  duration = 60;
  uri = '';
  play = jest.fn();
  pause = jest.fn();
  replaceAsync = jest.fn((source: { uri: string }) => {
    this.uri = source.uri;
    this.currentTime = 0;
    return Promise.resolve();
  });
  addListener(name: string, listener: (payload?: unknown) => void) {
    (this.listeners[name] ??= []).push(listener);
    return {
      remove: () => {
        this.listeners[name] = this.listeners[name].filter((item) => item !== listener);
      },
    };
  }
  emit(name: string, payload?: unknown) {
    [...(this.listeners[name] ?? [])].forEach((listener) => listener(payload));
  }
}
const mockPlayers: MockPlayer[] = [];

jest.mock('expo-video', () => {
  const { useState } = require('react');
  return {
    VideoView: () => null,
    useVideoPlayer: (_source: unknown, setup: (player: unknown) => void) =>
      useState(() => {
        const player = new MockPlayer();
        setup(player);
        mockPlayers.push(player);
        return player;
      })[0],
  };
});

async function open() {
  render(<PauseVideoScreen />);
  await act(async () => {});
}
async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID));
  });
}
async function emit(player: number, name: string, payload?: unknown) {
  await act(async () => {
    mockPlayers[player].emit(name, payload);
  });
}
const posts = (type: string) =>
  mockPost.mock.calls.filter(([, body]) => (body as { type: string }).type === type);

beforeEach(() => {
  jest.clearAllMocks();
  mockPlayers.length = 0;
  mockListeners.length = 0;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

describe('PauseVideoScreen', () => {
  it('charge la première vidéo sans la lancer', async () => {
    await open();
    expect(mockPlayers[0].uri).toMatch(/pauses-actives\/v1\/Recharge-au-mur\/1-Squat-au-mur\.mp4$/);
    expect(mockPlayers[0].play).not.toHaveBeenCalled();
    expect(posts('pause_started')).toHaveLength(0);
  });

  it('précharge puis enchaîne les trois vidéos jusqu’au bilan', async () => {
    await open();
    await press('video-play');
    expect(mockPlayers[0].play).toHaveBeenCalledTimes(1);

    await emit(0, 'timeUpdate', { currentTime: 30 });
    expect(mockPlayers[1].uri).toBe('');
    expect(screen.queryByTestId('video-poster')).toBeNull();
    await emit(0, 'timeUpdate', { currentTime: 51 });
    expect(mockPlayers[1].uri).toMatch(/2-Pompes-au-mur\.mp4$/);
    expect(mockPlayers[1].play).not.toHaveBeenCalled();

    await emit(0, 'playToEnd');
    expect(mockPlayers[1].play).toHaveBeenCalledTimes(1);
    expect(mockPlayers[1].replaceAsync).toHaveBeenCalledTimes(1);
    await emit(1, 'playToEnd');
    expect(mockPlayers[0].uri).toMatch(/3-Elevation-des-bras\.mp4$/);
    await emit(0, 'playToEnd');

    expect(posts('pause_started')).toHaveLength(3);
    expect(posts('pause_completed')).toHaveLength(3);
    expect(getPauseSession().map((entry) => entry.title)).toEqual([
      'Squat au mur',
      'Pompes au mur',
      'Élévation des bras',
    ]);
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/pauseActive/PauseDoneScreen');
  });

  it('ne compte pas un exercice passé', async () => {
    await open();
    await press('video-play');
    await press('video-skip');
    expect(mockPlayers[0].pause).toHaveBeenCalled();
    expect(mockPlayers[1].play).toHaveBeenCalled();
    expect(posts('pause_completed')).toHaveLength(0);

    await press('video-skip');
    await press('video-skip');
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockBack).toHaveBeenCalled();
  });

  it('suspend la vidéo pendant la confirmation de sortie, puis la reprend', async () => {
    await open();
    await press('video-play');
    const event = { preventDefault: jest.fn(), data: { action: { type: 'GO_BACK' } } };
    act(() => mockListeners.forEach((listener) => listener(event)));

    expect(event.preventDefault).toHaveBeenCalled();
    expect(mockPlayers[0].pause).toHaveBeenCalledTimes(1);
    await press('quit-continue');
    expect(mockPlayers[0].play).toHaveBeenCalledTimes(2);
  });

  it('se met en pause quand on change d’onglet', async () => {
    await open();
    await press('video-play');
    act(() => mockBlur?.());
    expect(mockPlayers[0].pause).toHaveBeenCalled();
    expect(screen.getByLabelText('Lancer la vidéo')).toBeTruthy();
  });

  it('signale une vidéo en échec et la recharge à la demande', async () => {
    await open();
    await press('video-play');
    await emit(0, 'statusChange', { status: 'error' });
    expect(screen.getByText(/La vidéo ne se charge pas/)).toBeTruthy();

    await press('video-play');
    expect(mockPlayers[0].replaceAsync).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/La vidéo ne se charge pas/)).toBeNull();
  });

  it('attend un appui entre deux vidéos si les animations sont réduites', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await open();
    await press('video-play');
    await emit(0, 'playToEnd');
    expect(screen.getByText('2 / 3')).toBeTruthy();
    expect(mockPlayers[1].play).not.toHaveBeenCalled();
  });
});
