import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { ArticleCard, ScrollScreen, Text } from '@/components/ui';
import { articleRoute, articleSections } from '@/constants/articles';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  section: {
    gap: theme.spacing.sm,
  },
}));

/** Catalogue des articles, regroupés par rubrique. */
export default function ContentCatalog() {
  const router = useRouter();
  const styles = useStyles();

  return (
    <ScrollScreen>
      {articleSections().map((section) => (
        <View key={section.title} style={styles.section}>
          <Text variant="h2" accessibilityRole="header">
            {section.title}
          </Text>
          {section.articles.map((article) => (
            <ArticleCard
              key={article.id}
              title={article.title}
              subtitle={article.subtitle}
              cover={article.cover}
              testID={`article-${article.id}`}
              onPress={() =>
                router.push({
                  pathname: articleRoute(article),
                  params: { article: article.id },
                })
              }
            />
          ))}
        </View>
      ))}
    </ScrollScreen>
  );
}
