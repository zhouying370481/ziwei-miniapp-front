import { useState, useMemo, useEffect } from 'react';
import { View, Text, Picker, Input, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import type { BirthInfo } from '../../../../lib/ziwei/types';
import { SHICHEN } from '../../../../lib/ziwei/constants';
import { PROVINCES } from '../../../../lib/ziwei/cities';
import type { CityInfo, ProvinceInfo } from '../../../../lib/ziwei/cities';
import './index.css';

const SHICHEN_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

function calcTrueSolarBranch(clockHour: number, clockMinute: number, longitude: number): number {
  const clockMins = clockHour * 60 + clockMinute;
  const offset = (longitude - 120) * 4;
  const solar = ((clockMins + offset) % 1440 + 1440) % 1440;
  if (solar >= 1380 || solar < 60) return 0;
  return Math.floor((solar - 60) / 120) + 1;
}

export interface BirthFormState {
  calendar: 'solar' | 'lunar';
  year: string;
  month: string;
  day: string;
  province: string;
  city: string;
  clockHour: string;
  clockMinute: string;
  unknownTime: boolean;
  gender: 'male' | 'female';
}

export default function BirthForm({
  onSubmit,
  loading,
  hideSubmit,
  onFormSave,
  initialData,
  label,
}: {
  onSubmit: (info: BirthInfo) => void;
  loading?: boolean;
  hideSubmit?: boolean;
  onFormSave?: (state: BirthFormState) => void;
  initialData?: Partial<BirthFormState>;
  label?: string;
}) {
  const [calendar, setCalendar] = useState<'solar' | 'lunar'>(initialData?.calendar || 'solar');
  const [year, setYear] = useState(initialData?.year || '');
  const [month, setMonth] = useState(initialData?.month || '');
  const [day, setDay] = useState(initialData?.day || '');
  const [province, setProvince] = useState(initialData?.province || '');
  const [city, setCity] = useState(initialData?.city || '');
  const [clockHour, setClockHour] = useState(initialData?.clockHour || '8');
  const [clockMinute, setClockMinute] = useState(initialData?.clockMinute || '0');
  const [unknownTime, setUnknownTime] = useState(initialData?.unknownTime || false);
  const [gender, setGender] = useState<'male' | 'female'>(initialData?.gender || 'male');

  const formState: BirthFormState = { calendar, year, month, day, province, city, clockHour, clockMinute, unknownTime, gender };
  useEffect(() => {
    onFormSave?.(formState);
  }, [calendar, year, month, day, province, city, clockHour, clockMinute, unknownTime, gender]);

  const cityList = useMemo(() => {
    const p = PROVINCES.find(x => x.name === province);
    return p ? p.cities : [];
  }, [province]);

  const longitude = useMemo(() => {
    if (!province) return 120;
    const p = PROVINCES.find(x => x.name === province);
    if (!p) return 120;
    const c = p.cities.find(x => x.name === city);
    return c ? c.longitude : p.cities[0]?.longitude ?? 120;
  }, [province, city]);

  const branch = useMemo(() => {
    if (unknownTime) return 0;
    return calcTrueSolarBranch(parseInt(clockHour) || 0, parseInt(clockMinute) || 0, longitude);
  }, [clockHour, clockMinute, longitude, unknownTime]);

  const years = Array.from({ length: 127 }, (_, i) => String(2026 - i));
  const months12 = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);
  const days31 = Array.from({ length: 31 }, (_, i) => `${i + 1}日`);
  const hours24 = Array.from({ length: 24 }, (_, i) => `${i}时`);
  const mins60 = Array.from({ length: 60 }, (_, i) => `${i}分`);

  const handleSubmit = () => {
    if (!year || !month || !day) {
      Taro.showToast({ title: '请选择完整的出生日期', icon: 'none' });
      return;
    }
    const y = parseInt(year);
    const m = parseInt(month);
    const d = parseInt(day);
    if (!y || !m || !d) return;

    const hour = unknownTime ? 0 : branch;
    onSubmit({
      year: y, month: m, day: d, hour,
      gender,
      province: province || undefined,
      city: city || undefined,
      longitude: province ? longitude : undefined,
    });
  };

  return (
    <View className="bf-container">
      <View className="bf-title">{label || '输入生辰八字'}</View>

      {/* 日历类型 */}
      <View className="bf-section">
        <Text className="bf-label">历法选择</Text>
        <View className="bf-row bf-toggle">
          <View
            className={`bf-toggle-btn ${calendar === 'solar' ? 'active' : ''}`}
            onClick={() => { setCalendar('solar'); setMonth(''); setDay(''); }}
          >
            <Text>公历</Text>
          </View>
          <View
            className={`bf-toggle-btn ${calendar === 'lunar' ? 'active' : ''}`}
            onClick={() => { setCalendar('lunar'); setMonth(''); setDay(''); }}
          >
            <Text>农历</Text>
          </View>
        </View>
      </View>

      {/* 出生日期 */}
      <View className="bf-section">
        <Text className="bf-label">出生日期（{calendar === 'lunar' ? '农历' : '公历'}）</Text>
        <View className="bf-row bf-three-col">
          <Picker mode="selector" range={years} value={year ? years.indexOf(year) : -1} onChange={e => setYear(years[e.detail.value as number])}>
            <View className={`bf-picker ${!year ? 'placeholder' : ''}`}>{year || '年份'}</View>
          </Picker>
          <Picker mode="selector" range={months12} value={month ? months12.indexOf(`${month}月`) : -1} onChange={e => setMonth(String((e.detail.value as number) + 1))}>
            <View className={`bf-picker ${!month ? 'placeholder' : ''}`}>{month ? `${month}月` : '月份'}</View>
          </Picker>
          <Picker mode="selector" range={days31} value={day ? days31.indexOf(`${day}日`) : -1} onChange={e => setDay(String((e.detail.value as number) + 1))}>
            <View className={`bf-picker ${!day ? 'placeholder' : ''}`}>{day ? `${day}日` : '日期'}</View>
          </Picker>
        </View>
      </View>

      {/* 出生地点 */}
      <View className="bf-section">
        <Text className="bf-label">出生地点（用于真太阳时校正）</Text>
        <View className="bf-row bf-two-col">
          <Picker mode="selector" range={PROVINCES.map(p => p.name)} onChange={e => { setProvince(PROVINCES[e.detail.value as number].name); setCity(''); }}>
            <View className={`bf-picker ${!province ? 'placeholder' : ''}`}>{province || '省份'}</View>
          </Picker>
          <Picker mode="selector" range={cityList.map(c => c.name)} onChange={e => setCity(cityList[e.detail.value as number]?.name || '')}>
            <View className={`bf-picker ${!city ? 'placeholder' : ''}`}>{city || '城市'}</View>
          </Picker>
        </View>
        {province && (
          <Text className="bf-hint">{city || '请选择城市'} · 经度 {longitude.toFixed(1)}°E</Text>
        )}
      </View>

      {/* 出生时间 */}
      <View className="bf-section">
        <Text className="bf-label">出生时间（北京时间）</Text>
        <View className={`bf-time-panel ${unknownTime ? 'dimmed' : ''}`}>
          <View className="bf-row bf-two-col">
            <Picker mode="selector" range={hours24} value={parseInt(clockHour)} onChange={e => setClockHour(String(e.detail.value as number))}>
              <View className="bf-picker">{hours24[parseInt(clockHour)]}</View>
            </Picker>
            <Picker mode="selector" range={mins60} value={parseInt(clockMinute)} onChange={e => setClockMinute(String(e.detail.value as number))}>
              <View className="bf-picker">{mins60[parseInt(clockMinute)]}</View>
            </Picker>
          </View>
          <View className="bf-solar-result">
            <Text className="bf-solar-label">真太阳时 → </Text>
            <Text className="bf-solar-value">{SHICHEN_NAMES[branch]}时</Text>
            {SHICHEN[branch] && (
              <Text className="bf-solar-range">（{SHICHEN[branch].range}）</Text>
            )}
          </View>
        </View>
        <View className="bf-checkrow" onClick={() => setUnknownTime(!unknownTime)}>
          <View className={`bf-checkbox ${unknownTime ? 'checked' : ''}`}>
            {unknownTime && <Text className="bf-checkmark">✓</Text>}
          </View>
          <Text className="bf-checklabel">不知道出生时间，以子时（23:00–01:00）起盘</Text>
        </View>
      </View>

      {/* 性别 */}
      <View className="bf-section">
        <Text className="bf-label">性别</Text>
        <View className="bf-row bf-toggle">
          <View
            className={`bf-toggle-btn ${gender === 'male' ? 'active-male' : ''}`}
            onClick={() => setGender('male')}
          >
            <Text>♂ 男</Text>
          </View>
          <View
            className={`bf-toggle-btn ${gender === 'female' ? 'active-female' : ''}`}
            onClick={() => setGender('female')}
          >
            <Text>♀ 女</Text>
          </View>
        </View>
      </View>

      {/* 提交按钮 */}
      {!hideSubmit && (
        <Button
          className="bf-submit"
          loading={loading}
          disabled={loading}
          onClick={handleSubmit}
        >
          {loading ? '紫微起盘中…' : '立即起盘 · 解先天特质密码'}
        </Button>
      )}
    </View>
  );
}
