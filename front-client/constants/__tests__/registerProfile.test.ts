import {
  ACTIVITY_LEVELS,
  SIT_OPTIONS,
  activityLevelFromApi,
  findActivityLevel,
  findSitOption,
  sitOptionFor,
} from '../registerProfile';

/**
 * Le parcours d'inscription propose des tranches, l'API stocke des nombres.
 * L'écran de modification fait le chemin inverse, sur des profils parfois
 * créés avant ces tranches : ces cas figent la tolérance aux valeurs héritées.
 */
describe('profil d’inscription', () => {
  it('traduit chaque niveau vers les deux champs de l’API', () => {
    expect(findActivityLevel('sedentaire')).toMatchObject({ isExercise: false, numberTraining: 0 });
    expect(findActivityLevel('leger')).toMatchObject({ isExercise: true, numberTraining: 2 });
    expect(findActivityLevel('modere')).toMatchObject({ isExercise: true, numberTraining: 4 });
    expect(findActivityLevel('actif')).toMatchObject({ isExercise: true, numberTraining: 5 });
  });

  it('retrouve le niveau depuis un profil enregistré', () => {
    for (const level of ACTIVITY_LEVELS) {
      expect(activityLevelFromApi(level.isExercise, level.numberTraining)?.id).toBe(level.id);
    }
  });

  it('rattache une fréquence héritée au palier qui la contient', () => {
    // Les profils antérieurs portent un nombre libre de séances : 1 et 3
    // n'étaient pas des valeurs de palier.
    expect(activityLevelFromApi(true, 1)?.id).toBe('leger');
    expect(activityLevelFromApi(true, 3)?.id).toBe('modere');
    expect(activityLevelFromApi(true, 9)?.id).toBe('actif');
  });

  it('ne devine rien en l’absence de réponse', () => {
    expect(activityLevelFromApi(undefined, undefined)).toBeUndefined();
    expect(activityLevelFromApi(null, 2)).toBeUndefined();
  });

  it('rattache un temps assis hérité à la tranche qui le contient', () => {
    // 8 h et 14 h étaient des options du formulaire précédent. 8 h est à
    // égale distance de deux tranches, mais n'est pas « moins de 8 h ».
    expect(sitOptionFor(8)?.label).toBe('9 h');
    expect(sitOptionFor(14)?.label).toBe('Plus de 10 h');
    expect(sitOptionFor(0)?.label).toBe('Moins de 8 h');
    expect(sitOptionFor(11)?.label).toBe('Plus de 10 h');
  });

  it('retrouve une tranche exacte sans la déplacer', () => {
    for (const option of SIT_OPTIONS) {
      expect(sitOptionFor(option.value)?.value).toBe(option.value);
      expect(findSitOption(String(option.value))?.label).toBe(option.label);
    }
  });

  it('ne devine aucune tranche sans valeur', () => {
    expect(sitOptionFor(undefined)).toBeUndefined();
    expect(sitOptionFor(NaN)).toBeUndefined();
  });
});
