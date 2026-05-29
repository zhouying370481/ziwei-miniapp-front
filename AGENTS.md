# 紫微命盘 (Ziwei Master)

## 项目简介
倪海夏《天纪》体系的紫微斗数排盘微信小程序，支持命盘计算、四化系统、格局知识库、AI 解盘、合盘分析、用户系统。

- **仓库**: https://github.com/chenjiaweigit/ziwei-app
- **许可**: MIT
- **语言**: 简体中文
- **当前阶段**: 核心功能全部完成 + 22 页 Taro 小程序 + Express 后端 23 REST + 4 WS 端点

## 技术栈
- **小程序框架**: Taro 3 + React 19 + TypeScript 5
- **样式**: Tailwind CSS 3.4 + CSS 变量 (暗/亮主题，金色主色)
- **排盘引擎**: `iztro` ^2.5.8 + `lunar-javascript` ^1.7.3
- **AI**: OpenAI 兼容协议 (3 slot 容灾：PRIMARY → PROVIDER1 → PROVIDER2)，SSE 流式输出
- **动画**: Framer Motion ^11.3
- **数据库**: PostgreSQL (CockroachDB) + Drizzle ORM
- **认证**: JWT (`jsonwebtoken` ^9.0.3)
- **后端**: Express + WebSocket (PM2 守护)
- **前端部署**: Taro 构建 → 微信小程序
- **遗留 Web 版**: Next.js 15 (app/ 目录，不再维护)

## 目录结构
```
taro/               # Taro 小程序前端 (主产品)
  ├── src/
  │   ├── pages/    # 22 页面 (含子页面)
  │   ├── config/   # 核心配置 (rules.ts / app.ts / sensitive.ts)
  │   ├── lib/      # 客户端逻辑 (counter / checkin / ad / share / history / ws-client)
  │   ├── components/ # UI 组件 (BirthForm / ChartBoard / InsightPanel 等)
  │   └── app.config.ts # 页面注册 + TabBar
  └── package.json
server/             # Express 后端 (23 REST + 4 WebSocket)
  ├── index.ts      # API 路由 + WS handler
  └── DEPLOY.md     # 部署指南
lib/                # 共享库 (前后端共用)
  ├── ziwei/        # 排盘引擎、类型、常量、四化、格局 (35个)
  ├── ai/           # LLM 客户端、提示词、上下文提取
  ├── classics/     # 古籍数据 (3本) + 全文搜索
  ├── nihai/        # 倪海夏课程体系 + 六爻起卦
  ├── db/           # Drizzle ORM (client.ts + schema.ts)
  ├── auth.ts       # JWT 工具
  └── db.ts         # CRUD 操作
app/                # (遗留) Next.js Web 版 —— 不再维护
docs/               # 项目文档
```

## 小程序页面 (22 页)
| 页面 | 功能 |
|------|------|
| `index/index` | 首页 · 每日时局参考 + AI 解读 |
| `chart/index` | 排盘 (表单 → 命盘 → AI 解读) |
| `heming/index` | 双人合盘分析 |
| `divine/index` | 易学推演 (金钱卦/数字卦/时间卦/手摇卦) |
| `knowledge/index` + `detail` | 知识库 (14主星 × 13宫位 = 182 页) |
| `library/index` + `book` + `chapter` + `search` | 古籍库 (3本) + 全文搜索 |
| `me/index` | 个人中心 (登录/签到/历史/会员) |
| `member/index` | 会员购买 (Pro 29.9 / 终身 99.9) |
| `tianji/index` + `slug` + `episodes` + `hexagrams` + `hexagram-detail` | 天纪模块 |
| `diji/index` | 地纪模块 |
| `renji/index` | 人纪模块 |
| `preview/index` | 滚动介绍页 |
| `terms/index` + `privacy/index` | 条款 + 隐私 |

## 常用命令
| 命令 | 说明 |
|------|------|
| `npm run server` | 启动 Express 后端 (localhost:3000) |
| `cd taro && npx taro build --type weapp` | 构建小程序 |
| `cd taro && npm run dev:weapp` | 开发模式 (watch 模式) |
| `npm run dev` | (遗留) Next.js 开发服务器 |
| `npm run build` | (遗留) Next.js 构建 |
| `npx drizzle-kit generate` | 生成数据库迁移文件 |
| `node -e "require('dotenv').config({path:'.env.local'}); ... " | (替代 drizzle-kit migrate) 直连 PostgreSQL 执行迁移 |

## 启动方式
```bash
npm install
cp .env.example .env.local  # 配置 AI API Key / DATABASE_URL / JWT_SECRET / WECHAT_*
npm run server              # 启动后端

# 另开终端
cd taro
npm install
npx taro build --type weapp  # 构建小程序
# 微信开发者工具打开 taro/dist 目录
```

## 环境变量
详见 `.env.example`。主要变量：

| 变量 | 说明 |
|------|------|
| `PRIMARY_PROVIDER/BASE_URL/API_KEY/MODEL/RETRY_COUNT` | AI 主服务 (必填) |
| `PROVIDER1_PROVIDER/BASE_URL/API_KEY/MODEL/RETRY_COUNT` | AI 备服务 1 (可选) |
| `PROVIDER2_*` | AI 备服务 2 (可选) |
| `JWT_SECRET` | JWT 密钥 |
| `DATABASE_URL` | PostgreSQL 连接字符串 |
| `WECHAT_APPID` | 微信小程序 AppID |
| `WECHAT_SECRET` | 微信小程序 AppSecret |

## 核心流程
1. **排盘**: BirthForm → formToBirthInfo() → POST /api/generate → iztro.astro.bySolar() → ZiweiChart → ChartBoard 渲染
2. **AI 解盘**: WebSocket `interpret` → extractChartContext() → LLM SSE → InsightPanel 展示
3. **格局检测**: lib/ziwei/patterns.ts (35 个格局，分优秀/良好/普通/警示四级)
4. **四化**: 支持本命/大限/流年/流月四化, 自化追踪, 来因宫追查

## 会员体系
| 功能 | 免费 | Pro (29.9/月) | 终身 (99.9) |
|------|------|---------------|-------------|
| 排盘 | 3次/天 | 不限 | 不限 |
| AI解盘 | 3次/天 | 不限 | 不限 |
| 合盘 | 1次/天 | ✓ | ✓ |
| 易学推演 | 不限 | 不限 | 不限 |
| 云历史 | - | ✓ | ✓ |

## 所有 API 路由 (Express 后端, port 3000)

### REST (23 个)
| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| GET | `/health` | 健康检查 | - |
| POST | `/api/generate` | 排盘 | - |
| GET | `/api/daily` | 每日运势 | - |
| POST | `/api/auth/login` | 手机号登录 | - |
| POST | `/api/auth/register` | 注册 (存在即登录) | - |
| GET | `/api/auth/me` | 获取当前用户 | JWT |
| GET | `/api/user/history` | 排盘历史列表 | JWT |
| POST | `/api/user/history` | 保存排盘历史 | JWT |
| DELETE | `/api/user/history` | 删除排盘历史 | JWT |
| GET | `/api/user/form-history` | 表单历史 (含合盘) | JWT |
| POST | `/api/user/form-history` | 保存表单历史 | JWT |
| DELETE | `/api/user/form-history` | 删除表单历史 | JWT |
| GET | `/api/user/divination` | 占卜历史列表 | JWT |
| POST | `/api/user/divination` | 保存占卜 | JWT |
| PUT | `/api/user/divination` | 更新占卜 AI 文本 | JWT |
| DELETE | `/api/user/divination` | 删除占卜 | JWT |
| GET | `/api/payment` | 查询会员状态 | JWT |
| POST | `/api/payment` | 创建订单 / 升级会员 | JWT |
| POST | `/api/share-unlock` | 创建分享令牌 | - |
| GET | `/api/share-unlock` | 验证分享令牌 | - |
| POST | `/api/checkin` | 签到 | JWT |
| GET | `/api/checkin/status` | 签到状态 | JWT |
| POST | `/api/wechat-login` | 微信一键登录 | - |

### WebSocket (4 种)
| 类型 | 说明 |
|------|------|
| `interpret` | AI 命盘解读 |
| `heming` | AI 合盘分析 |
| `daily` | 每日运势 AI 解读 |
| `divine` | AI 卦象解读 |

## 数据库表 (6 张)
| 表 | 说明 |
|----|------|
| `users` | 用户 (手机号/微信 openid 作为 phone 字段) |
| `charts` | 排盘记录 |
| `payments` | 支付/会员订单 |
| `divinations` | 占卜记录 |
| `checkins` | 签到记录 |
| `form_history` | 表单历史 (合盘等) |

## 注意事项
- 无测试框架，无测试文件
- pre-commit hooks: 中文标点 lint (`scripts/zh-punct-lint.mjs`)
- CSS 设计系统在 `globals.css`，含金色主题色和四化语义色
- 使用 `.npmrc` 启用 `legacy-peer-deps=true`
- Taro 构建时 `lib/classics/data/*.ts` 通过路径 `../../lib/` 引用根目录 `lib/`，不依赖额外数据文件
