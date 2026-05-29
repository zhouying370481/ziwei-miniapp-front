import { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import type { BirthInfo, ZiweiChart, Star, Palace } from '../../../../lib/ziwei/types';
import type { TimeView } from '../../components/TimeNav/index';
import BirthForm from '../../components/BirthForm/index';
import ChartBoard from '../../components/ChartBoard/index';
import PatternsCard from '../../components/PatternsCard/index';
import InsightPanel from '../../components/InsightPanel/index';
import BannerAd from '../../components/BannerAd/index';
import BackNav from '../../components/BackNav/index';
import { CONFIG } from '../../lib/config';
import { AdService } from '../../lib/ad';
import { enableShareMenu, getShareResult } from '../../lib/share';
import { tryUseOrReward } from '../../lib/counter';
import { saveChartHistory } from '../../lib/history';
import { APP_CONFIG } from '../../config';
import './index.css';

export default function ChartPage() {
  const [chart, setChart] = useState<ZiweiChart | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focus, setFocus] = useState<{ type: string; label: string; palace?: Palace; star?: Star; siHua?: any } | null>(null);
  const warmedUp = useRef(false);

  const handleSubmit = async (info: BirthInfo) => {
    const canChart = await tryUseOrReward('chart');
    if (canChart === 'exhausted') {
      setError('今日排盘次数已用完，明天再来吧！');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await Taro.request({
        url: `${CONFIG.API_BASE}/api/generate`,
        method: 'POST',
        data: info,
        header: { 'Content-Type': 'application/json' },
      });
      if (res.statusCode !== 200) {
        throw new Error((res.data as any)?.error || '命盘生成失败');
      }
      setChart(res.data as ZiweiChart);
      setFocus(null);
      saveChartHistory(info, res.data);

      AdService.showInterstitial();

      if (!warmedUp.current) {
        warmedUp.current = true;
        Taro.request({
          url: `${CONFIG.API_BASE}/api/interpret`,
          method: 'POST',
          data: { chart: res.data, messages: [{ role: 'user', content: '预载' }] },
        }).catch(() => {});
      }
    } catch (e: any) {
      setError(e.message || e.errMsg || '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setChart(null);
    setError('');
    setFocus(null);
  };

  const handleStarClick = (star: Star, palace: Palace) => {
    setFocus({ type: 'star', label: `${star.name} · ${palace.name}`, star, palace });
  };

  const handlePalaceClick = (palace: Palace) => {
    setFocus({ type: 'palace', label: palace.name, palace });
  };

  const handleSiHuaClick = (starName: string, siHua: string, view: TimeView) => {
    setFocus({ type: 'sihua', label: `${starName} 化${siHua}`, siHua: { starName, siHua, view } });
  };

  useEffect(() => { enableShareMenu(); }, []);

  Taro.useShareAppMessage(() => getShareResult('chart', chart ? '/pages/chart/index' : undefined));
  Taro.useShareTimeline(() => ({ title: '紫微命盘', query: '' }));

  return (
    <ScrollView className="page" scrollY>
      {!chart ? (
        <View className="chart-form-view">
          <BackNav title="紫微命盘" />

          <View className="chart-form-content">
            <View className="chart-form-hero">
              <Text className="chart-form-icon">☯</Text>
              <Text className="chart-form-h1">起紫微命盘</Text>
              <Text className="chart-form-p">输入出生年月日时 · 支持公历/农历</Text>
            </View>

            <BirthForm onSubmit={handleSubmit} loading={loading} />

            {error && (
              <View className="chart-error">
                <Text>{error}</Text>
              </View>
            )}
          </View>
        </View>
      ) : (
        <View className="chart-result-view">
          <ChartBoard
            chart={chart}
            onStarSelect={handleStarClick}
            onPalaceSelect={handlePalaceClick}
            onSiHuaClick={handleSiHuaClick}
          />

          <View className="chart-result-actions">
            <Button className="chart-reset-btn" onClick={handleReset}>重新起盘</Button>
          </View>

          <PatternsCard chart={chart} />

          <BannerAd />

          <InsightPanel
            chart={chart}
            focus={focus}
            onClearFocus={() => setFocus(null)}
          />

          <BannerAd />
        </View>
      )}
    </ScrollView>
  );
}
