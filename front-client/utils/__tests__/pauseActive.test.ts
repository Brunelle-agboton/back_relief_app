import {
  formatSeconds,
  matchesQuery,
  programMeta,
  programSeconds,
  programSummary,
  suggestProgram,
  tintForIndex,
} from '@/utils/pauseActive';

describe('formatSeconds', () => {
  it('libelle les secondes puis les minutes', () => {
    expect(formatSeconds(45)).toBe('45 s');
    expect(formatSeconds(60)).toBe('1 min');
    expect(formatSeconds(90)).toBe('1 min 30 s');
  });

  it("n'affiche rien plutôt qu'une durée fausse", () => {
    // Une ligne de programme sans durée vaut mieux sans étiquette qu'avec
    // une étiquette « 0 s ».
    expect(formatSeconds(0)).toBeUndefined();
    expect(formatSeconds(undefined)).toBeUndefined();
    expect(formatSeconds(Number.NaN)).toBeUndefined();
  });
});

describe('programMeta', () => {
  it('accorde le pluriel et arrondit les minutes', () => {
    expect(programMeta({ lines: [{ order: 1, duration: 45 } as never] })).toBe(
      '1 exercice · 1 min',
    );
    expect(
      programMeta({
        lines: [
          { order: 1, duration: 240 },
          { order: 2, duration: 240 },
        ] as never,
      }),
    ).toBe('2 exercices · 8 min');
  });

  it('omet la durée quand aucune ligne ne la renseigne', () => {
    expect(programMeta({ lines: [{ order: 1 } as never] })).toBe('1 exercice');
    expect(programMeta({ lines: undefined as never })).toBe('0 exercice');
  });
});

describe('programSeconds', () => {
  it('ignore les lignes sans durée', () => {
    expect(programSeconds([{ order: 1 }, { order: 2, duration: 30 }] as never)).toBe(30);
    expect(programSeconds(undefined)).toBe(0);
  });
});

describe('tintForIndex', () => {
  it('fait alterner les teintes de façon déterministe', () => {
    expect(tintForIndex(0)).toBe(tintForIndex(5));
    expect(tintForIndex(0)).not.toBe(tintForIndex(1));
    expect(tintForIndex(-1)).toBe(tintForIndex(4));
  });
});

describe('matchesQuery', () => {
  it('ignore la casse et les accents', () => {
    expect(matchesQuery('etirement', 'Étirement cervical')).toBe(true);
    expect(matchesQuery('CERVICAL', 'Étirement cervical')).toBe(true);
  });

  it('cherche dans tous les champs fournis', () => {
    expect(matchesQuery('assis', 'Rotation du tronc', 'assis')).toBe(true);
    expect(matchesQuery('mur', 'Rotation du tronc', 'assis')).toBe(false);
  });

  it('laisse tout passer quand la requête est vide', () => {
    expect(matchesQuery('   ', 'quoi que ce soit')).toBe(true);
  });
});

describe('suggestProgram', () => {
  const line = { order: 1, duration: 60, exercise: { id: 'e', title: 'x', image: '', category: 'assis' } };
  const programs = [
    { id: 1, title: 'Vide', image: '', lines: [] },
    { id: 2, title: 'Dos', image: '', lines: [line] },
    { id: 3, title: 'Cou', image: '', lines: [line] },
  ];

  it('propose un programme favori en priorité', () => {
    expect(suggestProgram(programs as never, ['3'])?.title).toBe('Cou');
  });

  it('retombe sur le premier programme jouable', () => {
    // Un programme sans exercice ne peut pas être lancé : il est écarté.
    expect(suggestProgram(programs as never, [])?.title).toBe('Dos');
    expect(suggestProgram(programs as never, ['1'])?.title).toBe('Dos');
  });

  it('ne propose rien sans programme jouable', () => {
    expect(suggestProgram([programs[0]] as never, [])).toBeUndefined();
  });

  it('résume le programme avec sa catégorie', () => {
    expect(programSummary(programs[1] as never)).toBe('1 exercice · 1 min · Assis');
  });
});

