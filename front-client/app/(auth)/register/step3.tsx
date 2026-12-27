import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import {
  Button,
  Checkbox,
  FormMessage,
  OptionRow,
  ScrollScreen,
  Segmented,
  StepHeader,
  StepProgress,
  Text,
} from '@/components/ui';
import {
  ACTIVITY_LEVELS,
  REGISTER_STEP_COUNT,
  SIT_OPTIONS,
  findActivityLevel,
  type ActivityLevelId,
} from '@/constants/registerProfile';
import { openLegalPage } from '@/config/legal';
import { DEFAULT_REMINDER_SETTINGS } from '@/constants/reminderSettings';
import { isAxiosError } from 'axios';

import api from '@/services/api';
import NotificationService from '@/services/NotificationService';
import { getErrorMessage } from '@/utils/errorMessage';
import { makeStyles, px } from '@/theme';
import { toNumber, toText } from '@/utils/searchParams';

const YES_NO = [
  { label: 'Oui', value: true },
  { label: 'Non', value: false },
];

const useStyles = makeStyles((theme) => ({
  section: {
    gap: theme.spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionItem: {
    flex: 1,
  },
  fieldLabel: {
    marginBottom: px(2),
  },
  consents: {
    gap: theme.spacing.sm,
  },
  link: {
    textDecorationLine: 'underline',
  },
}));

export default function RegisterStep3Screen() {
  const router = useRouter();
  const styles = useStyles();
  const { email, password, userName, age, sexe, poids, taille } = useLocalSearchParams();

  const [hourSit, setHourSit] = useState<number | null>(null);
  const [activity, setActivity] = useState<ActivityLevelId | null>(null);
  const [restReminder, setRestReminder] = useState(false);
  const [drinkReminder, setDrinkReminder] = useState(false);
  // CONF-01 : deux consentements distincts, jamais pré-cochés.
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [consentHealthData, setConsentHealthData] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Le niveau d'activité porte les deux champs attendus par l'API.
  const activityLevel = activity ? findActivityLevel(activity) : undefined;

  // Le design conditionne chaque étape à ses réponses. Sans cela l'écran
  // acceptait une soumission vide : l'API recevait `hourSit: 0` et
  // `isExercise: null`, et le récapitulatif n'avait rien à afficher.
  // CONF-01 : sans les deux consentements, aucune base légale au traitement —
  // l'API refuserait d'ailleurs l'inscription (400).
  const canSubmit =
    hourSit !== null && activityLevel !== undefined && acceptTerms && consentHealthData;

  const handleRegister = async () => {
    setSubmitting(true);
    try {
      await api.post('/user/register', {
        email: toText(email),
        password: toText(password),
        userName: toText(userName),
        age: toNumber(age),
        sexe: toText(sexe),
        poids: toNumber(poids),
        taille: toNumber(taille),
        hourSit: Number(hourSit),
        isExercise: activityLevel ? activityLevel.isExercise : null,
        numberTraining: activityLevel ? activityLevel.numberTraining : 0,
        restReminder,
        drinkReminder,
        acceptTerms,
        consentHealthData,
      });

      // Le consentement recueilli ici suffit à faire fonctionner les rappels :
      // le reste du réglage prend les valeurs par défaut, que l'utilisateur
      // affinera dans ses paramètres s'il le souhaite. Un échec de
      // planification ne doit pas faire échouer une inscription déjà validée
      // côté API.
      try {
        await NotificationService.saveSettings({
          ...DEFAULT_REMINDER_SETTINGS,
          enabled: restReminder || drinkReminder,
          pause: restReminder,
          water: drinkReminder,
        });
      } catch (notificationError) {
        console.warn('[rappels] planification impossible :', notificationError);
      }

      router.push({
        pathname: '/verify-email',
        params: {
          fromRegister: 'true',
          email: toText(email),
          age: toText(age),
          poids: toText(poids),
          taille: toText(taille),
          hourSit: String(hourSit),
          activity: activity ?? '',
          remindersEnabled: String(restReminder || drinkReminder),
        },
      });
    } catch (e) {
      if (isAxiosError(e) && e.response?.status === 409) {
        setError('Cette adresse email est déjà utilisée.');
      } else if (isAxiosError(e) && e.response?.status === 400) {
        setError('Vérifiez vos informations et réessayez.');
      } else {
        setError(getErrorMessage(e, "Erreur lors de l'inscription. Réessayez."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <ScrollScreen>
      <StepHeader step={2} count={REGISTER_STEP_COUNT} onBack={handleBack} />
      <StepProgress step={2} count={REGISTER_STEP_COUNT} />

      <View>
        <Text variant="h1">Votre quotidien</Text>
        <Text variant="sub">Ces réponses ajustent la fréquence de vos pauses.</Text>
      </View>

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
          Niveau d'activité physique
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

      <View style={styles.section}>
        <Text variant="meta" style={styles.fieldLabel}>
          Souhaitez-vous activer les rappels :
        </Text>

        <Text variant="bodySm" color="ink2">
          Rappel de pause
        </Text>
        <Segmented
          accessibilityLabel="Rappel de pause"
          value={restReminder}
          onChange={setRestReminder}
          options={[
            { ...YES_NO[0], testID: 'reset-yes' },
            { ...YES_NO[1], testID: 'reset-no' },
          ]}
        />

        <Text variant="bodySm" color="ink2">
          Rappel d'hydratation
        </Text>
        <Segmented
          accessibilityLabel="Rappel d'hydratation"
          value={drinkReminder}
          onChange={setDrinkReminder}
          options={[
            { ...YES_NO[0], testID: 'drink-yes' },
            { ...YES_NO[1], testID: 'drink-no' },
          ]}
        />
      </View>

      <View style={styles.consents}>
        <Checkbox
          testID="consent-terms"
          accessibilityLabel="J'accepte les conditions générales d'utilisation et la politique de confidentialité"
          checked={acceptTerms}
          onPress={() => setAcceptTerms((value) => !value)}
        >
          <Text variant="bodySm">
            J’accepte les{' '}
            <Text
              variant="bodySm"
              color="accent"
              style={styles.link}
              accessibilityRole="link"
              testID="link-terms"
              onPress={() => openLegalPage('terms')}
            >
              conditions générales d’utilisation
            </Text>{' '}
            et la{' '}
            <Text
              variant="bodySm"
              color="accent"
              style={styles.link}
              accessibilityRole="link"
              testID="link-privacy"
              onPress={() => openLegalPage('privacy')}
            >
              politique de confidentialité
            </Text>
            .
          </Text>
        </Checkbox>

        <Checkbox
          testID="consent-health"
          accessibilityLabel="J'accepte le traitement de mes données de santé"
          checked={consentHealthData}
          onPress={() => setConsentHealthData((value) => !value)}
        >
          <Text variant="bodySm">
            J’accepte que Back Relief traite mes données de santé — douleurs ressenties, suivi
            d’hydratation, âge, sexe, poids et taille — pour adapter mes pauses actives et mon
            suivi. Je peux retirer ce consentement à tout moment en supprimant mon compte.
          </Text>
        </Checkbox>
      </View>

      <FormMessage message={error} testID="step3-error" />

      <View style={styles.actions}>
        <View style={styles.actionItem}>
          <Button
            accessibilityLabel="Précédent"
            title="Précédent"
            variant="secondary"
            size="lg"
            block
            onPress={handleBack}
          />
        </View>
        <View style={styles.actionItem}>
          <Button
            accessibilityLabel="Suivant"
            title="Suivant"
            size="lg"
            block
            disabled={!canSubmit}
            loading={submitting}
            onPress={handleRegister}
          />
        </View>
      </View>
    </ScrollScreen>
  );
}
