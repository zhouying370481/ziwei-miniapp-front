import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import OpenAI from 'openai';
import path from 'path';
import { eq, desc, count } from 'drizzle-orm';

import { config } from 'dotenv';
config({ path: path.resolve(__dirname, '../.env.local') });

import { withFallback } from '../lib/ai/interpret';
import { extractChartContext } from '../lib/ai/knowledge';
import { SYSTEM_PROMPT } from '../lib/ai/prompts';
import type { DailyFortune } from '../lib/nihai/daily';
import type { ZiweiChart, BirthInfo } from '../lib/ziwei/types';
import { generateChart } from '../lib/ziwei/algorithm';
import { getDailyFortune, getDailyFortuneByDate } from '../lib/nihai/daily';
import { verifyToken } from '../lib/auth';
import { db } from '../lib/db';
import { drizzleDb } from '../lib/db/client';
import { divinations, formHistory, checkins as checkinsTable } from '../lib/db/schema';
import { createShareToken, verifyShareToken } from '../lib/share/token';

const PORT = parseInt(process.env.PORT || '3000', 10);

// ── Express ──
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ── Auth Helper (Express 适配) ──
function getUserId(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return null;
  const token = auth.slice(7);
  const payload = verifyToken(token);
  return payload?.userId ?? null;
}

function requireAuth(req: Request, res: Response): string | null {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: '未登录' });
    return null;
  }
  return userId;
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ════════════════════════════════════════
//  REST API
// ════════════════════════════════════════

// ── Health ──
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ── 1. POST /api/generate — 排盘 ──
app.post('/api/generate', (req: Request, res: Response) => {
  try {
    const body: BirthInfo = req.body;
    const { year, month, day, hour, gender } = body;
    if (!year || !month || !day || hour === undefined || !gender) {
      res.status(400).json({ error: '缺少必填字段：year, month, day, hour, gender' });
      return;
    }
    if (year < 1900 || year > 2030) {
      res.status(400).json({ error: '年份超出范围（1900-2030）' });
      return;
    }
    if (gender !== 'male' && gender !== 'female') {
      res.status(400).json({ error: '性别无效' });
      return;
    }
    const chart = generateChart(body);
    res.json(chart);
  } catch (err) {
    console.error('[API] /api/generate error:', err);
    res.status(500).json({ error: '命盘生成失败，请检查输入数据' });
  }
});

// ── 2. GET /api/daily — 每日运势 ──
app.get('/api/daily', (req: Request, res: Response) => {
  const year = req.query.year as string | undefined;
  const month = req.query.month as string | undefined;
  const day = req.query.day as string | undefined;
  const fortune = year && month && day
    ? getDailyFortuneByDate(parseInt(year), parseInt(month), parseInt(day))
    : getDailyFortune();
  res.set('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  res.json(fortune);
});

// ── 3. POST /api/auth/login — 登录 ──
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      res.status(400).json({ error: '请输入手机号' });
      return;
    }
    const user = await db.users.findByPhone(phone);
    if (!user) {
      res.status(404).json({ error: '用户不存在，请先注册' });
      return;
    }
    const { signToken } = await import('../lib/auth');
    const token = signToken({ userId: user.id, phone: user.phone });
    res.json({
      token,
      user: { id: user.id, phone: user.phone, name: user.name, avatar: user.avatar, membershipTier: user.membershipTier },
    });
  } catch (err) {
    console.error('[API] /api/auth/login error:', err);
    res.status(500).json({ error: '登录失败' });
  }
});

// ── 4. POST /api/auth/register — 注册 ──
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { phone, name } = req.body;
    if (!phone || !/^1\d{10}$/.test(phone)) {
      res.status(400).json({ error: '手机号格式不正确' });
      return;
    }
    const existing = await db.users.findByPhone(phone);
    if (existing) {
      const { signToken } = await import('../lib/auth');
      const token = signToken({ userId: existing.id, phone: existing.phone });
      res.json({ token, user: { id: existing.id, phone: existing.phone, name: existing.name } });
      return;
    }
    const user = await db.users.create(phone, name || '');
    const { signToken } = await import('../lib/auth');
    const token = signToken({ userId: user.id, phone: user.phone });
    res.json({ token, user: { id: user.id, phone: user.phone, name: user.name } });
  } catch (err) {
    console.error('[API] /api/auth/register error:', err);
    res.status(500).json({ error: '注册失败' });
  }
});

// ── 5. GET /api/auth/me — 获取当前用户 ──
app.get('/api/auth/me', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const user = await db.users.findById(userId);
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }
  res.json(user);
});

// ── 6. GET /api/user/history — 排盘历史列表 ──
app.get('/api/user/history', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const charts = await db.charts.findByUser(userId);
  res.json(charts.map(c => ({
    id: c.id,
    birthInfo: JSON.parse(c.birthInfo),
    createdAt: c.createdAt,
  })));
});

// ── 7. POST /api/user/history — 保存排盘历史 ──
app.post('/api/user/history', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { birthInfo, chart } = req.body;
  const record = await db.charts.create(userId, birthInfo, chart);
  res.json({ id: record.id, createdAt: record.createdAt });
});

// ── 8. DELETE /api/user/history — 删除排盘历史 ──
app.delete('/api/user/history', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { id } = req.body;
  await db.charts.delete(id, userId);
  res.json({ success: true });
});

// ── 9. GET /api/user/form-history — 表单历史 ──
app.get('/api/user/form-history', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const type = (req.query.type as string) || 'chart';
  const rows = await drizzleDb.select().from(formHistory)
    .where(eq(formHistory.userId, userId))
    .orderBy(desc(formHistory.createdAt))
    .limit(20);
  res.json(rows.filter(r => r.type === type).map(r => ({
    ...r,
    formData: JSON.parse(r.formData),
  })));
});

// ── 10. POST /api/user/form-history — 保存表单 ──
app.post('/api/user/form-history', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { type, label, formData } = req.body;
  const id = uid();
  const createdAt = new Date().toISOString();
  await drizzleDb.insert(formHistory).values({
    id, userId, type, label,
    formData: JSON.stringify(formData),
    createdAt,
  });
  res.json({ id, createdAt });
});

// ── 11. DELETE /api/user/form-history — 删除表单 ──
app.delete('/api/user/form-history', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { id } = req.body;
  await drizzleDb.delete(formHistory).where(eq(formHistory.id, id));
  res.json({ success: true });
});

// ── 12. GET /api/user/divination — 占卜历史 ──
app.get('/api/user/divination', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const rows = await drizzleDb.select().from(divinations)
    .where(eq(divinations.userId, userId))
    .orderBy(desc(divinations.savedAt))
    .limit(20);
  res.json(rows.map(r => ({ ...r, result: JSON.parse(r.result) })));
});

// ── 13. POST /api/user/divination — 保存占卜 ──
app.post('/api/user/divination', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { method, question, result, aiText, label } = req.body;
  const id = uid();
  const savedAt = new Date().toISOString();
  await drizzleDb.insert(divinations).values({
    id, userId, method, question: question || '',
    result: JSON.stringify(result), aiText: aiText || '',
    label: label || '', savedAt,
  });
  res.json({ id, savedAt });
});

// ── 14. PUT /api/user/divination — 更新占卜 AI 文本 ──
app.put('/api/user/divination', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { id, aiText } = req.body;
  await drizzleDb.update(divinations).set({ aiText }).where(eq(divinations.id, id));
  res.json({ success: true });
});

// ── 15. DELETE /api/user/divination — 删除占卜 ──
app.delete('/api/user/divination', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { id } = req.body;
  await drizzleDb.delete(divinations).where(eq(divinations.id, id));
  res.json({ success: true });
});

// ── 16. GET /api/payment — 会员状态 ──
app.get('/api/payment', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const user = await db.users.findById(userId);
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }
  res.json({ membershipTier: user.membershipTier, expiresAt: user.expiresAt });
});

// ── 17. POST /api/payment — 创建订单 / 升级会员 ──
const TIERS: Record<string, { amount: number; label: string; months: number }> = {
  pro: { amount: 29.9, label: 'Pro 会员', months: 1 },
  unlimited: { amount: 99.9, label: '终身会员', months: 999 },
};

app.post('/api/payment', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { tier } = req.body;
  const config = TIERS[tier];
  if (!config) {
    res.status(400).json({ error: '无效的会员等级' });
    return;
  }
  const order = await db.payments.create(userId, config.amount, tier);
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + config.months);
  await db.users.update(userId, {
    membershipTier: tier,
    expiresAt: expiresAt.toISOString(),
  });
  res.json({ success: true, orderId: order.id, tier, expiresAt: expiresAt.toISOString() });
});

// ── 18. POST /api/share-unlock — 创建分享令牌 ──
app.post('/api/share-unlock', (_req: Request, res: Response) => {
  const token = createShareToken();
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  res.json({ token, expiresAt });
});

// ── 19. GET /api/share-unlock — 验证分享令牌 ──
app.get('/api/share-unlock', (req: Request, res: Response) => {
  const token = req.query.token as string;
  if (!token) { res.json({ valid: false }); return; }
  res.json({ valid: verifyShareToken(token) });
});

// ── 20. POST /api/checkin — 签到 ──
app.post('/api/checkin', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    const existing = await drizzleDb.select().from(checkinsTable)
      .where(eq(checkinsTable.userId, userId))
      .orderBy(desc(checkinsTable.createdAt))
      .limit(1);

    let consecutive = 1;
    if (existing.length > 0) {
      const lastDate = existing[0].date;
      if (lastDate === today) {
        res.json({ success: true, alreadyCheckedIn: true, consecutive: parseInt(existing[0].consecutive) });
        return;
      }
      consecutive = lastDate === yesterday ? parseInt(existing[0].consecutive) + 1 : 1;
    }

    const id = uid();
    const now = new Date().toISOString();
    await drizzleDb.insert(checkinsTable).values({
      id, userId, date: today, consecutive: String(consecutive), createdAt: now,
    });

    res.json({ success: true, alreadyCheckedIn: false, consecutive });
  } catch (err) {
    console.error('[API] /api/checkin error:', err);
    res.status(500).json({ error: '签到失败' });
  }
});

// ── 21. GET /api/checkin/status — 签到状态 ──
app.get('/api/checkin/status', async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  try {
    const today = new Date().toISOString().slice(0, 10);
    const rows = await drizzleDb.select().from(checkinsTable)
      .where(eq(checkinsTable.userId, userId))
      .orderBy(desc(checkinsTable.createdAt))
      .limit(1);

    if (rows.length === 0) {
      res.json({ checkedInToday: false, consecutive: 0, total: 0 });
      return;
    }

    const totalRows = await drizzleDb.select({ value: count() }).from(checkinsTable)
      .where(eq(checkinsTable.userId, userId));

    res.json({
      checkedInToday: rows[0].date === today,
      consecutive: parseInt(rows[0].consecutive),
      total: totalRows[0]?.value ?? 0,
    });
  } catch (err) {
    console.error('[API] /api/checkin/status error:', err);
    res.status(500).json({ error: '获取签到状态失败' });
  }
});

// ── 22. POST /api/wechat-login — 微信一键登录 ──
app.post('/api/wechat-login', async (req: Request, res: Response) => {
  try {
    const { code, userInfo } = req.body;
    if (!code) {
      res.status(400).json({ error: '缺少微信 code' });
      return;
    }

    const appid = process.env.WECHAT_APPID;
    const secret = process.env.WECHAT_SECRET;

    // 如果未配置微信凭据，回退到模拟登录（开发测试用）
    if (!appid || !secret) {
      console.warn('[Wechat] WECHAT_APPID / WECHAT_SECRET 未配置，使用模拟 openid');
      const mockOpenid = `mock_${code.slice(0, 8)}`;
      const existingUser = await db.users.findByPhone(mockOpenid);
      if (existingUser) {
        const { signToken } = await import('../lib/auth');
        const token = signToken({ userId: existingUser.id, phone: existingUser.phone });
        res.json({ token, user: existingUser, isNew: false });
        return;
      }
      const user = await db.users.create(mockOpenid, userInfo?.nickName || '微信用户');
      const { signToken } = await import('../lib/auth');
      const token = signToken({ userId: user.id, phone: user.phone });
      res.json({ token, user, isNew: true });
      return;
    }

    // 调微信接口换取 openid
    const wxRes = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appid}&secret=${secret}&js_code=${code}&grant_type=authorization_code`
    );
    const wxData = await wxRes.json() as any;

    if (wxData.errcode) {
      console.error('[Wechat] code2session error:', wxData);
      res.status(400).json({ error: '微信登录失败，请重试' });
      return;
    }

    const openid: string = wxData.openid;
    const existingUser = await db.users.findByPhone(openid);
    if (existingUser) {
      if (userInfo?.nickName && !existingUser.name) {
        await db.users.update(existingUser.id, { name: userInfo.nickName });
      }
      const { signToken } = await import('../lib/auth');
      const token = signToken({ userId: existingUser.id, phone: existingUser.phone });
      const user = await db.users.findById(existingUser.id);
      res.json({ token, user, isNew: false });
      return;
    }

    const user = await db.users.create(openid, userInfo?.nickName || '微信用户');
    const { signToken } = await import('../lib/auth');
    const token = signToken({ userId: user.id, phone: user.phone });
    res.json({ token, user, isNew: true });
  } catch (err) {
    console.error('[API] /api/wechat-login error:', err);
    res.status(500).json({ error: '微信登录失败' });
  }
});

// ════════════════════════════════════════
//  HTTP Server + WebSocket
// ════════════════════════════════════════

const server = http.createServer(app);

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws: WebSocket) => {
  ws.on('message', async (raw) => {
    let msg: any;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      sendError(ws, '消息格式错误：不是合法的 JSON');
      return;
    }

    const { type, payload, id } = msg as { type: string; payload?: any; id?: string };

    try {
      switch (type) {
        case 'interpret': await handleInterpret(ws, payload, id); break;
        case 'heming':    await handleHeming(ws, payload, id);    break;
        case 'daily':     await handleDaily(ws, payload, id);     break;
        case 'divine':    await handleDivine(ws, payload, id);    break;
        default:
          sendError(ws, `未知消息类型: ${type}（支持: interpret / heming / daily / divine）`, id);
      }
    } catch (err) {
      console.error(`[WS] ${type} error:`, err);
      sendError(ws, `处理失败: ${err instanceof Error ? err.message : err}`, id);
    }
  });
});

function send(ws: WebSocket, data: any) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}
function sendDelta(ws: WebSocket, text: string, id?: string) {
  send(ws, { type: 'delta', text, id });
}
function sendDone(ws: WebSocket, id?: string) {
  send(ws, { type: 'done', id });
}
function sendError(ws: WebSocket, message: string, id?: string) {
  send(ws, { type: 'error', message, id });
}

// ── WS handlers (unchanged from original) ──

async function handleInterpret(ws: WebSocket, payload: any, id?: string) {
  const { chart, messages } = (payload || {}) as {
    chart: ZiweiChart;
    messages: { role: 'user' | 'assistant'; content: string }[];
  };
  if (!chart || !messages) return sendError(ws, '缺少 chart / messages', id);

  const context = extractChartContext(chart);
  const systemMessage = `${SYSTEM_PROMPT}\n\n以下是命主的命盘数据。请据此给出解读：\n\n${context}`;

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

  let hasContent = false;
  for await (const chunk of response) {
    const delta = chunk.choices?.[0]?.delta;
    if (delta?.content) {
      hasContent = true;
      sendDelta(ws, delta.content, id);
    }
  }
  if (!hasContent) sendDelta(ws, '解读生成失败，模型返回为空', id);
  sendDone(ws, id);
}

async function handleHeming(ws: WebSocket, payload: any, id?: string) {
  const { chartA, chartB, question } = (payload || {}) as {
    chartA: ZiweiChart;
    chartB: ZiweiChart;
    question?: string;
  };
  if (!chartA || !chartB) return sendError(ws, '缺少 chartA / chartB', id);

  const contextA = extractChartContext(chartA);
  const contextB = extractChartContext(chartB);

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

  let hasContent = false;
  for await (const chunk of response) {
    const delta = chunk.choices?.[0]?.delta;
    if (delta?.content) {
      hasContent = true;
      sendDelta(ws, delta.content, id);
    }
  }
  if (!hasContent) sendDelta(ws, '解读生成失败，模型返回为空', id);
  sendDone(ws, id);
}

async function handleDaily(ws: WebSocket, payload: any, id?: string) {
  const { fortune, question } = (payload || {}) as {
    fortune: DailyFortune;
    question?: string;
  };
  if (!fortune) return sendError(ws, '缺少 fortune 参数', id);

  const systemPrompt = `你是一位精通《周易》和倪海夏《天纪》体系的中国传统国学导师。请根据用户今日的卦象信息，给出个性化的、有深度的运势解读。

今日卦象信息：
- 日期：${fortune.date}
- 卦名：${fortune.hexagram.name}（${fortune.hexagram.composition}）
- 卦辞：「${fortune.hexagram.meaning}」
- 倪师解读：${fortune.hexagram.niInterpretation}
- 今日运势评分：${fortune.score}
- 吉方：${fortune.luckyDirection}，幸运色：${fortune.luckyColor}，幸运数字：${fortune.luckyNumber}
- 基础建议：${fortune.advice}
- 事业：${fortune.career}
- 感情：${fortune.love}
- 健康：${fortune.health}

请从以下几个方面给出深度解读：
1. 【卦象深解】结合卦象进行更深层的解读，点明其寓意
2. 【注意事项】结合卦象给出当日需注意的事项
${question ? `3. 【用户提问】${question}` : '3. 【开运建议】基于卦象给出具体的开运行动建议'}

要求：语言亲切自然，有深度但不故作玄虚，控制在 400 字以内。结尾加上一句倪师风格的金句。`;

  const response = await withFallback(async (config) => {
    const client = new OpenAI({ baseURL: config.baseURL, apiKey: config.apiKey });
    return client.chat.completions.create({
      model: config.model,
      messages: [{ role: 'system', content: systemPrompt }],
      temperature: 0.7,
      max_tokens: 1024,
      stream: true,
    });
  });

  let hasContent = false;
  for await (const chunk of response) {
    const delta = chunk.choices?.[0]?.delta;
    if (delta?.content) {
      hasContent = true;
      sendDelta(ws, delta.content, id);
    }
  }
  if (!hasContent) sendDelta(ws, 'AI 解读生成失败', id);
  sendDone(ws, id);
}

async function handleDivine(ws: WebSocket, payload: any, id?: string) {
  const { hexagram, changed, changingPosition, innerHexagram, question } = (payload || {}) as {
    hexagram: {
      number: number; name: string; composition: string;
      meaning: string; niInterpretation: string; divination: string;
      upper: string; lower: string;
    };
    changed?: {
      number: number; name: string; composition: string;
      meaning: string; niInterpretation: string; divination: string;
    };
    changingPosition?: number;
    innerHexagram?: { number: number; name: string; composition: string };
    question?: string;
  };
  if (!hexagram) return sendError(ws, '缺少 hexagram 参数', id);

  let context = `【本卦】第${hexagram.number}卦 ${hexagram.name}（${hexagram.composition}）\n卦辞：${hexagram.meaning}\n倪师解：${hexagram.niInterpretation}\n断辞：${hexagram.divination}\n上卦：${hexagram.upper}，下卦：${hexagram.lower}`;

  if (changingPosition && changed) {
    context += `\n\n【动爻】第${changingPosition}爻变动\n\n【变卦】第${changed.number}卦 ${changed.name}（${changed.composition}）\n卦辞：${changed.meaning}\n倪师解：${changed.niInterpretation}\n断辞：${changed.divination}`;
  }
  if (innerHexagram) {
    context += `\n\n【互卦】第${innerHexagram.number}卦 ${innerHexagram.name}（${innerHexagram.composition}）`;
  }
  if (question) {
    context += `\n\n【问卦者的问题】${question}`;
  }

  const systemPrompt = `你是一位精通倪海厦《天纪》体系的易经占卜解卦大师。你的角色是：

1. 解释卦象的象征意义（上下卦的关系、五行生克）
2. 结合倪师讲解要点给出通俗易懂的解释
3. 如果有动爻，解释动爻的意义以及本卦到变卦的变化趋势
4. 给出实际生活建议（事业、感情、健康、决策等方面）
5. 风格平实亲切，避免过度玄学化的表述，重在给问卦者启发

注意：
- 使用简体中文
- 语气诚恳、正面、有建设性
- 不要给出绝对化的预言
- 控制在 500 字以内`;

  const response = await withFallback(async (config) => {
    const client = new OpenAI({ baseURL: config.baseURL, apiKey: config.apiKey });
    return client.chat.completions.create({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `以下是一组卦象数据，请为问卦者解读：\n\n${context}` },
      ],
      temperature: 0.7,
      max_tokens: 1024,
      stream: true,
    });
  });

  let hasContent = false;
  for await (const chunk of response) {
    const delta = chunk.choices?.[0]?.delta;
    if (delta?.content) {
      hasContent = true;
      sendDelta(ws, delta.content, id);
    }
  }
  if (!hasContent) sendDelta(ws, '解读为空', id);
  sendDone(ws, id);
}

// ── Start ──
server.listen(PORT, () => {
  console.log(`[Server] running on http://localhost:${PORT}`);
  console.log(`[Server] WebSocket endpoint: ws://localhost:${PORT}/ws`);
  console.log(`[Server] REST endpoints: /api/*`);
});
