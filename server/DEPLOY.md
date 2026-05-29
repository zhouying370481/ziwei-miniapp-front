# 部署指南

## 零、先搞懂架构：两台机器各跑什么

这个项目是**一个 GitHub 仓库，两套运行环境**。

```
GitHub: chenjiaweigit/ziwei-miniapp
│
├── taro/       ← 小程序前端 (Taro/React)
├── server/     ← 后端服务 (Express/WebSocket)
├── lib/        ← 共享库 (类型/AI提示词/排盘引擎) ── 前后端都要用
└── .env.example
```

### 为什么两台机器都需要完整仓库？

因为 `taro/src/` 里的文件会通过 `../../../../../lib/ziwei/types` 这样的路径引用 `lib/`。

如果只拷 `taro/` 文件夹，没有 `lib/` 在正确的位置，TypeScript 编译直接报错。所以**两台机器都 git clone 完整仓库**，但只跑各自需要的进程：

```
┌─ 本地开发机 (Windows/Mac, 用 WeChat DevTools) ────┐
│  git clone 完整仓库 → 有 taro/ + lib/ + server/     │
│                                                     │
│  只运行: npm run dev:weapp (Taro 编译)              │
│  启动后: WeChat DevTools 打开 dist/ 目录            │
│  作用: 编译小程序代码 + 展示界面                     │
│                                                     │
│  所有 API 请求 (wx.request/wx.connectSocket)         │
│  发向 → http://82.156.123.224:3000                     │
└─────────────────────────────────────────────────────┘

┌─ 云服务器 (82.156.123.224, 本机) ─────────────────────┐
│  git clone 完整仓库 → 有 taro/ + lib/ + server/     │
│                                                     │
│  只运行: npm run server (Express + WebSocket)        │
│  启动后: 监听 0.0.0.0:3000                          │
│  作用: 接收请求 → 排盘 / AI 推理 / 返回结果          │
└─────────────────────────────────────────────────────┘
```

### 一句话总结

> **同一份代码，本地只跑前端编译，服务器只跑后端服务，前端的网络请求配成服务器 IP 就连起来了。**

---

## 一、云服务器设置（当前机器，SSH 已登录）

### 1.1 确认项目存在

```bash
ls /root/projects/ziwei-miniapp
# 应该看到: app/  components/  lib/  server/  taro/  ...
```

### 1.2 安装依赖（仅一次）

```bash
cd /root/projects/ziwei-miniapp
npm install
```

> `npm install` 会安装 `package.json` 中的全部依赖，包括 `express`、`ws`、`openai`、`dotenv`、`cors` 等后端所需包。

### 1.3 配置 AI Key

```bash
# 从模板创建环境变量文件
cp .env.example .env.local

# 编辑 .env.local，填入你的 AI API Key
vi .env.local
```

最低配置（只配一个 AI 服务即可工作）：
```
PRIMARY_PROVIDER=deepseek
PRIMARY_BASE_URL=https://api.deepseek.com/v1
PRIMARY_API_KEY=sk-你的key在这粘贴
PRIMARY_MODEL=deepseek-chat
PRIMARY_RETRY_COUNT=1
```

### 1.4 启动后端

```bash
# 方法 A：前台启动（先测试能不能跑通）
cd /root/projects/ziwei-miniapp
npm run server
```

看到 `Server running on port 3000` 表示启动成功。

```bash
# 另开一个终端验证
curl http://localhost:3000/health
# → 返回: {"status":"ok","time":"2026-05-25T..."}
```

```bash
# 方法 B：PM2 守护（测试通过后，长期运行用）
# Ctrl+C 停掉前台进程，然后：
pm2 start npm --name ziwei-server -- run server
pm2 save
pm2 status
# → ziwei-server 显示 online
```

### 1.5 防火墙放行端口

```bash
ufw allow 3000
ufw status
# → 3000 显示 ALLOW
```

### 继续开发时后端怎么做

| 场景 | 操作 |
|------|------|
| 后端代码无改动 | 不用动，当前进程继续跑 |
| 改了 server/ 或 lib/ 代码 | 在云服务器 `git pull` → `pm2 restart ziwei-server` |
| 改 .env.local | 编辑后 `pm2 restart ziwei-server` |

---

## 二、本地电脑设置（你的 Windows/Mac，之前没代码）

### 2.1 克隆完整仓库

```bash
# 随便找个目录，比如 D:\projects\
git clone git@github.com:chenjiaweigit/ziwei-miniapp.git
cd ziwei-miniapp
```

> 克隆后你本地的目录结构和云服务器一模一样：
> ```
> ziwei-miniapp/
> ├── taro/       ← 前端代码（你主要改这里）
> ├── server/     ← 后端代码（你一般不用改）
> ├── lib/        ← 共享库（前端编译时需要）
> └── .env.example
> ```

### 2.2 安装 Taro 依赖

```bash
cd ziwei-miniapp/taro
npm install
```

### 2.3 修改配置，指向云服务器

编辑 `taro/src/config/app.ts`：

```typescript
export const APP_CONFIG = {
  WS_URL: 'ws://82.156.123.224:3000/ws',     // ← WebSocket 连服务器
  API_BASE: 'http://82.156.123.224:3000',    // ← REST API 连服务器
};
```

### 2.4 启动编译

```bash
cd ziwei-miniapp/taro
npm run dev:weapp
# → 终端显示 watching...，自动编译到 dist/ 目录
# → 每次改代码自动重新编译
```

### 2.5 打开 WeChat DevTools

1. 打开微信开发者工具
2. 点「导入项目」
3. 目录选择：`ziwei-miniapp/taro/dist`
4. AppID：填你自己的小程序 AppID（或测试号）
5. **勾选"不校验合法域名、web-view 业务域名、TLS 版本"**（非常重要）
6. 点确定 → 界面应该加载出来了

### 继续开发时前端怎么做

| 场景 | 操作 |
|------|------|
| 改前端页面/组件 | 直接改 `taro/src/` 下的文件 → Taro 自动重编译 → DevTools 自动刷新 |
| 云服务器后端有更新 | `git pull` 拉最新代码 → 重新编译即可（后端更新不影响前端编译） |
| 第一次拿到新电脑 | 重复上面 2.1 → 2.5 |

---

## 三、日常开发协作模式

```
你同时拥有两台机器的权限：

┌─ 本地电脑 ──────────────────┐    ┌─ 云服务器 ───────────────────┐
│                              │    │                              │
│  改 taro/src/ 下的代码       │    │  不改代码（除非修后端 bug）   │
│  Taro 自动重编译             │    │  pm2 持续跑着就行            │
│  DevTools 即时看到效果       │    │                              │
│                              │    │                              │
│  所有网络请求自动发向服务器   │───→│  处理排盘 / AI / 登录等请求  │
│                              │    │                              │
└──────────────────────────────┘    └──────────────────────────────┘

Git 操作：
  本地改完 → git commit → git push
  云服务器              → git pull（如果 server/ 或 lib/ 有改动，需要重启）
```

### 改什么东西，在哪个机器操作

| 你要改什么 | 在哪台机器改 | 改完需要做什么 |
|-----------|------------|--------------|
| 前端页面文案、样式、组件 | 本地电脑 | 本地自动重编译，直接看效果 |
| 后端 API 逻辑 | 本地电脑改 → push | 云服务器 `git pull` + `pm2 restart` |
| 共享 lib/（类型/数据/提示词） | 本地电脑改 → push | **两边都需要 git pull** |
| .env.local（AI Key 等配置） | 云服务器直接改 | `pm2 restart` |

---

## 四、全流程验证

在 DevTools 里逐项测试：

| 功能 | 操作 | 预期结果 |
|------|------|---------|
| 排盘 | Tab「排盘」→ 输入出生信息 → 点开始排盘 | 命盘图显示 |
| AI 解读 | 排盘结果页 → 点「开始解读」 | AI 流式输出文字 |
| 合盘 | 导航到合盘 → 填两人信息 → 生成分析 | 合盘分析显示 |
| 每日 | 首页（每日）→ 看今日卦象 → 点 AI 分析 | 卦象 + AI 解读 |
| 易学推演 | 导航到易学推演 → 选方法 → 起卦 | 卦象 + AI 解卦 |
| 我的 | 登录/注册 → 看历史记录 | 排盘历史显示 |
| 签到 | 我的 → 点「签到」 | 连续天数更新 |

---

## 五、微信后台配置（上线前必须，测试阶段跳过）

测试阶段 DevTools 已勾选"不校验合法域名"，不用配置。真机预览/发布时必须配：

| 配置项 | 值 | 说明 |
|--------|----|------|
| request 合法域名 | `https://你的域名.com` | REST API |
| socket 合法域名 | `wss://你的域名.com` | WebSocket |
| 服务类目 | 工具 > 信息查询 | 审核类目 |

---

## 附：相关文件速查

| 文件路径 | 用途 | 谁需要改 |
|---------|------|---------|
| `taro/src/config/app.ts` | 前端配置：WS_URL、API_BASE、AD_UNITS | 本地机器 |
| `taro/src/config/rules.ts` | **唯一核心配置**：每日免费次数、广告奖励、分享奖励、签到规则、广告频率 | 本地机器 |
| `taro/src/config/sensitive.ts` | 审核敏感词映射表 | 本地机器 |
| `.env.local` | AI Key、数据库等敏感配置 | **不上传 GitHub**，服务器独有 |
| `server/index.ts` | Express + WebSocket 入口 | 一般不改 |
