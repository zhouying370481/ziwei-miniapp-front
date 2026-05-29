import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { TIANJI_MODULES, HEXAGRAMS, FENGSHUI_ENTRIES } from '../../../../../lib/nihai';
import type { NiModule } from '../../../../../lib/nihai/types';
import './index.css';

const STATUS_COLOR: Record<string, string> = {
  active: '#10b981',
  preview: '#d4a843',
  coming: '#9db0d0',
};

export default function TianjiSlugPage() {
  const params = Taro.getCurrentInstance()?.router?.params as { slug?: string };
  const slug = params?.slug || '';
  const mod = TIANJI_MODULES.find(m => m.slug === slug) as NiModule | undefined;

  if (!mod) {
    return (
      <View className="page tj-slug-page">
        <View className="tj-slug-not-found">
          <Text>模块未找到</Text>
          <Text className="tj-slug-back" onClick={() => Taro.navigateBack()}>返回</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView className="page tj-slug-page" scrollY>
      {/* Back */}
      <View className="tj-slug-back-row">
        <Text className="tj-slug-back-link" onClick={() => Taro.navigateBack()}>‹ 返回天纪</Text>
      </View>

      {/* Header */}
      <View className="tj-slug-header">
        <Text className="tj-slug-icon">{mod.icon}</Text>
        <View className="tj-slug-title-area">
          <View className="tj-slug-title-row">
            <Text className="tj-slug-name">{mod.name}</Text>
            <Text className="tj-slug-status" style={{ color: STATUS_COLOR[mod.status], background: `${STATUS_COLOR[mod.status]}15`, borderColor: `${STATUS_COLOR[mod.status]}30` }}>
              {mod.status === 'active' ? '已上线' : mod.status === 'preview' ? '预览中' : '即将开放'}
            </Text>
          </View>
          <Text className="tj-slug-en">{mod.nameEn} · {mod.subtitle}</Text>
        </View>
      </View>

      <Text className="tj-slug-desc">{mod.description}</Text>

      <View className="tj-slug-meta">
        {mod.school && <Text className="tj-slug-meta-item">学派：<Text className="tj-slug-meta-val">{mod.school}</Text></Text>}
        {mod.lessons && <Text className="tj-slug-meta-item">课时：<Text className="tj-slug-meta-val">{mod.lessons}</Text></Text>}
      </View>

      {mod.references.length > 0 && (
        <View className="tj-slug-refs">
          <Text className="tj-slug-ref-label">参考书目：</Text>
          <View className="tj-slug-ref-tags">
            {mod.references.map(ref => (
              <Text key={ref} className="tj-slug-ref-tag">{ref}</Text>
            ))}
          </View>
        </View>
      )}

      {/* Details */}
      {mod.details.length > 0 && (
        <View className="tj-slug-details-card">
          <Text className="tj-slug-section-title">详细介绍</Text>
          {mod.details.map((d, i) => (
            <Text key={i} className="tj-slug-detail-text">{d}</Text>
          ))}
        </View>
      )}

      {/* Yijing special branch */}
      {mod.slug === 'yijing' && (
        <View className="tj-slug-yijing-branch">
          <View className="tj-slug-yijing-card">
            <Text className="tj-slug-yijing-icon">🎲</Text>
            <Text className="tj-slug-yijing-title">易经易学推演 · 起卦</Text>
            <Text className="tj-slug-yijing-desc">默念所问之事，选择起卦方式</Text>
            <Text className="tj-slug-yijing-desc">金钱卦 · 数字卦 · 时间卦</Text>
            <View className="tj-slug-yijing-btn" onClick={() => Taro.navigateTo({ url: '/pages/divine/index' })}>
              开始起卦 →
            </View>
          </View>
          <View className="tj-slug-yijing-card tj-slug-yijing-card-alt">
            <Text className="tj-slug-yijing-icon-s">☰☷</Text>
            <Text className="tj-slug-yijing-title">六十四卦全景</Text>
            <Text className="tj-slug-yijing-desc">按上下卦、五行筛选 · 查看全部卦象与倪师注解</Text>
            <View className="tj-slug-yijing-btn-alt" onClick={() => Taro.navigateTo({ url: '/pages/tianji/hexagrams/index' })}>
              浏览六十四卦 →
            </View>
          </View>
        </View>
      )}

      {/* Chapters */}
      {mod.chapters.length > 0 && (
        <View className="tj-slug-chapters">
          <Text className="tj-slug-section-title">章节 · {mod.chapters.length}</Text>
          {mod.chapters.map(ch => (
            <View key={ch.id} className="tj-slug-chapter-card">
              <View className="tj-slug-chapter-header">
                <Text className="tj-slug-chapter-order">{ch.order}</Text>
                <View>
                  <Text className="tj-slug-chapter-title">{ch.title}</Text>
                  {ch.subtitle && <Text className="tj-slug-chapter-sub">{ch.subtitle}</Text>}
                </View>
              </View>
              <Text className="tj-slug-chapter-desc">{ch.description}</Text>
              {ch.keyPoints.length > 0 && (
                <View className="tj-slug-chapter-tags">
                  {ch.keyPoints.map((kp, i) => (
                    <Text key={i} className="tj-slug-chapter-tag">{kp}</Text>
                  ))}
                </View>
              )}
              {ch.quotes && ch.quotes.length > 0 && (
                <View className="tj-slug-chapter-quotes">
                  <Text className="tj-slug-chapter-quote-label">倪师原话</Text>
                  {ch.quotes.map((q, i) => (
                    <Text key={i} className="tj-slug-chapter-quote">「{q}」</Text>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Yijing full hexagram list */}
      {mod.slug === 'yijing' && (
        <View className="tj-slug-hexagrams">
          <Text className="tj-slug-section-title">六十四卦 · {HEXAGRAMS.length}</Text>
          <View className="tj-slug-hex-grid">
            {HEXAGRAMS.map(h => (
              <View key={h.number} className="tj-slug-hex-item" onClick={() => Taro.navigateTo({ url: `/pages/tianji/hexagram-detail/index?number=${h.number}` })}>
                <Text className="tj-slug-hex-num">{h.number}.</Text>
                <Text className="tj-slug-hex-name">{h.name}</Text>
                <Text className="tj-slug-hex-comp">{h.composition}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Kanyu special branch */}
      {mod.slug === 'kanyu' && (
        <View className="tj-slug-kanyu">
          <Text className="tj-slug-section-title">核心概念 · {FENGSHUI_ENTRIES.length}</Text>
          {FENGSHUI_ENTRIES.map(entry => {
            const catColor = entry.category === 'yangzhai' ? '#d4a843' : entry.category === 'yinzhai' ? '#5a7a9a' : '#7a8a6a';
            const catLabel = entry.category === 'yangzhai' ? '阳宅' : entry.category === 'yinzhai' ? '阴宅' : '理论';
            return (
              <View key={entry.id} className="tj-slug-kanyu-card">
                <View className="tj-slug-kanyu-header">
                  <Text className="tj-slug-kanyu-cat" style={{ color: catColor, borderColor: `${catColor}30`, background: `${catColor}15` }}>{catLabel}</Text>
                  <Text className="tj-slug-kanyu-title">{entry.title}</Text>
                </View>
                <Text className="tj-slug-kanyu-desc">{entry.description}</Text>
                <View className="tj-slug-kanyu-tags">
                  {entry.keyPoints.map((kp, i) => (
                    <Text key={i} className="tj-slug-kanyu-tag" style={{ background: `${catColor}08`, borderColor: `${catColor}15` }}>{kp}</Text>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Keywords */}
      {mod.keywords.length > 0 && (
        <View className="tj-slug-keywords">
          <Text className="tj-slug-keywords-text">相关概念：{mod.keywords.join(' · ')}</Text>
        </View>
      )}
    </ScrollView>
  );
}
