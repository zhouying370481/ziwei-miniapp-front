// Next.js 配置
/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
  // 标记为仅服务端包，避免被客户端打包（这些包含有 Node.js 原生模块）
  serverExternalPackages: [
    'iztro',            // 紫微斗数排盘引擎
    'lunar-javascript',  // 农历/干支转换
    'openai',           // OpenAI API 客户端
    'jsonwebtoken',     // JWT 令牌签发与验证
    'pg',               // PostgreSQL 驱动
    'pg-native',        // pg 原生绑定
  ],
  outputFileTracingRoot: __dirname,
  webpack: (config) => {
    config.resolve.alias['@'] = path.resolve(__dirname, './');
    return config;
  },
};

module.exports = nextConfig;
