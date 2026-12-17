import React, { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, Card, FormMessage, ScrollScreen, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { makeStyles } from '@/theme';

/** Données effacées avec le compte, par cascade en base (CONF-02). */
const DELETED_DATA = [
  'votre profil et vos identifiants',
  'votre âge, votre sexe, votre poids et votre taille',
  'vos relevés de douleur',
  'votre suivi d\u2019hydratation',
  'l\u2019historique de vos pauses actives',
  'vos rappels',
];

const useStyles = makeStyles((theme) => ({
  intro: {
    gap: theme.spacing.xs,
  },
  list: {
    gap: theme.spacing.xxs,
  },
}));

/**
 * CONF-02 : suppression du compte (Apple Guideline 5.1.1(v), RGPD art. 17,
 * Loi 25).
 *
 * Atteignable en trois interactions depuis les réglages : la ligne
 * « Supprimer mon compte », ce bouton, puis la confirmation. La suppression
 * est définitive et la déconnexion immédiate : le jeton d'un compte supprimé
 * n'ouvre plus rien côté API.
 */
export default function DeleteAccountScreen() {
  const styles = useStyles();
  const { logout } = useAuth();

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const deleteAccount = async () => {
    setDeleting(true);
    setError('');
    try {
      await api.delete('/user/me');
      logout();
    } catch {
      setError(
        'La suppression n\u2019a pas abouti. Vérifiez votre connexion et réessayez.',
      );
      setDeleting(false);
    }
  };

  const confirm = () => {
    Alert.alert(
      'Supprimer définitivement votre compte ?',
      'Toutes vos données seront effacées. Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: deleteAccount },
      ],
    );
  };

  return (
    <ScrollScreen>
      <View style={styles.intro}>
        <Text variant="h1">Supprimer mon compte</Text>
        <Text variant="sub">
          La suppression est définitive et immédiate. Elle efface :
        </Text>
      </View>

      <Card>
        <View style={styles.list}>
          {DELETED_DATA.map((item) => (
            <Text key={item} variant="body">
              {`\u2022 ${item}`}
            </Text>
          ))}
        </View>
      </Card>

      <Text variant="sub">
        Aucune de ces données n’est conservée après la suppression. Vous pourrez
        créer un nouveau compte, mais votre historique ne sera pas récupérable.
      </Text>

      <FormMessage message={error} tone="error" testID="delete-account-error" />

      <Button
        accessibilityLabel="Supprimer définitivement mon compte"
        testID="delete-account"
        title="Supprimer définitivement mon compte"
        variant="danger"
        size="lg"
        block
        loading={deleting}
        disabled={deleting}
        onPress={confirm}
      />
    </ScrollScreen>
  );
}
