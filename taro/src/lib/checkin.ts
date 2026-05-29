import Taro from '@tarojs/taro';
import { storageGet, storageSet } from './storage';
import { addExtraUsage } from './counter';
import { RULES, APP_CONFIG } from '../config';
import type { FeatureType } from '../config';

const STORAGE_KEY = 'checkin_data';

export interface CheckinData {
  lastDate: string;
  consecutive: number;
  total: number;
}

export interface MilestoneResult {
  label: string;
  reward: string;
  rewardType: FeatureType;
  rewardCount: number;
}

const MILESTONE_KEYS = Object.keys(RULES.CHECKIN.MILESTONES).map(Number);

function getApiBase(): string {
  return (Taro.getCurrentInstance()?.router?.params as any)?.apiBase || APP_CONFIG.API_BASE;
}

function getToken(): string | null {
  try { return Taro.getStorageSync('token') || null; } catch { return null; }
}

/** 判断某个连续天数是否为里程碑 */
export function getMilestoneInfo(consecutive: number): MilestoneResult | null {
  const m = RULES.CHECKIN.MILESTONES[consecutive];
  return m || null;
}

export function getCheckinData(): CheckinData {
  try {
    const raw = storageGet(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { lastDate: '', consecutive: 0, total: 0 };
}

export function canCheckinToday(): boolean {
  const data = getCheckinData();
  return data.lastDate !== todayStr();
}

/** 从服务器同步签到状态到本地 */
export async function syncCheckinFromServer(): Promise<void> {
  const token = getToken();
  if (!token) return;

  try {
    const res = await Taro.request({
      url: `${getApiBase()}/api/checkin/status`,
      header: { Authorization: `Bearer ${token}` },
    });
    if (res.statusCode === 200) {
      const data = res.data as any;
      const today = todayStr();
      const localData = getCheckinData();

      // 如果服务端已签到但本地没有，取服务端数据
      if (data.checkedInToday && localData.lastDate !== today) {
        const newData: CheckinData = {
          lastDate: today,
          consecutive: data.consecutive,
          total: data.total,
        };
        try { storageSet(STORAGE_KEY, JSON.stringify(newData)); } catch {}
      }
    }
  } catch {}
}

/** 前端本地签到（成功后同步到服务器） */
export function doCheckin(): {
  data: CheckinData;
  milestone: MilestoneResult | null;
} {
  const data = getCheckinData();
  const today = todayStr();
  const yesterday = yesterdayStr();
  const consecutive = data.lastDate === yesterday ? data.consecutive + 1 : 1;
  const newData: CheckinData = { lastDate: today, consecutive, total: data.total + 1 };
  try { storageSet(STORAGE_KEY, JSON.stringify(newData)); } catch {}

  let milestone: MilestoneResult | null = null;
  if (MILESTONE_KEYS.includes(consecutive)) {
    milestone = getMilestoneInfo(consecutive);
    // 签到里程碑奖励自动发放到 extra 次数
    if (milestone) {
      addExtraUsage(milestone.rewardType, milestone.rewardCount);
    }
  }

  // 异步同步到服务器（不等待）
  syncCheckinToServer(today, consecutive).catch(() => {});

  return { data: newData, milestone };
}

/** 将签到记录同步到服务器 */
async function syncCheckinToServer(date: string, consecutive: number): Promise<void> {
  const token = getToken();
  if (!token) return;

  try {
    await Taro.request({
      url: `${getApiBase()}/api/checkin`,
      method: 'POST',
      data: { date, consecutive },
      header: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {}
}

export function getDayOfWeekStr(): string {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date().getDay()];
}

export function getConsecutiveDays(count: number): { dateStr: string; active: boolean }[] {
  const days: { dateStr: string; active: boolean }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = `${d.getMonth() + 1}/${d.getDate()}`;
    days.push({ dateStr: ds, active: i === 0 || (getCheckinData().consecutive >= (7 - i)) });
  }
  return days;
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
