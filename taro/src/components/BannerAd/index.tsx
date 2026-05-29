import { View } from '@tarojs/components';
import { RULES } from '../../config';
import './index.css';

export default function BannerAd() {
  if (!RULES.AD.BANNER_ENABLED) return null;

  return (
    <View className="banner-ad">
      <View className="banner-ad-placeholder">
        <View className="banner-ad-dot" />
        <View className="banner-ad-text">广告位</View>
        <View className="banner-ad-dot" />
      </View>
    </View>
  );
}
