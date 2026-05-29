import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { getBookBySlug } from '../../../../../lib/classics';
import type { Book } from '../../../../../lib/classics/types';
import BackNav from '../../../components/BackNav/index';
import './index.css';

export default function LibraryBookPage() {
  const params = Taro.getCurrentInstance()?.router?.params as { slug?: string };
  const book = getBookBySlug(params?.slug || '') as Book | undefined;

  if (!book) {
    return (
      <View className="page lb-page">
        <View className="lb-not-found"><Text>未找到此书</Text></View>
      </View>
    );
  }

  const totalParagraphs = book.chapters.reduce((s, c) => s + c.paragraphs.length, 0);

  return (
    <ScrollView className="page lb-page" scrollY>
      <BackNav title={book.title} />

      <View className="lb-header">
        <Text className="lb-dynasty">{book.dynasty}</Text>
        <Text className="lb-title">《{book.title}》</Text>
        <Text className="lb-author">{book.author}</Text>
        <Text className="lb-intro">{book.intro}</Text>
        <Text className="lb-stats">{book.chapters.length} 卷 · 约 {book.wordCount} 字 · {totalParagraphs} 段</Text>
      </View>

      <View className="lb-chapters">
        <Text className="lb-section-label">章节目录</Text>
        {book.chapters.map((ch, idx) => (
          <View key={idx} className="lb-chapter-card" onClick={() => Taro.navigateTo({ url: `/pages/library/chapter/index?slug=${book.slug}&chapter=${idx}` })}>
            <Text className="lb-chapter-title">{ch.title}</Text>
            {ch.subtitle && <Text className="lb-chapter-sub">{ch.subtitle}</Text>}
            <Text className="lb-chapter-count">{ch.paragraphs.length} 段</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
