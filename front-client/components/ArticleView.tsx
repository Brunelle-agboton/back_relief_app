import React from 'react';
import { Image, Linking, View } from 'react-native';

import { ScrollScreen, Text } from '@/components/ui';
import type { Article, ArticleBlock, Span } from '@/constants/articles';
import { makeStyles, px } from '@/theme';

const useStyles = makeStyles((theme) => ({
  media: {
    width: '100%',
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  /**
   * Le cadre porte les proportions, l'image le remplit. Posées sur l'image,
   * elles étaient ignorées : React Native donne à une image embarquée la
   * hauteur de son fichier, et l'affiche se perdait dans un cadre trop haut.
   */
  image: {
    width: '100%',
    height: '100%',
  },
  heading: {
    marginTop: theme.spacing.xs,
  },
  list: {
    gap: theme.spacing.xs,
  },
  item: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  bullet: {
    width: px(6),
    height: px(6),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.accent,
    marginTop: px(8),
  },
  itemBody: {
    flex: 1,
    gap: theme.spacing.xxs,
  },
  children: {
    gap: theme.spacing.xxs,
    marginTop: theme.spacing.xxs,
  },
  sources: {
    gap: theme.spacing.xxs,
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
}));

function Spans({ spans }: { spans: Span[] }) {
  return (
    <Text variant="body">
      {spans.map((span, index) =>
        span.strong ? (
          <Text key={index} variant="bodyStrong">
            {span.text}
          </Text>
        ) : (
          span.text
        ),
      )}
    </Text>
  );
}

function ListItem({ label, text }: { label?: string; text: string }) {
  return (
    <Text variant="body">
      {label ? <Text variant="bodyStrong">{text ? `${label} : ` : label}</Text> : null}
      {text}
    </Text>
  );
}

function Block({ block }: { block: ArticleBlock }) {
  const styles = useStyles();

  switch (block.kind) {
    case 'heading':
      return (
        <Text variant="h3" style={styles.heading} accessibilityRole="header">
          {block.text}
        </Text>
      );
    case 'paragraph':
      return <Spans spans={block.spans} />;
    case 'list':
      return (
        <View style={styles.list}>
          {block.items.map((item, index) => (
            <View key={index} style={styles.item}>
              <View style={styles.bullet} />
              <View style={styles.itemBody}>
                <ListItem label={item.label} text={item.text} />
                {item.children ? (
                  <View style={styles.children}>
                    {item.children.map((child, childIndex) => (
                      <View key={childIndex} style={styles.item}>
                        <View style={styles.bullet} />
                        <View style={styles.itemBody}>
                          <ListItem label={child.label} text={child.text} />
                        </View>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      );
    case 'sources':
      return (
        <View style={styles.sources}>
          <Text variant="meta" color="muted">
            Sources
          </Text>
          {block.links.map((link) => (
            <Text
              key={link.url}
              variant="bodySm"
              color="accentDeep"
              accessibilityRole="link"
              onPress={() => Linking.openURL(link.url)}
            >
              {link.label}
            </Text>
          ))}
        </View>
      );
  }
}

/**
 * Affichage d'un article : une affiche en pleine largeur, ou une illustration
 * suivie du texte. L'affiche garde ses proportions — elle était auparavant
 * étirée dans un cadre de hauteur fixe, avec des bandes vides.
 */
export function ArticleView({ article }: { article: Article | undefined }) {
  const styles = useStyles();

  if (!article) {
    return (
      <ScrollScreen>
        <Text variant="sub" color="muted">
          Cet article est introuvable.
        </Text>
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen>
      <Text variant="h1">{article.title}</Text>

      {article.poster ? (
        <View style={[styles.media, { aspectRatio: article.poster.aspectRatio }]}>
          <Image
            source={article.poster.source}
            style={styles.image}
            resizeMode="contain"
            accessible
            accessibilityLabel={article.poster.alt}
            testID="article-poster"
          />
        </View>
      ) : null}

      {article.hero ? (
        <View style={[styles.media, { aspectRatio: article.hero.aspectRatio }]}>
          <Image
            source={article.hero.source}
            style={styles.image}
            resizeMode="contain"
            accessible={false}
          />
        </View>
      ) : null}

      {(article.blocks ?? []).map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </ScrollScreen>
  );
}
