import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Button, FormMessage, ScrollScreen, Text, TextField } from '@/components/ui';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionItem: {
    flex: 1,
  },
}));

export default function UserInfos1() {
  const router = useRouter();
  const styles = useStyles();

  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  /**
   * Validation seule, sans enregistrement.
   *
   * C'est le comportement d'origine : aucun appel n'a jamais été câblé ici,
   * contrairement à « Mes informations » qui appelle bien `PUT /user/me`. Le
   * bouton valide donc la saisie puis ne fait rien. Repris tel quel pour ne pas
   * inventer un comportement — à câbler une fois le point d'API confirmé.
   */
  const handleSubmit = () => {
    if (!userName || !email || !password) {
      setError('Tous les champs sont obligatoires.');
      return;
    }
    setError('');
  };

  return (
    <ScrollScreen>
      <View>
        <Text variant="h1">Mon compte</Text>
        <Text variant="sub">Vos identifiants de connexion.</Text>
      </View>

      <TextField
        label="Nom d'utilisateur"
        placeholder="Nom d'utilisateur"
        value={userName}
        onChangeText={setUserName}
        autoCapitalize="none"
      />

      <TextField
        label="Adresse e-mail"
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />

      <TextField
        label="Mot de passe"
        placeholder="Mot de passe"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        secureTextEntry
      />

      <FormMessage message={error} testID="account-error" />

      <View style={styles.actions}>
        <View style={styles.actionItem}>
          <Button
            accessibilityLabel="Annuler"
            title="Annuler"
            variant="secondary"
            size="lg"
            block
            onPress={() => router.back()}
          />
        </View>
        <View style={styles.actionItem}>
          <Button
            accessibilityLabel="Enregistrer"
            title="Enregistrer"
            size="lg"
            block
            onPress={handleSubmit}
          />
        </View>
      </View>
    </ScrollScreen>
  );
}
