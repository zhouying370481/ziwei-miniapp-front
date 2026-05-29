'use client';

const STORAGE_KEY = 'checkin_data';

export interface CheckinData {
  lastDate: string;
  consecutive: number;
  total: number;
}

const MILESTONES = [3, 7, 14, 21, 30, 60, 100];

const MILESTONE_LABELS: Record<number, string> = {
  3: '初窥门径 · 连续签到 3 天',
  7: '一周坚持 · 连续签到 7 天',
  14: '半月之约 · 连续签到 14 天',
  21: '三周养成 · 连续签到 21 天',
  30: '满月成就 · 连续签到 30 天',
  60: '双月如一 · 连续签到 60 天',
  100: '百日修行 · 连续签到 100 天',
};

const MILESTONE_REWARDS: Record<number, string> = {
  3: '免费解读 1 次',
  7: '免费解读 2 次',
  14: '免费解读 3 次',
  21: '免费解读 5 次',
  30: '免费解读 7 次',
  60: '免费解读 15 次',
  100: '免费解读 30 次',
};

export function getMilestoneInfo(consecutive: number): { isNew: boolean; label: string; reward: string } | null {
  if (MILESTONES.includes(consecutive)) {
    return {
      isNew: true,
      label: MILESTONE_LABELS[consecutive],
      reward: MILESTONE_REWARDS[consecutive],
    };
  }
  return null;
}

export function getCheckinData(): CheckinData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { lastDate: '', consecutive: 0, total: 0 };
}

export function canCheckinToday(): boolean {
  const data = getCheckinData();
  const today = todayStr();
  return data.lastDate !== today;
}

export function doCheckin(): { data: CheckinData; milestone: { label: string; reward: string } | null } {
  const data = getCheckinData();
  const today = todayStr();
  const yesterday = yesterdayStr();

  const consecutive = data.lastDate === yesterday ? data.consecutive + 1 : 1;

  const newData: CheckinData = {
    lastDate: today,
    consecutive,
    total: data.total + 1,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
  } catch {}

  let milestone = null;
  if (MILESTONES.includes(consecutive)) {
    milestone = {
      label: MILESTONE_LABELS[consecutive],
      reward: MILESTONE_REWARDS[consecutive],
    };
  }

  return { data: newData, milestone };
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
