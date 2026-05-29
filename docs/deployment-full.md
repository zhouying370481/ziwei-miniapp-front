# 紫微命盘 - 完整部署指南

> 包含：微信登录配置 + 阿里云后端部署 + 域名配置

---

## 📋 前置准备

### 需要准备的信息

| 项目 | 说明 | 获取途径 |
|------|------|---------|
| **微信小程序** | AppID + AppSecret | 微信公众平台 |
| **阿里云服务器** | ECS 实例 + IP | 阿里云控制台 |
| **域名** | 已备案域名 | 阿里云/腾讯云等 |
| **AI API Key** | DeepSeek/Mimo 等 | 对应服务商 |

### 环境要求

- Node.js >= 20.x
- PostgreSQL >= 14
- Nginx（用于反向代理）
- PM2（进程管理）

---

## 🏗️ 第一部分：微信登录配置

### 1.1 在微信公众平台配置

#### 步骤 1：获取 AppID 和 AppSecret
1. 登录 [微信公众平台](https://mp.weixin.qq.com/)
2. 进入 **开发** → **开发管理** → **开发设置**
3. 获取：
   - **AppID**（小程序唯一标识）
   - **AppSecret**（密钥，保存好）

#### 步骤 2：配置服务器域名
在 **开发设置** → **服务器域名**：

| 域名类型 | 配置内容 |
|---------|---------|
| `request 合法域名` | `https://你的域名.com` |
| `socket 合法域名` | `wss://你的域名.com` |

#### 步骤 3：配置业务域名（可选）
在 **设置** → **业务域名** 添加你的域名（需下载校验文件）

### 1.2 后端代码配置

#### 步骤 1：添加微信登录 API 路由
创建 `app/api/auth/wechat/route.ts`：

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import { db } from '@/lib/db';

interface WechatLoginRequest {
  code: string;
}

export async function POST(request: NextRequest) {
  try {
    const { code }: WechatLoginRequest = await request.json();
    
    // 1. 用 code 换取微信 session
    const appId = process.env.WECHAT_APPID!;
    const appSecret = process.env.WECHAT_SECRET!;
    
    const sessionRes = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${appSecret}&js_code=${code}&grant_type=authorization_code`
    );
    
    const sessionData = await sessionRes.json();
    
    if (sessionData.errcode) {
      return NextResponse.json({ error: sessionData.errmsg }, { status: 400 });
    }

    const { openid, unionid } = sessionData;

    // 2. 查找或创建用户
    let user = await db.users.findByOpenId(openid);
    
    if (!user) {
      user = await db.users.createWechatUser({
        openId: openid,
        unionId: unionid,
        name: '微信用户',
        avatar: '',
      });
    }

    // 3. 生成 token
    const token = signToken({ userId: user.id, openId: openid });

    return NextResponse.json({
      token,
      user: { id: user.id, name: user.name, avatar: user.avatar },
    });
  } catch (error) {
    return NextResponse.json({ error: '微信登录失败' }, { status: 500 });
  }
}
```

#### 步骤 2：更新数据库 Schema
修改 `lib/db/schema.ts`，添加微信相关字段：

```typescript
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  phone: text('phone').unique(),
  name: text('name').default('').notNull(),
  avatar: text('avatar').default('').notNull(),
  // 新增微信字段
  openId: text('open_id').unique(),
  unionId: text('union_id').unique(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  membershipTier: text('membership_tier').default('free').notNull(),
});
```

#### 步骤 3：更新小程序登录页面
修改 `taro/src/pages/me/index.tsx`，添加微信登录按钮：

```typescript
const handleWechatLogin = async () => {
  // 1. 获取微信登录 code
  const loginRes = await Taro.login({ provider: 'weixin' });
  
  // 2. 调用后端微信登录接口
  const res = await Taro.request({
    url: `${CONFIG.API_BASE}/api/auth/wechat`,
    method: 'POST',
    data: { code: loginRes.code },
  });
  
  if (res.statusCode === 200) {
    Taro.setStorageSync('token', res.data.token);
    // 更新用户状态
  }
};
```

---

## 🚀 第二部分：阿里云后端部署

### 2.1 购买并配置 ECS 服务器

#### 步骤 1：购买服务器
1. 登录 [阿里云控制台](https://ecs.console.aliyun.com/)
2. 选择 **实例** → **创建实例**
3. 配置：
   - **地域**：选择离用户最近的区域（如华东1）
   - **实例规格**：推荐 2核2G 或更高
   - **镜像**：Ubuntu 22.04 LTS
   - **公网带宽**：按需求选择

#### 步骤 2：配置安全组
在 **网络与安全** → **安全组**：

| 端口 | 协议 | 来源 | 说明 |
|------|------|------|------|
| 22 | TCP | 0.0.0.0/0 | SSH 连接 |
| 80 | TCP | 0.0.0.0/0 | HTTP |
| 443 | TCP | 0.0.0.0/0 | HTTPS |
| 3000 | TCP | 0.0.0.0/0 | 后端服务 |
| 5432 | TCP | 127.0.0.1/32 | PostgreSQL（仅内网） |

### 2.2 初始化服务器环境

```bash
# 1. 连接服务器
ssh root@你的服务器IP

# 2. 更新系统
apt update && apt upgrade -y

# 3. 安装依赖
apt install -y nodejs npm git nginx certbot python3-certbot-nginx

# 4. 安装 PM2
npm install -g pm2

# 5. 安装 PostgreSQL
apt install -y postgresql postgresql-contrib
```

### 2.3 配置 PostgreSQL 数据库

```bash
# 1. 创建数据库和用户
sudo -u postgres psql

CREATE DATABASE ziwei;
CREATE USER ziwei WITH ENCRYPTED PASSWORD '你的强密码';
GRANT ALL PRIVILEGES ON DATABASE ziwei TO ziwei;
\q

# 2. 配置 PostgreSQL（允许本地访问）
sed -i "s/#listen_addresses = 'localhost'/listen_addresses = 'localhost'/g" /etc/postgresql/14/main/postgresql.conf

# 3. 重启服务
systemctl restart postgresql
```

### 2.4 部署后端代码

```bash
# 1. 克隆项目
cd /root
git clone https://github.com/shiwanjun/ziwei-miniapp.git
cd ziwei-miniapp

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env.local
nano .env.local
```

#### `.env.local` 配置内容

```env
# AI 配置
PRIMARY_PROVIDER=deepseek
PRIMARY_BASE_URL=https://api.deepseek.com/v1
PRIMARY_API_KEY=sk-你的密钥
PRIMARY_MODEL=deepseek-chat
PRIMARY_RETRY_COUNT=1

# 数据库配置
DATABASE_URL=postgresql://ziwei:你的密码@localhost:5432/ziwei

# JWT 配置
JWT_SECRET=你的随机密钥（建议32位以上）

# 微信配置
WECHAT_APPID=你的微信AppID
WECHAT_SECRET=你的微信AppSecret

# 其他配置
NODE_ENV=production
PORT=3000
```

#### 继续部署

```bash
# 4. 运行数据库迁移
npx drizzle-kit push

# 5. 启动服务
pm2 start npm --name ziwei-server -- run server

# 6. 配置开机自启
pm2 save
pm2 startup
```

---

## 🌐 第三部分：域名配置

### 3.1 域名备案（必须）

1. 在阿里云 **域名控制台** 购买或转入域名
2. 进入 **ICP 备案** 完成备案（约 1-5 个工作日）

### 3.2 解析域名

在 **域名解析** 添加记录：

| 记录类型 | 主机记录 | 记录值 | 说明 |
|---------|---------|-------|------|
| A | @ | 你的服务器 IP | 主域名 |
| A | www | 你的服务器 IP | www 子域名 |

### 3.3 配置 Nginx 反向代理

```bash
# 1. 创建配置文件
nano /etc/nginx/sites-available/ziwei

# 粘贴以下内容：
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }
}

# 2. 启用配置
ln -s /etc/nginx/sites-available/ziwei /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

### 3.4 配置 HTTPS

```bash
# 使用 Let's Encrypt 免费证书
certbot --nginx -d your-domain.com -d www.your-domain.com
```

---

## 📱 第四部分：小程序配置

### 4.1 更新小程序配置

修改 `taro/src/config/app.ts`：

```typescript
export const APP_CONFIG = {
  API_BASE: 'https://your-domain.com',
  WS_URL: 'wss://your-domain.com/ws',
};
```

### 4.2 构建并上传小程序

```bash
cd taro
npm install
npx taro build --type weapp
```

在微信开发者工具中：
1. 打开 `taro/dist` 目录
2. 点击 **上传** 按钮
3. 在微信公众平台提交审核

---

## 📊 部署架构图

```
┌─────────────────────────────────────────────────────────────┐
│                     阿里云 ECS 服务器                        │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │  Nginx   │───→│  Express     │───→│  PostgreSQL      │  │
│  │ (80/443) │    │ (localhost:3000)│  │    (5432)        │  │
│  └──────────┘    └──────────────┘    └──────────────────┘  │
│         │                                      │            │
└─────────┼───────────────────────────────────────┼──────────┘
          │                                       │
          ↓                                       ↓
┌────────────────────────┐           ┌────────────────────────┐
│    微信小程序客户端      │           │         数据库备份       │
└────────────────────────┘           └────────────────────────┘
```

---

## 🛠️ 运维命令

```bash
# 查看服务状态
pm2 status
pm2 logs ziwei-server

# 重启服务
pm2 restart ziwei-server

# 查看 Nginx 日志
tail -f /var/log/nginx/error.log

# 查看 PostgreSQL 日志
tail -f /var/log/postgresql/postgresql-14-main.log

# 检查端口占用
netstat -tlnp | grep 3000
```

---

## ✅ 验证部署

| 功能 | 测试方法 | 预期结果 |
|------|---------|---------|
| 健康检查 | `curl https://your-domain.com/health` | 返回 `{"status":"ok"}` |
| 排盘 | 在小程序中输入出生信息 | 命盘图显示 |
| 微信登录 | 点击微信登录按钮 | 成功登录 |
| AI 解读 | 点击"开始解读" | 流式输出文字 |
| 合盘分析 | 输入两人信息 | 合盘结果显示 |

---

## 📝 注意事项

1. **安全**：不要将 `.env.local` 提交到版本控制
2. **备份**：定期备份数据库
3. **监控**：可以配置阿里云云监控
4. **日志**：定期查看日志排查问题
5. **更新**：更新代码后需要重启服务

---

## 🎯 完成清单

- ✅ 微信公众平台配置完成
- ✅ 后端代码部署完成
- ✅ 数据库配置完成
- ✅ 域名解析完成
- ✅ HTTPS 配置完成
- ✅ 小程序配置完成
- ✅ 功能测试通过

---

**部署完成！** 🎉