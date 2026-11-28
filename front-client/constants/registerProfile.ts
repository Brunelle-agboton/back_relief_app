/**
 * Options du parcours d'inscription patient et traduction vers l'API.
 *
 * Ces constantes vivent hors des modules de route : elles sont consommées par
 * l'étape qui les saisit comme par le récapitulatif qui les restitue, et rien
 * n'oblige ces deux écrans à s'importer l'un l'autre.
 *
 * Le design propose des tranches (« moins de 8 h », « 3 à 4 séances »), là où
 * l'API attend des nombres — `hourSit`, `isExercise`, `numberTraining`. La
 * traduction est faite ici, à un seul endroit.
 */

/** Nombre d'étapes du parcours d'inscription patient. */
export const REGISTER_STEP_COUNT = 3;

export interface SitOption {
  /** Valeur transmise à l'API pour `hourSit`. */
  value: number;
  label: string;
  /**
   * Borne haute incluse de la tranche, pour relire une valeur enregistrée.
   * Absente sur la dernière, qui est ouverte.
   */
  upperBound?: number;
}

/**
 * Temps assis par jour.
 *
 * Les valeurs sont représentatives de leur tranche : les bornes ouvertes
 * prennent la valeur entière la plus proche du centre de la tranche, faute de
 * pouvoir transmettre un intervalle à l'API.
 */
export const SIT_OPTIONS: readonly SitOption[] = [
  { value: 7, label: 'Moins de 8 h', upperBound: 7 },
  { value: 9, label: '9 h', upperBound: 9 },
  { value: 10, label: '10 h', upperBound: 10 },
  { value: 12, label: 'Plus de 10 h' },
];

export type ActivityLevelId = 'sedentaire' | 'leger' | 'modere' | 'actif';

export interface ActivityLevel {
  id: ActivityLevelId;
  label: string;
  description: string;
  /** Traduction vers les deux champs attendus par l'API. */
  isExercise: boolean;
  numberTraining: number;
}

/** Niveau d'activité physique hebdomadaire. */
export const ACTIVITY_LEVELS: readonly ActivityLevel[] = [
  {
    id: 'sedentaire',
    label: 'Sédentaire',
    description: 'Peu ou pas de sport',
    isExercise: false,
    numberTraining: 0,
  },
  {
    id: 'leger',
    label: 'Léger',
    description: '1 à 2 séances / semaine',
    isExercise: true,
    numberTraining: 2,
  },
  {
    id: 'modere',
    label: 'Modéré',
    description: '3 à 4 séances / semaine',
    isExercise: true,
    numberTraining: 4,
  },
  {
    id: 'actif',
    label: 'Actif',
    description: '5 séances / semaine ou plus',
    isExercise: true,
    numberTraining: 5,
  },
];

export function findSitOption(value: string): SitOption | undefined {
  return SIT_OPTIONS.find((option) => String(option.value) === value);
}

export function findActivityLevel(id: string): ActivityLevel | undefined {
  return ACTIVITY_LEVELS.find((level) => level.id === id);
}

/**
 * Tranche contenant un nombre d'heures enregistré.
 *
 * L'écran de modification relit des profils créés avant ces tranches, dont les
 * valeurs — 8 h, 14 h — ne correspondent à aucune option. Les refuser
 * afficherait un formulaire vide à un utilisateur qui a bien répondu.
 *
 * La correspondance se fait par intervalle et non par distance : 8 h tombe à
 * égalité entre « Moins de 8 h » et « 9 h », alors que son sens ne laisse
 * aucun doute.
 */
export function sitOptionFor(value: number | undefined): SitOption | undefined {
  if (value === undefined || !Number.isFinite(value)) {
    return undefined;
  }
  return (
    SIT_OPTIONS.find((option) => option.upperBound !== undefined && value <= option.upperBound) ??
    SIT_OPTIONS[SIT_OPTIONS.length - 1]
  );
}

/**
 * Niveau d'activité correspondant à un couple enregistré.
 *
 * Les profils antérieurs portent un nombre libre de séances : on retient le
 * palier qui le contient, plutôt que de perdre la réponse.
 */
export function activityLevelFromApi(
  isExercise: boolean | null | undefined,
  numberTraining: number | undefined,
): ActivityLevel | undefined {
  if (isExercise === null || isExercise === undefined) {
    return undefined;
  }
  if (!isExercise) {
    return findActivityLevel('sedentaire');
  }
  const sessions = Number.isFinite(numberTraining) ? (numberTraining as number) : 0;
  if (sessions <= 2) return findActivityLevel('leger');
  if (sessions <= 4) return findActivityLevel('modere');
  return findActivityLevel('actif');
}
