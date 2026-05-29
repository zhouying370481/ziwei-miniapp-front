// 配置入口 — 所有配置统一从这里导出
//
// config/
// ├── index.ts      ← 入口，所有配置汇总导出
// ├── rules.ts      ← ★ 核心可调参数：免费次数 / 广告奖励 / 分享奖励 / 签到规则
// ├── app.ts        ← 网络地址：API_BASE / WS_URL / AD_UNITS
// └── sensitive.ts  ← 小程序审核用词映射

export { APP_CONFIG, AD_UNITS } from './app';
export type { AdUnitIds } from './app';
export {
  RULES,
  getFeatureConfig,
  isConsumable,
  hasVideoReward,
  hasShareReward,
} from './rules';
export type { FeatureType, FeatureConfig, RulesConfig } from './rules';
export { SENSITIVE_MAP, replaceSensitive } from './sensitive';
