import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Button, FormMessage, ScrollScreen, Text, TextField } from '@/components/ui';
import api from '@/services/api';
import { getErrorMessage } from '@/utils/errorMessage';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleForgotPassword = async () => {
    const address = email.trim();
    setSubmitting(true);
    setError('');
    try {
      // L'API répond à l'identique que le compte existe ou non.
      await api.post('/auth/forgot-password', { email: address });
      router.push({ pathname: '/reset-password', params: { email: address } });
    } catch (e) {
      if (isAxiosError(e) && e.response?.status === 400) {
        setError('Adresse e-mail invalide.');
      } else if (isAxiosError(e) && e.response?.status === 429) {
        setError('Trop de demandes. Réessayez dans une minute.');
      } else {
        setError(getErrorMessage(e, "Erreur lors de l'envoi de l'e-mail. Réessayez."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollScreen centered>
      <View>
        <Text variant="h1">Mot de passe oublié</Text>
        <Text variant="sub">
          Renseignez votre adresse e-mail : nous vous enverrons un code de réinitialisation.
        </Text>
      </View>

      <TextField
        label="Adresse e-mail"
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />

      <FormMessage message={error} testID="forgot-password-error" />

      <Button
        accessibilityLabel="Recevoir un code"
        title="Recevoir un code"
        size="lg"
        block
        disabled={!email.trim()}
        loading={submitting}
        onPress={handleForgotPassword}
      />
    </ScrollScreen>
  );
}
