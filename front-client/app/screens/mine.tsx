import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { Avatar, Button, Card, ScrollScreen, SettingRow, Streak, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  identity: {
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  group: {
    gap: theme.spacing.xxs,
  },
  // `.pa-card` resserrée : les lignes portent déjà leur rembourrage vertical.
  rows: {
    paddingVertical: 0,
  },
  logout: {
    marginTop: theme.spacing.sm,
  },
}));

export default function UserProfileScreen() {
  const router = useRouter();
  const styles = useStyles();
  const { authState, logout } = useAuth();

  const email = authState.user?.email;

  return (
    <ScrollScreen>
      <View style={styles.identity}>
        <Avatar name={email} testID="profile-avatar" />
        <Text variant="h2">{email ?? 'Mon compte'}</Text>
        <View style={styles.badges}>
          <Streak days={3} />
        </View>
      </View>

      <View style={styles.group}>
        <Text variant="h3">Mon profil</Text>
        <Card style={styles.rows}>
          <SettingRow
            label="Mon compte"
            testID="row-account"
            onPress={() => router.push('/screens/UserInfos1')}
          />
          <SettingRow
            label="Mes informations"
            testID="row-infos"
            onPress={() => router.push('/screens/UserInfos2')}
          />
          <SettingRow
            label="Rappels de pause"
            testID="row-reminders"
            last
            onPress={() => router.push('/screens/ReminderSettingsScreen')}
          />
        </Card>
      </View>

      <View style={styles.group}>
        <Text variant="h3">Informations légales</Text>
        <Card style={styles.rows}>
          {/*
            Ces deux écrans n'existent pas encore : les lignes restent en
            lecture seule, sans chevron, pour ne pas promettre une navigation
            qui n'aboutirait nulle part.
          */}
          <SettingRow label="CGV et mentions légales" value="Bientôt" />
          <SettingRow label="Politique de confidentialité" value="Bientôt" last />
        </Card>
      </View>

      <View style={styles.logout}>
        <Button
          accessibilityLabel="Se déconnecter"
          title="Se déconnecter"
          variant="secondary"
          size="lg"
          block
          onPress={() => logout()}
        />
      </View>
    </ScrollScreen>
  );
}
