import Taro from '@tarojs/taro';

export function storageGet(key: string): string | null {
  try {
    return Taro.getStorageSync(key) || null;
  } catch {
    return null;
  }
}

export function storageSet(key: string, value: string): void {
  try {
    Taro.setStorageSync(key, value);
  } catch {}
}

export function storageRemove(key: string): void {
  try {
    Taro.removeStorageSync(key);
  } catch {}
}
