import Taro from '@tarojs/taro';
import { addExtraUsage } from './counter';
import { RULES } from '../config';
import type { FeatureType } from '../config';

export function enableShareMenu() {
  try {
    Taro.showShareMenu({ withShareTicket: true });
  } catch {}
}

export function getShareResult(type: FeatureType | 'daily' | 'knowledge' | 'library', data?: string) {
  const titles: Record<string, string> = {
    chart: '紫微命盘 · 我已排好命盘，快来了解你的紫微主星！',
    daily: '紫微易经馆 · 每日时局参考解读',
    knowledge: '紫微易经馆 · 知识库',
    heming: '紫微合盘 · 双人合盘分析',
    library: '紫微易经馆 · 古籍文库',
    divine: '紫微易经馆 · 易学推演问卦',
  };
  return {
    title: titles[type] || '紫微易经馆',
    path: data || '/pages/index/index',
  };
}

export function onShareTimeline(type: string, data?: string) {
  const titles: Record<string, string> = {
    chart: '紫微命盘 · 我已排好命盘',
    daily: '每日时局参考解读',
    knowledge: '紫微知识库',
    heming: '双人合盘分析',
    divine: '易学推演问卦',
  };
  return { title: titles[type] || '紫微易经馆', query: data || '' };
}

/**
 * 分享成功后调用，奖励次数
 * @param type 功能模块类型
 * @param toGroup 是否分享到群聊（群聊翻倍）
 */
export function handleShareReward(type: FeatureType, toGroup: boolean = false): void {
  const config = RULES.FEATURES[type];
  if (!config || config.rewardShare <= 0) return;

  const count = toGroup ? config.rewardShare * 2 : config.rewardShare;
  addExtraUsage(type, count);
}
