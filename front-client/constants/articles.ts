import type { ImageSourcePropType } from 'react-native';

/**
 * Catalogue des articles.
 *
 * Le texte était écrit directement dans le JSX, mis en page à coups de
 * `'\n'` et d'espaces. Il est désormais décrit ici en blocs (titres,
 * paragraphes, listes, sources), et un seul composant le met en forme selon
 * le thème. Le contenu est repris à l'identique.
 *
 * Les identifiants sont ceux qu'employaient déjà les écrans (`article=5`,
 * `article=109`…), pour que les liens existants continuent de fonctionner.
 */

/** Morceau de texte, éventuellement en gras. */
export interface Span {
  text: string;
  strong?: boolean;
}

export type ArticleBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; spans: Span[] }
  | { kind: 'list'; items: { label?: string; text: string; children?: { label?: string; text: string }[] }[] }
  | { kind: 'sources'; links: { label: string; url: string }[] };

export interface Article {
  id: string;
  /** Rubrique du catalogue. */
  section: string;
  title: string;
  /** Sous-titre de la carte du catalogue. */
  subtitle?: string;
  cover: ImageSourcePropType;
  /** Illustration de tête d'un article rédigé. */
  hero?: { source: ImageSourcePropType; aspectRatio: number };
  /**
   * Affiche : l'article tient dans une image. Son rapport largeur / hauteur
   * est fixé ici pour l'afficher sans bandes vides, et `alt` la décrit aux
   * lecteurs d'écran, qui ne lisent pas le texte d'une image.
   */
  poster?: { source: ImageSourcePropType; aspectRatio: number; alt: string };
  blocks?: ArticleBlock[];
}

const DANGERS_ALT =
  "Affiche « Savais-tu ? Les dangers de rester assis trop longtemps » : " +
  "s'asseoir, c'est le nouveau fumer ; une position assise prolongée comprime " +
  'la colonne vertébrale et augmente les douleurs lombaires ; la sédentarité ' +
  "augmente les risques de diabète, d'obésité et de maladies cardiaques ; la " +
  'circulation ralentit. Solution : des pauses actives de 2 à 3 minutes toutes ' +
  'les heures suffisent pour réduire ces risques.';

const dangers = (
  id: string,
  index: number,
  source: ImageSourcePropType,
  aspectRatio: number,
): Article => ({
  id,
  section: 'Les dangers de la position assise',
  title: 'Le savais-tu ?',
  subtitle: `Les dangers de rester assis · affiche ${index} / 4`,
  cover: require('@/assets/images/contenus/Rectangle_102.png'),
  poster: { source, aspectRatio, alt: DANGERS_ALT },
});

export const ARTICLES: readonly Article[] = [
  {
    id: '5',
    section: "Les bénéfices d'une pause active",
    title: 'Pourquoi prendre des pauses actives ?',
    cover: require('@/assets/images/contenus/Rectangle_107.png'),
    poster: {
      source: require('@/assets/images/articles/benefice.png'),
      aspectRatio: 393 / 576,
      alt:
        'Affiche « Pourquoi prendre Paus’Active » : les pauses actives réduisent ' +
        'la fatigue, améliorent la posture, soulagent la douleur, boostent la ' +
        'productivité et préviennent les problèmes de santé liés à la sédentarité.',
    },
  },
  dangers('0', 1, require('@/assets/images/articles/DangerPositionAssise-1.jpg'), 826 / 1168),
  dangers('1', 2, require('@/assets/images/articles/DangerPositionAssise-2.jpg'), 826 / 1168),
  dangers('2', 3, require('@/assets/images/articles/DangerPositionAssise-3.jpg'), 826 / 1167),
  dangers('3', 4, require('@/assets/images/articles/DangerPositionAssise-4.png'), 393 / 573),
  {
    id: '109',
    section: 'Hydratation',
    title: 'Quelle quantité boire ?',
    cover: require('@/assets/images/contenus/Rectangle_109.png'),
    hero: {
      source: require('@/assets/images/contenus/Rectangle_103.png'),
      aspectRatio: 393 / 166,
    },
    blocks: [
      {
        kind: 'paragraph',
        spans: [
          {
            text:
              "La quantité d'eau à boire quotidiennement varie en fonction de plusieurs " +
              "facteurs, tels que le poids corporel, l'activité physique, l'environnement " +
              "et l'état de santé général. Les recommandations générales suggèrent de ",
          },
          { text: "boire entre 1,3 litre et 2 litres d'eau par jour,", strong: true },
          { text: ' mais ces besoins peuvent être ajustés selon les circonstances individuelles.' },
        ],
      },
      { kind: 'heading', text: 'Calcul basé sur le poids corporel' },
      {
        kind: 'paragraph',
        spans: [
          {
            text:
              'Une méthode courante pour estimer les besoins en eau est de multiplier le ' +
              'poids corporel en kilogrammes par ',
          },
          { text: '30 millilitres', strong: true },
          { text: '. Par exemple, une personne pesant 70 kg aurait besoin ' },
          { text: "d'environ 2,1 litres d'eau par jour (70 kg x 30 ml/kg)", strong: true },
          { text: '.' },
        ],
      },
      { kind: 'heading', text: 'Considérations supplémentaires' },
      {
        kind: 'list',
        items: [
          {
            label: 'Alimentation',
            text: "Les aliments riches en eau, tels que les fruits et légumes, contribuent à l'hydratation quotidienne.",
          },
          {
            label: 'Activité physique',
            text: "Une activité physique augmente la perte d'eau par la sueur, nécessitant une consommation accrue pour compenser cette perte.",
          },
          {
            label: 'Environnement',
            text: "Par temps chaud ou humide, le corps perd plus d'eau, ce qui requiert une augmentation de l'apport hydrique.",
          },
          {
            label: 'Santé',
            text: 'Certaines conditions médicales ou traitements peuvent affecter les besoins en eau.',
          },
        ],
      },
      { kind: 'heading', text: 'Conseils pratiques' },
      {
        kind: 'list',
        items: [
          {
            label: 'Écoutez votre corps',
            text:
              "La sensation de soif est un indicateur naturel des besoins en eau. Cependant, il est recommandé de ne pas attendre d'avoir soif pour boire, car la soif peut être un signe que le corps est déjà légèrement déshydraté.",
          },
          {
            label: 'Répartissez votre consommation',
            text:
              "Il est conseillé de boire de l'eau régulièrement tout au long de la journée, en adaptant la quantité en fonction de vos besoins personnels.",
          },
        ],
      },
      {
        kind: 'paragraph',
        spans: [
          {
            text:
              "En conclusion, bien que les recommandations générales fournissent une estimation utile, il est important d'ajuster votre consommation d'eau en fonction de vos besoins individuels et des facteurs mentionnés ci-dessus.",
          },
        ],
      },
      {
        kind: 'sources',
        links: [
          {
            label: 'Cieau',
            url: 'https://www.cieau.com/leau-et-votre-sante/eau-hydratation-et-hygiene/hydratation/boire-trop-deau-peut-il-nuire-a-la-sante/',
          },
          {
            label: 'Eau Eska',
            url: 'https://eaueska.ca/quelle-quantite-deau-devrait-on-boire-chaque-jour-blogue-eska/',
          },
        ],
      },
    ],
  },
  {
    id: '110',
    section: 'Hydratation',
    title: 'À quels moments ?',
    cover: require('@/assets/images/contenus/Rectangle_110.png'),
    hero: {
      source: require('@/assets/images/contenus/Rectangle_104.png'),
      aspectRatio: 393 / 166,
    },
    blocks: [
      { kind: 'heading', text: "Répartition idéale de l'hydratation quotidienne" },
      { kind: 'heading', text: '1. Au réveil' },
      {
        kind: 'list',
        items: [
          { label: 'Pourquoi', text: 'Après une nuit de sommeil, le corps est légèrement déshydraté.' },
          {
            label: 'Recommandation',
            text: 'Boire un verre d’eau (environ 250 ml) dès le matin pour réhydrater l’organisme.',
          },
        ],
      },
      { kind: 'heading', text: '2. Avant et pendant les repas' },
      {
        kind: 'list',
        items: [
          {
            label: 'Pourquoi',
            text: 'Boire de l’eau avant les repas peut aider à la digestion et à la satiété.',
          },
          {
            label: 'Recommandation',
            text: 'Consommer un verre d’eau (250 ml) environ 30 minutes avant chaque repas.',
          },
        ],
      },
      { kind: 'heading', text: '3. Entre les repas' },
      {
        kind: 'list',
        items: [
          {
            label: 'Pourquoi',
            text: 'Maintenir une hydratation constante tout au long de la journée est essentiel.',
          },
          {
            label: 'Recommandation',
            text: 'Boire régulièrement de petites quantités d’eau, par exemple 150 à 200 ml toutes les 2 à 3 heures.',
          },
        ],
      },
      { kind: 'heading', text: '4. Pendant l’activité physique' },
      {
        kind: 'list',
        items: [
          { label: 'Pourquoi', text: 'L’exercice augmente la perte de fluides par la sueur.' },
          {
            label: 'Recommandations',
            text: '',
            children: [
              { label: 'Avant l’exercice', text: 'Boire 500 ml d’eau 2 à 3 heures avant l’activité.' },
              { label: 'Pendant l’exercice', text: 'Boire 200 à 300 ml toutes les 20 minutes.' },
              {
                label: 'Après l’exercice',
                text: 'Remplacer les fluides perdus en buvant environ 500 ml pour chaque 0,5 kg de poids corporel perdu.',
              },
            ],
          },
        ],
      },
      { kind: 'heading', text: '5. En soirée' },
      {
        kind: 'list',
        items: [
          { label: 'Pourquoi', text: 'Éviter les réveils nocturnes pour uriner.' },
          {
            label: 'Recommandation',
            text: 'Réduire la consommation de liquides 1 à 2 heures avant le coucher.',
          },
        ],
      },
      { kind: 'heading', text: 'Conseils pratiques pour rester hydraté' },
      {
        kind: 'list',
        items: [
          {
            label: 'Écoutez votre corps',
            text: 'La sensation de soif est un indicateur fiable de vos besoins en eau.',
          },
          {
            label: 'Surveillez la couleur de votre urine',
            text: 'Une urine claire ou jaune pâle indique une bonne hydratation.',
          },
          {
            label: 'Utilisez des rappels',
            text: 'Des applications ou des alarmes peuvent vous aider à penser à boire régulièrement.',
          },
          {
            label: 'Consommez des aliments riches en eau',
            text: 'Les fruits et légumes comme la pastèque, le concombre et les fraises sont idéaux pour l’hydratation.',
          },
        ],
      },
      {
        kind: 'sources',
        links: [
          {
            label: "Combien d'eau par jour : quelle quantité faut-il boire ?",
            url: 'https://toutpourmasante.fr/combien-deau-par-jour/',
          },
          {
            label: 'Facts on fluids: How to stay hydrated',
            url: 'https://www.canada.ca/en/department-national-defence/corporate/news/regional-news/western-sentinel/2021/08/facts-on-fluids-how-to-stay-hydrated.html',
          },
        ],
      },
    ],
  },
];

export function findArticle(id: string | undefined): Article | undefined {
  return id === undefined ? undefined : ARTICLES.find((article) => article.id === id);
}

/** Rubriques dans l'ordre du catalogue, chacune avec ses articles. */
export function articleSections(): { title: string; articles: Article[] }[] {
  const sections: { title: string; articles: Article[] }[] = [];
  for (const article of ARTICLES) {
    const section = sections.find((entry) => entry.title === article.section);
    if (section) section.articles.push(article);
    else sections.push({ title: article.section, articles: [article] });
  }
  return sections;
}

/** Écran qui affiche l'article : les deux routes historiques sont conservées. */
export function articleRoute(
  article: Article,
): '/screens/ArticleHydratation' | '/screens/ArticlePauseActive' {
  return article.blocks ? '/screens/ArticleHydratation' : '/screens/ArticlePauseActive';
}
