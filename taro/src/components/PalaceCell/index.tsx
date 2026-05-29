import { View, Text } from '@tarojs/components';
import type { Palace, Star } from '../../../../lib/ziwei/types';
import { STEMS, BRANCHES } from '../../../../lib/ziwei/constants';
import './index.css';

interface PalaceCellProps {
  palace: Palace;
  onClick?: () => void;
  onStarClick?: (star: Star) => void;
  isSelected?: boolean;
  isSanFang?: boolean;
  overlayStarSiHua?: Record<string, string>;
  overlayLabel?: string;
  onSiHuaClick?: (starName: string, siHua: string) => void;
}

const SIHUA_CLASS: Record<string, string> = {
  '禄': 'sihua-lu',
  '权': 'sihua-quan',
  '科': 'sihua-ke',
  '忌': 'sihua-ji',
};

export default function PalaceCell({
  palace, onClick, onStarClick, isSelected, isSanFang,
  overlayStarSiHua, overlayLabel, onSiHuaClick,
}: PalaceCellProps) {
  const { branch, stem, name, stars, daXianAge, isCurrentDaXian, isMingGong, isShenGong } = palace;
  const ganzhi = `${STEMS[stem]}${BRANCHES[branch]}`;

  const majorStars = stars.filter(s => s.type === 'major');
  const luckyStars = stars.filter(s => s.type === 'lucky');
  const shaStars = stars.filter(s => s.type === 'sha');

  let cellClass = 'pc-cell';
  if (isCurrentDaXian) cellClass += ' current-dx';
  if (isSelected) cellClass += ' selected';
  else if (isSanFang) cellClass += ' sanfang';
  else if (isMingGong) cellClass += ' minggong';

  const SiHuaBadge = ({ siHua, overlay, label, onClick }: {
    siHua: string; overlay?: boolean; label?: string; onClick?: () => void;
  }) => (
    <Text
      className={`sihua-badge ${SIHUA_CLASS[siHua] || ''} ${overlay ? 'overlay' : ''} ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
    >
      {overlay && label && <Text className="sihua-label">{label}</Text>}
      {siHua}
    </Text>
  );

  return (
    <View className={cellClass} onClick={onClick}>
      {daXianAge && (
        <Text className={`pc-daxian-age ${isCurrentDaXian ? 'current' : ''}`}>
          {daXianAge[0]}–{daXianAge[1]}
        </Text>
      )}

      <View className="pc-name-row">
        <Text className={`pc-name ${isMingGong ? 'ming' : ''} ${isShenGong ? 'shen' : ''}`}>
          {name}
        </Text>
        {isMingGong && <Text className="pc-badge pc-badge-ming">命</Text>}
        {isShenGong && <Text className="pc-badge pc-badge-shen">身</Text>}
      </View>

      <Text className="pc-ganzhi">{ganzhi}</Text>

      <View className="pc-stars">
        {majorStars.length === 0 && (
          <Text className="pc-empty">空宫</Text>
        )}
        {majorStars.map(star => {
          const overlaySiHua = overlayStarSiHua?.[star.name];
          return (
            <View key={star.name} className="pc-star-row" onClick={e => { e.stopPropagation(); onStarClick?.(star); }}>
              <Text className={`pc-star-name ${star.brightness === 'bright' ? 'bright' : star.brightness === 'dim' ? 'dim' : ''}`}>
                {star.name}
              </Text>
              {star.siHua && <SiHuaBadge siHua={star.siHua} />}
              {overlaySiHua && (
                <SiHuaBadge siHua={overlaySiHua} overlay label={overlayLabel} onClick={() => onSiHuaClick?.(star.name, overlaySiHua)} />
              )}
            </View>
          );
        })}
      </View>

      {luckyStars.length > 0 && (
        <View className="pc-lucky">
          {luckyStars.map(s => (
            <Text key={s.name} className="pc-lucky-star">
              {s.name}{s.siHua && <SiHuaBadge siHua={s.siHua} />}
            </Text>
          ))}
        </View>
      )}

      {shaStars.length > 0 && (
        <View className="pc-sha">
          {shaStars.map(s => (
            <Text key={s.name} className="pc-sha-star">
              {s.name}{s.siHua && <SiHuaBadge siHua={s.siHua} />}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}
