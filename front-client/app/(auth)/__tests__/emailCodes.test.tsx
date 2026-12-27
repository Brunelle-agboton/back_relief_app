import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AxiosError, type AxiosResponse } from 'axios';
import React from 'react';

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
  useLocalSearchParams: jest.fn(),
}));
jest.mock('@/services/api', () => ({ post: jest.fn() }));

import { useLocalSearchParams, useRouter } from 'expo-router';

import api from '@/services/api';

import ForgotPasswordScreen from '../forgot-password';
import ResetPasswordScreen from '../reset-password';
import VerifyEmailScreen from '../verify-email';

const router = { push: jest.fn(), replace: jest.fn() };
const post = api.post as jest.Mock;
const httpError = (status: number) =>
  new AxiosError('fail', undefined, undefined, undefined, { status } as AxiosResponse);

beforeEach(() => {
  jest.clearAllMocks();
  post.mockReset().mockResolvedValue({});
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ email: 'john@mail.com' });
});

describe('VerifyEmailScreen', () => {
  const submit = async (code: string) => {
    await fireEvent.changeText(screen.getByTestId('email-code'), code);
    await fireEvent.press(screen.getByTestId('verify-email-submit'));
  };

  it('attend un code complet, puis mène à la connexion', async () => {
    await render(<VerifyEmailScreen />);
    await submit('123');
    expect(post).not.toHaveBeenCalled();

    // Un code collé avec une espace est accepté.
    await submit('123 456');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(post).toHaveBeenCalledWith('/auth/verify-email', {
      email: 'john@mail.com',
      code: '123456',
    });
  });

  it("transmet le récapitulatif à la fin de l'inscription", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      fromRegister: 'true',
      email: 'john@mail.com',
      age: '30',
    });
    await render(<VerifyEmailScreen />);
    await submit('123456');
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/register/done',
        params: { email: 'john@mail.com', age: '30' },
      }),
    );
  });

  it('signale un code refusé', async () => {
    post.mockRejectedValue(httpError(400));
    await render(<VerifyEmailScreen />);
    await submit('123456');
    expect(await screen.findByText(/Code incorrect ou expiré/)).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('ne permet de redemander un code qu’après une minute', async () => {
    jest.useFakeTimers();
    try {
      await render(<VerifyEmailScreen />);
      expect(screen.getByTestId('resend-code')).toBeDisabled();
      await act(async () => {
        jest.advanceTimersByTime(61_000);
      });
      await fireEvent.press(screen.getByTestId('resend-code'));
      expect(post).toHaveBeenCalledWith('/auth/resend-verification', { email: 'john@mail.com' });
      expect(screen.getByTestId('resend-code')).toBeDisabled();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('mot de passe oublié', () => {
  it('demande un code puis ouvre la réinitialisation', async () => {
    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('Email'), ' john@mail.com ');
    await fireEvent.press(screen.getByLabelText('Recevoir un code'));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/reset-password',
        params: { email: 'john@mail.com' },
      }),
    );
    expect(post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'john@mail.com' });
  });

  it("affiche une erreur si l'adresse est refusée", async () => {
    post.mockRejectedValue(httpError(400));
    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByPlaceholderText('Email'), 'john');
    await fireEvent.press(screen.getByLabelText('Recevoir un code'));
    expect(await screen.findByText('Adresse e-mail invalide.')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('enregistre le nouveau mot de passe et propose de se connecter', async () => {
    await render(<ResetPasswordScreen />);
    await fireEvent.changeText(screen.getByTestId('email-code'), '123456');
    await fireEvent.changeText(screen.getByPlaceholderText('Nouveau mot de passe'), 'court');
    expect(screen.getByTestId('reset-password-submit')).toBeDisabled();

    await fireEvent.changeText(screen.getByPlaceholderText('Nouveau mot de passe'), 'nouveau-mdp');
    await fireEvent.press(screen.getByTestId('reset-password-submit'));
    expect(await screen.findByText('Mot de passe modifié')).toBeTruthy();
    expect(post).toHaveBeenCalledWith('/auth/reset-password', {
      email: 'john@mail.com',
      code: '123456',
      newPassword: 'nouveau-mdp',
    });

    await fireEvent.press(screen.getByLabelText('Se connecter'));
    expect(router.replace).toHaveBeenCalledWith('/login');
  });
});
