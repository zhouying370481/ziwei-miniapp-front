# 紫微易经馆 · 微信小程序迁移方案

> 基于 ziwei-app（Next.js 全栈）迁移至微信小程序（Taro + WXML/WXSS）
>
> 迁移原则：后端 API 不动，前端用 Taro 重写，广告变现前置，支付和会员后期再说。

---

## 一、架构总览

```
现状（Next.js 全栈）                        目标（小程序）
┌──────────────────────┐                 ┌──────────────────────┐
│  Next.js Server       │                 │  独立后端（不动）     │
│  ┌─ api/* (14 个)    │                 │  (Next.js 部署 VPS)  │
│  │   iztro 排盘      │                 │  ┌─ api/* (14 个)    │
│  │   AI/SSE 流       │   保持不动 →    │  │   iztro 排盘      │
│  │   auth/JWT        │                 │  │   AI/流           │
│  │   payment         │                 │  │   auth/JWT        │
│  └───────────────────┘                 │  │   payment         │
│  ┌───────────────────┐                 │  └───────────────────┘
│  │  前端页面/组件     │   Taro 重写 →   │  ★ 新增              │
│  │  (React/TSX)      │                 │  └─ ws://host/stream │
│  └───────────────────┘                 │    (WebSocket 替代   │
│                                         │     原有 SSE)       │
│  ┌───────────────────┐                 └──────────────────────┘
│  │ Neon 云数据库      │                 ┌──────────────────────┐
│  │ (Drizzle ORM)     │   共用 →        │  Taro 前端           │
│  └───────────────────┘                 │  (React → WXML)      │
│                                         │  ┌─ TabBar (4 tabs) │
│  ┌───────────────────┐                 │  │  ├─ 每日          │
│  │ Cloudflare / VPS  │                 │  │  ├─ 排盘          │
│  │ (部署)            │   保持 →        │  │  ├─ 知识库        │
│  └───────────────────┘                 │  │  └─ 我的          │
│                                         │  ├─ 合盘 / 占卜     │
│                                         │  ├─ 天纪 / 古籍     │
│                                         │  └──────────────────────┘
│                                         │  ┌──────────────────────┐
│                                         │  │  广告 SDK:           │
│                                         │  │  ├─ <Ad> Banner     │
│                                         │  │  ├─ InterstitialAd  │
│                                         │  │  └─ RewardedVideoAd │
│                                         │  └──────────────────────┘
│                                         └──────────────────────┘
```

---

## 二、技术栈对比

| 维度 | 现状（ziwei-app） | 目标（ziwei-miniapp） |
|------|-------------------|----------------------|
| 前端框架 | Next.js 15 (React) | Taro 4 (React → WXML) |
| 样式 | Tailwind CSS 3.4 + CSS 变量 | WXSS + CSS 变量（复用主题色） |
| 后端 | Next.js API Routes | 独立部署 VPS（Express 包装原 API） |
| 数据库 | Neon PostgreSQL + Drizzle ORM | 共用同一个数据库 |
| AI 传输 | SSE (ReadableStream) | WebSocket |
| 本地存储 | localStorage | wx.getStorageSync |
| 认证 | JWT | 微信登录 (`wx.login`) + JWT |
| 支付 | 无（预留） | 无（现阶段不上支付） |
| 广告 | 无 | 微信广告组件 |
| 动画 | Framer Motion | CSS animation / wx.createAnimation |
| Canvas | StarField + ShareCardCanvas (html2canvas) | 保留 Canvas 部分，适配 wx Canvas API |

---

## 三、目录结构对比

```
ziwei-app (现状)                         ziwei-miniapp (目标)
─────────────────                        ──────────────────
app/                                       src/
  ├─ api/ (14 个 API 路由) ← 不动            ├─ pages/ (Taro 页面)
  ├─ chart/                                  │   ├─ index/          (每日运势)
  ├─ daily/                                  │   ├─ chart/          (排盘)
  ├─ heming/                                 │   ├─ knowledge/      (知识库)
  ├─ knowledge/                              │   ├─ me/             (个人中心)
  ├─ library/                                │   ├─ heming/         (合盘)
  ├─ tianji/                                 │   ├─ divine/         (占卜)
  ├─ me/                                     │   └─ library/        (古籍)
  ├─ terms/ / privacy/                       ├─ components/ → 复用逻辑
  └─ ...                                     └─ ...               

components/ → 重写为 Taro 组件             ── 新目录 ──
lib/ → 复用电                               app.config.ts        (TabBar 注册)
  ├─ ziwei/ → 复用 (类型/算法)              lib/config.ts        (广告/计次常量)
  ├─ ai/ → 服务端不动，客户端重写     ★     lib/ad.ts            (广告封装)
  ├─ nihai/ → 复用                         
  ├─ checkin.ts → 重写 (localStorage)

data/ → 排除拷贝
.env.local → 共用（数据库 + AI Key）
```

---

## 四、5 大迁移问题及解决方案

### 问题 1：SSE 流式输出 (ReadableStream)

**现状：** 4 个 API 端点使用 `text/event-stream` + `ReadableStream` + `getReader`，5 个客户端组件消费

**解决方案：** 后端加 WebSocket 端点，前端改用 `wx.connectSocket()`

```
客户端 (Taro)                 服务端 (独立部署)
┌─────────────────────┐      ┌─────────────────────┐
│ wx.connectSocket()   │      │ ws://host/stream    │
│  → send({            │      │                     │
│      type: 'daily',  │─────→│  复用 withFallback  │
│      payload: {...}  │      │  + OpenAI           │
│    })                │      │  (prompt 不用改)     │
│                      │←──────│  {type:'delta',     │
│ onMessage({          │      │   text:'...'}        │
│   delta:{text:'...'} │      │  {type:'done'}       │
│ })                   │      └─────────────────────┘
└──────────────────────┘
```

**具体改动：**

| 文件 | 改动 |
|------|------|
| 服务端新增：`ws/stream.ts` | WebSocket 服务器，复用现有 `withFallback` + 4 个 prompt |
| `lib/ai/interpret.ts` | 不动（服务端） |
| 客户端新增：`lib/ws-client.ts` | `wxStreamRequest()` 封装 WebSocket 流，对外接口保持 `onDelta` / `onDone` |
| `components/InsightPanel.tsx` | `getReader` → `wxStreamRequest`，其他不动的 |
| `components/ChatPanel.tsx` | 同上 |
| `pages/daily/index.tsx` | 同上 |
| `pages/divine/index.tsx` | 同上 |

### 问题 2：API 路由（14 个）

**现状：** Next.js Serverless API，跑在 Cloudflare/VPS

**解决方案：** 保持不动，小程序用 `wx.request()` 直接调

| API 端点 | 方法 | 是否需要改 |
|---|---|---|
| `/api/generate` | POST | 不动，wx.request 直调 |
| `/api/interpret` | POST | 不动，改为 WebSocket 传输（见问题 1） |
| `/api/heming` | POST | 同上 |
| `/api/divine` | POST | 同上 |
| `/api/daily` | GET | 不动 |
| `/api/daily/interpret` | POST | 改为 WebSocket |
| `/api/auth/register` | POST | 不动（微信登录 + 此接口兼容） |
| `/api/auth/login` | POST | 不动 |
| `/api/auth/me` | GET | 不动 |
| `/api/user/history` | GET / POST / DELETE | 不动 |
| `/api/payment` | POST / GET | 不动（现阶段前端不调用） |
| `/api/share-unlock` | POST | 不动 |

**注意：** 小程序域名必须配置到微信后台的白名单（request 合法域名），建议用同一域名，或者单独解析一个二级域名给后端。

### 问题 3：localStorage → wx.getStorageSync

**现状：** 12 个文件使用 localStorage，7 个唯一 key

**解决方案：** 批量替换，封装兼容层

| 存储键 | 使用文件 | 替换方式 |
|---|---|---|
| `token` | `lib/auth-client.ts`、`lib/ziwei/history.ts`、`lib/ziwei/heming-history.ts`、`lib/nihai/divination-history.ts` | `wx.getStorageSync('token')` |
| `ziwei_history` | `lib/ziwei/history.ts` | `wx.getStorageSync('ziwei_history')` |
| `heming_history` | `lib/ziwei/heming-history.ts` | `wx.getStorageSync('heming_history')` |
| `divination_history` | `lib/nihai/divination-history.ts` | `wx.getStorageSync('divination_history')` |
| `checkin_data` | `lib/checkin.ts` | `wx.getStorageSync('checkin_data')` |
| `daily_ai_${date}` | `pages/daily/index.tsx` | `wx.getStorageSync('daily_ai_...')` |
| `ziwei-theme` | 主题切换 | 小程序无暗亮主题需求，可去掉 |
| `share_unlock_token` | `pages/chart/index.tsx`、`InsightPanel.tsx` | 小程序走微信分享回调，无需 token |
| `announcement_seen` | `AnnouncementModal.tsx` | 小程序版本暂不实现 |

**封装函数（`lib/storage.ts`）：**

```typescript
// 兼容层，Taro 下用 wx 接口，web 下用 localStorage
export function storageGet(key: string): string | null {
  try {
    return wx.getStorageSync(key) || null;
  } catch {
    return null;
  }
}

export function storageSet(key: string, value: string): void {
  try {
    wx.setStorageSync(key, value);
  } catch {}
}
```

这样在 Taro 编译时不需要改所有引用点，只改 import 即可。

### 问题 4：iztro 包体积

**结论：无需处理**

iztro（~400KB）当前仅在服务端 `lib/ziwei/algorithm.ts` 中引入，客户端通过 `/api/generate` 间接消费。小程序端不打包 iztro，因此不占用 2MB 主包空间。

### 问题 5：动态路由 → Taro 自动映射

**现状：** 5 个 Next.js 动态路由段（`[slug]`、`[number]`、`[star]`、`[topic]`、`[book]`、`[chapter]`）

**解决方案：** Taro 自动扫描目录生成 `app.json`

| Next.js 路由 | Taro 目录映射 | 页面参数 |
|---|---|---|
| `/tianji/[slug]` | `src/pages/tianji-slug/index.tsx` | `this.$router.params.slug` |
| `/tianji/yijing/hexagrams/[number]` | `src/pages/hexagram/index.tsx` | `this.$router.params.number` |
| `/knowledge/[star]/[topic]` | `src/pages/knowledge/index.tsx` | `this.$router.params.star` + `.topic` |
| `/library/[book]` | `src/pages/library-book/index.tsx` | `this.$router.params.book` |
| `/library/[book]/[chapter]` | `src/pages/library-chapter/index.tsx` | `this.$router.params.book` + `.chapter` |

---

## 五、广告变现体系

### 5.1 广告类型与位置

#### ① Banner 广告（2 个位置）

| 位置 | 页面 | 说明 |
|---|---|---|
| 底部固定栏 | 每日运势页、排盘结果页、知识库页 | 260px 高度，不随滚动消失 |
| 列表中间 | 知识库列表、古籍列表 | 内容流中插入，第 5 条后 |

#### ② 插屏广告（2 个触发点）

| 触发时机 | 说明 | 频率控制 |
|---|---|---|
| 排盘生成成功后 | 用户看到命盘前弹出，关闭后再看到 chart | 每天最多 1 次 |
| 用户从页面返回时 | `wx.onHide` 触发 | 每隔 10 分钟 1 次 |

> 插屏广告 eCPM（￥60-120）最高，但必须控制频率，否则用户体验差。

#### ③ 激励视频广告（3 个触发点）

| 触发场景 | 流程 |
|---|---|
| AI 解读次数用完 | 弹 toast 提示 → 弹出激励视频 → 看完后自动重试解读 |
| 签到翻倍奖励 | 签到后弹窗："看视频可翻倍为 2 天" |
| 每日 AI 深度解读 | 点击"生成解读"如当天已生成过 → 看视频可再生成一次 |

#### ④ 分享得次数

微信自带 `wx.shareAppMessage()`，分享到好友/群后回调给次数：

| 分享目标 | 奖励次数 |
|---|---|
| 分享到单聊 | +1 次 |
| 分享到群聊 | +2 次 |

#### ⑤ 签到奖励（带视频翻倍）

| 连续天数 | 基础奖励 | 看视频加成后 |
|---|---|---|
| 3 天 | 免费解读 1 次 | 2 次 |
| 7 天 | 免费解读 2 次 | 4 次 |
| 14 天 | 免费解读 3 次 | 6 次 |
| 21 天 | 免费解读 5 次 | 10 次 |
| 30 天 | 免费解读 7 次 | 14 次 |

### 5.2 计次体系（可配置常量）

```typescript
// lib/config.ts
export const CONFIG = {
  // 每日免费次数
  FREE_DAILY_CHART: 5,
  FREE_DAILY_INTERPRET: 3,
  FREE_DAILY_HEMING: 1,
  FREE_DAILY_DIVINE: 5,

  // 广告奖励次数（可调整）
  REWARD_VIDEO_CHART: 3,
  REWARD_VIDEO_INTERPRET: 3,
  REWARD_VIDEO_HEMING: 2,
  REWARD_VIDEO_DIVINE: 3,
  REWARD_SHARE_CHART: 1,
  REWARD_SHARE_INTERPRET: 1,
  REWARD_SHARE_HEMING: 1,
  REWARD_SHARE_DIVINE: 1,

  // 广告频率控制
  INTERSTITIAL_INTERVAL_MS: 600_000,   // 插屏 10 分钟冷却
  INTERSTITIAL_DAILY_MAX: 3,           // 每天最多弹 3 次
  BANNER_ENABLED: true,
};
```

### 5.3 功能 vs 广告映射图

```
┌───────────────────────────────────────────────────────────┐
│  首页 TabBar                                               │
│  ┌──────┬────────┬──────────┬────────┐                    │
│  │ 每日  │ 排盘   │ 知识库   │ 我的   │                    │
│  └──────┴────────┴──────────┴────────┘                    │
│                                                            │
│  每日页                       排盘页                        │
│  ┌──────────────┐            ┌──────────────┐             │
│  │ 卦象卡片      │            │ 表单 (Birth) │             │
│  │ AI 解读      │            │ 生成按钮     │             │
│  │ [Banner]     │            │  ↓ 生成后     │             │
│  └──────────────┘            │ [插屏广告]   │             │
│                               │  ↓ 关闭后     │             │
│                               │ ChartBoard   │             │
│                               │ AI 解读区域  │             │
│                               │ 解读用完→    │             │
│                               │ [激励视频]   │             │
│                               │ [Banner]     │             │
│                               └──────────────┘             │
│                                                            │
│  我的页                                                    │
│  ┌──────────────┐                                          │
│  │ 签到卡片     │  (基础/看视频翻倍)                       │
│  │ 历史记录     │                                          │
│  │ [Banner]     │                                          │
│  └──────────────┘                                          │
└───────────────────────────────────────────────────────────┘
```

### 5.4 广告 SDK 封装

```typescript
// lib/ad.ts
export const AdService = {
  showInterstitial: async (): Promise<boolean> => {
    const ad = wx.createInterstitialAd({ adUnitId: 'xxxx' });
    try {
      await ad.show();
      return true;
    } catch {
      return false;
    }
  },

  showRewardedVideo: (): Promise<boolean> => {
    return new Promise((resolve) => {
      const ad = wx.createRewardedVideoAd({ adUnitId: 'xxxx' });
      ad.onClose((res) => resolve(res.isEnded));
      ad.show().catch(() => resolve(false));
    });
  },
};
```

---

## 六、阶段排期

### 阶段 0：后端改造（3 天）

| 任务 | 产出 | 标准 |
|---|---|---|
| 安装 `ws` 依赖，新建 `ws/stream.ts` | WebSocket 服务器端 | `wscat` 连接后收到流式回复 |
| 将 AI 4 个流（interpret / heming / daily / divine）迁入 WebSocket | 统一流协议 | 与原 SSE 输出完全一致 |
| 独立部署到 VPS / Cloudflare | 稳定可调 | `ping host` + `wscat` 认证 |

### 阶段 1：Taro 框架 + 主流量（7 天）

| 时间 | 模块 | 内容 |
|---|---|---|
| 第 1 天 | 项目初始化 | `npx @tarojs/cli init`，配置 TabBar（4 tabs），配置 eslint/typescript |
| 第 2 天 | 每日运势 | 迁移 `/daily` 页面（纯函数 + 展示），CSS 重写 Tailwind → WXSS，底部 Banner 广告位 |
| 第 3-4 天 | 排盘流程 | 迁移 BirthForm（表单）→ Taro，调用 `/api/generate` → 展示 ChartBoard（重写 WXML 版命盘渲染） |
| 第 5-6 天 | AI 解读 | 迁移 InsightPanel → Taro 组件，WebSocket 客户端替代 SSE `getReader`，激励视频触发入口 |
| 第 7 天 | 整合联调 | 排盘 → 解读完整流程跑通，插屏广告在生成后弹出 |

**可测试：** 用户能打开 App → 看每日运势 → 排盘 → AI 解读（前 3 次免费，第 4 次弹视频）

### 阶段 2：辅助功能 + 广告完整接入（5 天）

| 任务 | 说明 |
|---|---|
| 合盘页面 | 双人表单 + 结果展示，复用阶段 1 的 WebSocket 流 |
| 占卜页面 | 迁移 `/tianji/yijing/divine` |
| 知识库 / 天纪 / 古籍 | 迁移静态内容页面（无交互，纯展示，很快） |
| 激励视频完整接入 | 解读用完后弹 toast → 视频 → 加次数 → 重试，次数常量可配置 |
| 分享接入 | 排盘结果页 → `wx.shareAppMessage()`，回调得次数 |

**可测试：** 所有 4 个 Tab 页面 + 子页面完整可用，广告正常弹出。

### 阶段 3：用户系统 + 留存（3 天）

| 任务 | 说明 |
|---|---|
| 微信登录 | `wx.login()` → 后端签发 token → `wx.setStorageSync` 存储 |
| 我的页面 | 头像/昵称显示、签到按钮、激励视频翻倍、历史记录 |
| 签到系统 | 迁移现有 checkin 逻辑 + 里程碑弹窗 + 激励视频翻倍按钮 |
| 插屏广告频率控制 | 10 分钟冷却 + 日上限 3 次 |

**可测试：** 登录 → 签到 → 里程碑弹窗 → 看视频翻倍 → 历史记录保留。

### 阶段 4：发布前打磨（2 天 + 审核周期）

| 任务 | 说明 |
|---|---|
| 配置常量中心化 | 计次表做成 `lib/config.ts` 一键改 |
| 违禁词过滤 | 简介、页面措辞自查（"算命"→"国学参考"） |
| 服务类目选择 | **工具 > 信息查询**（最稳妥，非"占卜"类目） |
| 提审材料 | 截图 + 功能介绍 |
| 试发布 | 先发体验版邀请测试，修复后再正式提审 |

---

## 七、工时汇总

| 阶段 | 内容 | 单人天数 | 说明 |
|---|---|---|---|
| 0 | 后端改造（WebSocket + 部署） | 3 天 | |
| 1 | 主流量（TabBar + 每日 + 排盘 + 解读 + 广告） | 7 天 | 10 天可出 MVP |
| 2 | 全功能（合盘 + 占卜 + 知识库 + 激励视频完善） | 5 天 | |
| 3 | 用户系统（登录 + 签到 + 个人中心 + 频率控制） | 3 天 | |
| 4 | 发布（测试 + 提审 + 驳回修改） | 2+ 天 | |
| **合计** | | **~20 天（3 周）** | |

前 2 周（阶段 0 + 1）即可出一个可用的排盘 + 广告变现 MVP，发给朋友内测。阶段 2-4 补充功能深度。

---

## 八、冷启动策略

| 阶段 | 用户量 | 重点 |
|---|---|---|
| 第 1-2 周 | 0-200 | 朋友圈分享裂变 + 签到奖励，靠分享得次数滚起来 |
| 第 3-4 周 | 200-1000 | 优化激励视频转化率，测 eCPM，日广告收入预期 ~￥20-80 |
| 第 2-3 月 | 1000+ | 评估是否需要开企业资质 → 支付 → 会员体系 |

---

## 九、注意事项

1. **数据库共用：** 新项目使用同一个 `.env.local` 中的 Neon 连接串，用户数据互通
2. **域名白名单：** 小程序后台需配置 `request` 合法域名、`socket` 合法域名、`uploadFile` 合法域名
3. **包体积：** 主包控制在 2MB 以内，知识库/古籍等静态页面做分包加载
4. **审核避坑：** 页面上不要出现"算命""占卜""预测"等字眼，用"国学参考""文化研习""自助排盘"替代
5. **用户协议：** 需要在小程序内提供用户协议和隐私政策页面（已有 `/terms` 和 `/privacy`，可直接复用）

---

## 十、部署方案（上线时选择）

### 背景

小程序要求所有请求（`wx.request` / `wx.connectSocket`）必须是 **HTTPS 域名**，不能用 IP 地址或 localhost。因此后端必须部署到一个有域名的线上环境。

### 方案对比

| 方案 | 费用 | HTTPS | WebSocket | 维护成本 | 适合阶段 |
|---|---|---|---|---|---|
| **① 买域名 + 自建服务器** | 域名 ~￥20-50/年 | Let's Encrypt 免费证书 | ✅ 支持 | ⭐⭐ | 正式上线 |
| **② Railway / Fly.io** | 免费额度（够用） | 自动生成 `*.railway.app` | ✅ 支持 | ⭐ | 开发测试 + 上线 |
| **③ ngrok 内网穿透** | 免费（随机域名） | ✅ 自动 | ✅ 支持 | ⭐（仅适合测试） | 阶段 3 微信登录调试 |
| **④ 微信云开发** | 免费额度 | 微信自带 | 需改用云函数 | ⭐⭐⭐ | 不推荐（锁生态） |

### 方案详解

#### 方案 ①：买域名 + 自有服务器

**费用：** 域名 ￥20-50/年，服务器已有则免
**操作步骤：**
1. 阿里云/腾讯云买一个域名（`.xyz` / `.top` 最便宜）
2. 配 DDNS 指向你的服务器 IP
3. 服务器装 nginx，配 Let's Encrypt 自动签 SSL 证书
4. 反向代理到后端端口（如 `3001`）

```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";  # WebSocket 支持
    }
}
```

#### 方案 ②：Railway / Fly.io（推荐开发 + 上线）

**费用：** 免费额度足够跑这个后端
**操作步骤：**
1. 将 `server/` 目录推送到 GitHub 仓库
2. 在 Railway 新建项目 → 连 GitHub 仓库
3. 设置环境变量（从 `.env.local` 复制）
4. 自动部署，自动 HTTPS，自动生成域名 `your-project.railway.app`

**优点：** 零运维，自动扩缩容，自带 WebSocket 支持

#### 方案 ③：ngrok（仅调试微信登录）

```bash
# 本地启动后端后，开一个隧道
ngrok http 3001
# 输出: https://xxxx.ngrok-free.app → localhost:3001
```

**用途：** 阶段 3 测试 `wx.login()` 时，微信服务器需要回调你的后端地址，本地 localhost 无法接收。ngrok 提供一个临时公网地址。

### 推荐路线

```
开发阶段 0-2：本地 localhost:3001 + 开发者工具（不校验域名）
阶段 3 调试微信登录：ngrok 临时隧道
正式上线：方案 ① 买域名 或 方案 ② Railway
```

> **建议：** 先用 Railway 应付前几个月，等用户量起来了（DAU > 500）再考虑买域名上自己的服务器。Railway 免费额度够跑当前项目。

---

## 十一、开发进度追踪

### 已完成

| 阶段 | 日期 | 内容 | 状态 |
|---|---|---|---|
| 阶段 0 | Day 1 | WebSocket 服务端 (`server/index.ts`)，4 个流（interpret/heming/daily/divine） | ✅ |
| 初始 | | Taro 项目初始化 + Vite 4 构建通过 | ✅ |
| 阶段 1-1 | | TabBar 4 页面骨架（每日/排盘/知识库/我的） | ✅ |
| 阶段 1-2 | | 每日运势页面迁移 + WXSS 样式 + WebSocket AI 解读 | ✅ |

### 当前工程结构

```
ziwei-miniapp/
├── server/
│   └── index.ts            # Express + WebSocket 服务 (port 3001)
├── taro/
│   ├── config/              # Taro 构建配置 (Vite 4)
│   ├── src/
│   │   ├── app.tsx          # 应用入口
│   │   ├── app.config.ts    # TabBar + 页面注册
│   │   ├── app.css          # 全局样式 (CSS 变量)
│   │   ├── lib/
│   │   │   └── ws-client.ts # WebSocket 流式客户端
│   │   └── pages/
│   │       ├── index/        # 每日运势 (已迁移)
│   │       ├── chart/        # 排盘 (骨架)
│   │       ├── knowledge/    # 知识库 (骨架)
│   │       └── me/           # 我的 (骨架)
│   ├── dist/                 # 构建产物 (微信小程序格式)
│   └── package.json
├── lib/                      # 共享逻辑 (类型, 算法, AI)
├── app/                      # Next.js 页面 (待迁移)
├── MINIAPP-PLAN.md
└── .env.local                # 数据库 + AI Key
```

### 待完成

| 阶段 | 内容 | 预计 |
|---|---|---|
| 阶段 1-3/4 | 排盘表单 + 命盘渲染迁移 | - |
| 阶段 1-5/6 | AI 解读组件 + 激励视频入口 | - |
| 阶段 1-7 | 整合联调 + 插屏广告 | - |
| 阶段 2 | 合盘/占卜/知识库 + 激励视频完善 | - |
| 阶段 3 | 微信登录 + 签到 + 个人中心 | - |
| 阶段 4 | 发布前打磨 + 提审 | - |


