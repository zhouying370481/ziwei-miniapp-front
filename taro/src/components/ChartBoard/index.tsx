import { useState } from 'react';
import { View, Text } from '@tarojs/components';
import type { ZiweiChart, Palace, Star } from '../../../../lib/ziwei/types';
import { BRANCHES } from '../../../../lib/ziwei/constants';
import PalaceCell from '../PalaceCell/index';
import TimeNav, { type TimeView, getYearStemIndex, buildSiHuaOverlay } from '../TimeNav/index';
import './index.css';

interface ChartBoardProps {
  chart: ZiweiChart;
  onStarSelect?: (star: Star, palace: Palace) => void;
  onPalaceSelect?: (palace: Palace) => void;
  onSiHuaClick?: (starName: string, siHua: string, view: TimeView) => void;
}

const BRANCH_GRID_POS: Record<number, [number, number]> = {
  5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4],
  4: [2, 1], 9: [2, 4],
  3: [3, 1], 10: [3, 4],
  2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4],
};

function getSanFangSiZheng(branch: number): [number, number, number, number] {
  return [branch, (branch + 6) % 12, (branch + 4) % 12, (branch + 8) % 12];
}

const ANIMATION_ORDER = [5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4];

export default function ChartBoard({ chart, onStarSelect, onPalaceSelect, onSiHuaClick }: ChartBoardProps) {
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [timeView, setTimeView] = useState<TimeView>('mingpan');
  const [liunianYear, setLiunianYear] = useState<number>(new Date().getFullYear());

  const palaceMap: Record<number, Palace> = {};
  chart.palaces.forEach(p => { palaceMap[p.branch] = p; });

  const currentDx = chart.daXians[chart.currentDaXianIndex];
  const overlayData: Record<string, string> = (() => {
    if (timeView === 'daxian' && currentDx) {
      const dxPalace = chart.palaces.find(p => p.branch === currentDx.palaceBranch);
      if (dxPalace) return buildSiHuaOverlay(dxPalace.stem);
    }
    if (timeView === 'liunian') return buildSiHuaOverlay(getYearStemIndex(liunianYear));
    return {};
  })();
  const overlayLabel = timeView === 'daxian' ? '限' : timeView === 'liunian' ? '年' : undefined;

  const handlePalaceClick = (branch: number) => {
    const isDeselecting = selectedBranch === branch;
    setSelectedBranch(isDeselecting ? null : branch);
    if (!isDeselecting) {
      const palace = palaceMap[branch];
      if (palace) onPalaceSelect?.(palace);
    }
  };

  const sanFangBranches = selectedBranch !== null ? getSanFangSiZheng(selectedBranch) : null;
  const sanFangSet = sanFangBranches ? new Set(sanFangBranches) : null;

  return (
    <View className="cb-container">
      <TimeNav chart={chart} view={timeView} liunianYear={liunianYear} onViewChange={setTimeView} onYearChange={setLiunianYear} />

      <View className="cb-title">
        <Text className="cb-title-sub">Zi Wei Dou Shu</Text>
        <Text className="cb-title-main">
          {chart.birthInfo.name ? `${chart.birthInfo.name} · ` : ''}紫微斗数命盘
        </Text>
      </View>

      <View className="cb-grid">
        {ANIMATION_ORDER.map(branch => {
          const [row, col] = BRANCH_GRID_POS[branch];
          const palace = palaceMap[branch];
          if (!palace) return null;
          const isCenter = (row === 2 || row === 3) && (col === 2 || col === 3);
          if (isCenter) return null;
          return (
            <View key={branch} style={{ gridRow: row, gridColumn: col }}>
              <PalaceCell
                palace={palace}
                onClick={() => handlePalaceClick(branch)}
                onStarClick={(star) => onStarSelect?.(star, palace)}
                isSelected={selectedBranch === branch}
                isSanFang={!!(sanFangSet?.has(branch) && selectedBranch !== branch)}
                overlayStarSiHua={Object.keys(overlayData).length > 0 ? overlayData : undefined}
                overlayLabel={overlayLabel}
                onSiHuaClick={(starName, siHua) => onSiHuaClick?.(starName, siHua, timeView)}
              />
            </View>
          );
        })}

        <View className="cb-center" style={{ gridRow: '2 / 4', gridColumn: '2 / 4' }}>
          <Text className="cb-center-icon">☯</Text>
          <View className="cb-center-info">
            <Text className="cb-center-title">紫微斗数</Text>
            <Text className="cb-center-line">命宫 <Text className="cb-center-gold">{BRANCHES[chart.mingGongBranch]}</Text></Text>
            <Text className="cb-center-line">身宫 <Text className="cb-center-sky">{BRANCHES[chart.shenGongBranch]}</Text></Text>
            <Text className="cb-center-ju">{chart.wuxingJuName}</Text>
          </View>
          {chart.currentDaXianIndex >= 0 && (() => {
            const dx = chart.daXians[chart.currentDaXianIndex];
            return (
              <View className="cb-dx-card">
                <Text className="cb-dx-label">当前大限</Text>
                <Text className="cb-dx-age">{dx.startAge}–{dx.endAge}岁</Text>
                <Text className="cb-dx-palace">{dx.palaceName}</Text>
              </View>
            );
          })()}
          <Text className="cb-lunar">
            {chart.lunarInfo.lunarYear}·{chart.lunarInfo.isLeapMonth ? '闰' : ''}
            {chart.lunarInfo.lunarMonth}·{chart.lunarInfo.lunarDay}
          </Text>
        </View>
      </View>

      <View className="cb-legend">
        <Text className="legend-item legend-lu">化禄</Text>
        <Text className="legend-item legend-quan">化权</Text>
        <Text className="legend-item legend-ke">化科</Text>
        <Text className="legend-item legend-ji">化忌</Text>
        <Text className="legend-hint">点击宫位看三方四正</Text>
      </View>
    </View>
  );
}
