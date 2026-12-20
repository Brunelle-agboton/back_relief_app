import { ARTICLES, articleRoute, articleSections, findArticle } from '@/constants/articles';

describe('catalogue des articles', () => {
  it('conserve les identifiants des liens existants', () => {
    expect(ARTICLES.map((article) => article.id)).toEqual([
      '5',
      '0',
      '1',
      '2',
      '3',
      '109',
      '110',
    ]);
  });

  it('regroupe les articles par rubrique, dans l’ordre', () => {
    expect(articleSections().map((section) => section.title)).toEqual([
      "Les bénéfices d'une pause active",
      'Les dangers de la position assise',
      'Hydratation',
    ]);
  });

  it('distingue les quatre affiches « Le savais-tu ? »', () => {
    // Elles portaient toutes le même titre dans le catalogue, sans rien qui
    // permette de les différencier.
    const subtitles = articleSections()[1].articles.map((article) => article.subtitle);
    expect(new Set(subtitles).size).toBe(4);
  });

  it('décrit chaque affiche aux lecteurs d’écran', () => {
    for (const article of ARTICLES.filter((entry) => entry.poster)) {
      expect(article.poster?.alt.length).toBeGreaterThan(40);
      expect(article.poster?.aspectRatio).toBeGreaterThan(0);
    }
  });

  it('a soit une affiche, soit un texte', () => {
    for (const article of ARTICLES) {
      expect(Boolean(article.poster) !== Boolean(article.blocks)).toBe(true);
    }
  });

  it('envoie chaque article vers sa route historique', () => {
    expect(articleRoute(findArticle('5')!)).toBe('/screens/ArticlePauseActive');
    expect(articleRoute(findArticle('110')!)).toBe('/screens/ArticleHydratation');
  });

  it('ne trouve rien pour un identifiant inconnu', () => {
    expect(findArticle('999')).toBeUndefined();
    expect(findArticle(undefined)).toBeUndefined();
  });
});
