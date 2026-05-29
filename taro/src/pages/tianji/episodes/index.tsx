import { useState } from 'react';
import { View, Text, ScrollView, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { TIANJI_EPISODES } from '../../../../../lib/nihai';
import OrnamentLine from '../../../components/OrnamentLine/index';
import './index.css';

const VIDEO_RANGES = [
  '01-03', '04-06', '07-09', '10-12', '13-16', '17-20',
  '21-24', '25-28', '29-31', '32-35', '36-38', '39-42',
  '43-45', '46-48', '49-51', '52-55', '56-58', '59-62',
  '63-65', '66-69', '70-72', '73-76', '77-80', '81-83',
];

export default function TianjiEpisodesPage() {
  const [activeDvd, setActiveDvd] = useState<number | null>(null);
  const [platform, setPlatform] = useState<'bilibili' | 'youtube'>('bilibili');
  const totalHours = TIANJI_EPISODES.length * 2;

  const handleCardClick = (dvd: number) => {
    setActiveDvd(activeDvd === dvd ? null : dvd);
  };

  return (
    <ScrollView className="page tj-ep-page" scrollY>
      {/* Back */}
      <View className="tj-ep-back-row">
        <Text className="tj-ep-back-link" onClick={() => Taro.navigateBack()}>‹ 返回天纪</Text>
      </View>

      {/* Hero */}
      <View className="tj-ep-hero">
        <OrnamentLine label="TIAN JI · 课程" />
        <Text className="tj-ep-title">24 集完整课程</Text>
        <Text className="tj-ep-subtitle">每集 2 小时 · 前半段命学 · 后半段易经 · 共 {totalHours} 小时</Text>
        <View className="tj-ep-stats">
          <Text className="tj-ep-stat">总集数 <Text className="tj-ep-stat-val">{TIANJI_EPISODES.length}</Text></Text>
          <Text className="tj-ep-stat-divider">|</Text>
          <Text className="tj-ep-stat">总时长 <Text className="tj-ep-stat-val">{totalHours}h</Text></Text>
          <Text className="tj-ep-stat-divider">|</Text>
          <Text className="tj-ep-stat">录制年份 <Text className="tj-ep-stat-val">1994</Text></Text>
        </View>

        {/* Platform toggle */}
        <View className="tj-ep-platform">
          <View
            className={`tj-ep-pf-btn ${platform === 'bilibili' ? 'active' : ''}`}
            onClick={() => setPlatform('bilibili')}
          >
            <Text>🅱 B站</Text>
          </View>
          <View
            className={`tj-ep-pf-btn ${platform === 'youtube' ? 'active' : ''}`}
            onClick={() => setPlatform('youtube')}
          >
            <Text>▶ YouTube</Text>
          </View>
        </View>
      </View>

      {/* Episode list */}
      <View className="tj-ep-list">
        {TIANJI_EPISODES.map((ep, idx) => {
          const isActive = activeDvd === ep.dvd;
          return (
            <View
              key={ep.dvd}
              className={`tj-ep-card ${isActive ? 'active' : ''}`}
            >
              <View className="tj-ep-card-header" onClick={() => handleCardClick(ep.dvd)}>
                <View className={`tj-ep-card-num ${isActive ? 'active' : ''}`}>
                  <Text>{ep.dvd}</Text>
                </View>
                <View className="tj-ep-card-info">
                  <View className="tj-ep-card-title-row">
                    <Text className={`tj-ep-card-title ${isActive ? 'active' : ''}`}>
                      {ep.firstHalf}
                    </Text>
                    <Text className="tj-ep-card-badge">第 {VIDEO_RANGES[idx]} 集</Text>
                  </View>
                  <Text className="tj-ep-card-second">{ep.secondHalf}</Text>
                </View>
                <Text className={`tj-ep-card-arrow ${isActive ? 'open' : ''}`}>▼</Text>
              </View>

              {isActive && (
                <View className="tj-ep-card-body">
                  <View className="tj-ep-player-placeholder">
                    <Text className="tj-ep-player-text">
                      {platform === 'bilibili' ? 'B站视频播放器' : 'YouTube 视频播放器'}
                    </Text>
                    <Text className="tj-ep-player-hint">
                      DVD {ep.dvd} · 第 {VIDEO_RANGES[idx]} 集
                    </Text>
                  </View>
                  <View className="tj-ep-highlights">
                    <Text className="tj-ep-highlights-label">DVD {ep.dvd} 内容要点</Text>
                    <View className="tj-ep-highlights-tags">
                      {ep.highlights.map((h, i) => (
                        <Text key={i} className="tj-ep-highlight-tag">{h}</Text>
                      ))}
                    </View>
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
