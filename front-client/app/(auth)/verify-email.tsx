import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { EmailCodeField, getCodeErrorMessage, isCompleteCode } from '@/components/EmailCodeField';
import { Button, FormMessage, ScrollScreen, Text } from '@/components/ui';
import api from '@/services/api';
import { toText } from '@/utils/searchParams';

/**
 * Confirmation de l'adresse e-mail, sans laquelle l'API refuse la connexion.
 *
 * Ouvert à la fin de l'inscription (`fromRegister`, avec les paramètres du
 * récapitulatif, transmis tels quels à l'écran suivant) ou depuis la connexion.
 */
export default function VerifyEmailScreen() {
  const router = useRouter();
  const { fromRegister, ...params } = useLocalSearchParams();
  const email = toText(params.email);

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleVerify = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.post('/auth/verify-email', { email, code });
      if (toText(fromRegister) === 'true') {
        router.replace({ pathname: '/register/done', params });
      } else {
        router.replace('/login');
      }
    } catch (e) {
      setError(getCodeErrorMessage(e));
      // Seulement en cas d'échec : au succès l'écran est en cours de retrait
      // (cf. login.tsx).
      setSubmitting(false);
    }
  };

  return (
    <ScrollScreen centered>
      <View>
        <Text variant="h1">Confirmez votre e-mail</Text>
        <Text variant="sub">
          Saisissez le code à 6 chiffres envoyé à {email} pour activer votre compte.
        </Text>
      </View>

      <EmailCodeField
        email={email}
        value={code}
        onChange={setCode}
        resendUrl="/auth/resend-verification"
      />

      <FormMessage message={error} testID="verify-email-error" />

      <Button
        testID="verify-email-submit"
        accessibilityLabel="Confirmer mon adresse"
        title="Confirmer mon adresse"
        size="lg"
        block
        disabled={!isCompleteCode(code)}
        loading={submitting}
        onPress={handleVerify}
      />
    </ScrollScreen>
  );
}
