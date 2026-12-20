import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { ArticleView } from '@/components/ArticleView';
import { findArticle } from '@/constants/articles';
import { toText } from '@/utils/searchParams';

/**
 * Route historique d'article, conservée pour les liens existants : le
 * contenu vient du catalogue (`constants/articles`) et la mise en forme de
 * `ArticleView`, communs à tous les articles.
 */
export default function ArticleScreen() {
  const params = useLocalSearchParams();
  return <ArticleView article={findArticle(toText(params.article))} />;
}
