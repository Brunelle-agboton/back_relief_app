import type { ProgramLine } from '@/interfaces/types';

/**
 * Lignes de programme en cours de lecture.
 *
 * Le minuteur est atteint par navigation, et expo-router ne transporte que des
 * chaînes : la séance passe donc par ce relais en mémoire plutôt que par
 * l'URL. Le type explicite remplace le `any[]` d'origine, qui privait les
 * écrans de toute vérification sur les lignes qu'ils lisent.
 */
let programLinesStore: ProgramLine[] = [];

export const setProgramLines = (lines: ProgramLine[]) => {
  programLinesStore = lines;
};

export const getProgramLines = (): ProgramLine[] => programLinesStore;

export const clearProgramLines = () => {
  programLinesStore = [];
};
