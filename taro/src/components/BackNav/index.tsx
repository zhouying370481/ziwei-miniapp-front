import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import './index.css';

interface BackNavProps {
  title: string;
  onBack?: () => void;
}

export default function BackNav({ title, onBack }: BackNavProps) {
  const handleBack = onBack || (() => Taro.navigateBack());
  return (
    <View className="bnav">
      <Text className="bnav-back" onClick={handleBack}>‹ 返回</Text>
      <View className="bnav-divider" />
      <Text className="bnav-title">{title}</Text>
    </View>
  );
}
