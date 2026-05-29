import { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, Input, Button, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import type { ZiweiChart, Palace, Star } from '../../../../lib/ziwei/types';
import { wsStream } from '../../lib/ws-client';
import { tryUseOrReward, getDailyUsage } from '../../lib/counter';
import AiContent from '../AiContent/index';
import LoadingDots from '../LoadingDots/index';
import './index.css';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface InsightPanelProps {
  chart: ZiweiChart;
  focus?: { type: string; label: string; palace?: Palace; star?: Star; siHua?: any } | null;
  onClearFocus?: () => void;
}

const TOPICS = [
  { key: 'overview', label: '命格' },
  { key: 'love', label: '感情' },
  { key: 'career', label: '事业' },
  { key: 'wealth', label: '财帛趋势' },
  { key: 'health', label: '健康' },
  { key: 'personality', label: '性格' },
];

type TopicKey = typeof TOPICS[number]['key'];
type ViewMode = 'professional' | 'simple';

const TOPIC_PROMPTS: Record<string, string> = {
  overview: `请生成命格总览，按以下结构输出：

**【命格定性】**
用一句话概括这个命盘的核心格局与命主气质。

**【主星解读】**
命宫主星的核心特质。

**【三方四正】**
财、官、迁三宫的联动分析及整体格局。

**【当前大限】**
当下大限时局参考方向与最值得关注的事项。

**【优势与注意】**
命盘天赋优势，以及需要注意的风险或功课。`,

  love: `请深度分析感情婚姻运，按以下结构输出：

**【感情格局】**
一句话定性感情命格。

**【夫妻宫分析】**
夫妻宫主星、四化。

**【当前大限情感走向】**
当下10年感情走向与关键节点。

**【实际建议】**
具体可行的感情建议。`,

  career: `请深度分析事业走向，按以下结构输出：

**【事业格局】**
一句话定性事业命格，宜任职或宜创业。

**【官禄宫分析】**
官禄宫主星、四化。

**【当前大限事业走向】**
当下10年事业走向。

**【实际建议】**
适合的方向、行业与策略。`,

  wealth: `请深度分析财帛趋势，按以下结构输出：

**【财帛趋势格局】**
一句话定性财帛趋势模式。

**【财帛宫分析】**
财帛宫主星、四化，财富来源与流动模式。

**【当前大限财帛趋势】**
当下财帛趋势走向与注意事项。

**【理财建议】**
具体的财务建议。`,

  health: `请分析健康时局参考，按以下结构输出：

**【疾厄宫主星】**
疾厄宫星曜与健康含义。

**【主要风险】**
结合倪海夏子午流注理论，分析主要健康隐患。

**【大限健康走势】**
当下健康趋势。

**【预防建议】**
具体注意事项与养生方向。`,

  personality: `请深度解析性格特质，按以下结构输出：

**【命宫主星性格】**
命宫主星的核心性格特质。

**【人际关系模式】**
与他人互动方式、待人处世风格。

**【优势与人生课题】**
天赋优势，以及需要面对的人生功课。`,
};

const SIMPLE_PROMPTS: Record<string, string> = {
  overview: `请用通俗易懂的方式解读这个命盘，结构如下：

**【核心结论】**
用最简单直白的话，1-2句话说清楚这个命盘最大的特点是什么。

**【行动建议】**
给出2-3条具体、可操作的建议。

**【详细解读】**
用简短的话解释命盘的关键配置，控制在150字以内。`,

  love: `请用通俗易懂的方式分析感情时局参考，结构如下：

**【核心结论】**
用最简单直白的话，1-2句话说清楚感情方面最大的特点。

**【行动建议】**
给出2-3条具体、可操作的情感建议。

**【详细解读】**
控制在150字以内。`,

  career: `请用通俗易懂的方式分析事业时局参考，结构如下：

**【核心结论】**
1-2句话说清楚事业方面最大的特点。

**【行动建议】**
给出2-3条具体、可操作的职业建议。`,

  wealth: `请用通俗易懂的方式分析财帛趋势，结构如下：

**【核心结论】**
1-2句话说清楚财帛趋势模式。

**【行动建议】**
给出2-3条具体、可操作的理财建议。`,

  health: `请用通俗易懂的方式分析健康时局参考，结构如下：

**【核心结论】**
1-2句话说清楚健康方面需要注意什么。

**【行动建议】**
给出2-3条具体、可操作的养生建议。`,

  personality: `请用通俗易懂的方式解析性格特质，结构如下：

**【核心结论】**
1-2句话说清楚这个人最大的性格特点。

**【行动建议】**
给出2-3条具体建议。`,
};

const PALACE_ROLES: Record<string, string> = {
  '命宫': '自我、性格、先天格局',
  '兄弟宫': '兄弟关系、合伙人',
  '夫妻宫': '感情关系、婚姻状态',
  '子女宫': '子女缘分、下属关系',
  '财帛宫': '财帛趋势来源、收入方式',
  '疾厄宫': '身体健康、意外',
  '迁移宫': '外出机遇、人际格局',
  '交友宫': '朋友圈、贵人、小人',
  '官禄宫': '事业成就、社会地位',
  '田宅宫': '不动产、家庭环境',
  '福德宫': '精神享受、内心福分',
  '父母宫': '父母关系、文书契约',
};

export default function InsightPanel({ chart, focus, onClearFocus }: InsightPanelProps) {
  const [topicMessages, setTopicMessages] = useState<Record<TopicKey, Record<ViewMode, Message[]>>>({
    overview: { professional: [], simple: [] },
    love: { professional: [], simple: [] },
    career: { professional: [], simple: [] },
    wealth: { professional: [], simple: [] },
    health: { professional: [], simple: [] },
    personality: { professional: [], simple: [] },
  });
  const [qaMessages, setQaMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [topicLoading, setTopicLoading] = useState(false);
  const [qaLoading, setQaLoading] = useState(false);
  const [exhaustedMsg, setExhaustedMsg] = useState('');
  const [started, setStarted] = useState(false);
  const [activeTopic, setActiveTopic] = useState<TopicKey>('overview');
  const [viewMode, setViewMode] = useState<ViewMode>('professional');
  const topicRef = useRef(topicMessages);
  const qaRef = useRef(qaMessages);
  const topicLoadingRef = useRef(false);
  const lastFocusRef = useRef('');

  useEffect(() => { topicRef.current = topicMessages; }, [topicMessages]);
  useEffect(() => { qaRef.current = qaMessages; }, [qaMessages]);
  useEffect(() => { topicLoadingRef.current = topicLoading; }, [topicLoading]);

  const sendTopicStream = useCallback(async (topicKey: TopicKey, text: string, mode: ViewMode) => {
    if (!text.trim() || topicLoadingRef.current) return;

    const result = await tryUseOrReward('interpret');
    if (result === 'exhausted') {
      setExhaustedMsg('今日解读次数已用完，明天再来吧！');
      return;
    }
    setExhaustedMsg('');

    topicLoadingRef.current = true;
    setTopicLoading(true);

    const currentMsgs = topicRef.current[topicKey][mode];
    const userMsg: Message = { role: 'user', content: text };
    const apiMsgs = [...currentMsgs, userMsg].map(m => ({ role: m.role, content: m.content }));

    setTopicMessages(prev => ({
      ...prev,
      [topicKey]: { ...prev[topicKey], [mode]: [...prev[topicKey][mode], userMsg, { role: 'assistant', content: '' }] },
    }));

    let assistantText = '';

    wsStream('interpret', { chart, messages: apiMsgs }, {
      onDelta: (chunk) => {
        assistantText += chunk;
        setTopicMessages(prev => {
          const msgs = [...prev[topicKey][mode]];
          msgs[msgs.length - 1] = { role: 'assistant', content: assistantText };
          return { ...prev, [topicKey]: { ...prev[topicKey], [mode]: msgs } };
        });
      },
      onDone: () => {
        topicLoadingRef.current = false;
        setTopicLoading(false);
      },
      onError: (msg) => {
        setTopicMessages(prev => {
          const msgs = [...prev[topicKey][mode]];
          msgs[msgs.length - 1] = { role: 'assistant', content: msg || '解读失败，请稍后重试。' };
          return { ...prev, [topicKey]: { ...prev[topicKey], [mode]: msgs } };
        });
        topicLoadingRef.current = false;
        setTopicLoading(false);
      },
    });
  }, [chart]);

  useEffect(() => {
    if (!started || !focus || focus.type !== 'palace' || !focus.palace) return;
    const key = `palace-${focus.palace.branch}`;
    if (key === lastFocusRef.current) return;
    lastFocusRef.current = key;

    const palace = focus.palace;
    const majorStars = palace.stars.filter(s => s.type === 'major');
    const starDesc = majorStars.length > 0
      ? majorStars.map(s => `${s.name}${s.siHua ? '化' + s.siHua : ''}`).join('、')
      : '空宫（借对宫）';
    const role = PALACE_ROLES[palace.name] ?? '';

    const prompt = `请重点分析【${palace.name}】（主管：${role}），该宫主星为${starDesc}，按以下结构输出：

**【宫位定性】**
${palace.name}在命盘中的意义。

**【主星解读】**
主星在此宫的倪海夏体系解读。

**【实际建议】**
基于此宫的具体建议。`;

    sendTopicStream(activeTopic, prompt, viewMode);
  }, [focus, activeTopic, viewMode]);

  const handleTopicClick = (topicKey: TopicKey) => {
    setActiveTopic(topicKey);
    if (!started) setStarted(true);
    const msgs = topicRef.current[topicKey][viewMode];
    if (msgs.length > 0) return;

    const prompt = viewMode === 'simple' ? SIMPLE_PROMPTS[topicKey] : TOPIC_PROMPTS[topicKey];
    sendTopicStream(topicKey, prompt, viewMode);
  };

  const handleSend = async () => {
    if (!input.trim() || qaLoading) return;

    const result = await tryUseOrReward('interpret');
    if (result === 'exhausted') {
      setExhaustedMsg('今日问答次数已用完，明天再来吧！');
      return;
    }
    setExhaustedMsg('');

    const text = input;
    setInput('');

    const userMsg: Message = { role: 'user', content: text };
    setQaMessages(prev => [...prev, userMsg, { role: 'assistant', content: '' }]);
    setQaLoading(true);

    const baseMsgs = [...qaRef.current, userMsg].map(m => ({ role: m.role, content: m.content }));
    const apiMsgs = [
      ...baseMsgs,
      { role: 'user' as const, content: `${text}\n\n请在回答末尾追加通俗版说明。` },
    ];

    let assistantText = '';
    wsStream('interpret', { chart, messages: apiMsgs }, {
      onDelta: (chunk) => {
        assistantText += chunk;
        setQaMessages(prev => {
          const msgs = [...prev];
          msgs[msgs.length - 1] = { role: 'assistant', content: assistantText };
          return msgs;
        });
      },
      onDone: () => setQaLoading(false),
      onError: (msg) => {
        setQaMessages(prev => {
          const msgs = [...prev];
          msgs[msgs.length - 1] = { role: 'assistant', content: msg || '请求失败' };
          return msgs;
        });
        setQaLoading(false);
      },
    });
  };

  const currentMessages = topicMessages[activeTopic][viewMode];
  const hasAnyTopicMessages = Object.values(topicMessages).some(
    topic => topic.professional.length > 0 || topic.simple.length > 0
  );

  const placeholderText = useRef([
    '我的命格有什么特点？',
    '我的感情时局参考如何？',
    '我适合创业还是上班？',
    '我的财帛趋势如何？',
    '我的健康需要注意什么？',
  ][Math.floor(Math.random() * 5)]);

  return (
    <View className="ip-container">
      <View className="ip-header">
        <View className="ip-title-row">
          <View className="ip-title-line" />
          <Text className="ip-title">命理解读</Text>
          <View className="ip-title-line" />
        </View>

        <View className="ip-topics">
          {TOPICS.map(t => {
            const isActive = activeTopic === t.key;
            const hasContent = topicMessages[t.key].professional.length > 0 || topicMessages[t.key].simple.length > 0;
            return (
              <View
                key={t.key}
                className={`ip-topic-btn ${isActive ? 'active' : ''}`}
                onClick={() => handleTopicClick(t.key)}
              >
                <Text>{t.label}</Text>
                {hasContent && !isActive && <View className="ip-topic-dot" />}
              </View>
            );
          })}
        </View>

        <View className="ip-mode-row">
          <Text
            className={`ip-mode-btn ${viewMode === 'professional' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('professional');
              if (topicRef.current[activeTopic].professional.length === 0) {
                sendTopicStream(activeTopic, TOPIC_PROMPTS[activeTopic], 'professional');
              }
            }}
          >
            专业版
          </Text>
          <Text
            className={`ip-mode-btn ${viewMode === 'simple' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('simple');
              if (topicRef.current[activeTopic].simple.length === 0) {
                sendTopicStream(activeTopic, SIMPLE_PROMPTS[activeTopic], 'simple');
              }
            }}
          >
            通俗版
          </Text>
        </View>
      </View>

      <ScrollView className="ip-content" scrollY>
        {exhaustedMsg && (
          <View className="ip-exhausted">
            <Text className="ip-exhausted-text">{exhaustedMsg}</Text>
          </View>
        )}

        {!hasAnyTopicMessages && !exhaustedMsg && !started && (
          <View className="ip-empty">
            <Text className="ip-empty-icon">✦</Text>
            <Text className="ip-empty-text">开启 AI 解读，深入分析命盘</Text>
            <View className="ip-start-btn" onClick={() => { setStarted(true); handleTopicClick('overview'); }}>
              <Text className="ip-start-btn-text">开始解读 (剩余 {getDailyUsage('interpret').remaining} 次)</Text>
            </View>
          </View>
        )}
        {!hasAnyTopicMessages && !exhaustedMsg && started && (
          <View className="ip-empty">
            <Text className="ip-empty-icon">✦</Text>
            <Text className="ip-empty-text">正在生成解读...</Text>
          </View>
        )}

        {currentMessages.map((msg, i) => {
          if (msg.role === 'user') return null;
          const isLast = i === currentMessages.length - 1;
          return (
            <View key={i} className="ip-msg">
              <Text className="ip-msg-label">
                ✦ {TOPICS.find(t => t.key === activeTopic)?.label}解读
              </Text>
              <AiContent text={msg.content} streaming={topicLoading && isLast} />
            </View>
          );
        })}

        {topicLoading && <LoadingDots text="AI 正在思考..." />}
      </ScrollView>

      <View className="ip-qa">
        <View className="ip-qa-title-row">
          <View className="ip-qa-line" />
          <Text className="ip-qa-title">AI 问答</Text>
          <View className="ip-qa-line" />
        </View>

        <ScrollView className="ip-qa-msgs" scrollY>
          {qaMessages.length === 0 && !qaLoading && (
            <Text className="ip-qa-placeholder">
              你可以这样提问：<Text className="ip-qa-example">{placeholderText.current}</Text>
            </Text>
          )}

          {qaMessages.map((msg, i) => {
            if (msg.role === 'user') {
              return (
                <View key={i} className="ip-qa-user">
                  <View className="ip-qa-user-bubble">
                    <Text>{msg.content}</Text>
                  </View>
                </View>
              );
            }
            const isLast = i === qaMessages.length - 1;
            return (
              <View key={i} className="ip-qa-ai">
                <Text className="ip-qa-ai-label">✦ AI 回答</Text>
                <View className="ip-qa-ai-bubble">
                  <AiContent text={msg.content} streaming={qaLoading && isLast} />
                </View>
              </View>
            );
          })}

          {qaLoading && (
            <View className="ip-loading">
              <Text className="ip-loading-text">AI 正在思考...</Text>
            </View>
          )}
        </ScrollView>

        <View className="ip-input-row">
          <Input
            className="ip-input"
            value={input}
            onInput={e => setInput(e.detail.value)}
            placeholder={qaLoading ? 'AI 分析中...' : '输入你的疑问...'}
            confirmType="send"
            onConfirm={handleSend}
          />
          <Button
            className="ip-send-btn"
            disabled={!input.trim() || qaLoading}
            onClick={handleSend}
          >
            {qaLoading ? '•••' : '追问'}
          </Button>
        </View>
      </View>
    </View>
  );
}
