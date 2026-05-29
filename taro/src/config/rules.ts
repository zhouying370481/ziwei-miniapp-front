/**
 * ─── 紫微易经馆 · 唯一核心配置文件 ───
 *
 * ★ 这是小程序所有功能规则的集中配置，修改此文件即可调整全部规则。
 * ★ 不需要修改其他任何代码文件。
 *
 * 文件位置：taro/src/config/rules.ts
 *
 * ════════════════════════════════════════
 *  数值含义说明（适用所有 freeDaily / rewardVideo / rewardShare）
 * ════════════════════════════════════════
 *   -1  = 无限次数，不限制使用
 *         无需看广告/分享/会员，随便用
 *
 *    0  = 无免费次数
 *         必须通过看广告、分享或开通会员才能获得使用机会
 *
 *   >0  = 每日免费使用次数
 *         例如 3 表示每天免费 3 次，用完后需看广告/分享/会员
 *
 * ════════════════════════════════════════
 *  功能模块
 * ════════════════════════════════════════
 *   chart     = 紫微排盘
 *   interpret = AI 命盘解读
 *   heming    = 双人合盘分析
 *   divine    = 易学推演（六爻起卦）
 */

export type FeatureType = 'chart' | 'interpret' | 'heming' | 'divine';

export interface FeatureConfig {
  /** 每日免费次数：-1=无限，0=无免费，>0=免费次数 */
  freeDaily: number;
  /** 看激励视频奖励次数：0=不支持，>0=每次看完视频奖励的次数 */
  rewardVideo: number;
  /** 分享奖励次数：0=不支持，>0=每次分享奖励的次数 */
  rewardShare: number;
  /** 是否需要会员：true=必须会员才能用，false=免费用户也可用 */
  requireMembership: boolean;
  /** 功能中文名 */
  label: string;
  /** 功能说明 */
  description: string;
}

export interface MilestoneConfig {
  label: string;
  reward: string;
  rewardType: FeatureType;
  rewardCount: number;
}

export interface RulesConfig {
  FEATURES: Record<FeatureType, FeatureConfig>;
  CHECKIN: {
    MILESTONES: Record<number, MilestoneConfig>;
    VIDEO_DOUBLE_ENABLED: boolean;
  };
  AD: {
    BANNER_ENABLED: boolean;
    INTERSTITIAL_INTERVAL_MS: number;
    INTERSTITIAL_DAILY_MAX: number;
  };
}

export const RULES: RulesConfig = {
  // ════════════════════════════════════════
  //  功能模块规则
  // ════════════════════════════════════════
  FEATURES: {
    // ── 紫微排盘 ──
    // 根据出生年月日时排定紫微命盘，核心功能
    chart: {
      freeDaily: 3,         // 每天免费排盘 3 次，用完后看广告或分享可继续
      rewardVideo: 3,       // 看一次激励视频奖励 3 次排盘机会
      rewardShare: 1,       // 分享一次奖励 1 次排盘机会（分享到群聊翻倍为 2 次）
      requireMembership: false,
      label: '紫微排盘',
      description: '根据出生年月日时排定紫微命盘',
    },

    // ── AI 命盘解读 ──
    // 基于 AI 的紫微命盘深度分析解读，含多话题（感情/事业/财运/健康）
    interpret: {
      freeDaily: 3,         // 每天免费解读 3 次
      rewardVideo: 2,       // 看一次激励视频奖励 2 次解读机会
      rewardShare: 1,       // 分享一次奖励 1 次解读机会
      requireMembership: false,
      label: 'AI 命盘解读',
      description: '基于 AI 的紫微命盘深度分析解读',
    },

    // ── 双人合盘 ──
    // 两人的紫微命盘匹配度分析，适合感情、合作等场景
    heming: {
      freeDaily: 1,         // 每天免费合盘 1 次
      rewardVideo: 2,       // 看一次激励视频奖励 2 次合盘机会
      rewardShare: 1,       // 分享一次奖励 1 次合盘机会
      requireMembership: false,
      label: '双人合盘',
      description: '两人的紫微命盘匹配度分析',
    },

    // ── 易学推演 ──
    // 六爻起卦与卦象解读，辅助决策与自我认知
    divine: {
      freeDaily: -1,        // 无限次使用，不限制
      rewardVideo: 0,       // 已无限，无需看广告
      rewardShare: 0,       // 已无限，无需分享
      requireMembership: false,
      label: '易学推演',
      description: '六爻起卦与卦象解读',
    },
  },

  // ════════════════════════════════════════
  //  签到规则
  // ════════════════════════════════════════
  CHECKIN: {
    // 签到里程碑：达到指定连续天数时触发奖励
    // key = 连续天数
    MILESTONES: {
      3: {
        label: '初窥门径 · 连续签到 3 天',
        reward: '免费 AI 解读 1 次',
        rewardType: 'interpret',
        rewardCount: 1,
      },
      7: {
        label: '一周坚持 · 连续签到 7 天',
        reward: '免费 AI 解读 2 次',
        rewardType: 'interpret',
        rewardCount: 2,
      },
      14: {
        label: '半月之约 · 连续签到 14 天',
        reward: '免费 AI 解读 3 次',
        rewardType: 'interpret',
        rewardCount: 3,
      },
      21: {
        label: '三周养成 · 连续签到 21 天',
        reward: '免费 AI 解读 5 次',
        rewardType: 'interpret',
        rewardCount: 5,
      },
      30: {
        label: '满月成就 · 连续签到 30 天',
        reward: '免费 AI 解读 7 次',
        rewardType: 'interpret',
        rewardCount: 7,
      },
      60: {
        label: '双月如一 · 连续签到 60 天',
        reward: '免费 AI 解读 15 次',
        rewardType: 'interpret',
        rewardCount: 15,
      },
      100: {
        label: '百日修行 · 连续签到 100 天',
        reward: '免费 AI 解读 30 次',
        rewardType: 'interpret',
        rewardCount: 30,
      },
    },

    // 签到后是否支持看视频翻倍（连续天数 +1）
    VIDEO_DOUBLE_ENABLED: true,
  },

  // ════════════════════════════════════════
  //  广告规则
  // ════════════════════════════════════════
  AD: {
    // 是否启用 Banner 广告
    BANNER_ENABLED: true,

    // 插屏广告冷却时间（毫秒）。默认 10 分钟
    INTERSTITIAL_INTERVAL_MS: 600_000,

    // 插屏广告每日最多弹出次数
    INTERSTITIAL_DAILY_MAX: 3,
  },
};

/**
 * 获取功能模块的配置
 */
export function getFeatureConfig(type: FeatureType): FeatureConfig {
  return RULES.FEATURES[type];
}

/**
 * 判断某个功能是否需要消耗次数
 * 返回 false 表示无限使用（freeDaily === -1）
 */
export function isConsumable(type: FeatureType): boolean {
  return RULES.FEATURES[type].freeDaily !== -1;
}

/**
 * 判断某个功能是否支持看广告补充次数
 */
export function hasVideoReward(type: FeatureType): boolean {
  return RULES.FEATURES[type].rewardVideo > 0;
}

/**
 * 判断某个功能是否支持分享补充次数
 */
export function hasShareReward(type: FeatureType): boolean {
  return RULES.FEATURES[type].rewardShare > 0;
}
