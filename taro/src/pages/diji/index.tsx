import { View, Text, ScrollView } from '@tarojs/components';
import { DIJI_MODULES, DIJI_STATS } from '../../../../lib/nihai';
import OrnamentLine from '../../components/OrnamentLine/index';
import './index.css';

const STATUS_LABEL: Record<string, string> = {
  active: '已上线',
  preview: '预览中',
  coming: '即将开放',
};

const STATUS_COLOR: Record<string, string> = {
  active: '#10b981',
  preview: '#6b8a5e',
  coming: '#9db0d0',
};

export default function DijiPage() {
  return (
    <ScrollView className="page dj-page" scrollY>
      <View className="dj-hero">
        <OrnamentLine label="DI JI · 地纪" />
        <Text className="dj-title">地纪</Text>
        <Text className="dj-sub">下知地理 · 倪海厦地理风水体系</Text>
        <Text className="dj-desc">国家地理志 · 堪舆理论基础 · 遗稿与后学补注</Text>
        <Text className="dj-status">{DIJI_STATS.status}</Text>
        <View className="dj-stats">
          <View className="dj-stat">
            <Text className="dj-stat-val">{DIJI_STATS.totalModules}</Text>
            <Text className="dj-stat-label">子模块</Text>
          </View>
          <View className="dj-stat-divider" />
          <View className="dj-stat">
            <Text className="dj-stat-val">{DIJI_STATS.totalChapters}</Text>
            <Text className="dj-stat-label">章节</Text>
          </View>
        </View>
      </View>

      <View className="dj-modules">
        {DIJI_MODULES.map(mod => (
          <View key={mod.id} className={`dj-card ${mod.status === 'coming' ? 'dim' : ''}`}>
            <View className="dj-card-inner">
              <Text className="dj-card-icon">{mod.icon}</Text>
              <View className="dj-card-body">
                <View className="dj-card-header">
                  <Text className="dj-card-name">{mod.name}</Text>
                  <Text className="dj-card-status" style={{ color: STATUS_COLOR[mod.status], borderColor: `${STATUS_COLOR[mod.status]}30`, background: `${STATUS_COLOR[mod.status]}15` }}>
                    {STATUS_LABEL[mod.status]}
                  </Text>
                </View>
                <Text className="dj-card-en">{mod.nameEn} · {mod.subtitle}</Text>
                <Text className="dj-card-desc">{mod.description}</Text>
                {mod.chapters.length > 0 && (
                  <View className="dj-tags">
                    {mod.chapters.map(ch => (
                      <Text key={ch.id} className="dj-tag">{ch.title}</Text>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        ))}
      </View>

      <View className="dj-footer">
        <Text className="dj-footer-text">
          倪海厦原计划 60 岁后著述地纪，2012 年辞世，地纪仅留下构想和理论基础。
        </Text>
        <Text className="dj-footer-text">
          现有内容来自天纪课程中的堪舆学部分以及后人整理的遗稿。
        </Text>
      </View>
    </ScrollView>
  );
}
