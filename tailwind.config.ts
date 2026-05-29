import type { Config } from "tailwindcss";

// Tailwind CSS 配置 —— 紫微命盘设计系统
const config: Config = {
  // 扫描这些目录中的类名，用于生成最终的 CSS
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // ─── 2.0 设计系统色 ───
      colors: {
        // 背景色：0（最深）→ 2（最浅），inv（暗色模式背景）
        bg: {
          0: "#FAFAF9",   // 主背景（亮模式）
          1: "#F4F3EF",   // 次级背景（卡片等）
          2: "#ECEAE4",   // 更深一层背景
          inv: "#0D0D0B", // 暗色模式主背景
        },
        // 文字色：0（最深）→ 3（最浅），inv（暗色模式文字）
        tx: {
          0: "#0D0D0B",   // 主文字
          1: "#1A1A18",   // 次级文字
          2: "#4A4A45",   // 辅助文字
          3: "#8A8A82",   // 占位/禁用文字
          inv: "#F0EDE8", // 暗色模式主文字
        },
        // 强调色（金色主题）
        ac: {
          DEFAULT: "#B8922A", // 金色主色
          dim: "#7A5F1A",     // 金色暗色（hover/焦点态）
        },
        // 四化语义色：化禄（绿）、化权（蓝）、化科（黄）、化忌（红）
        lu:   "#2D7A4A",
        quan: "#1A56A8",
        ke:   "#8A7018",
        ji:   "#A83228",
      },
      // ─── 字体 ───
      fontFamily: {
        sans: ["var(--font)"],       // 无衬线字体（CSS 变量控制）
        mono: ["var(--font-mono)"],  // 等宽字体（CSS 变量控制）
      },
      // ─── 阴影 ───
      boxShadow: {
        xs: "0 1px 2px rgba(0,0,0,0.05)",
        sm: "0 2px 8px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)",
        md: "0 4px 20px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.05)",
        lg: "0 12px 40px rgba(0,0,0,0.10), 0 4px 12px rgba(0,0,0,0.06)",
      },
      // ─── 圆角 ───
      borderRadius: {
        xs: "4px",
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "24px",
        pill: "999px",  // 胶囊圆角
      },
      // ─── 动画 ───
      animation: {
        "fade-up": "fadeUp 0.5s ease forwards",     // 淡入上移动画
        "fade-in": "fadeIn 0.4s ease forwards",     // 淡入动画
        "spin-slow": "spin 20s linear infinite",    // 慢速旋转
      },
      keyframes: {
        fadeUp: {
          "0%":   { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  // 不使用第三方 Tailwind 插件
  plugins: [],
};

export default config;
