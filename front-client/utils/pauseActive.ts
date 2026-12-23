import type { TintName } from '@/theme';
import type { Program, ProgramLine } from '@/interfaces/types';

/**
 * Teintes que la maquette fait alterner d'une vignette à l'autre. Le choix est
 * déterministe pour qu'une liste ne change pas de couleurs à chaque rendu.
 */
const TINTS: readonly TintName[] = ['t1', 't4', 't3', 't2', 't5'];

export function tintForIndex(index: number): TintName {
  return TINTS[((index % TINTS.length) + TINTS.length) % TINTS.length];
}

/** Durée d'un exercice telle que l'étiquette de la maquette l'affiche. */
export function formatSeconds(seconds: number | undefined | null): string | undefined {
  if (!Number.isFinite(seconds as number) || (seconds as number) <= 0) return undefined;
  const total = Math.round(seconds as number);
  if (total < 60) return `${total} s`;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

/** Durée totale d'un programme, en secondes. */
export function programSeconds(lines: ProgramLine[] | undefined): number {
  return (lines ?? []).reduce((sum, line) => sum + (line.duration ?? 0), 0);
}

/**
 * Sous-titre d'un programme — « 5 exercices · 8 min ». Un programme sans durée
 * renseignée n'affiche que son nombre d'exercices, plutôt qu'un « 0 min » faux.
 */
export function programMeta(program: Pick<Program, 'lines'>): string {
  const count = (program.lines ?? []).length;
  const label = `${count} exercice${count > 1 ? 's' : ''}`;
  const seconds = programSeconds(program.lines);
  if (seconds <= 0) return label;
  return `${label} · ${Math.max(1, Math.round(seconds / 60))} min`;
}

/** Recherche insensible à la casse et aux accents. */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesQuery(query: string, ...fields: (string | undefined)[]): boolean {
  const needle = normalize(query);
  if (!needle) return true;
  return fields.some((field) => field && normalize(field).includes(needle));
}

/**
 * Programme proposé quand un rappel de pause est touché : le premier favori
 * qui contient des exercices, sinon le premier programme du catalogue qui en
 * contient. `undefined` si aucun ne convient.
 */
export function suggestProgram(
  programs: Program[],
  favoriteIds: string[],
): Program | undefined {
  const playable = programs.filter((program) => (program.lines ?? []).length > 0);
  return (
    playable.find((program) => favoriteIds.includes(String(program.id))) ?? playable[0]
  );
}

/** « 5 exercices · 8 min · Assis » : la catégorie vient du premier exercice. */
export function programSummary(program: Program): string {
  const category = program.lines?.[0]?.exercise?.category;
  const label = category ? category.charAt(0).toUpperCase() + category.slice(1) : undefined;
  return [programMeta(program), label].filter(Boolean).join(' · ');
}

