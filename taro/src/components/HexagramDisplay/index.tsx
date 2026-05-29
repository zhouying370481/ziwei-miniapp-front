import { View, Text } from '@tarojs/components';
import type { Hexagram } from '../../../../lib/nihai/types';
import { TRIGRAMS } from '../../../../lib/nihai/tianji';
import './index.css';

function YaoBar({ yin, changing }: { yin: boolean; changing: boolean }) {
  const cls = `hd-yao-bar ${yin ? 'yin' : 'yang'} ${changing ? 'changing' : ''}`;
  if (yin) {
    return (
      <View className={cls}>
        <View className="hd-yao-seg" />
        <View className="hd-yao-gap" />
        <View className="hd-yao-seg" />
        {changing && <Text className="hd-yao-star">✦</Text>}
      </View>
    );
  }
  return (
    <View className={cls}>
      <View className="hd-yao-full" />
      {changing && <Text className="hd-yao-star">✦</Text>}
    </View>
  );
}

function getYaoData(upperName: string, lowerName: string) {
  const TRIGRAM_NAMES = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
  const uIdx = TRIGRAM_NAMES.indexOf(upperName);
  const lIdx = TRIGRAM_NAMES.indexOf(lowerName);
  const uBin = 7 - uIdx;
  const lBin = 7 - lIdx;
  const raw: number[] = [];
  for (let i = 0; i < 3; i++) raw.push((lBin >> i) & 1);
  for (let i = 0; i < 3; i++) raw.push((uBin >> i) & 1);
  const POSITION_LABELS = ['初', '二', '三', '四', '五', '上'];
  return raw.map((bit, i) => ({
    label: `${POSITION_LABELS[i]}${bit ? '九' : '六'}`,
    yin: bit === 0,
    changing: false,
  }));
}

export default function HexagramDisplay({
  hexagram,
  label,
  compact,
}: {
  hexagram: Hexagram;
  label?: string;
  compact?: boolean;
}) {
  const upper = TRIGRAMS.find(t => t.name === hexagram.upper);
  const lower = TRIGRAMS.find(t => t.name === hexagram.lower);
  const yaoData = getYaoData(hexagram.upper, hexagram.lower);

  return (
    <View className={`hd-card ${compact ? 'compact' : ''}`}>
      {label && <Text className="hd-label">{label}</Text>}
      <View className="hd-body">
        <View className="hd-yao-col">
          {yaoData.map((line, i) => (
            <View key={i} className="hd-yao-row">
              <Text className="hd-yao-pos">{line.label}</Text>
              <YaoBar yin={line.yin} changing={line.changing} />
            </View>
          ))}
        </View>
        <View className="hd-info-col">
          <View className="hd-tri-symbols">
            <Text className="hd-tri-icon">{upper?.symbol}</Text>
            <Text className="hd-tri-icon">{lower?.symbol}</Text>
          </View>
          <Text className="hd-name">{hexagram.name}</Text>
          <Text className="hd-comp">{hexagram.composition} · 第{hexagram.number}卦</Text>
          {!compact && (
            <>
              <Text className="hd-meaning">{hexagram.meaning}</Text>
              <Text className="hd-ni-line"><Text className="hd-ni-label">倪师解：</Text>{hexagram.niInterpretation}</Text>
              <Text className="hd-ni-line"><Text className="hd-ni-label">断辞：</Text>{hexagram.divination}</Text>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
