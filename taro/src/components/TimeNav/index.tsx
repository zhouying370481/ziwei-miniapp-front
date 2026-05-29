import { View, Text } from '@tarojs/components';
import { STEMS, SI_HUA_TABLE } from '../../../../lib/ziwei/constants';
import type { ZiweiChart } from '../../../../lib/ziwei/types';
import './index.css';

export type TimeView = 'mingpan' | 'daxian' | 'liunian';

interface TimeNavProps {
  chart: ZiweiChart;
  view: TimeView;
  liunianYear: number;
  onViewChange: (view: TimeView) => void;
  onYearChange: (year: number) => void;
}

export function getYearStemIndex(year: number): number {
  return ((year - 4) % 10 + 10) % 10;
}

export function buildSiHuaOverlay(stemIndex: number): Record<string, string> {
  const stars = SI_HUA_TABLE[stemIndex];
  if (!stars) return {};
  return {
    [stars[0]]: '禄',
    [stars[1]]: '权',
    [stars[2]]: '科',
    [stars[3]]: '忌',
  };
}

const SIHUA_COLORS: Record<string, string> = {
  '禄': '#4ade80',
  '权': '#60a5fa',
  '科': '#facc15',
  '忌': '#f87171',
};

export default function TimeNav({ chart, view, liunianYear, onViewChange, onYearChange }: TimeNavProps) {
  const currentDx = chart.daXians[chart.currentDaXianIndex];

  const getOverlayInfo = (): { stemName: string; overlay: Record<string, string> } | null => {
    if (view === 'mingpan') return null;
    if (view === 'daxian' && currentDx) {
      const dxPalace = chart.palaces.find(p => p.branch === currentDx.palaceBranch);
      if (!dxPalace) return null;
      return { stemName: STEMS[dxPalace.stem], overlay: buildSiHuaOverlay(dxPalace.stem) };
    }
    if (view === 'liunian') {
      const si = getYearStemIndex(liunianYear);
      return { stemName: STEMS[si], overlay: buildSiHuaOverlay(si) };
    }
    return null;
  };

  const overlayInfo = getOverlayInfo();

  return (
    <View className="tn-container">
      <View className="tn-tabs">
        <View className={`tn-tab ${view === 'mingpan' ? 'active' : ''}`} onClick={() => onViewChange('mingpan')}>
          <Text>本命</Text>
        </View>
        <View className={`tn-tab ${view === 'daxian' ? 'active' : ''}`} onClick={() => onViewChange('daxian')}>
          <Text>{currentDx ? `大限 ${currentDx.startAge}–${currentDx.endAge}` : '大限'}</Text>
        </View>
        <View className={`tn-tab tn-tab-liunian ${view === 'liunian' ? 'active' : ''}`}>
          <Text className="tn-liunian-label" onClick={() => onViewChange('liunian')}>流年</Text>
          <View className="tn-year-control">
            <Text className="tn-year-arrow" onClick={() => { onYearChange(liunianYear - 1); onViewChange('liunian'); }}>‹</Text>
            <Text className="tn-year-value" onClick={() => onViewChange('liunian')}>{liunianYear}</Text>
            <Text className="tn-year-arrow" onClick={() => { onYearChange(liunianYear + 1); onViewChange('liunian'); }}>›</Text>
          </View>
        </View>
      </View>

      {overlayInfo && (
        <View className="tn-overlay">
          <Text className="tn-overlay-label">
            {view === 'daxian' ? '大限' : `${liunianYear}`}·{overlayInfo.stemName}年四化：
          </Text>
          {(['禄', '权', '科', '忌'] as const).map(sh => {
            const starName = Object.keys(overlayInfo.overlay).find(k => overlayInfo.overlay[k] === sh);
            if (!starName) return null;
            return (
              <Text key={sh} className="tn-overlay-star" style={{ color: SIHUA_COLORS[sh] }}>
                {starName}化{sh}
              </Text>
            );
          })}
        </View>
      )}
    </View>
  );
}
