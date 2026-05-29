import Taro from '@tarojs/taro';
import { storageGet, storageSet } from './storage';
import { AD_UNITS, RULES } from '../config';

const INTERSTITIAL_LAST_KEY = 'ad_interstitial_last';
const INTERSTITIAL_DAILY_KEY = 'ad_interstitial_today';

function canShowInterstitial(): boolean {
  const last = parseInt(storageGet(INTERSTITIAL_LAST_KEY) || '0', 10);
  if (Date.now() - last < RULES.AD.INTERSTITIAL_INTERVAL_MS) return false;

  const today = storageGet(INTERSTITIAL_DAILY_KEY) || '0';
  const count = parseInt(today, 10);
  if (count >= RULES.AD.INTERSTITIAL_DAILY_MAX) return false;

  return true;
}

function recordInterstitial() {
  storageSet(INTERSTITIAL_LAST_KEY, String(Date.now()));
  const today = storageGet(INTERSTITIAL_DAILY_KEY) || '0';
  storageSet(INTERSTITIAL_DAILY_KEY, String(parseInt(today, 10) + 1));
}

function getTodayReset() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

const DAILY_INTERSTITIAL_RESET_KEY = 'ad_interstitial_date';

function checkDailyReset() {
  const saved = storageGet(DAILY_INTERSTITIAL_RESET_KEY);
  const today = getTodayReset();
  if (saved !== today) {
    storageSet(DAILY_INTERSTITIAL_RESET_KEY, today);
    storageSet(INTERSTITIAL_DAILY_KEY, '0');
  }
}

checkDailyReset();

export const AdService = {
  showInterstitial: async (): Promise<boolean> => {
    if (!canShowInterstitial()) return false;
    if (!AD_UNITS.interstitial) return false;

    try {
      const ad = Taro.createInterstitialAd({ adUnitId: AD_UNITS.interstitial });
      await ad.show();
      recordInterstitial();
      return true;
    } catch {
      return false;
    }
  },

  showRewardedVideo: async (): Promise<boolean> => {
    if (!AD_UNITS.rewardedVideo) return false;

    return new Promise((resolve) => {
      const ad = Taro.createRewardedVideoAd({ adUnitId: AD_UNITS.rewardedVideo! });
      ad.onClose((res) => {
        resolve(res && res.isEnded);
      });
      ad.show().catch(() => resolve(false));
    });
  },
};
