'use client';
import { useEffect, useState, useCallback } from 'react';
import type { BirthFormState } from '@/components/BirthForm';

const STORAGE_KEY = 'ziwei_history';
const MAX_ENTRIES = 10;

export interface HistoryEntry {
  id: string;
  label: string;
  form: BirthFormState;
  savedAt: number;
}

function getToken(): string | null {
  try { return localStorage.getItem('token'); } catch { return null; }
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    const t = getToken();
    if (t) {
      fetch('/api/user/form-history?type=chart', {
        headers: { Authorization: `Bearer ${t}` },
      }).then(r => r.ok ? r.json() : []).then(data => {
        if (data.length > 0) {
          setHistory(data.map((d: any) => ({
            id: d.id,
            label: d.label,
            form: d.formData.form,
            savedAt: new Date(d.createdAt).getTime(),
          })));
        } else {
          loadLocal();
        }
      }).catch(() => loadLocal());
    } else {
      loadLocal();
    }
  }, []);

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }

  const save = useCallback((form: BirthFormState) => {
    const label = [
      form.name,
      `${form.year}年${form.month}月${form.day}日`,
      form.city || form.province || '',
      form.gender === 'male' ? '男' : '女',
    ].filter(Boolean).join(' · ');

    const t = getToken();
    if (t) {
      fetch('/api/user/form-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ type: 'chart', label, formData: { form } }),
      }).then(r => {
        if (r.ok) r.json().then(({ id, createdAt }) => {
          setHistory(prev => {
            const deduped = prev.filter(e =>
              !(e.form.year === form.year && e.form.month === form.month && e.form.day === form.day && e.form.gender === form.gender && e.form.clockHour === form.clockHour && e.form.clockMinute === form.clockMinute)
            );
            return [{ id, label, form, savedAt: new Date(createdAt).getTime() }, ...deduped].slice(0, MAX_ENTRIES);
          });
        });
      });
      return;
    }

    const id = Date.now().toString();
    const entry: HistoryEntry = { id, label, form, savedAt: Date.now() };
    setHistory(prev => {
      const deduped = prev.filter(e =>
        !(e.form.year === form.year && e.form.month === form.month && e.form.day === form.day && e.form.gender === form.gender && e.form.clockHour === form.clockHour && e.form.clockMinute === form.clockMinute)
      );
      const updated = [entry, ...deduped].slice(0, MAX_ENTRIES);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  }, []);

  const remove = useCallback((id: string) => {
    const t = getToken();
    if (t) {
      fetch('/api/user/form-history', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ id }),
      });
    }
    setHistory(prev => {
      const updated = prev.filter(e => e.id !== id);
      if (!t) try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  }, []);

  return { history, save, remove };
}
