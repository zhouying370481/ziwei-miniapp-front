import { useState, useEffect } from 'react';
import { View, Text, Button, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import BannerAd from '../../components/BannerAd/index';
import { APP_CONFIG } from '../../config';
import './index.css';

const apiBase = (Taro.getCurrentInstance()?.router?.params as any)?.apiBase || APP_CONFIG.API_BASE;

const TIERS = [
  {
    id: 'pro',
    label: 'Pro 会员',
    price: '29.9',
    unit: '/月',
    desc: '无限排盘 + 无限 AI 解盘 + 合盘 + 云历史',
    features: [
      '排盘 · 不限次数',
      'AI 解读 · 不限次数',
      '双人合盘 · 全量使用',
      '云端历史 · 多端同步',
    ],
    popular: true,
  },
  {
    id: 'unlimited',
    label: '终身会员',
    price: '99.9',
    unit: '一次付费',
    desc: '永久使用全部功能，无需续费',
    features: [
      '包含 Pro 全部权益',
      '永久有效 · 无需续费',
      '终身免费更新',
      '优先体验新功能',
    ],
    popular: false,
  },
];

export default function MemberPage() {
  const [loading, setLoading] = useState('');
  const [membership, setMembership] = useState<{ tier: string; expiresAt?: string } | null>(null);

  useEffect(() => {
    const token = Taro.getStorageSync('token');
    if (!token) return;
    Taro.request({
      url: `${apiBase}/api/payment`,
      header: { Authorization: `Bearer ${token}` },
    }).then(res => {
      if (res.statusCode === 200) setMembership(res.data as any);
    }).catch(() => {});
  }, []);

  const handlePurchase = async (tierId: string) => {
    const token = Taro.getStorageSync('token');
    if (!token) {
      Taro.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    setLoading(tierId);
    try {
      const res = await Taro.request({
        url: `${apiBase}/api/payment`,
        method: 'POST',
        data: { tier: tierId },
        header: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      });
      if (res.statusCode === 200) {
        Taro.showToast({ title: '开通成功！', icon: 'success' });
        setMembership({ tier: tierId, expiresAt: (res.data as any)?.expiresAt });
      } else {
        Taro.showToast({ title: (res.data as any)?.error || '开通失败', icon: 'none' });
      }
    } catch {
      Taro.showToast({ title: '网络错误', icon: 'none' });
    }
    setLoading('');
  };

  const isPro = membership?.tier === 'pro';
  const isUnlimited = membership?.tier === 'unlimited';

  return (
    <ScrollView className="page member-page" scrollY>
      <View className="member-hero">
        <Text className="member-hero-icon">👑</Text>
        <Text className="member-hero-title">会员中心</Text>
        <Text className="member-hero-sub">
          {isUnlimited ? '已开通终身会员' : isPro ? 'Pro 会员有效中' : '解锁全部功能'}
        </Text>
      </View>

      <View className="member-tiers">
        {TIERS.map(t => {
          const isCurrent = t.id === membership?.tier;
          return (
            <View
              key={t.id}
              className={`member-card ${t.popular ? 'popular' : ''} ${isCurrent ? 'owned' : ''}`}
            >
              {t.popular && <View className="member-badge"><Text>推荐</Text></View>}
              <Text className="member-card-title">{t.label}</Text>
              <View className="member-price-row">
                <Text className="member-price">¥{t.price}</Text>
                <Text className="member-price-unit">{t.unit}</Text>
              </View>
              <Text className="member-card-desc">{t.desc}</Text>
              <View className="member-features">
                {t.features.map((f, i) => (
                  <Text key={i} className="member-feature">✓ {f}</Text>
                ))}
              </View>
              {isCurrent ? (
                <View className="member-owned-btn"><Text>已拥有</Text></View>
              ) : (
                <Button
                  className="member-buy-btn"
                  loading={loading === t.id}
                  disabled={loading !== ''}
                  onClick={() => handlePurchase(t.id)}
                >
                  {loading === t.id ? '处理中…' : '立即开通'}
                </Button>
              )}
            </View>
          );
        })}
      </View>

      {membership?.expiresAt && (
        <Text className="member-expires">有效期至：{new Date(membership.expiresAt).toLocaleDateString('zh-CN')}</Text>
      )}

      <BannerAd />
    </ScrollView>
  );
}
