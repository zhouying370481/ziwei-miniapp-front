import { View, Text, Button } from '@tarojs/components';
import { useState, useEffect } from 'react';
import Taro from '@tarojs/taro';
import './index.css';

const BEIDOU = ['天枢', '天璇', '天玑', '天权', '玉衡', '开阳', '摇光'];

export default function PreviewPage() {
  const [phase, setPhase] = useState<'intro' | 'content' | 'done'>('intro');
  const [init, setInit] = useState(false);

  useEffect(() => {
    setInit(true);
    const t1 = setTimeout(() => setPhase('content'), 1900);
    const t2 = setTimeout(() => setPhase('done'), 3500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const handleSkip = () => {
    setPhase('done');
  };

  const handleReplay = () => {
    setInit(false);
    setPhase('intro');
    setTimeout(() => {
      setInit(true);
      setTimeout(() => setPhase('content'), 1900);
      setTimeout(() => setPhase('done'), 3500);
    }, 100);
  };

  return (
    <View className="preview-page">
      {phase !== 'done' && (
        <View className={`scroll-intro ${phase === 'content' ? 'unrolled' : ''}`}>
          <View className="si-stars" />
          <View className="si-scroll-area">
            <View className={`si-paper ${phase === 'content' ? 'si-paper-open' : ''}`}>
              <View className="si-edge-top" />
              <View className="si-edge-bottom" />
              <View className="si-texture" />
              <View className={`si-content ${phase === 'content' ? 'si-content-show' : ''}`}>
                <Text className="si-beidou">{BEIDOU.join(' · ')}</Text>
                <View className="si-gold-line" />
                <Text className="si-title">紫微命盘</Text>
                <Text className="si-sub">观 天 之 象 · 察 人 之 命</Text>
                <Text className="si-author">倪海夏《天纪》正宗体系</Text>
                <View className="si-seal">
                  <Text>王多鱼印</Text>
                </View>
                <Text className="si-bagua">☰ ☱ ☲ ☳ ☴ ☵ ☶ ☷</Text>
              </View>
            </View>
            <View className="si-rod-right" />
            <View className={`si-rod-left ${init ? 'si-rod-left-move' : ''}`} />
          </View>
          <View className="si-skip" onClick={handleSkip}>
            <Text className="si-skip-text">跳 过 →</Text>
          </View>
        </View>
      )}

      {phase === 'done' && (
        <View className="preview-after">
          <Text className="pa-badge">SCROLL · INTRO · PREVIEW</Text>
          <Text className="pa-title">紫微卷轴 · 开场预览</Text>
          <Text className="pa-desc">
            刚才看到的卷轴效果会在每次进入主页时缓缓铺开。
            如果满意，告诉我，我把它接到主页 / 上线。
          </Text>
          <View className="pa-btns">
            <View className="pa-btn pa-btn-primary" onClick={handleReplay}>
              <Text>再 播 放 一 次</Text>
            </View>
            <View className="pa-btn pa-btn-outline" onClick={() => Taro.switchTab({ url: '/pages/index/index' })}>
              <Text>进 入 首 页</Text>
            </View>
          </View>
          <View className="pa-links">
            <Text className="pa-link" onClick={() => Taro.switchTab({ url: '/pages/chart/index' })}>命盘</Text>
            <Text className="pa-link-sep">·</Text>
            <Text className="pa-link" onClick={() => Taro.navigateTo({ url: '/pages/heming/index' })}>合盘</Text>
          </View>
          <View className="pa-timeline">
            <Text className="pa-tl-title">动画时间轴</Text>
            <Text className="pa-tl-item">· 0.0 ~ 1.7 s &nbsp;卷轴从中央向两侧展开</Text>
            <Text className="pa-tl-item">· 1.9 ~ 2.7 s &nbsp;宣纸内容浮现（标题 + 副标 + 朱砂印）</Text>
            <Text className="pa-tl-item">· 2.7 ~ 3.5 s &nbsp;停留欣赏</Text>
            <Text className="pa-tl-item">· 3.5 ~ 4.2 s &nbsp;整体淡出，进入主页</Text>
            <Text className="pa-tl-note">用户随时可点右下「跳过」直接进入主页。</Text>
          </View>
        </View>
      )}
    </View>
  );
}
