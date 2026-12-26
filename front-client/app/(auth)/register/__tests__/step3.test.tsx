import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

jest.mock('expo-router/react-navigation', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
  }),
  useRoute: () => ({
    params: {},
  }),
}));

jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
  useLocalSearchParams: jest.fn(),
}));

// Mock de l'API
jest.mock('@/services/api', () => ({
  post: jest.fn(),
  baseURL: 'https://api.example.test/',
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));

jest.mock('@/services/NotificationService', () => ({
  __esModule: true,
  DEFAULT_REMINDER_SETTINGS: {
    enabled: true,
    intervalHours: 2,
    pause: true,
    water: true,
    startTime: '09:00',
    endTime: '18:00',
    pauseDurationMinutes: 5,
    exerciseCount: '3-4',
  },
  default: { saveSettings: jest.fn(() => Promise.resolve()) },
}));

import api from '@/services/api';
import NotificationService from '@/services/NotificationService';
import RegisterStep3Screen from '../step3';

describe('RegisterStep3Screen', () => {
   const mockPush = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (require('expo-router').useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (useLocalSearchParams as jest.Mock).mockReturnValue({
    userName: 'John',
    email: 'john@mail.com',
    password: '123456',
    age: '30',
    sexe: 'Femme',
    poids: '60',
    taille: '170',
  }),
    (api.post as jest.Mock).mockClear();
    // Removed useNavigation and useRoute calls from here
  });

  it('affiche le logo et les champs', async () => {
    const { getByText, getByRole } = await render(<RegisterStep3Screen />);
    expect(getByText(/En moyenne, vous êtes assis/i)).toBeTruthy();
    expect(getByText(/Niveau d'activité physique/i)).toBeTruthy();
    expect(getByText(/Souhaitez-vous activer les rappels/i)).toBeTruthy();
  });

  it('envoie les données et navigue vers LoginScreen', async () => {
    (api.post as jest.Mock).mockResolvedValue({});

    const { getByTestId, getByLabelText } = await render(<RegisterStep3Screen />);
    // Sélectionne "10 h" de temps assis
    await fireEvent.press(getByTestId('sit-10'));
    // Le niveau d'activité porte désormais `isExercise` et `numberTraining` :
    // « Léger » vaut une activité régulière à deux séances par semaine.
    await fireEvent.press(getByTestId('activity-leger'));
    // Sélectionne "Oui" pour rappel de pause
    await fireEvent.press(getByTestId('reset-yes'));
    // Sélectionne "Non" pour rappel d'hydratation
    await fireEvent.press(getByTestId('drink-no'));
    await fireEvent.press(getByTestId('consent-terms'));
    await fireEvent.press(getByTestId('consent-health'));
    // Valide
    await fireEvent.press(getByLabelText('Suivant')); // Changed from 'Valider' to 'Suivant'

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/user/register', expect.objectContaining({
        email: 'john@mail.com',
        password: '123456',
        userName: 'John',
        age: 30,
        sexe: 'Femme',
        poids: 60,
        taille: 170,
        hourSit: 10,
        isExercise: true,
        numberTraining: 2,
        restReminder: true,
        drinkReminder: false,
        acceptTerms: true,
        consentHealthData: true,
      }));
      // Le parcours ne mène plus directement à la connexion : il se termine sur
      // l'écran de confirmation (étape 6/6 du design), d'où l'utilisateur
      // rejoint ensuite la connexion.
      expect(useRouter().push).toHaveBeenCalledWith(
        expect.objectContaining({ pathname: '/register/done' }),
      );
    });
  });

  it('affiche une erreur si l\'API échoue', async () => {
    (api.post as jest.Mock).mockRejectedValue(new Error('fail'));
    const { getByText, findByText, getByTestId } = await render(<RegisterStep3Screen />);
    await fireEvent.press(getByTestId('sit-10'));
    await fireEvent.press(getByTestId('activity-leger'));
    await fireEvent.press(getByTestId('reset-yes'));
    await fireEvent.press(getByTestId('drink-no'));
    await fireEvent.press(getByTestId('consent-terms'));
    await fireEvent.press(getByTestId('consent-health'));
    await fireEvent.press(getByText('Suivant')); // Changed from 'Valider' to 'Suivant'

    expect(await findByText(/Erreur lors de l'inscription/)).toBeTruthy();
  });

  it('refuse une soumission incomplète', async () => {
    // Sans garde, l'API recevait `hourSit: 0` et `isExercise: null`, et le
    // récapitulatif n'avait qu'un tiret à afficher.
    const { getByLabelText, getByTestId } = await render(<RegisterStep3Screen />);

    await fireEvent.press(getByLabelText('Suivant'));
    expect(api.post).not.toHaveBeenCalled();

    // Le temps assis seul ne suffit pas : le niveau d'activité est requis.
    await fireEvent.press(getByTestId('sit-10'));
    await fireEvent.press(getByLabelText('Suivant'));
    expect(api.post).not.toHaveBeenCalled();

    await fireEvent.press(getByTestId('activity-leger'));
    // CONF-01 : les deux consentements sont encore requis.
    expect(getByLabelText('Suivant')).toBeDisabled();
    await fireEvent.press(getByTestId('consent-terms'));
    await fireEvent.press(getByTestId('consent-health'));
    expect(getByLabelText('Suivant')).toBeEnabled();
  });

  it('applique les rappels par défaut selon le consentement recueilli', async () => {
    // L'inscription ne demande qu'un accord : le reste du réglage prend les
    // valeurs par défaut, pour que les rappels fonctionnent immédiatement.
    (api.post as jest.Mock).mockResolvedValue({});
    const { getByTestId, getByLabelText } = await render(<RegisterStep3Screen />);

    await fireEvent.press(getByTestId('sit-10'));
    await fireEvent.press(getByTestId('activity-leger'));
    await fireEvent.press(getByTestId('reset-yes'));
    await fireEvent.press(getByTestId('drink-no'));
    await fireEvent.press(getByTestId('consent-terms'));
    await fireEvent.press(getByTestId('consent-health'));
    await fireEvent.press(getByLabelText('Suivant'));

    await waitFor(() => {
      expect(NotificationService.saveSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          enabled: true,
          pause: true,
          water: false,
          intervalHours: 2,
          startTime: '09:00',
          endTime: '18:00',
        }),
      );
    });
  });

  it("n'échoue pas l'inscription si la planification des rappels échoue", async () => {
    // L'inscription est déjà validée côté API à ce stade : un échec de
    // notification ne doit pas la faire apparaître comme perdue.
    (api.post as jest.Mock).mockResolvedValue({});
    (NotificationService.saveSettings as jest.Mock).mockRejectedValueOnce(new Error('refusé'));
    const { getByTestId, getByLabelText } = await render(<RegisterStep3Screen />);

    await fireEvent.press(getByTestId('sit-10'));
    await fireEvent.press(getByTestId('activity-leger'));
    await fireEvent.press(getByTestId('consent-terms'));
    await fireEvent.press(getByTestId('consent-health'));
    await fireEvent.press(getByLabelText('Suivant'));

    await waitFor(() => {
      expect(useRouter().push).toHaveBeenCalledWith(
        expect.objectContaining({ pathname: '/register/done' }),
      );
    });
  });

  describe('consentements (CONF-01)', () => {
    const fillProfile = async (getByTestId: (id: string) => any) => {
      await fireEvent.press(getByTestId('sit-10'));
      await fireEvent.press(getByTestId('activity-leger'));
    };

    it('présente deux cases distinctes, non pré-cochées', async () => {
      const { getByTestId } = await render(<RegisterStep3Screen />);
      expect(getByTestId('consent-terms')).not.toBeChecked();
      expect(getByTestId('consent-health')).not.toBeChecked();
    });

    it.each([
      ['sans aucune case', []],
      ['avec les seules CGU', ['consent-terms']],
      ['avec le seul consentement santé', ['consent-health']],
    ])("empêche l'inscription %s", async (_label, boxes) => {
      const { getByTestId, getByLabelText } = await render(<RegisterStep3Screen />);
      await fillProfile(getByTestId);
      for (const id of boxes as string[]) await fireEvent.press(getByTestId(id));

      expect(getByLabelText('Suivant')).toBeDisabled();
      await fireEvent.press(getByLabelText('Suivant'));
      expect(api.post).not.toHaveBeenCalled();
    });

    it('ouvre les CGU et la politique de confidentialité', async () => {
      const { openBrowserAsync } = require('expo-web-browser');
      const { getByTestId } = await render(<RegisterStep3Screen />);

      await fireEvent.press(getByTestId('link-terms'));
      await fireEvent.press(getByTestId('link-privacy'));

      expect(openBrowserAsync).toHaveBeenCalledWith('https://api.example.test/legal/cgu');
      expect(openBrowserAsync).toHaveBeenCalledWith(
        'https://api.example.test/legal/confidentialite',
      );
    });
  });
});
