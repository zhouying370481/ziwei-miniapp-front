import { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, Button, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { coinDivination, numberDivination, timeDivination, manualDivination, buildResult } from '../../../../lib/nihai/yijing';
import { enableShareMenu, getShareResult } from '../../lib/share';
import { tryUseOrReward } from '../../lib/counter';
import { saveDivinationHistory, updateDivinationAiText } from '../../lib/history';
import type { DivinationResult, DivinationMethod } from '../../../../lib/nihai/types';
import { wsStream } from '../../lib/ws-client';
import HexagramDisplay from '../../components/HexagramDisplay/index';
import BannerAd from '../../components/BannerAd/index';
import BackNav from '../../components/BackNav/index';
import AiContent from '../../components/AiContent/index';
import LoadingDots from '../../components/LoadingDots/index';
import './index.css';

const QUICK_QUESTIONS = [
  '当前时局参考如何？',
  '事业发展方向？',
  '感情方面启示？',
  '需要注意什么？',
  '近期决策建议？',
];

export default function DivinePage() {
  const [method, setMethod] = useState<DivinationMethod>('coin');
  const [result, setResult] = useState<DivinationResult | null>(null);
  const [analysis, setAnalysis] = useState('');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'form' | 'result'>('form');
  const [num1, setNum1] = useState('3');
  const [num2, setNum2] = useState('8');
  const [num3, setNum3] = useState('6');
  const analysisRef = useRef('');
  const [manualCoins, setManualCoins] = useState<boolean[][]>([]);
  const [tossCount, setTossCount] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [lastToss, setLastToss] = useState<boolean[] | null>(null);
  const divinationIdRef = useRef('');

  useEffect(() => { enableShareMenu(); }, []);
  Taro.useShareAppMessage(() => getShareResult('divine'));
  Taro.useShareTimeline(() => ({ title: '易经易学推演', query: '' }));

  const handleCoinToss = () => {
    if (isFlipping) return;
    setIsFlipping(true);
    setLastToss(null);

    const results = [Math.random() < 0.5, Math.random() < 0.5, Math.random() < 0.5];

    setTimeout(() => {
      setLastToss(results);
      setIsFlipping(false);
      setManualCoins(prev => [...prev, results]);
      setTossCount(prev => prev + 1);
    }, 600);
  };

  const handleAutoDivine = async () => {
    setIsFlipping(true);
    setLastToss(null);

    setTimeout(() => {
      const lines = coinDivination();
      const r = buildResult(lines, 'coin');
      setResult(r);
      setLastToss(null);
      setIsFlipping(false);
      setManualCoins([]);
      setTossCount(0);
      setMode('result');
      setAnalysis('');
      analysisRef.current = '';
      runAiInterpretation(r);
    }, 800);
  };

  const runAiInterpretation = async (r: DivinationResult, followUp?: string) => {
    const canDivine = await tryUseOrReward('divine');
    if (canDivine === 'exhausted') {
      Taro.showToast({ title: '今日易学推演次数已用完', icon: 'none' });
      return;
    }

    setAiLoading(true);
    setError('');

    // 保存到历史（异步，不阻塞）
    saveDivinationHistory({
      method: r.method,
      question: followUp || question,
      result: r,
      label: r.hexagram?.name || '起卦记录',
    }).then(id => { divinationIdRef.current = id; });

    wsStream('divine', { divination: r, question: followUp || '' }, {
      onDelta: (text) => {
        analysisRef.current += text;
        setAnalysis(analysisRef.current);
      },
      onDone: () => {
        setAiLoading(false);
        if (divinationIdRef.current) {
          updateDivinationAiText(divinationIdRef.current, analysisRef.current);
          divinationIdRef.current = '';
        }
      },
      onError: (msg) => {
        setError(msg || '解读失败');
        setAiLoading(false);
      },
    });
  };

  const handleNumberDivine = async () => {
    const n1 = parseInt(num1) || 1;
    const n2 = parseInt(num2) || 1;
    const n3 = parseInt(num3) || 1;
    const lines = numberDivination(n1, n2, n3);
    const r = buildResult(lines, 'number');
    setResult(r);
    setMode('result');
    setAnalysis('');
    analysisRef.current = '';
    runAiInterpretation(r);
  };

  const handleTimeDivine = async () => {
    const lines = timeDivination();
    const r = buildResult(lines, 'time');
    setResult(r);
    setMode('result');
    setAnalysis('');
    analysisRef.current = '';
    runAiInterpretation(r);
  };

  const handleQuickQuestion = (q: string) => {
    if (!result) return;
    setAnalysis('');
    analysisRef.current = '';
    setAiLoading(true);
    setQuestion(q);
    wsStream('divine', { divination: result, question: q }, {
      onDelta: (text) => {
        analysisRef.current += text;
        setAnalysis(analysisRef.current);
      },
      onDone: () => setAiLoading(false),
      onError: (msg) => {
        setError(msg || '解读失败');
        setAiLoading(false);
      },
    });
  };

  const handleSendQuestion = () => {
    if (!question.trim() || !result) return;
    handleQuickQuestion(question.trim());
  };

  const handleReset = () => {
    setResult(null);
    setAnalysis('');
    analysisRef.current = '';
    setQuestion('');
    setError('');
    setMode('form');
    setAiLoading(false);
    setManualCoins([]);
    setTossCount(0);
    setLastToss(null);
  };

  const renderCoinForm = () => (
    <View className="dv-coin-section">
      <Text className="dv-section-label">三枚硬币 · 掷六次</Text>
      <Text className="dv-hint">已被掷 {tossCount}/6 次</Text>

      {/* Coin display */}
      <View className="dv-coins-row">
        {lastToss ? (
          lastToss.map((heads, i) => (
            <View key={i} className={`dv-coin ${heads ? 'heads' : 'tails'}`}>
              <Text>{heads ? '正' : '反'}</Text>
            </View>
          ))
        ) : (
          [0, 1, 2].map(i => (
            <View key={i} className={`dv-coin ${isFlipping ? 'flipping' : 'idle'}`}>
              <Text>?</Text>
            </View>
          ))
        )}
      </View>

      <View className="dv-coin-btns">
        {tossCount < 6 && (
          <Button
            className="dv-toss-btn"
            disabled={isFlipping}
            loading={isFlipping}
            onClick={handleCoinToss}
          >
            {isFlipping ? '掷筊中…' : `掷第 ${tossCount + 1} 次`}
          </Button>
        )}
        {tossCount > 0 && (
          <Button className="dv-toss-clear" onClick={() => { setManualCoins([]); setTossCount(0); setLastToss(null); }}>
            重新开始
          </Button>
        )}
      </View>

      {tossCount > 0 && (
        <View className="dv-toss-records">
          {manualCoins.map((toss, i) => {
            const heads = toss.filter(Boolean).length;
            const label = ['⚋⚋⚋ 老阴', '⚊⚋⚋ 少阳', '⚊⚊⚋ 少阴', '⚊⚊⚊ 老阳'][heads];
            return (
              <View key={i} className="dv-toss-record">
                <Text className="dv-toss-idx">第{i + 1}爻</Text>
                <Text className="dv-toss-detail">{toss.map(t => t ? '正' : '反').join(' ')}</Text>
                <Text className={`dv-toss-label ${heads === 0 || heads === 3 ? 'changing' : ''}`}>{label}</Text>
              </View>
            );
          })}
        </View>
      )}

      <Button
        className="dv-start-btn"
        disabled={tossCount < 6}
        onClick={() => {
          if (tossCount < 6) {
            Taro.showToast({ title: `还需掷 ${6 - tossCount} 次`, icon: 'none' });
            return;
          }
          const values = manualCoins.map(toss => {
            const heads = toss.filter(Boolean).length;
            return heads === 0 ? 6 : heads === 1 ? 7 : heads === 2 ? 8 : 9;
          });
          const lines = manualDivination(values);
          const r = buildResult(lines, 'manual');
          setResult(r);
          setMode('result');
          setAnalysis('');
          analysisRef.current = '';
          runAiInterpretation(r);
        }}
      >
        起卦解卦
      </Button>

      <View className="dv-auto-divider">
        <Text className="dv-auto-line" />
        <Text className="dv-auto-text">或一键自动</Text>
        <Text className="dv-auto-line" />
      </View>

      <Button className="dv-auto-btn" onClick={handleAutoDivine}>
        一键起卦 · 自动掷筊
      </Button>
    </View>
  );

  const renderNumberForm = () => (
    <View className="dv-number-section">
      <Text className="dv-section-label">输入三个数字</Text>
      <Text className="dv-hint">第一个数 ÷ 8 得上卦，第二个 ÷ 8 得下卦，第三个 ÷ 6 得动爻</Text>
      <View className="dv-number-grid">
        <View className="dv-number-item">
          <Text className="dv-number-label">上卦数</Text>
          <Input
            className="dv-number-input"
            type="number"
            value={num1}
            onInput={e => setNum1(e.detail.value)}
          />
        </View>
        <View className="dv-number-item">
          <Text className="dv-number-label">下卦数</Text>
          <Input
            className="dv-number-input"
            type="number"
            value={num2}
            onInput={e => setNum2(e.detail.value)}
          />
        </View>
        <View className="dv-number-item">
          <Text className="dv-number-label">动爻数</Text>
          <Input
            className="dv-number-input"
            type="number"
            value={num3}
            onInput={e => setNum3(e.detail.value)}
          />
        </View>
      </View>
      <Button className="dv-start-btn" onClick={handleNumberDivine}>起卦</Button>
    </View>
  );

  const renderTimeForm = () => (
    <View className="dv-time-section">
      <Text className="dv-section-label">时间卦 · 以当前时刻起卦</Text>
      <Text className="dv-hint">取年+月+日 ÷8 得上卦，时+分+日 ÷8 得下卦，总和 ÷6 得动爻</Text>
      <View className="dv-time-info">
        <Text className="dv-time-title">当前时间</Text>
        <Text className="dv-time-value">{new Date().toLocaleString('zh-CN')}</Text>
      </View>
      <Button className="dv-start-btn" onClick={handleTimeDivine}>以此时起卦</Button>
    </View>
  );

  return (
    <ScrollView className="page dv-page" scrollY>
      <BackNav title="易经易学推演" />

      {/* Error */}
      {error && (
        <View className="dv-error">
          <Text>{error}</Text>
        </View>
      )}

      {mode === 'form' ? (
        /* ====== 表单模式 ====== */
        <View className="dv-form-view">
          <View className="dv-form-hero">
            <Text className="dv-form-icon">☰</Text>
            <Text className="dv-form-h1">易经易学推演</Text>
            <Text className="dv-form-p">起一卦，以应天地人三才之变</Text>
          </View>

          {/* Method tabs */}
          <View className="dv-method-tabs">
            {(['coin', 'number', 'time'] as DivinationMethod[]).map(m => (
              <View
                key={m}
                className={`dv-method-tab ${method === m ? 'active' : ''}`}
                onClick={() => setMethod(m)}
              >
                <Text>{m === 'coin' ? '金钱卦' : m === 'number' ? '数字卦' : '时间卦'}</Text>
              </View>
            ))}
          </View>

          <View className="dv-method-body">
            {method === 'coin' && renderCoinForm()}
            {method === 'number' && renderNumberForm()}
            {method === 'time' && renderTimeForm()}
          </View>

          <BannerAd />
        </View>
      ) : (
        /* ====== 结果模式 ====== */
        <View className="dv-result-view">
          {/* Hexagrams */}
          {result && (
            <>
              <HexagramDisplay hexagram={result.hexagram} label="本卦" />
              {result.hasChanging && (
                <>
                  <View className="dv-arrow-down">↓ 变爻 {result.changingPosition} →</View>
                  <HexagramDisplay hexagram={result.changed} label="变卦" compact />
                </>
              )}
              <HexagramDisplay hexagram={result.inner} label="互卦" compact />
            </>
          )}

          {/* AI Analysis */}
          {(analysis || aiLoading) && (
            <View className="dv-analysis-card">
              <View className="dv-analysis-header">
                <Text className="dv-analysis-title">AI 解卦</Text>
                {aiLoading && <LoadingDots text="AI 正在解卦..." />}
              </View>
              <AiContent text={analysis} sectionMatch="bracket" />
            </View>
          )}

          {/* Quick questions */}
          {!aiLoading && analysis && (
            <View className="dv-questions-card">
              <Text className="dv-questions-title">追问卦象</Text>
              <View className="dv-quick-grid">
                {QUICK_QUESTIONS.map(q => (
                  <View key={q} className="dv-quick-btn" onClick={() => handleQuickQuestion(q)}>
                    <Text>{q}</Text>
                  </View>
                ))}
              </View>
              <View className="dv-input-row">
                <Input
                  className="dv-input"
                  placeholder="输入您的问题..."
                  value={question}
                  onInput={e => setQuestion(e.detail.value)}
                  confirmType="send"
                  onConfirm={handleSendQuestion}
                />
                <Button className="dv-send-btn" onClick={handleSendQuestion}>发送</Button>
              </View>
            </View>
          )}

          <BannerAd />

          <View className="dv-reset-row">
            <Button className="dv-reset-btn" onClick={handleReset}>重新起卦</Button>
          </View>

          <View className="dv-disclaimer">
            <Text>以上内容基于传统易经文化生成，仅供国学娱乐参考。</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
