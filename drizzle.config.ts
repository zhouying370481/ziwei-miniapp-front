import { defineConfig } from 'drizzle-kit';

// Drizzle ORM 配置 —— 用于数据库迁移（建表/改表）
export default defineConfig({
  schema: './lib/db/schema.ts',   // 数据库表定义文件路径
  out: './migrations',            // 迁移脚本输出目录
  dialect: 'postgresql',          // 数据库类型（pg / mysql / sqlite）
  dbCredentials: {
    url: process.env.DATABASE_URL!, // 数据库连接字符串（必须设置环境变量）
  },
});
