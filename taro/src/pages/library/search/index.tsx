import { useState, useEffect } from 'react';
import { View, Text, ScrollView, RichText } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { searchClassics } from '../../../../../lib/classics';
import { getBookBySlug } from '../../../../../lib/classics';
import type { SearchHit } from '../../../../../lib/classics/types';
import BackNav from '../../../components/BackNav/index';
import './index.css';

function snippetToHtml(snippet: string): string {
  return snippet.replace(/<mark>/g, '<span style="color:#d4a843;font-weight:600">')
    .replace(/<\/mark>/g, '</span>');
}

export default function LibrarySearchPage() {
  const params = Taro.getCurrentInstance()?.router?.params as { q?: string };
  const query = decodeURIComponent(params?.q || '');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (query) {
      const hits = searchClassics(query, 50);
      setResults(hits);
    }
    setLoading(false);
  }, [query]);

  const getChapterLink = (hit: SearchHit) => {
    const book = getBookBySlug(hit.bookSlug);
    if (!book) return '';
    for (let i = 0; i < book.chapters.length; i++) {
      const ch = book.chapters[i];
      const hasPara = ch.paragraphs.find(p => p.id === hit.paragraphId);
      if (hasPara) {
        return `/pages/library/chapter/index?slug=${hit.bookSlug}&chapter=${i}`;
      }
    }
    return '';
  };

  return (
    <ScrollView className="page ls-page" scrollY>
      <BackNav title="全文搜索" />

      {loading ? (
        <View className="ls-loading"><Text>搜索中...</Text></View>
      ) : results.length === 0 ? (
        <View className="ls-empty"><Text>无搜索结果</Text></View>
      ) : (
        <View className="ls-results">
          <Text className="ls-count">找到 {results.length} 条结果</Text>
          {results.map((hit, i) => (
            <View key={i} className="ls-hit" onClick={() => {
              const link = getChapterLink(hit);
              if (link) Taro.navigateTo({ url: link });
            }}>
              <Text className="ls-hit-book">{hit.bookTitle} · {hit.chapterTitle}</Text>
              <RichText className="ls-hit-snippet" nodes={snippetToHtml(hit.snippet)} />
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
