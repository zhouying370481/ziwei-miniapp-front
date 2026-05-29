import { useState, useRef, useCallback, useEffect } from 'react';
import { View, Text, ScrollView, Button, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import type { BirthInfo, ZiweiChart } from '../../../../lib/ziwei/types';
import { CONFIG } from '../../lib/config';
import { enableShareMenu, getShareResult } from '../../lib/share';
import { tryUseOrReward } from '../../lib/counter';
import { saveHemingHistory } from '../../lib/history';
import BirthForm, { BirthFormState } from '../../components/BirthForm/index';
import { wsStream } from '../../lib/ws-client';
import BannerAd from '../../components/BannerAd/index';
import BackNav from '../../components/BackNav/index';
import AiContent from '../../components/AiContent/index';
import LoadingDots from '../../components/LoadingDots/index';
import { APP_CONFIG } from '../../config';
import './index.css';

const QUICK_QUESTIONS = [
  '双方缘分如何？',
  '感情上需要注意什么？',
  '事业上是否互补？',
  '相处建议有哪些？',
  '大限同步性如何？',
  '有哪些有利因素？',
];

export default function HemingPage() {
  const [formA, setFormA] = useState<BirthFormState | null>(null);
  const [formB, setFormB] = useState<BirthFormState | null>(null);
  const [chartA, setChartA] = useState<ZiweiChart | null>(null);
  const [chartB, setChartB] = useState<ZiweiChart | null>(null);
  const [analysis, setAnalysis] = useState('');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [mode, setMode] = useState<'form' | 'result'>('form');
  const [error, setError] = useState('');
  const analysisRef = useRef('');

  useEffect(() => { enableShareMenu(); }, []);
  Taro.useShareAppMessage(() => getShareResult('heming'));
  Taro.useShareTimeline(() => ({ title: '双人合盘分析', query: '' }));

  const formToBirthInfo = useCallback((f: BirthFormState): BirthInfo => {
    const y = parseInt(f.year) || 0;
    const m = parseInt(f.month) || 0;
    const d = parseInt(f.day) || 0;
    const hour = f.unknownTime ? 0 : (() => {
      const clockMins = (parseInt(f.clockHour) || 0) * 60 + (parseInt(f.clockMinute) || 0);
      const offset = 0;
      const solar = ((clockMins + offset) % 1440 + 1440) % 1440;
      if (solar >= 1380 || solar < 60) return 0;
      return Math.floor((solar - 60) / 120) + 1;
    })();
    return {
      year: y, month: m, day: d, hour,
      gender: f.gender,
      province: f.province || undefined,
      city: f.city || undefined,
    };
  }, []);

  const runAnalysis = async (followUp?: string) => {
    if (!formA || !formB) {
      Taro.showToast({ title: '请填写双方出生信息', icon: 'none' });
      return;
    }

    const canHeming = await tryUseOrReward('heming');
    if (canHeming === 'exhausted') {
      Taro.showToast({ title: '今日合盘次数已用完', icon: 'none' });
      return;
    }

    setLoading(true);
    setError('');

    try {
      let ca = chartA;
      let cb = chartB;

      if (!ca) {
        const infoA = formToBirthInfo(formA);
        const resA = await Taro.request({
          url: `${CONFIG.API_BASE}/api/generate`,
          method: 'POST',
          data: infoA,
          header: { 'Content-Type': 'application/json' },
        });
        if (resA.statusCode !== 200) throw new Error((resA.data as any)?.error || '甲方命盘生成失败');
        ca = resA.data as ZiweiChart;
        setChartA(ca);
      }

      if (!cb) {
        const infoB = formToBirthInfo(formB);
        const resB = await Taro.request({
          url: `${CONFIG.API_BASE}/api/generate`,
          method: 'POST',
          data: infoB,
          header: { 'Content-Type': 'application/json' },
        });
        if (resB.statusCode !== 200) throw new Error((resB.data as any)?.error || '乙方命盘生成失败');
        cb = resB.data as ZiweiChart;
        setChartB(cb);
      }

      setLoading(false);
      setMode('result');
      setAiLoading(true);
      setAnalysis('');
      analysisRef.current = '';

      saveHemingHistory(formA, formB);

      wsStream('heming', { chartA: ca, chartB: cb, question: followUp || '' }, {
        onDelta: (text) => {
          analysisRef.current += text;
          setAnalysis(analysisRef.current);
        },
        onDone: () => {
          setAiLoading(false);
        },
        onError: (msg) => {
          setError(msg || '分析失败');
          setAiLoading(false);
        },
      });
    } catch (e: any) {
      setError(e.message || '请求失败，请重试');
      setLoading(false);
    }
  };

  const handleQuickQuestion = (q: string) => {
    setAnalysis('');
    analysisRef.current = '';
    setAiLoading(true);
    setQuestion(q);

    wsStream('heming', { chartA, chartB, question: q }, {
      onDelta: (text) => {
        analysisRef.current += text;
        setAnalysis(analysisRef.current);
      },
      onDone: () => setAiLoading(false),
      onError: (msg) => {
        setError(msg || '分析失败');
        setAiLoading(false);
      },
    });
  };

  const handleSendQuestion = () => {
    if (!question.trim()) return;
    handleQuickQuestion(question.trim());
  };

  const handleReset = () => {
    setChartA(null);
    setChartB(null);
    setAnalysis('');
    analysisRef.current = '';
    setQuestion('');
    setError('');
    setMode('form');
    setAiLoading(false);
  };

  const isValid = formA && formB && formA.year && formA.month && formA.day && formB.year && formB.month && formB.day;

  return (
    <ScrollView className="page hm-page" scrollY>
      <BackNav title="合盘分析" />

      {/* Error */}
      {error && (
        <View className="hm-error">
          <Text>{error}</Text>
        </View>
      )}

      {mode === 'form' ? (
        /* ====== 表单模式 ====== */
        <View className="hm-form-view">
          <View className="hm-form-hero">
            <Text className="hm-form-icon">☯</Text>
            <Text className="hm-form-h1">双人合盘</Text>
            <Text className="hm-form-p">输入双方出生信息，AI 分析命理契合度</Text>
          </View>

          <View className="hm-forms-grid">
            <View className="hm-form-col">
              <BirthForm
                hideSubmit
                label="甲方 · 出生信息"
                onFormSave={setFormA}
                initialData={formA || undefined}
                onSubmit={() => {}}
              />
            </View>
            <View className="hm-form-col">
              <BirthForm
                hideSubmit
                label="乙方 · 出生信息"
                onFormSave={setFormB}
                initialData={formB || undefined}
                onSubmit={() => {}}
              />
            </View>
          </View>

          <Button
            className={`hm-submit ${!isValid ? 'disabled' : ''}`}
            loading={loading}
            disabled={loading || !isValid}
            onClick={() => runAnalysis()}
          >
            {loading ? '分析中…' : '开始合盘分析'}
          </Button>
        </View>
      ) : (
        /* ====== 结果模式 ====== */
        <View className="hm-result-view">
          {/* Analysis Section */}
          {(analysis || aiLoading) && (
            <View className="hm-analysis-card">
              <View className="hm-analysis-header">
                <Text className="hm-analysis-title">合盘分析</Text>
                {aiLoading && <LoadingDots text="AI 正在分析..." />}
              </View>
              <AiContent text={analysis} sectionMatch="bracket" />
            </View>
          )}

          {/* Quick Questions */}
          {!aiLoading && analysis && (
            <View className="hm-questions-card">
              <Text className="hm-questions-title">追问合盘</Text>
              <View className="hm-quick-grid">
                {QUICK_QUESTIONS.map(q => (
                  <View
                    key={q}
                    className="hm-quick-btn"
                    onClick={() => handleQuickQuestion(q)}
                  >
                    <Text>{q}</Text>
                  </View>
                ))}
              </View>
              <View className="hm-input-row">
                <Input
                  className="hm-input"
                  placeholder="输入您的问题..."
                  value={question}
                  onInput={e => setQuestion(e.detail.value)}
                  confirmType="send"
                  onConfirm={handleSendQuestion}
                />
                <Button className="hm-send-btn" onClick={handleSendQuestion}>发送</Button>
              </View>
            </View>
          )}

          <BannerAd />

          {/* Reset */}
          <View className="hm-reset-row">
            <Button className="hm-reset-btn" onClick={handleReset}>重新填写</Button>
          </View>

          {/* Disclaimer */}
          <View className="hm-disclaimer">
            <Text>以上内容基于紫微斗数传统文化生成，仅供国学娱乐参考。</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
