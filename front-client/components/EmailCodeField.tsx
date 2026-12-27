import { isAxiosError } from 'axios';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Button, FormMessage, TextField } from '@/components/ui';
import { useResendCooldown } from '@/hooks/useResendCooldown';
import api from '@/services/api';
import { makeStyles } from '@/theme';
import { getErrorMessage } from '@/utils/errorMessage';

const CODE_LENGTH = 6;

export const isCompleteCode = (code: string) => code.length === CODE_LENGTH;

/** Message d'un échec de validation de code, commun aux deux parcours. */
export function getCodeErrorMessage(error: unknown): string {
  if (isAxiosError(error) && error.response?.status === 400) {
    return 'Code incorrect ou expiré. Vérifiez-le ou demandez-en un nouveau.';
  }
  if (isAxiosError(error) && error.response?.status === 429) {
    return 'Trop de tentatives. Réessayez dans une minute.';
  }
  return getErrorMessage(error, 'Validation impossible. Réessayez.');
}

const useStyles = makeStyles((theme) => ({
  root: {
    gap: theme.spacing.xs,
  },
}));

interface EmailCodeFieldProps {
  email: string;
  value: string;
  onChange: (code: string) => void;
  /** Route de l'API qui envoie un nouveau code. */
  resendUrl: '/auth/resend-verification' | '/auth/forgot-password';
}

/** Saisie du code à 6 chiffres reçu par e-mail, avec demande de renvoi. */
export function EmailCodeField({ email, value, onChange, resendUrl }: EmailCodeFieldProps) {
  const styles = useStyles();
  const { secondsLeft, restart } = useResendCooldown();
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleResend = async () => {
    setResending(true);
    setMessage('');
    setError('');
    try {
      await api.post(resendUrl, { email });
      setMessage('Un nouveau code vient d’être demandé. Le précédent n’est plus valable.');
      restart();
    } catch (e) {
      setError(getErrorMessage(e, 'Envoi impossible. Réessayez dans une minute.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <View style={styles.root}>
      <TextField
        label="Code reçu par e-mail"
        placeholder="123456"
        testID="email-code"
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        hint="Valable 15 minutes. Pensez à vérifier vos courriers indésirables."
      />

      <FormMessage message={error} testID="resend-error" />
      <FormMessage message={message} tone="success" testID="resend-success" />

      <Button
        testID="resend-code"
        accessibilityLabel="Renvoyer le code"
        title={secondsLeft > 0 ? `Renvoyer le code (${secondsLeft} s)` : 'Renvoyer le code'}
        variant="secondary"
        block
        disabled={secondsLeft > 0}
        loading={resending}
        onPress={handleResend}
      />
    </View>
  );
}
