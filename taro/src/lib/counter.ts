import { storageGet, storageSet, storageRemove } from './storage';
import { AD_UNITS, RULES, isConsumable, hasVideoReward } from '../config';
import type { FeatureType } from '../config';
import { AdService } from './ad';

type CounterType = FeatureType;

const COUNTER_KEYS: Record<CounterType, { usage: string; date: string }> = {
  chart: { usage: 'cnt_chart_usage', date: 'cnt_chart_date' },
  interpret: { usage: 'cnt_interpret_usage', date: 'cnt_interpret_date' },
  heming: { usage: 'cnt_heming_usage', date: 'cnt_heming_date' },
  divine: { usage: 'cnt_divine_usage', date: 'cnt_divine_date' },
};

const EXTRA_KEYS: Record<CounterType, string> = {
  chart: 'cnt_chart_extra',
  interpret: 'cnt_interpret_extra',
  heming: 'cnt_heming_extra',
  divine: 'cnt_divine_extra',
};

const FREE_LIMITS: Record<CounterType, number> = {
  chart: RULES.FEATURES.chart.freeDaily,
  interpret: RULES.FEATURES.interpret.freeDaily,
  heming: RULES.FEATURES.heming.freeDaily,
  divine: RULES.FEATURES.divine.freeDaily,
};

export function getDailyUsage(type: CounterType): { used: number; freeLimit: number; extra: number; remaining: number } {
  const freeLimit = FREE_LIMITS[type];

  // -1 表示无限次数，直接返回一个极大剩余值
  if (freeLimit === -1) {
    return { used: 0, freeLimit: -1, extra: 0, remaining: 999999 };
  }

  const keys = COUNTER_KEYS[type];
  const today = todayStr();
  const savedDate = storageGet(keys.date);
  if (savedDate !== today) {
    storageSet(keys.date, today);
    storageSet(keys.usage, '0');
  }
  const used = parseInt(storageGet(keys.usage) || '0', 10);
  const extra = parseInt(storageGet(EXTRA_KEYS[type]) || '0', 10);
  return { used, freeLimit, extra, remaining: freeLimit + extra - used };
}

export function incrementUsage(type: CounterType): number {
  const freeLimit = FREE_LIMITS[type];
  if (freeLimit === -1) return 0;

  const keys = COUNTER_KEYS[type];
  const today = todayStr();
  const savedDate = storageGet(keys.date);
  if (savedDate !== today) {
    storageSet(keys.date, today);
    storageSet(keys.usage, '0');
  }
  const used = parseInt(storageGet(keys.usage) || '0', 10) + 1;
  storageSet(keys.usage, String(used));
  return used;
}

export function addExtraUsage(type: CounterType, count: number): void {
  const current = parseInt(storageGet(EXTRA_KEYS[type]) || '0', 10);
  storageSet(EXTRA_KEYS[type], String(current + count));
}

export function resetDaily(type: CounterType): void {
  const keys = COUNTER_KEYS[type];
  storageRemove(keys.usage);
  storageRemove(keys.date);
}

export function canUse(type: CounterType): { allowed: boolean; remaining: number } {
  const freeLimit = FREE_LIMITS[type];
  if (freeLimit === -1) return { allowed: true, remaining: 999999 };
  const { remaining } = getDailyUsage(type);
  return { allowed: remaining > 0, remaining };
}

export async function tryUseOrReward(type: CounterType): Promise<'ok' | 'rewarded' | 'exhausted'> {
  // -1 无限次数：直接通过
  if (!isConsumable(type)) {
    return 'ok';
  }

  const { remaining } = getDailyUsage(type);
  if (remaining > 0) {
    incrementUsage(type);
    return 'ok';
  }

  // 检查该功能是否支持看广告补充次数
  if (!hasVideoReward(type)) {
    return 'exhausted';
  }

  if (!AD_UNITS.rewardedVideo) {
    return 'exhausted';
  }

  const rewardCount = RULES.FEATURES[type].rewardVideo;
  const watched = await AdService.showRewardedVideo();
  if (watched) {
    addExtraUsage(type, rewardCount);
    incrementUsage(type);
    return 'rewarded';
  }
  return 'exhausted';
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
