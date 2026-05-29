// PostCSS 配置 —— 编译 Tailwind CSS + 自动添加浏览器前缀
module.exports = {
  plugins: {
    tailwindcss: {},    // 处理 @tailwind 指令，生成最终 CSS
    autoprefixer: {},   // 自动添加 -webkit-/-moz- 等浏览器前缀
  },
};
