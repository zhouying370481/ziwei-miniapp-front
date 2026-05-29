import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { ALL_STARS, ALL_TOPICS, getKnowledge, STAR_BRIEF_SEO, STAR_TO_SLUG } from '../../../../lib/seo/knowledge';
import { TOPIC_LABEL } from '../../../../lib/ziwei/db-analysis';
import OrnamentLine from '../../components/OrnamentLine/index';
import BannerAd from '../../components/BannerAd/index';
import './index.css';

export default function KnowledgePage() {
  return (
    <ScrollView className="page kw-page" scrollY>
      {/* Header */}
      <View className="kw-header">
        <OrnamentLine label="KNOWLEDGE BASE" />
        <Text className="kw-title">紫微斗数知识库</Text>
        <Text className="kw-desc">
          14 主星 × 13 宫位 = <Text className="kw-desc-highlight">{ALL_STARS.length * ALL_TOPICS.length}</Text> 项专题
        </Text>
        <Text className="kw-desc">基于倪海夏《天纪》体系编纂 · 含古籍引证</Text>
      </View>

      {/* 14 Stars grid */}
      <View className="kw-section">
        <Text className="kw-section-label">十四主星</Text>
        <View className="kw-star-grid">
          {ALL_STARS.map(star => (
            <View
              key={star}
              className="kw-star-card"
              onClick={() => Taro.navigateTo({ url: `/pages/knowledge/detail/index?star=${STAR_TO_SLUG[star]}&topic=overview` })}
            >
              <Text className="kw-star-name">{star}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Detail cards */}
      <View className="kw-section kw-detail-section">
        {ALL_STARS.map(star => (
          <View key={star} className="kw-detail-card">
            <View className="kw-detail-header">
              <Text className="kw-detail-star">{star}星</Text>
              <Text className="kw-detail-en">ZI WEI · 14 STARS</Text>
            </View>
            <Text className="kw-detail-brief">{STAR_BRIEF_SEO[star] || ''}</Text>
            <View className="kw-detail-links">
              {ALL_TOPICS.map(t => {
                const k = getKnowledge(star, t);
                if (!k.exists) return null;
                return (
                  <View
                    key={t}
                    className="kw-detail-link"
                    onClick={() => Taro.navigateTo({ url: `/pages/knowledge/detail/index?star=${STAR_TO_SLUG[star]}&topic=${t}` })}
                  >
                    <Text>入{k.palaceName} · {TOPIC_LABEL[t]}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </View>

      <BannerAd />
    </ScrollView>
  );
}
