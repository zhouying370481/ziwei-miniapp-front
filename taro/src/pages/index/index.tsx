import { Button, ScrollView, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useState } from 'react';
import type { DailyFortune } from '../../../../lib/nihai/daily';
import BannerAd from '../../components/BannerAd/index';
import LoadingDots from '../../components/LoadingDots/index';
import { CONFIG } from '../../lib/config';
import { enableShareMenu, getShareResult } from '../../lib/share';
import { wsStream } from '../../lib/ws-client';
import './index.css';

const SCORE_COLORS: Record<string, string> = {
  '上佳': '#c0392b',
  '吉': '#e67e22',
  '中吉': '#f39c12',
  '小吉': '#27ae60',
  '平': '#7f8c8d',
  '待定': '#95a5a6',
};

export default function DailyPage() {
  const [fortune, setFortune] = useState<DailyFortune | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => { enableShareMenu(); }, []);

  Taro.useShareAppMessage(() => getShareResult('daily'));
  Taro.useShareTimeline(() => ({ title: '每日时局参考解读', query: '' }));

  useEffect(() => {
    Taro.request({
      url: `${CONFIG.API_BASE}/api/daily`,
      success: (res) => {
        setFortune(res.data);
        setLoading(false);
      },
      fail: () => setLoading(false),
    });
  }, []);

  const handleAiInterpret = () => {
    if (!fortune || aiLoading) return;
    setAiLoading(true);
    setAiText('');

    const cacheKey = `daily_ai_${fortune.date}`;
    const cached = Taro.getStorageSync(cacheKey);
    if (cached) {
      setAiText(cached);
      setAiLoading(false);
      return;
    }

    let text = '';
    wsStream('daily', { fortune }, {
      onDelta: (chunk) => {
        text += chunk;
        setAiText(text);
      },
      onDone: () => {
        if (text) {
          Taro.setStorageSync(cacheKey, text);
        }
        setAiLoading(false);
      },
      onError: (msg) => {
        setAiText(msg || 'AI 分析暂时不可用');
        setAiLoading(false);
      },
    });
  };

  const today = new Date();
  const dateStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日`;

  if (loading) {
    return (
      <View className="page page-loading">
        <Text className="loading-text">加载中...</Text>
      </View>
    );
  }

  if (!fortune) {
    return (
      <View className="page page-loading">
        <Text className="loading-text">加载失败</Text>
        <Button className="retry-btn" onClick={() => Taro.reLaunch({ url: '/pages/index/index' })}>重试</Button>
      </View>
    );
  }

  const h = fortune.hexagram;

  return (
    <ScrollView className="page" scrollY>
      <View className="page-content">
        {/* Header */}
        <View className="header">
          <Text className="header-sub">DAILY FORTUNE</Text>
          <Text className="header-title">每日时局参考</Text>
          <Text className="header-date">{dateStr} · 国学娱乐参考</Text>
        </View>

      {/* Hexagram Card */}
      <View className="card">
        <View className="hexagram-header">
          <Text className="hexagram-name">{h.name}</Text>
          <Text className="hexagram-comp">{h.composition}</Text>
        </View>
        <View className="hexagram-score">
          <Text className="score-label">今日时局参考</Text>
          <Text className="score-value" style={{ color: SCORE_COLORS[fortune.score] || 'var(--t-text)' }}>
            {fortune.score}
          </Text>
        </View>
        <View className="hexagram-meaning">
          <Text className="meaning-text">「{h.meaning}」</Text>
          <Text className="meaning-ni">{h.niInterpretation}</Text>
        </View>
      </View>

      {/* Lucky Info */}
      <View className="lucky-grid">
        {[
          { label: '吉方', value: fortune.luckyDirection },
          { label: '幸运色', value: fortune.luckyColor },
          { label: '幸运数', value: String(fortune.luckyNumber) },
        ].map(item => (
          <View key={item.label} className="lucky-item">
            <Text className="lucky-label">{item.label}</Text>
            <Text className="lucky-value">{item.value}</Text>
          </View>
        ))}
      </View>

      {/* Advice */}
      <View className="section-card">
        <Text className="section-title">今日宜忌</Text>
        <Text className="section-body">{fortune.advice}</Text>
      </View>

      {/* Career / Love / Health */}
      {[
        { label: '事业', text: fortune.career },
        { label: '感情', text: fortune.love },
        { label: '健康', text: fortune.health },
      ].map(section => (
        <View key={section.label} className="mini-card">
          <Text className="mini-label">{section.label}</Text>
          <Text className="mini-body">{section.text}</Text>
        </View>
      ))}

      {/* AI Interpretation */}
      <View className="section-card">
        <View className="ai-header">
          <Text className="section-title">AI 深度解读</Text>
          {!aiText && !aiLoading && (
            <Button className="ai-btn" onClick={handleAiInterpret}>生成解读</Button>
          )}
        </View>
        {aiLoading && <LoadingDots text="AI 正在结合卦象为您解读..." />}
        {aiText && (
          <Text className="ai-text">{aiText}</Text>
        )}
      </View>

      <BannerAd />

      {/* Navigation */}
      <View className="nav-row">
        <Button className="nav-btn nav-primary" onClick={() => Taro.switchTab({ url: '/pages/chart/index' })}>
          起命盘
        </Button>
        <Button className="nav-btn nav-secondary" onClick={() => Taro.navigateTo({ url: '/pages/divine/index' })}>
          占一卦
        </Button>
      </View>

      {/* Disclaimer */}
      <View className="disclaimer">
        <Text>以上内容基于传统易经文化生成，仅供国学娱乐参考，不构成决策依据。</Text>
        <Text>心态决定时局参考，保持积极乐观。</Text>
      </View>
      </View>
    </ScrollView>
  );
}
