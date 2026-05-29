import { View, Text, ScrollView } from '@tarojs/components';
import { RENJI_MODULES, RENJI_STATS } from '../../../../lib/nihai';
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

export default function RenjiPage() {
  return (
    <ScrollView className="page rj-page" scrollY>
      <View className="rj-hero">
        <OrnamentLine label="REN JI · 人纪" />
        <Text className="rj-title">人纪</Text>
        <Text className="rj-sub">中知人事 · 倪海厦中医经典教学体系</Text>
        <Text className="rj-desc">针灸大成 · 黄帝内经 · 神农本草经 · 伤寒论 · 金匮要略</Text>
        <View className="rj-stats">
          <View className="rj-stat">
            <Text className="rj-stat-val">{RENJI_STATS.totalModules}</Text>
            <Text className="rj-stat-label">子模块</Text>
          </View>
          <View className="rj-stat-divider" />
          <View className="rj-stat">
            <Text className="rj-stat-val">{RENJI_STATS.totalChapters}</Text>
            <Text className="rj-stat-label">章节</Text>
          </View>
          <View className="rj-stat-divider" />
          <View className="rj-stat">
            <Text className="rj-stat-val">{RENJI_STATS.totalLessons}</Text>
            <Text className="rj-stat-label">集数</Text>
          </View>
        </View>
        <View className="rj-order-row">
          <Text className="rj-order-label">学习顺序：</Text>
          {RENJI_STATS.learningOrder.map((name, i) => (
            <Text key={name} className="rj-order-badge">{i + 1}. {name}</Text>
          ))}
        </View>
      </View>

      <View className="rj-modules">
        {RENJI_MODULES.map(mod => (
          <View key={mod.id} className={`rj-card ${mod.status === 'coming' ? 'dim' : ''}`}>
            <View className="rj-card-inner">
              <Text className="rj-card-icon">{mod.icon}</Text>
              <View className="rj-card-body">
                <View className="rj-card-header">
                  <Text className="rj-card-name">{mod.name}</Text>
                  <Text className="rj-card-status" style={{ color: STATUS_COLOR[mod.status], borderColor: `${STATUS_COLOR[mod.status]}30`, background: `${STATUS_COLOR[mod.status]}15` }}>
                    {STATUS_LABEL[mod.status]}
                  </Text>
                </View>
                <Text className="rj-card-en">{mod.nameEn} · {mod.subtitle}</Text>
                <Text className="rj-card-desc">{mod.description}</Text>
                {mod.chapters.length > 0 && (
                  <View className="rj-tags">
                    {mod.chapters.map(ch => (
                      <Text key={ch.id} className="rj-tag">{ch.title}</Text>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        ))}
      </View>

      <View className="rj-footer">
        <Text className="rj-footer-text">
          人纪课程于 {RENJI_STATS.completionYear} 年完成录制，共 {RENJI_STATS.totalLessons}
        </Text>
      </View>
    </ScrollView>
  );
}
