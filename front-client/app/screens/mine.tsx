import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { Avatar, Button, Card, ScrollScreen, Segmented, SettingRow, Streak, Text } from '@/components/ui';
import { APPEARANCE_OPTIONS } from '@/constants/appearance';
import { openLegalPage } from '@/config/legal';
import { useAuth } from '@/context/AuthContext';
import { makeStyles, useThemeController } from '@/theme';
import type { ThemeMode } from '@/theme';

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
  const { mode, setMode } = useThemeController();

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

      {/*
        Le thème sombre était prêt mais aucun réglage ne permettait de le
        choisir. « Automatique » suit le réglage du téléphone ; le choix est
        mémorisé d'une ouverture à l'autre.
      */}
      <View style={styles.group}>
        <Text variant="h3">Apparence</Text>
        <Segmented<ThemeMode>
          options={APPEARANCE_OPTIONS}
          value={mode}
          onChange={setMode}
          accessibilityLabel="Apparence de l'application"
        />
      </View>

      <View style={styles.group}>
        <Text variant="h3">Informations légales</Text>
        <Card style={styles.rows}>
          {/*
            CONF-03 / CONF-04 : ces pages sont celles déclarées dans les fiches
            des stores. L'application les ouvre au lieu d'en recopier le texte.
          */}
          <SettingRow
            label="Avertissement santé"
            testID="row-disclaimer"
            onPress={() => openLegalPage('disclaimer')}
          />
          <SettingRow
            label="Conditions générales d’utilisation"
            testID="row-terms"
            onPress={() => openLegalPage('terms')}
          />
          <SettingRow
            label="Politique de confidentialité"
            testID="row-privacy"
            last
            onPress={() => openLegalPage('privacy')}
          />
        </Card>
      </View>

      <View style={styles.group}>
        <Text variant="h3">Mes données</Text>
        <Card style={styles.rows}>
          {/* CONF-02 : suppression atteignable en trois interactions. */}
          <SettingRow
            label="Supprimer mon compte"
            testID="row-delete-account"
            last
            onPress={() => router.push('/screens/DeleteAccountScreen')}
          />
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
