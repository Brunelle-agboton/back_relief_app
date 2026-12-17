import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { LEGAL_PAGE_FILES, LEGAL_VERSIONS } from './legal-versions';

const LEGAL_DIR = join(__dirname, '..', '..', 'public', 'legal');
const read = (file: string) => readFileSync(join(LEGAL_DIR, file), 'utf8');

/**
 * CONF-01 / CONF-03 : la version enregistrée sur le compte au moment du
 * consentement doit être celle du texte effectivement publié. Sans ce test,
 * un document modifié sans mise à jour de LEGAL_VERSIONS ferait enregistrer une
 * preuve de consentement fausse.
 */
describe('Pages légales publiques', () => {
  it.each([
    ['terms', LEGAL_PAGE_FILES.terms],
    ['privacy', LEGAL_PAGE_FILES.privacy],
  ] as const)(
    '%s : la page publiée porte la version de LEGAL_VERSIONS',
    (key, file) => {
      expect(read(file)).toContain(
        `data-legal-version="${LEGAL_VERSIONS[key]}"`,
      );
    },
  );

  it('le consentement santé renvoie à une page qui en décrit les catégories', () => {
    const page = read(LEGAL_PAGE_FILES.healthData);
    for (const category of [
      'douleur',
      'hydratation',
      'Âge',
      'poids',
      'taille',
    ]) {
      expect(page).toContain(category);
    }
  });

  it.each([
    'cgu.html',
    'confidentialite.html',
    'avertissement.html',
    'suppression-compte.html',
    'legal.css',
  ])('%s est présent', (file) => {
    expect(existsSync(join(LEGAL_DIR, file))).toBe(true);
  });

  // La page source est servie par l'API : son formulaire doit viser la même
  // origine. Seule la copie GitHub Pages (scripts/build-legal-pages.sh) y
  // inscrit une autre adresse.
  it("la page de suppression vise par défaut l'API qui la sert", () => {
    expect(read('suppression-compte.html')).toContain(
      '<meta name="api-base" content="">',
    );
  });

  // CONF-03 : la politique doit nommer les sous-traitants et le transfert hors Québec.
  it('la politique nomme les sous-traitants et le transfert hors Québec', () => {
    const page = read('confidentialite.html');
    expect(page).toContain('OVHcloud');
    expect(page).toContain('Beauharnois');
    expect(page).toContain('Sentry');
    expect(page).toContain('transfert hors du Québec');
  });

  // CONF-04 : ne jamais promettre de diagnostic ni de résultat thérapeutique.
  it("l'avertissement exclut diagnostic et traitement sans rien promettre", () => {
    const page = read('avertissement.html');
    expect(page).toContain('ne pose pas de diagnostic');
    expect(page).toContain(
      'ne remplace pas l’avis d’un professionnel de santé',
    );
    expect(page).not.toMatch(
      /\b(guérit|guérir|soigne|traite vos|soulage à coup sûr)\b/i,
    );
  });
});
