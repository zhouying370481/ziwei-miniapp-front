import Taro from '@tarojs/taro';
import { APP_CONFIG } from '../config';

export interface HistoryEntry {
  id: string;
  label: string;
  savedAt: number;
}

type HistoryType = 'chart' | 'divine' | 'heming';

const STORAGE_KEYS: Record<HistoryType, string> = {
  chart: 'ziwei_history',
  divine: 'divination_history',
  heming: 'heming_history',
};

function token(): string | null {
  try { return Taro.getStorageSync('token') || null; } catch { return null; }
}

function apiBase(): string {
  return (Taro.getCurrentInstance()?.router?.params as any)?.apiBase || APP_CONFIG.API_BASE;
}

function headers(extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = { ...extra };
  const t = token();
  if (t) h['Authorization'] = `Bearer ${t}`;
  return h;
}

// ── Local storage ──

export function loadLocal(type: HistoryType): HistoryEntry[] {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEYS[type]);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveLocal(type: HistoryType, entries: HistoryEntry[]) {
  Taro.setStorageSync(STORAGE_KEYS[type], JSON.stringify(entries));
}

function addLocal(type: HistoryType, entry: HistoryEntry) {
  const list = loadLocal(type).filter(e => e.id !== entry.id);
  list.unshift(entry);
  saveLocal(type, list);
}

export function removeLocal(type: HistoryType, id: string) {
  saveLocal(type, loadLocal(type).filter(e => e.id !== id));
}

// ── Chart history ──

export async function saveChartHistory(birthInfo: any, chart: any): Promise<string> {
  const id = uid();
  const label = `${birthInfo.year}年${birthInfo.month}月${birthInfo.day}日 ${birthInfo.gender === 'male' ? '男' : '女'}`;
  addLocal('chart', { id, label, savedAt: Date.now() });

  const t = token();
  if (t) {
    try {
      const res = await Taro.request({
        url: `${apiBase()}/api/user/history`,
        method: 'POST',
        data: { birthInfo, chart },
        header: headers({ 'Content-Type': 'application/json' }),
      });
      if (res.statusCode === 200) return (res.data as any)?.id || id;
    } catch {}
  }
  return id;
}

// ── Divination history ──

export async function saveDivinationHistory(params: {
  method: string; question: string; result: any; aiText?: string; label: string;
}): Promise<string> {
  const id = uid();
  addLocal('divine', { id, label: params.label, savedAt: Date.now() });

  const t = token();
  if (t) {
    try {
      await Taro.request({
        url: `${apiBase()}/api/user/divination`,
        method: 'POST',
        data: { ...params, result: params.result },
        header: headers({ 'Content-Type': 'application/json' }),
      });
    } catch {}
  }
  return id;
}

export async function updateDivinationAiText(id: string, aiText: string) {
  const t = token();
  if (!t) return;
  try {
    await Taro.request({
      url: `${apiBase()}/api/user/divination`,
      method: 'PUT',
      data: { id, aiText },
      header: headers({ 'Content-Type': 'application/json' }),
    });
  } catch {}
}

// ── Heming history ──

export async function saveHemingHistory(formA: any, formB: any): Promise<string> {
  const id = uid();
  const labelA = `${formA.year}年${formA.month}月`;
  const labelB = `${formB.year}年${formB.month}月`;
  const label = `合盘 · ${labelA} & ${labelB}`;
  addLocal('heming', { id, label, savedAt: Date.now() });

  const t = token();
  if (t) {
    try {
      await Taro.request({
        url: `${apiBase()}/api/user/form-history`,
        method: 'POST',
        data: { type: 'heming', label, formData: { formA, formB } },
        header: headers({ 'Content-Type': 'application/json' }),
      });
    } catch {}
  }
  return id;
}

// ── Delete ──

export async function deleteHistory(type: HistoryType, id: string) {
  removeLocal(type, id);
  const t = token();
  if (!t) return;

  const endpoints: Record<HistoryType, string> = {
    chart: '/api/user/history',
    divine: '/api/user/divination',
    heming: '/api/user/form-history',
  };

  try {
    await Taro.request({
      url: `${apiBase()}${endpoints[type]}`,
      method: 'DELETE',
      data: { id },
      header: headers({ 'Content-Type': 'application/json' }),
    });
  } catch {}
}

// ── Sync from server (call after login) ──

export async function syncFromServer(): Promise<void> {
  const t = token();
  if (!t) return;
  const base = apiBase();
  const h = headers();

  // Chart
  try {
    const res = await Taro.request({ url: `${base}/api/user/history`, header: h });
    if (res.statusCode === 200) {
      const items = (res.data as any[]) || [];
      const entries: HistoryEntry[] = items.map((c: any) => ({
        id: c.id,
        label: (() => {
          try {
            const bi = typeof c.birthInfo === 'string' ? JSON.parse(c.birthInfo) : c.birthInfo;
            return `${bi.year}年${bi.month}月${bi.day}日 ${bi.gender === 'male' ? '男' : '女'}`;
          } catch { return '排盘记录'; }
        })(),
        savedAt: new Date(c.createdAt).getTime(),
      }));
      mergeLocal('chart', entries);
    }
  } catch {}

  // Divination
  try {
    const res = await Taro.request({ url: `${base}/api/user/divination`, header: h });
    if (res.statusCode === 200) {
      const items = (res.data as any[]) || [];
      const entries: HistoryEntry[] = items.map((d: any) => ({
        id: d.id,
        label: d.label || `${d.method} · ${d.question || '占卜'}`,
        savedAt: new Date(d.savedAt).getTime(),
      }));
      mergeLocal('divine', entries);
    }
  } catch {}

  // Heming (form-history)
  try {
    const res = await Taro.request({ url: `${base}/api/user/form-history?type=heming`, header: h });
    if (res.statusCode === 200) {
      const items = (res.data as any[]) || [];
      const entries: HistoryEntry[] = items.map((f: any) => ({
        id: f.id,
        label: f.label || '合盘记录',
        savedAt: new Date(f.createdAt).getTime(),
      }));
      mergeLocal('heming', entries);
    }
  } catch {}
}

function mergeLocal(type: HistoryType, serverEntries: HistoryEntry[]) {
  const local = loadLocal(type);
  const map = new Map<string, HistoryEntry>();
  for (const e of local) map.set(e.id, e);
  for (const e of serverEntries) map.set(e.id, e);
  saveLocal(type, Array.from(map.values()).sort((a, b) => b.savedAt - a.savedAt));
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
