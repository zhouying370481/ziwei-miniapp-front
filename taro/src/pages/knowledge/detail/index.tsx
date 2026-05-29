import { useEffect } from 'react';
import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { ALL_STARS, ALL_TOPICS, getKnowledge, STAR_BRIEF_SEO, SLUG_TO_STAR } from '../../../../../lib/seo/knowledge';
import { enableShareMenu, getShareResult } from '../../../lib/share';
import BannerAd from '../../../components/BannerAd/index';
import { TOPIC_LABEL } from '../../../../../lib/ziwei/db-analysis';
import type { TopicKey } from '../../../../../lib/ziwei/db-analysis';
import './index.css';

function Section({ title, content, gradient }: { title: string; content: string; gradient?: boolean }) {
  if (!content) return null;
  return (
    <View className={`kd-section ${gradient ? 'gold-bg' : ''}`}>
      <Text className="kd-section-label">{title}</Text>
      <Text className="kd-section-text">{content}</Text>
    </View>
  );
}

export default function KnowledgeDetailPage() {
  const params = Taro.getCurrentInstance()?.router?.params as { star?: string; topic?: string };
  const slug = params?.star || '';
  const topic = (params?.topic || 'overview') as TopicKey;
  const star = SLUG_TO_STAR[slug];

  useEffect(() => { enableShareMenu(); }, []);
  Taro.useShareAppMessage(() => getShareResult('knowledge'));
  Taro.useShareTimeline(() => ({ title: '紫微知识库', query: '' }));

  if (!star) {
    return (
      <View className="page kd-page">
        <View className="kd-not-found">
          <Text>内容未找到</Text>
          <Text className="kd-back-link" onClick={() => Taro.navigateBack()}>返回</Text>
        </View>
      </View>
    );
  }

  const data = getKnowledge(star, topic);
  if (!data.exists) {
    return (
      <View className="page kd-page">
        <View className="kd-not-found">
          <Text>{star} · {TOPIC_LABEL[topic]} 暂无内容</Text>
          <Text className="kd-back-link" onClick={() => Taro.navigateBack()}>返回</Text>
        </View>
      </View>
    );
  }

  const otherTopics = ALL_TOPICS.filter(t => t !== topic && getKnowledge(star, t).exists);
  const otherStars = ALL_STARS.filter(s => s !== star && getKnowledge(s, topic).exists);

  return (
    <ScrollView className="page kd-page" scrollY>
      <View className="kd-page-content">
        {/* Breadcrumb */}
        <View className="kd-breadcrumb">
          <Text className="kd-breadcrumb-link" onClick={() => Taro.navigateBack()}>‹ 知识库</Text>
          <View className="kd-breadcrumb-divider" />
          <Text className="kd-breadcrumb-current">{star} · {data.palaceName}宫</Text>
        </View>

        <View className="kd-content">
        {/* Header */}
        <View className="kd-header">
          <Text className="kd-title">{star}入{data.palaceName}宫</Text>
          <Text className="kd-sub">{TOPIC_LABEL[topic]}</Text>
          <Text className="kd-brief">{STAR_BRIEF_SEO[star]}</Text>
        </View>

        {/* Content sections */}
        {data.parsed.dingdiao && <Section title="一句话定调" content={data.parsed.dingdiao} gradient />}
        {data.parsed.lundian && <Section title="核心论断" content={data.parsed.lundian} />}
        {data.parsed.yiju && <Section title="命盘依据" content={data.parsed.yiju} />}
        {data.parsed.chuchu && <Section title="经典出处" content={data.parsed.chuchu} />}

        {/* CTA */}
        <View className="kd-cta" onClick={() => Taro.switchTab({ url: '/pages/chart/index' })}>
          <Text>查看你的命盘 →</Text>
        </View>

        {/* Same star, other topics */}
        {otherTopics.length > 0 && (
          <View className="kd-links">
            <Text className="kd-links-label">{star}其他宫位</Text>
            <View className="kd-link-grid">
              {otherTopics.map(t => {
                const k = getKnowledge(star, t);
                return (
                  <View key={t} className="kd-link-btn" onClick={() => Taro.navigateTo({ url: `/pages/knowledge/detail/index?star=${slug}&topic=${t}` })}>
                    <Text>{k.palaceName} · {TOPIC_LABEL[t]}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Same topic, other stars */}
        {otherStars.length > 0 && (
          <View className="kd-links">
            <Text className="kd-links-label">{TOPIC_LABEL[topic]} · 其他主星</Text>
            <View className="kd-link-grid">
              {otherStars.map(s => {
                const slug2 = Object.entries(SLUG_TO_STAR).find(([, v]) => v === s)?.[0];
                if (!slug2) return null;
                return (
                  <View key={s} className="kd-link-btn" onClick={() => Taro.navigateTo({ url: `/pages/knowledge/detail/index?star=${slug2}&topic=${topic}` })}>
                    <Text>{s}星</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Library link */}
        <View className="kd-library-link" onClick={() => Taro.navigateTo({ url: '/pages/library/index' })}>
          <Text>查阅古籍原典 →</Text>
        </View>
        </View>

        <BannerAd />
      </View>
    </ScrollView>
  );
}
