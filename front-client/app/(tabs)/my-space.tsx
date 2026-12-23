import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import NextMeetingCard from '@/components/NextMeetingCard';
import { Card, IconButton, ScrollScreen, SettingRow, Text } from '@/components/ui';
import { isEnabled } from '@/config/featureFlags';
import { useAuth } from '@/context/AuthContext';
import useAppointments from '@/hooks/useAppointments';
import { makeStyles, px, useTheme } from '@/theme';

const useStyles = makeStyles((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  section: {
    gap: theme.spacing.xxs,
  },
  rows: {
    paddingVertical: 0,
  },
}));

export default function MySpace() {
  const router = useRouter();
  const styles = useStyles();
  const theme = useTheme();
  const { authState } = useAuth();
  // `sub` est un nombre dans le jeton, le hook attend l'identifiant en texte ;
  // `undefined` doit le rester, c'est ce qui empêche l'appel prématuré.
  const userId = authState.user?.sub != null ? String(authState.user.sub) : undefined;
  const { appointments, loading } = useAppointments(userId, 'user');

  const nextAppointment = appointments
    .filter((a) => new Date(a.start_at) > new Date())
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())[0];

  const handleCancel = () => {
    alert('Rendez-vous annulé');
  };

  return (
    <ScrollScreen>
      {/*
        Titre porté par l'écran, comme sur les autres onglets : le bandeau
        natif blanc est retiré. Le bouton de demande de consultation qu'il
        portait le suit ici, toujours masqué tant que la fonction est coupée.
      */}
      <View style={styles.header}>
        <Text variant="h1" accessibilityRole="header">
          Mon espace
        </Text>
        {isEnabled('asyncConsultation') ? (
          <IconButton
            accessibilityLabel="Envoyer une demande de consultation"
            variant="soft"
            onPress={() => router.push('/teleconsultation/async-request')}
          >
            <FontAwesome name="send" size={px(16)} color={theme.colors.accent} />
          </IconButton>
        ) : null}
      </View>

      {/* La téléconsultation est hors du périmètre V1 : ce bloc reste masqué. */}
      {isEnabled('teleconsultation') ? (
        <View style={styles.section}>
          <Text variant="h3">Mon prochain rendez-vous</Text>

          {loading ? (
            <Text variant="sub">Chargement…</Text>
          ) : nextAppointment?.practitionerProfile ? (
            <NextMeetingCard
              isMeeting={false}
              date={new Date(nextAppointment.start_at).toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
              time={new Date(nextAppointment.start_at).toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              item={{
                id: nextAppointment.id,
                imageUrl: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d',
                location: nextAppointment.practitionerProfile.city,
                name: nextAppointment.practitionerProfile.user?.userName || 'N/A',
                specialty: nextAppointment.practitionerProfile.specialties.join(', '),
              }}
              reason={nextAppointment.notes || ''}
              onCancel={handleCancel}
            />
          ) : (
            <Card>
              <Text variant="sub">Aucun rendez-vous à venir.</Text>
            </Card>
          )}

          <Card style={styles.rows}>
            <SettingRow
              label="Téléconsultation"
              last
              onPress={() =>
                router.push({ pathname: '/teleconsultation/pro-list', params: { article: 5 } })
              }
            />
          </Card>
        </View>
      ) : null}

      {/*
        La pastille de profil qui ouvrait cet écran depuis le bandeau de
        l'accueil a disparu avec ce bandeau : c'est ici qu'on retrouve le
        compte, les informations et les rappels.
      */}
      <View style={styles.section}>
        <Text variant="h3">Mon profil</Text>
        <Card style={styles.rows}>
          <SettingRow
            label="Mon compte et mes réglages"
            testID="row-profile"
            last
            onPress={() => router.push('/screens/mine')}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <Text variant="h3">En savoir plus</Text>
        <Card style={styles.rows}>
          <SettingRow
            label="Articles"
            testID="row-articles"
            last
            onPress={() => router.push('/content-catalog')}
          />
        </Card>
      </View>
    </ScrollScreen>
  );
}
