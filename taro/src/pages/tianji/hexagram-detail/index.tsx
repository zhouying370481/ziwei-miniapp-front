import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { HEXAGRAMS, TRIGRAMS } from '../../../../../lib/nihai';
import { computeLiuqin, getTodayBranch } from '../../../../../lib/nihai/liuqin';
import type { Hexagram } from '../../../../../lib/nihai/types';
import BackNav from '../../../components/BackNav/index';
import './index.css';

const ELEM_COLORS: Record<string, string> = {
  '金': '#f0d68a', '木': '#7bc96f', '水': '#5ba3d9', '火': '#e8726a', '土': '#c9a76e',
};

export default function HexagramDetailPage() {
  const params = Taro.getCurrentInstance()?.router?.params as { number?: string };
  const num = parseInt(params?.number || '0');
  const h = HEXAGRAMS.find(h => h.number === num) as Hexagram | undefined;

  if (!h) {
    return (
      <View className="page hd-page">
        <View className="hd-not-found">
          <Text>卦象未找到</Text>
          <Text className="hd-back-link" onClick={() => Taro.navigateBack()}>返回</Text>
        </View>
      </View>
    );
  }

  const upper = TRIGRAMS.find(t => t.name === h.upper);
  const lower = TRIGRAMS.find(t => t.name === h.lower);
  const uElem = upper?.element || '';
  const lElem = lower?.element || '';
  const todayBranch = getTodayBranch();
  const liuqinData = computeLiuqin(h, todayBranch);

  return (
    <ScrollView className="page hd-page" scrollY>
      <BackNav title={h.name || '卦象详情'} />

      {/* Main card */}
      <View className="hd-main-card">
        <View className="hd-symbol-area">
          <Text className="hd-symbol">{upper?.symbol}{lower?.symbol}</Text>
          <Text className="hd-name">{h.name}</Text>
          <Text className="hd-comp">{h.composition} · 第{h.number}卦</Text>
          <View className="hd-trigrams">
            {upper && (
              <Text className="hd-trigram-tag" style={{ background: `${ELEM_COLORS[uElem]}15`, color: uElem }}>
                {upper.symbol} {upper.name} · {upper.attribute} · {upper.element}
              </Text>
            )}
            {lower && (
              <Text className="hd-trigram-tag" style={{ background: `${ELEM_COLORS[lElem]}15`, color: lElem }}>
                {lower.symbol} {lower.name} · {lower.attribute} · {lower.element}
              </Text>
            )}
          </View>
        </View>

        <View className="hd-content">
          <View className="hd-section">
            <Text className="hd-section-label">卦辞</Text>
            <Text className="hd-section-text">{h.meaning}</Text>
          </View>
          <View className="hd-section">
            <Text className="hd-section-label">倪师解</Text>
            <Text className="hd-section-text muted">{h.niInterpretation}</Text>
          </View>
          <View className="hd-section">
            <Text className="hd-section-label">断辞</Text>
            <Text className="hd-section-text muted">{h.divination}</Text>
          </View>
        </View>
      </View>

      {/* Liuqin panel */}
      {liuqinData.length > 0 && (
        <View className="hd-liuqin-card">
          <Text className="hd-liuqin-label">六神 · 六亲 · 纳甲</Text>
          <View className="hd-liuqin-table">
            <View className="hd-liuqin-header">
              <Text className="hd-liuqin-col">爻</Text>
              <Text className="hd-liuqin-col">纳甲</Text>
              <Text className="hd-liuqin-col">地支</Text>
              <Text className="hd-liuqin-col">五行</Text>
              <Text className="hd-liuqin-col">六亲</Text>
              <Text className="hd-liuqin-col">六神</Text>
            </View>
            {liuqinData.map((l, i) => (
              <View key={i} className={`hd-liuqin-row ${l.isShi ? 'shi' : ''} ${l.isYing ? 'ying' : ''}`}>
                <Text className="hd-liuqin-col">{['初', '二', '三', '四', '五', '上'][i]}</Text>
                <Text className="hd-liuqin-col">{l.gan}</Text>
                <Text className="hd-liuqin-col">{l.branch}</Text>
                <Text className="hd-liuqin-col">{l.element}</Text>
                <Text className={`hd-liuqin-col ${l.liuqin === '官鬼' ? 'guan' : l.liuqin === '妻财' ? 'cai' : ''}`}>
                  {l.liuqin}
                  {l.isShi ? ' (世)' : ''}
                  {l.isYing ? ' (应)' : ''}
                </Text>
                <Text className="hd-liuqin-col">{l.liuShen}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Go to divine */}
      <View className="hd-godivine" onClick={() => Taro.navigateTo({ url: '/pages/divine/index' })}>
        <Text>去易学推演</Text>
      </View>
    </ScrollView>
  );
}
