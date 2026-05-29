import OpenAI from 'openai';
import type { ZiweiChart } from '@/lib/ziwei/types';
import { SYSTEM_PROMPT, TOPIC_PROMPTS } from './prompts';
import { extractChartContext } from './knowledge';

interface ProviderConfig {
  provider: string;
  baseURL: string;
  apiKey: string;
  model: string;
  retryCount: number;
}

function getProviderConfigs(): ProviderConfig[] {
  const configs: ProviderConfig[] = [];

  const slots = ['PRIMARY', 'PROVIDER1', 'PROVIDER2'];
  for (const slot of slots) {
    const baseURL = process.env[`${slot}_BASE_URL`];
    const apiKey = process.env[`${slot}_API_KEY`];
    if (!baseURL || !apiKey) continue;

    configs.push({
      provider: process.env[`${slot}_PROVIDER`] || slot.toLowerCase(),
      baseURL,
      apiKey,
      model: process.env[`${slot}_MODEL`] || 'gpt-4o-mini',
      retryCount: Math.max(0, parseInt(process.env[`${slot}_RETRY_COUNT`] || '1', 10)),
    });
  }

  if (configs.length === 0) {
    const legacyApiKey = process.env.DEEPSEEK_API_KEY;
    if (legacyApiKey) {
      configs.push({
        provider: process.env.AI_PROVIDER || 'deepseek',
        baseURL: process.env.MIMO_BASE_URL || 'https://api.deepseek.com/v1',
        apiKey: legacyApiKey,
        model: process.env.AI_MODEL || 'deepseek-chat',
        retryCount: 1,
      });
    }
    if (process.env.MIMO_API_KEY && process.env.MIMO_BASE_URL) {
      configs.push({
        provider: 'mimo',
        baseURL: process.env.MIMO_BASE_URL,
        apiKey: process.env.MIMO_API_KEY,
        model: process.env.AI_MODEL || 'deepseek-chat',
        retryCount: 1,
      });
    }
  }

  return configs;
}

export async function withFallback<T>(
  buildRequest: (config: ProviderConfig) => Promise<T>,
): Promise<T> {
  const configs = getProviderConfigs();

  if (configs.length === 0) {
    console.error('[AI] No valid provider configured. Set PRIMARY_AI_BASE_URL and PRIMARY_AI_API_KEY in .env.local');
    throw new Error('AI 服务未配置');
  }

  for (const config of configs) {
    const attempts = config.retryCount + 1;
    for (let i = 0; i < attempts; i++) {
      try {
        return await buildRequest(config);
      } catch (err) {
        const status = (err as any)?.status;
        console.error(
          `[AI] ${config.provider} attempt ${i + 1}/${attempts} failed` +
          (status ? ` (HTTP ${status})` : '') +
          `: ${err instanceof Error ? err.message : err}`
        );
      }
    }
    console.error(`[AI] ${config.provider} exhausted, falling back to next provider`);
  }

  throw new Error('所有 AI 服务均不可用，请稍后重试');
}

const contextCache = new WeakMap<ZiweiChart, string>();

function buildContext(chart: ZiweiChart): string {
  let ctx = contextCache.get(chart);
  if (!ctx) {
    ctx = extractChartContext(chart);
    contextCache.set(chart, ctx);
  }
  return ctx;
}

export async function streamInterpret(
  chart: ZiweiChart,
  messages: { role: 'user' | 'assistant'; content: string }[],
): Promise<ReadableStream> {
  const context = buildContext(chart);
  const systemMessage = `${SYSTEM_PROMPT}\n\n以下是命主的命盘数据。请据此给出解读：\n\n${context}`;
  const encoder = new TextEncoder();

  const response = await withFallback(async (config) => {
    const client = new OpenAI({ baseURL: config.baseURL, apiKey: config.apiKey });
    return client.chat.completions.create({
      model: config.model,
      messages: [
        { role: 'system', content: systemMessage },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 4096,
      stream: true,
    });
  });

  return new ReadableStream({
    async start(controller) {
      try {
        let hasContent = false;
        for await (const chunk of response) {
          const delta = chunk.choices?.[0]?.delta;
          if (delta?.content) {
            hasContent = true;
            const data = JSON.stringify({ delta: { text: delta.content } });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }
        }
        if (!hasContent) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ delta: { text: '解读生成失败，模型返回为空' } })}\n\n`),
          );
        }
        // 免责尾巴
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: { text: '\n\n——\n*以上内容基于传统命理体系生成，仅供娱乐参考，不构成任何人生决策建议。*' } })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } catch (error) {
        console.error('[AI] Stream error:', error);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: '解读生成失败' })}\n\n`),
        );
        controller.close();
      }
    },
  });
}

export async function streamHeming(
  chartA: ZiweiChart,
  chartB: ZiweiChart,
  question?: string,
): Promise<ReadableStream> {
  const contextA = buildContext(chartA);
  const contextB = buildContext(chartB);

  const systemPrompt = `你是一位精通倪海夏《天纪》体系紫微斗数的资深命理师，专精于合盘（双盘对比分析）。

免责声明：本合盘分析基于传统命理体系生成，仅供自我认识与娱乐参考，不构成婚恋决策、合伙投资或人生重大决定的依据。请理性看待，切勿过度当真。

合盘分析原则：
1. 先分别看两个人的命宫主星格局，理解各自的天性
2. 重点对比夫妻宫/官禄宫/财帛宫的星曜互动
3. 看双方四化的互补与冲突
4. 基于倪师体系给出实际的相处建议
5. 不说危言耸听的话，以建设性建议为主
6. 每段用【】作为小标题
7. 禁止使用绝对化断言，禁止预测具体结果

${question ? `用户问题：${question}` : '请基于双方命盘，进行全面的合盘分析。'}

甲方命盘：
${contextA}

乙方命盘：
${contextB}`;

  const encoder = new TextEncoder();

  const response = await withFallback(async (config) => {
    const client = new OpenAI({ baseURL: config.baseURL, apiKey: config.apiKey });
    return client.chat.completions.create({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question || '请分析这两人的缘分匹配度、感情走向与相处建议，按以下结构输出：\n\n**【双方命格总览】**\n各自命宫主星与核心特质。\n\n**【感情匹配分析】**\n夫妻宫星曜互动、感情模式的互补与冲突。\n\n**【事业与财运互动】**\n双方在事业和财务上的配合度。\n\n**【大限同步性】**\n当前大限走向是否一致，关键时间节点。\n\n**【相处建议】**\n基于命盘的具体相处策略与建议。' },
      ],
      temperature: 0.7,
      max_tokens: 1200,
      stream: true,
    });
  });

  return new ReadableStream({
    async start(controller) {
      try {
        let buffer: string[] = [];
        let timer: ReturnType<typeof setTimeout> | null = null;

        function flush() {
          if (buffer.length === 0) return;
          const data = JSON.stringify({ delta: { text: buffer.join('') } });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          buffer = [];
        }

        function scheduleFlush() {
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => { timer = null; flush(); }, 60);
        }

        let hasContent = false;
        for await (const chunk of response) {
          const delta = chunk.choices?.[0]?.delta;
          if (delta?.content) {
            hasContent = true;
            buffer.push(delta.content);
            scheduleFlush();
          }
        }

        if (timer) clearTimeout(timer);
        flush();

        if (!hasContent) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ delta: { text: '解读生成失败，模型返回为空' } })}\n\n`),
          );
        }
        // 免责尾巴
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: { text: '\n\n——\n*以上内容基于传统命理体系生成，仅供娱乐参考，不构成任何人生决策建议。*' } })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } catch (error) {
        console.error('[AI] Stream error:', error);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: '解读生成失败' })}\n\n`),
        );
        controller.close();
      }
    },
  });
}

export async function generateInterpretation(
  chart: ZiweiChart,
  topic?: string,
): Promise<string> {
  if (!topic) topic = 'overview';
  const prompt = TOPIC_PROMPTS[topic] || TOPIC_PROMPTS.overview;
  const context = buildContext(chart);

  return withFallback(async (config) => {
    const client = new OpenAI({ baseURL: config.baseURL, apiKey: config.apiKey });
    const response = await client.chat.completions.create({
      model: config.model,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT}\n\n命盘数据：\n${context}` },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 4096,
    });
    return response.choices?.[0]?.message?.content || '解读生成失败';
  });
}
