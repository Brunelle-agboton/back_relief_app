import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import {
  Button,
  FormMessage,
  OptionRow,
  ScrollScreen,
  Segmented,
  Text,
  TextField,
} from '@/components/ui';
import {
  ACTIVITY_LEVELS,
  SIT_OPTIONS,
  activityLevelFromApi,
  findActivityLevel,
  sitOptionFor,
  type ActivityLevelId,
} from '@/constants/registerProfile';
import { getUserId } from '@/context/AuthContext';
import api from '@/services/api';
import { makeStyles, px } from '@/theme';

/** Mêmes libellés et mêmes valeurs qu'à l'inscription : l'API attend ceux-là. */
const SEXE_OPTIONS = [
  { label: 'Homme', value: 'Homme', testID: 'radio-homme' },
  { label: 'Femme', value: 'Femme', testID: 'radio-femme' },
  { label: 'Non-binaire', value: 'Non-binaire', testID: 'radio-nonbinaire' },
] as const;

const useStyles = makeStyles((theme) => ({
  section: {
    gap: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  rowItem: {
    flex: 1,
  },
  fieldLabel: {
    marginBottom: px(2),
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionItem: {
    flex: 1,
  },
}));

export default function UserInfos2() {
  const router = useRouter();
  const styles = useStyles();

  const [sexe, setSexe] = useState('');
  const [age, setAge] = useState('');
  const [taille, setTaille] = useState('');
  const [poids, setPoids] = useState('');
  const [hourSit, setHourSit] = useState<number | null>(null);
  const [activity, setActivity] = useState<ActivityLevelId | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const userId = await getUserId();
      if (!userId) {
        router.replace('/(auth)/login');
        return;
      }
      try {
        /*
         * Le profil est lu sur `GET /user/me`, qui tire l'utilisateur du
         * jeton. L'ancien appel passait `parseInt(userId)` dans l'URL : depuis
         * que les identifiants sont des UUID, cela donnait `user/me/3` ou
         * `user/me/NaN`, refusé par l'API (400), et l'écran n'affichait que
         * son message d'erreur.
         */
        const { data } = await api.get('/user/me');
        setSexe(data.sexe ?? '');
        setAge(data.age != null ? String(data.age) : '');
        setTaille(data.taille != null ? String(data.taille) : '');
        setPoids(data.poids != null ? String(data.poids) : '');
        // Les profils créés avant les tranches portent des valeurs libres :
        // on les rattache plutôt que de présenter un formulaire vide.
        setHourSit(sitOptionFor(data.hourSit)?.value ?? null);
        setActivity(activityLevelFromApi(data.isExercise, data.numberTraining)?.id ?? null);
      } catch (e) {
        console.error(e);
        setError('Impossible de charger vos informations.');
      }
    })();
  }, [router]);

  const activityLevel = activity ? findActivityLevel(activity) : undefined;
  const canSubmit =
    !!sexe && !!age.trim() && !!taille.trim() && !!poids.trim() && hourSit !== null && !!activityLevel;

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.put('/user/me', {
        sexe,
        age: Number(age),
        taille: Number(taille),
        poids: Number(poids),
        hourSit: Number(hourSit),
        isExercise: activityLevel!.isExercise,
        numberTraining: activityLevel!.numberTraining,
      });
      router.back();
    } catch (e) {
      console.error(e);
      setError("L'enregistrement a échoué. Réessayez plus tard.");
      // Seulement en cas d'échec : au succès l'écran est en cours de retrait,
      // et le redessiner pendant l'animation fait planter l'app sur Android.
      setSubmitting(false);
    }
  };

  return (
    <ScrollScreen>
      <View>
        <Text variant="h1">Mes informations</Text>
        <Text variant="sub">Elles ajustent vos recommandations et vos pauses.</Text>
      </View>

      <View style={styles.section}>
        <Text variant="meta" style={styles.fieldLabel}>
          Sexe
        </Text>
        <Segmented
          accessibilityLabel="Sexe"
          value={sexe || null}
          onChange={setSexe}
          options={SEXE_OPTIONS}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.rowItem}>
          <TextField
            label="Poids (kg)"
            placeholder="Poids"
            value={poids}
            onChangeText={setPoids}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.rowItem}>
          <TextField
            label="Âge (ans)"
            placeholder="Âge"
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
          />
        </View>
      </View>

      <TextField
        label="Taille (m)"
        placeholder="Taille"
        value={taille}
        onChangeText={setTaille}
        keyboardType="numeric"
      />

      <View style={styles.section}>
        <Text variant="meta" style={styles.fieldLabel}>
          En moyenne, vous êtes assis
        </Text>
        {SIT_OPTIONS.map((option) => (
          <OptionRow
            key={option.value}
            testID={`sit-${option.value}`}
            label={option.label}
            selected={hourSit === option.value}
            onPress={() => setHourSit(option.value)}
          />
        ))}
      </View>

      <View style={styles.section}>
        <Text variant="meta" style={styles.fieldLabel}>
          Niveau d&apos;activité physique
        </Text>
        {ACTIVITY_LEVELS.map((level) => (
          <OptionRow
            key={level.id}
            testID={`activity-${level.id}`}
            label={level.label}
            description={level.description}
            selected={activity === level.id}
            onPress={() => setActivity(level.id)}
          />
        ))}
      </View>

      <FormMessage message={error} testID="infos-error" />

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
            disabled={!canSubmit}
            loading={submitting}
            onPress={handleSubmit}
          />
        </View>
      </View>
    </ScrollScreen>
  );
}
