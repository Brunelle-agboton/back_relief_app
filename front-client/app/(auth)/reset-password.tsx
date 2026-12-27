import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { EmailCodeField, getCodeErrorMessage, isCompleteCode } from '@/components/EmailCodeField';
import { Button, FormMessage, ScrollScreen, Text, TextField } from '@/components/ui';
import api from '@/services/api';
import { toText } from '@/utils/searchParams';

/** Longueur minimale exigée par l'API. */
const MIN_PASSWORD_LENGTH = 6;

/** Choix d'un nouveau mot de passe à l'aide du code reçu par e-mail. */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = toText(params.email);

  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleReset = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { email, code, newPassword });
      setDone(true);
    } catch (e) {
      setError(getCodeErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <ScrollScreen centered>
        <View>
          <Text variant="h1">Mot de passe modifié</Text>
          <Text variant="sub">Connectez-vous avec votre nouveau mot de passe.</Text>
        </View>
        <Button
          accessibilityLabel="Se connecter"
          title="Se connecter"
          size="lg"
          block
          onPress={() => router.replace('/login')}
        />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen centered>
      <View>
        <Text variant="h1">Nouveau mot de passe</Text>
        <Text variant="sub">
          Si un compte existe pour {email}, un code à 6 chiffres vient de lui être envoyé.
        </Text>
      </View>

      <EmailCodeField
        email={email}
        value={code}
        onChange={setCode}
        resendUrl="/auth/forgot-password"
      />

      <TextField
        label="Nouveau mot de passe"
        placeholder="Nouveau mot de passe"
        value={newPassword}
        onChangeText={setNewPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        secureTextEntry
        hint={`${MIN_PASSWORD_LENGTH} caractères minimum.`}
      />

      <FormMessage message={error} testID="reset-password-error" />

      <Button
        testID="reset-password-submit"
        accessibilityLabel="Modifier le mot de passe"
        title="Modifier le mot de passe"
        size="lg"
        block
        disabled={!isCompleteCode(code) || newPassword.length < MIN_PASSWORD_LENGTH}
        loading={submitting}
        onPress={handleReset}
      />
    </ScrollScreen>
  );
}
