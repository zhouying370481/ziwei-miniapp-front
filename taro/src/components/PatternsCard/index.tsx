import { View, Text } from '@tarojs/components';
import type { ZiweiChart } from '../../../../lib/ziwei/types';
import { detectPatterns } from '../../../../lib/ziwei/patterns';
import './index.css';

const LEVEL_STYLE: Record<string, { dot: string; label: string; badge: string }> = {
  excellent: { dot: 'dot-excellent', label: 'label-excellent', badge: 'badge-excellent' },
  good: { dot: 'dot-good', label: 'label-good', badge: 'badge-good' },
  neutral: { dot: 'dot-neutral', label: 'label-neutral', badge: 'badge-neutral' },
  caution: { dot: 'dot-caution', label: 'label-caution', badge: 'badge-caution' },
};

export default function PatternsCard({ chart }: { chart: ZiweiChart }) {
  const patterns = detectPatterns(chart);
  if (patterns.length === 0) return null;

  return (
    <View className="pc-card">
      <View className="pc-header">
        <Text className="pc-header-dot">◉</Text>
        <Text className="pc-header-text">格局识别（严格古书条件）</Text>
        <Text className="pc-header-count">{patterns.length}个</Text>
      </View>

      <View className="pc-list">
        {patterns.map((p, i) => {
          const st = LEVEL_STYLE[p.level];
          return (
            <View key={`${p.name}-${i}`} className="pc-item">
              <View className="pc-item-header">
                <View className={`pc-dot ${st?.dot || ''}`} />
                <Text className={`pc-pattern-name ${st?.label || ''}`}>{p.name}</Text>
                <View className="pc-palaces">
                  {p.palaces.slice(0, 2).map(pa => (
                    <Text key={pa} className={`pc-palace-tag ${st?.badge || ''}`}>
                      {pa.replace('宫', '')}
                    </Text>
                  ))}
                </View>
              </View>

              <Text className="pc-desc">{p.description}</Text>

              {p.conditions && (
                <View className="pc-conditions">
                  {p.conditions.required.length > 0 && (
                    <Text className="pc-condition pc-required">
                      <Text className="pc-condition-label">必须</Text> · {p.conditions.required.join('、')}
                    </Text>
                  )}
                  {p.conditions.bonus && p.conditions.bonus.length > 0 && (
                    <Text className="pc-condition pc-bonus">
                      <Text className="pc-condition-label-bonus">加分</Text> · {p.conditions.bonus.join('、')}
                    </Text>
                  )}
                  {p.conditions.breaking && p.conditions.breaking.length > 0 && (
                    <Text className="pc-condition pc-breaking">
                      <Text className="pc-condition-label-breaking">破格</Text> · {p.conditions.breaking.join('、')}
                    </Text>
                  )}
                </View>
              )}

              {p.source && (
                <Text className="pc-source">出处 · {p.source}</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
