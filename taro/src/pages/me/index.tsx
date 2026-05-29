import { Button, Input, ScrollView, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useState } from 'react';
import BannerAd from '../../components/BannerAd/index';
import { APP_CONFIG } from '../../config';
import { AdService } from '../../lib/ad';
import * as checkin from '../../lib/checkin';
import { CONFIG } from '../../lib/config';
import { getDailyUsage } from '../../lib/counter';
import type { HistoryEntry } from '../../lib/history';
import { deleteHistory, loadLocal, syncFromServer } from '../../lib/history';
import './index.css';

const apiBase = (Taro.getCurrentInstance()?.router?.params as any)?.apiBase || APP_CONFIG.API_BASE;

export default function MePage() {
  const [token, setToken] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [logging, setLogging] = useState(false);
  const [wechatLogging, setWechatLogging] = useState(false);
  const [error, setError] = useState('');

  const [checkinData, setCheckinData] = useState<checkin.CheckinData>({ lastDate: '', consecutive: 0, total: 0 });
  const [milestoneModal, setMilestoneModal] = useState<{ label: string; reward: string } | null>(null);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const t = Taro.getStorageSync('token');
    const savedName = Taro.getStorageSync('user_name');
    const savedPhone = Taro.getStorageSync('user_phone');
    setToken(t || null);
    if (savedName) setUserName(savedName);
    if (savedPhone) setUserPhone(savedPhone);
    setCheckinData(checkin.getCheckinData());
    if (t) syncFromServer();
  }, []);

  // ── 手机号登录 ──
  const handleLogin = async () => {
    if (!phone) return;
    setLogging(true);
    setError('');
    try {
      const res = await Taro.request({
        url: `${CONFIG.API_BASE}/api/auth/login`,
        method: 'POST',
        data: { phone, name: name || undefined },
        header: { 'Content-Type': 'application/json' },
      });
      if (res.statusCode === 200) {
        const data = res.data as any;
        if (data?.token) {
          Taro.setStorageSync('token', data.token);
          Taro.setStorageSync('user_name', data.user?.name || name || phone);
          Taro.setStorageSync('user_phone', phone);
          setToken(data.token);
          setUserName(data.user?.name || name || phone);
          setUserPhone(phone);
          syncFromServer();
        }
      } else {
        setError((res.data as any)?.error || '登录失败');
      }
    } catch (e: any) {
      setError(e.message || e.errMsg || '网络错误');
    }
    setLogging(false);
  };

  // ── 微信一键登录 ──
  const handleWechatLogin = async () => {
    setWechatLogging(true);
    setError('');
    try {
      const loginRes = await Taro.login();
      if (!loginRes.code) {
        setError('微信登录失败');
        setWechatLogging(false);
        return;
      }

      let userInfo: any = {};
      try {
        const profile = await Taro.getUserProfile({ desc: '用于显示用户信息' });
        userInfo = profile.userInfo || {};
      } catch {
        // 用户拒绝授权，只使用 code 登录
      }

      const res = await Taro.request({
        url: `${apiBase}/api/auth/wechat-login`,
        method: 'POST',
        data: { code: loginRes.code, userInfo },
        header: { 'Content-Type': 'application/json' },
      });

      if (res.statusCode === 200) {
        const data = res.data as any;
        if (data?.token) {
          const displayName = userInfo?.nickName || data.user?.name || '微信用户';
          const displayPhone = userInfo?.nickName || '微信用户';
          Taro.setStorageSync('token', data.token);
          Taro.setStorageSync('user_name', displayName);
          Taro.setStorageSync('user_phone', displayPhone);
          setToken(data.token);
          setUserName(displayName);
          setUserPhone(displayPhone);
          syncFromServer();
        }
      } else {
        setError((res.data as any)?.error || '微信登录失败');
      }
    } catch (e: any) {
      setError(e.message || e.errMsg || '网络错误');
    }
    setWechatLogging(false);
  };

  // ── 登出 ──
  const handleLogout = () => {
    Taro.removeStorageSync('token');
    Taro.removeStorageSync('user_name');
    Taro.removeStorageSync('user_phone');
    setToken(null);
    setUserName('');
    setUserPhone('');
  };

  // ── 签到 ──
  const handleCheckin = async () => {
    if (checkinLoading || !checkin.canCheckinToday()) return;
    setCheckinLoading(true);
    try {
      const { data, milestone } = checkin.doCheckin();
      setCheckinData(data);
      if (milestone) setMilestoneModal(milestone);
    } finally {
      setCheckinLoading(false);
    }
  };

  const handleCheckinWithVideo = async () => {
    if (checkinLoading) return;
    setCheckinLoading(true);
    try {
      const watched = await AdService.showRewardedVideo();
      if (watched) {
        const { data, milestone } = checkin.doCheckin();
        setCheckinData(data);
        if (milestone) setMilestoneModal(milestone);
      }
    } finally {
      setCheckinLoading(false);
    }
  };

  // ── 未登录视图 ──
  if (!token) {
    return (
      <ScrollView className="page me-page" scrollY>
        <View className="me-hero">
          <View className="me-icon-circle">
            <Text className="me-icon-large">☯</Text>
          </View>
          <Text className="me-title">个人中心</Text>
          <Text className="me-subtitle">登录后可同步历史记录到云端</Text>
        </View>

        {/* 微信一键登录 */}
        <View className="me-login-card">
          <Button
            className="me-wechat-btn"
            loading={wechatLogging}
            disabled={wechatLogging}
            onClick={handleWechatLogin}
          >
            {wechatLogging ? '登录中…' : '微信一键登录'}
          </Button>

          <View className="me-divider">
            <Text className="me-divider-text">或使用手机号</Text>
          </View>

          <View className="me-input-group">
            <Text className="me-input-label">手机号</Text>
            <Input
              className="me-input"
              type="text"
              value={phone}
              onInput={e => setPhone(e.detail.value)}
              placeholder="请输入手机号"
              confirmType="done"
              onConfirm={handleLogin}
            />
          </View>

          <View className="me-input-group">
            <Text className="me-input-label">昵称（可选）</Text>
            <Input
              className="me-input"
              type="text"
              value={name}
              onInput={e => setName(e.detail.value)}
              placeholder="输入昵称"
              confirmType="done"
              onConfirm={handleLogin}
            />
          </View>

          {error && <Text className="me-error">{error}</Text>}

          <Button
            className="me-login-btn"
            disabled={logging || !phone}
            loading={logging}
            onClick={handleLogin}
          >
            {logging ? '登录中…' : '登录 / 注册'}
          </Button>

          <Text className="me-hint">新用户输入手机号将自动注册</Text>
        </View>

        <BannerAd />
      </ScrollView>
    );
  }

  // ── 已登录视图 ──
  const chartHistory = loadLocal('chart');
  const divHistory = loadLocal('divine');
  const hemingHistory = loadLocal('heming');

  const HistorySection = ({ title, list, onRemove, empty }: {
    title: string;
    list: HistoryEntry[];
    onRemove: (id: string) => void;
    empty: string;
  }) => (
    <View className="me-section">
      <View className="me-section-header">
        <Text className="me-section-title">{title}</Text>
        <View className="me-section-line" />
      </View>
      {list.length === 0 ? (
        <Text className="me-empty">{empty}</Text>
      ) : (
        <View className="me-history-list">
          {list.map(entry => (
            <View key={entry.id} className="me-history-item">
              <Text className="me-history-label">{entry.label}</Text>
              <Text className="me-history-date">{new Date(entry.savedAt).toLocaleDateString('zh-CN')}</Text>
              <Text className="me-history-del" onClick={() => { onRemove(entry.id); setRefreshKey(k => k + 1); }}>×</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <ScrollView className="page me-page" scrollY>
      {/* 用户信息 */}
      <View className="me-user-card">
        <View className="me-avatar-circle">
          <Text className="me-avatar-icon">☯</Text>
        </View>
        <View className="me-user-info">
          <Text className="me-user-name">{userName || userPhone}</Text>
          <Text className="me-user-detail">{userPhone}</Text>
        </View>
        <Button className="me-logout-btn" onClick={handleLogout}>退出</Button>
      </View>

      {/* 会员卡 */}
      <View className="me-vip-card" onClick={() => Taro.navigateTo({ url: '/pages/member/index' })}>
        <View className="me-vip-left">
          <Text className="me-vip-icon">👑</Text>
          <Text className="me-vip-label">会员中心</Text>
        </View>
        <View className="me-vip-right">
          <Text className="me-vip-status">免费用户</Text>
          <Text className="me-vip-arrow">›</Text>
        </View>
      </View>

      {/* 签到卡 */}
      <View className="me-checkin-card">
        <View className="me-checkin-top">
          <View className="me-checkin-left">
            <Text className="me-checkin-label">连续签到</Text>
            <Text className="me-checkin-count">
              <Text className="me-checkin-num">{checkinData.consecutive}</Text>
              <Text className="me-checkin-unit"> 天</Text>
            </Text>
            <View className="me-checkin-week">
              {checkin.getConsecutiveDays(checkinData.consecutive).map((d, i) => (
                <Text key={i} className={`me-checkin-dot ${d.active ? 'active' : ''}`}>
                  <Text className="me-checkin-dot-label">{d.dateStr}</Text>
                </Text>
              ))}
            </View>
          </View>
          <View className="me-checkin-right">
            {checkin.canCheckinToday() ? (
              <View>
                <View className="me-checkin-btn" onClick={handleCheckin}>
                  <Text className="me-checkin-btn-text">签到</Text>
                </View>
                <View className="me-checkin-video-btn" onClick={handleCheckinWithVideo}>
                  <Text className="me-checkin-video-text">看视频翻倍</Text>
                </View>
              </View>
            ) : (
              <Text className="me-checkin-done">今日已签</Text>
            )}
            <Text className="me-checkin-total">累计 {checkinData.total} 天</Text>
          </View>
        </View>
        {/* 剩余次数统计 */}
        <View className="me-checkin-stats">
          <View className="me-checkin-stat">
            <Text className="me-checkin-stat-val">{getDailyUsage('chart').remaining === 999999 ? '∞' : getDailyUsage('chart').remaining}</Text>
            <Text className="me-checkin-stat-lbl">排盘</Text>
          </View>
          <View className="me-checkin-stat">
            <Text className="me-checkin-stat-val">{getDailyUsage('interpret').remaining === 999999 ? '∞' : getDailyUsage('interpret').remaining}</Text>
            <Text className="me-checkin-stat-lbl">解读</Text>
          </View>
          <View className="me-checkin-stat">
            <Text className="me-checkin-stat-val">{getDailyUsage('heming').remaining === 999999 ? '∞' : getDailyUsage('heming').remaining}</Text>
            <Text className="me-checkin-stat-lbl">合盘</Text>
          </View>
          <View className="me-checkin-stat">
            <Text className="me-checkin-stat-val">{getDailyUsage('divine').remaining === 999999 ? '∞' : getDailyUsage('divine').remaining}</Text>
            <Text className="me-checkin-stat-lbl">易学推演</Text>
          </View>
        </View>
      </View>

      {/* 里程碑弹窗 */}
      {milestoneModal && (
        <View className="me-overlay" onClick={() => setMilestoneModal(null)}>
          <View className="me-overlay-card" onClick={e => e.stopPropagation()}>
            <Text className="me-milestone-icon">🎉</Text>
            <Text className="me-milestone-title">{milestoneModal.label}</Text>
            <Text className="me-milestone-reward">奖励：{milestoneModal.reward}</Text>
            <View className="me-milestone-btn" onClick={() => setMilestoneModal(null)}>
              <Text>太好了</Text>
            </View>
          </View>
        </View>
      )}

      {/* 历史记录 */}
      <HistorySection title="排盘历史" list={chartHistory} onRemove={(id) => deleteHistory('chart', id)} empty="暂无排盘记录" />
      <HistorySection title="卦象历史" list={divHistory} onRemove={(id) => deleteHistory('divine', id)} empty="暂无卦象记录" />
      <HistorySection title="合盘历史" list={hemingHistory} onRemove={(id) => deleteHistory('heming', id)} empty="暂无合盘记录" />

      {/* 快捷导航 */}
      <View className="me-nav">
        <View className="me-nav-btn primary" onClick={() => Taro.switchTab({ url: '/pages/chart/index' })}>
          <Text>去排盘</Text>
        </View>
        <View className="me-nav-btn secondary" onClick={() => Taro.navigateTo({ url: '/pages/divine/index' })}>
          <Text>去易学推演</Text>
        </View>
        <View className="me-nav-btn outline" onClick={() => Taro.navigateTo({ url: '/pages/heming/index' })}>
          <Text>去合盘</Text>
        </View>
      </View>

      <BannerAd />
    </ScrollView>
  );
}
