import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { makeStyles, px, useTheme } from '@/theme';

const useStyles = makeStyles((theme) => ({
  content: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  badge: {
    width: px(64),
    height: px(64),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.accentSoft,
    marginBottom: theme.spacing.xs,
  },
  text: {
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
    marginTop: theme.spacing.md,
  },
}));

/**
 * Page affichée quand un lien mène à un écran qui n'existe pas. Elle était
 * restée en anglais et dans l'ancien style ; elle ramène désormais à
 * l'accueil, qui redirige lui-même vers la connexion si besoin.
 */
export default function NotFoundScreen() {
  const router = useRouter();
  const styles = useStyles();
  const theme = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: 'Page introuvable' }} />
      <Screen centered>
        <View style={styles.content}>
          <View style={styles.badge}>
            <Ionicons name="compass-outline" size={px(30)} color={theme.colors.accentDeep} />
          </View>
          <Text variant="h2" style={styles.text}>
            Page introuvable
          </Text>
          <Text variant="sub" color="muted" style={styles.text}>
            Le lien que vous avez suivi ne mène à aucun écran de l’application.
          </Text>
          <View style={styles.action}>
            <Button
              title="Retour à l’accueil"
              variant="primary"
              size="lg"
              block
              onPress={() => router.replace('/')}
              testID="not-found-home"
            />
          </View>
        </View>
      </Screen>
    </>
  );
}
