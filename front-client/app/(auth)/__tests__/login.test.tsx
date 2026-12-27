import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { AxiosError, type AxiosResponse } from 'axios';


// Mock des modules de navigation
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
   Link: ({ children, ...props }: any) => <>{children}</>,
}));

jest.mock('expo-router/react-navigation', () => ({
  useNavigation: jest.fn(() => ({
    navigate: jest.fn(),
  })),
}));

// Mock du contexte d'auth (adapter le path à ton projet)
jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    authState: { user: { role: mockRole } },
    // `login` retourne le profil décodé : c'est lui qui pilote la redirection.
    login: jest.fn(() => ({ role: mockRole })),
  }),
}));

// Mock API
   const mockReplace = jest.fn();
   const mockPush = jest.fn();
   // Rôle renvoyé par le mock de `login`, ajustable par test.
   let mockRole: 'user' | 'practitioner' = 'user';
jest.mock('@/services/api', () => ({
  post: jest.fn(),
}));
jest.mock('@/utils/storage', () => ({
  saveToken: jest.fn(),
  saveRefreshToken: jest.fn(),
}));

import api from '@/services/api';
import { saveRefreshToken, saveToken } from '@/utils/storage';
import { useNavigation } from 'expo-router/react-navigation'; // Import useNavigation for mocking
import LoginScreen from '../login';

describe('LoginScreen', () => {

  beforeEach(() => {
      jest.clearAllMocks();
      mockRole = 'user';
       (useNavigation as jest.Mock).mockReturnValue({ navigate: jest.fn() });
  });

  it('affiche le logo et le titre', async () => {
    await render(<LoginScreen />);

    expect(screen.getAllByText('Se connecter')[0]).toBeTruthy();
    expect(screen.getByPlaceholderText('Email')).toBeTruthy();
    expect(screen.getByPlaceholderText('Mot de passe')).toBeTruthy();
  });

  it('navigue vers RegisterStep1Screen quand on clique sur Créer un compte patient', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByText('Créer un compte patient')); // Target the correct text
    expect((useNavigation().navigate as jest.Mock)).toHaveBeenCalledWith('register/step1');
  });

  it('connecte et navigue vers la page pauseActive', async () => {
    (api.post as jest.Mock).mockResolvedValue({ data: { access_token: 'token123', refresh_token: 'refresh123' } });
    await render(<LoginScreen />);

    await fireEvent.changeText(screen.getByPlaceholderText('Email'), 'john@mail.com');
    await fireEvent.changeText(screen.getByPlaceholderText('Mot de passe'), '123456');
    await fireEvent.press(screen.getByTestId('login-button'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/user/login', { email: 'john@mail.com', password: '123456' });
      expect(saveToken).toHaveBeenCalledWith('token123');
      expect(saveRefreshToken).toHaveBeenCalledWith('refresh123');
      expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
    });
  });

  it('laisse le bouton en chargement après la redirection', async () => {
    // Redessiner l'écran pendant son retrait fait planter l'app sur Android.
    (api.post as jest.Mock).mockResolvedValue({ data: { access_token: 'token123' } });
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByTestId('login-button'));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
    expect(screen.getByTestId('login-button').props.accessibilityState.busy).toBe(true);
  });

  it("renvoie un praticien vers l'espace patient tant que proDashboard est désactivé", async () => {
    mockRole = 'practitioner';
    (api.post as jest.Mock).mockResolvedValue({ data: { access_token: 'token123' } });
    await render(<LoginScreen />);

    await fireEvent.changeText(screen.getByPlaceholderText('Email'), 'pro@mail.com');
    await fireEvent.changeText(screen.getByPlaceholderText('Mot de passe'), '123456');
    await fireEvent.press(screen.getByTestId('login-button'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
    });
    expect(mockReplace).not.toHaveBeenCalledWith('/(pro)');
  });

  it("ouvre la confirmation de l'adresse si elle n'a pas été faite", async () => {
    const refused = new AxiosError('fail', undefined, undefined, undefined, {
      status: 403,
      data: { code: 'EMAIL_NOT_VERIFIED' },
    } as AxiosResponse);
    (api.post as jest.Mock).mockRejectedValueOnce(refused).mockResolvedValueOnce({});
    await render(<LoginScreen />);

    await fireEvent.changeText(screen.getByPlaceholderText('Email'), 'john@mail.com');
    await fireEvent.changeText(screen.getByPlaceholderText('Mot de passe'), '123456');
    await fireEvent.press(screen.getByTestId('login-button'));

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/verify-email',
        params: { email: 'john@mail.com' },
      }),
    );
    expect(api.post).toHaveBeenLastCalledWith('/auth/resend-verification', {
      email: 'john@mail.com',
    });
    expect(saveToken).not.toHaveBeenCalled();
  });

  describe('en cas d’échec', () => {
    /** Erreur telle qu'axios la lève, avec ou sans réponse du serveur. */
    const axiosError = (status?: number, userMessage?: string) =>
      Object.assign(
        new AxiosError(
          'fail',
          undefined,
          undefined,
          undefined,
          status ? ({ status } as AxiosResponse) : undefined,
        ),
        { userMessage },
      );

    it.each([
      ['identifiants refusés', axiosError(401), 'Email ou mot de passe incorrect.'],
      [
        'réseau coupé : message préparé par le client API',
        axiosError(undefined, 'Connexion impossible. Vérifiez votre connexion internet.'),
        'Connexion impossible. Vérifiez votre connexion internet.',
      ],
      ['erreur imprévue', new Error('fail'), 'Connexion impossible. Réessayez.'],
    ])('%s', async (_cas, error, message) => {
      (api.post as jest.Mock).mockRejectedValue(error);
      await render(<LoginScreen />);

      await fireEvent.changeText(screen.getByPlaceholderText('Email'), 'john@mail.com');
      await fireEvent.changeText(screen.getByPlaceholderText('Mot de passe'), 'badpass');
      await fireEvent.press(screen.getByTestId('login-button'));

      expect(await screen.findByText(message)).toBeTruthy();
      expect(mockReplace).not.toHaveBeenCalled();
      // Le bouton redevient utilisable pour réessayer.
      expect(screen.getByTestId('login-button').props.accessibilityState.busy).toBe(false);
    });
  });
});
