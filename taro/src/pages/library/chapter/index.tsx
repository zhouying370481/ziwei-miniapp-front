import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { getBookBySlug } from '../../../../../lib/classics';
import type { Book } from '../../../../../lib/classics/types';
import BackNav from '../../../components/BackNav/index';
import './index.css';

export default function LibraryChapterPage() {
  const params = Taro.getCurrentInstance()?.router?.params as { slug?: string; chapter?: string };
  const book = getBookBySlug(params?.slug || '') as Book | undefined;
  const chapterIdx = parseInt(params?.chapter || '0');

  if (!book || !book.chapters[chapterIdx]) {
    return (
      <View className="page lc-page">
        <View className="lc-not-found"><Text>章节未找到</Text></View>
      </View>
    );
  }

  const chapter = book.chapters[chapterIdx];
  const prevChapter = chapterIdx > 0 ? chapterIdx - 1 : null;
  const nextChapter = chapterIdx < book.chapters.length - 1 ? chapterIdx + 1 : null;

  return (
    <ScrollView className="page lc-page" scrollY>
      <BackNav title={chapter.title || '章节'} />

      <View className="lc-header">
        <Text className="lc-book-title">《{book.title}》</Text>
        <Text className="lc-chapter-title">{chapter.title}</Text>
        {chapter.subtitle && <Text className="lc-chapter-sub">{chapter.subtitle}</Text>}
      </View>

      <View className="lc-paragraphs">
        {chapter.paragraphs.map(p => (
          <View key={p.id} className="lc-paragraph" id={p.id}>
            <Text className="lc-paragraph-text">{p.text}</Text>
            {p.translation && <Text className="lc-translation">{p.translation}</Text>}
            {p.niNote && <Text className="lc-ninote">倪师注：{p.niNote}</Text>}
          </View>
        ))}
      </View>

      <View className="lc-nav">
        {prevChapter !== null ? (
          <View className="lc-nav-btn" onClick={() => Taro.redirectTo({ url: `/pages/library/chapter/index?slug=${book.slug}&chapter=${prevChapter}` })}>
            <Text>‹ 上一章</Text>
          </View>
        ) : <View />}
        {nextChapter !== null ? (
          <View className="lc-nav-btn" onClick={() => Taro.redirectTo({ url: `/pages/library/chapter/index?slug=${book.slug}&chapter=${nextChapter}` })}>
            <Text>下一章 ›</Text>
          </View>
        ) : <View />}
      </View>
    </ScrollView>
  );
}
