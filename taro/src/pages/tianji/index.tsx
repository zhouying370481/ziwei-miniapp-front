import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { TIANJI_MODULES, TIANJI_STATS, TIANJI_QUOTES, TIANJI_EPISODES } from '../../../../lib/nihai';
import OrnamentLine from '../../components/OrnamentLine/index';
import './index.css';

const STATUS_LABEL: Record<string, string> = {
  active: '已上线',
  preview: '预览中',
  coming: '即将开放',
};

const STATUS_COLOR: Record<string, string> = {
  active: '#10b981',
  preview: '#d4a843',
  coming: '#9db0d0',
};

export default function TianjiPage() {
  const displayedQuotes = TIANJI_QUOTES.slice(0, 4);

  return (
    <ScrollView className="page tj-page" scrollY>
      {/* Hero */}
      <View className="tj-hero">
        <OrnamentLine label="TIAN JI · 天纪" />
        <Text className="tj-hero-title">天纪</Text>
        <Text className="tj-hero-sub">上知天文 · 倪海厦天文术数体系</Text>
        <Text className="tj-hero-desc">紫微斗数、易经六十四卦、堪舆学、推命学、面相学、测字术</Text>
        <View className="tj-stats">
          <View className="tj-stat">
            <Text className="tj-stat-num">{TIANJI_STATS.totalModules}</Text>
            <Text className="tj-stat-label">子模块</Text>
          </View>
          <View className="tj-stat-divider" />
          <View className="tj-stat">
            <Text className="tj-stat-num">{TIANJI_STATS.totalChapters}</Text>
            <Text className="tj-stat-label">章节</Text>
          </View>
          <View className="tj-stat-divider" />
          <View className="tj-stat">
            <Text className="tj-stat-num">{TIANJI_STATS.videoHours}h</Text>
            <Text className="tj-stat-label">视频</Text>
          </View>
        </View>
      </View>

      {/* Modules */}
      <View className="tj-section">
        {TIANJI_MODULES.map(mod => (
          <View
            key={mod.id}
            className={`tj-card ${mod.status === 'coming' ? 'dim' : ''}`}
            onClick={() => {
              if (mod.slug === 'ziwei') {
                Taro.switchTab({ url: '/pages/chart/index' });
              } else {
                Taro.navigateTo({ url: `/pages/tianji/slug/index?slug=${mod.slug}` });
              }
            }}
          >
            <View className="tj-card-inner">
              <Text className="tj-card-icon">{mod.icon}</Text>
              <View className="tj-card-body">
                <View className="tj-card-header">
                  <Text className="tj-card-name">{mod.name}</Text>
                  <Text className="tj-card-status" style={{ color: STATUS_COLOR[mod.status], borderColor: `${STATUS_COLOR[mod.status]}30`, background: `${STATUS_COLOR[mod.status]}15` }}>
                    {STATUS_LABEL[mod.status]}
                  </Text>
                </View>
                <Text className="tj-card-en">{mod.nameEn} · {mod.subtitle}</Text>
                <Text className="tj-card-desc">{mod.description}</Text>
                {mod.chapters.length > 0 && (
                  <View className="tj-tags">
                    {mod.chapters.map(ch => (
                      <Text key={ch.id} className="tj-tag">{ch.title}</Text>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Episodes entry */}
      <View className="tj-episodes-card" onClick={() => Taro.navigateTo({ url: '/pages/tianji/episodes/index' })}>
        <View className="tj-epi-icon">
          <Text>◇</Text>
        </View>
        <View className="tj-epi-body">
          <Text className="tj-epi-title">24 集 DVD 课程目录</Text>
          <Text className="tj-epi-sub">每集 2 小时 · 共 {TIANJI_EPISODES.length * 2} 小时 · 前半段命学 / 后半段易经</Text>
        </View>
        <Text className="tj-epi-arrow">查看 →</Text>
      </View>

      {/* Quotes */}
      <View className="tj-quotes-card">
        <View className="tj-quotes-header">
          <Text className="tj-quotes-quote-mark">「</Text>
          <Text className="tj-quotes-title">倪师经典语录</Text>
          <Text className="tj-quotes-quote-mark">」</Text>
        </View>
        {displayedQuotes.map((q, i) => (
          <View key={i} className="tj-quote">
            <Text className="tj-quote-text">{q.text}</Text>
            <Text className="tj-quote-topic">—— {q.topic}</Text>
          </View>
        ))}
      </View>

      {/* Footer */}
      <View className="tj-footer">
        <Text className="tj-footer-text">
          天纪课程于 {TIANJI_STATS.recordYear} 年录制，共 {TIANJI_STATS.videoEpisodes} 集（每集 2 小时）
        </Text>
        <Text className="tj-footer-text">更多内容持续更新中</Text>
      </View>
    </ScrollView>
  );
}
