import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Input, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { ALL_BOOKS, TOTAL_PARAGRAPHS } from '../../../../lib/classics';
import { enableShareMenu, getShareResult } from '../../lib/share';
import OrnamentLine from '../../components/OrnamentLine/index';
import BannerAd from '../../components/BannerAd/index';
import './index.css';

export default function LibraryPage() {
  const [search, setSearch] = useState('');

  useEffect(() => { enableShareMenu(); }, []);
  Taro.useShareAppMessage(() => getShareResult('library'));
  Taro.useShareTimeline(() => ({ title: '紫微古籍文库', query: '' }));

  const doSearch = () => {
    if (search.trim()) {
      Taro.navigateTo({ url: `/pages/library/search/index?q=${encodeURIComponent(search.trim())}` });
    }
  };

  return (
    <ScrollView className="page lib-page" scrollY>
      <View className="lib-hero">
        <OrnamentLine label="LIBRARY · 古籍" />
        <Text className="lib-title">倪师方法论 · 古籍原典库</Text>
        <Text className="lib-sub">收录 {ALL_BOOKS.length} 部古籍 · 共 {TOTAL_PARAGRAPHS} 段精华</Text>
      </View>

      <View className="lib-search">
        <Input
          className="lib-search-input"
          placeholder="搜索古籍全文…"
          value={search}
          onInput={e => setSearch(e.detail.value)}
          confirmType="search"
          onConfirm={doSearch}
        />
        <Button className="lib-search-btn" onClick={doSearch}>搜索</Button>
      </View>

      <View className="lib-book-list">
        {ALL_BOOKS.map(book => (
          <View key={book.slug} className="lib-book-card" onClick={() => Taro.navigateTo({ url: `/pages/library/book/index?slug=${book.slug}` })}>
            <Text className="lib-book-meta">{book.dynasty} · {book.author.split(' ')[0]}</Text>
            <Text className="lib-book-title">《{book.title}》</Text>
            <Text className="lib-book-intro">{book.intro}</Text>
            <Text className="lib-book-stat">
              {book.chapters.length} 章节 · {book.chapters.reduce((s, c) => s + c.paragraphs.length, 0)} 段精华
            </Text>
          </View>
        ))}
      </View>

      <BannerAd />
    </ScrollView>
  );
}
