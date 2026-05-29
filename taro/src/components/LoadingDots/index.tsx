import { View, Text } from '@tarojs/components';
import './index.css';

interface LoadingDotsProps {
  text?: string;
}

export default function LoadingDots({ text = 'AI 正在思考...' }: LoadingDotsProps) {
  return (
    <View className="ldots">
      <View className="ldots-anim">
        <View className="ldots-dot" />
        <View className="ldots-dot ldots-dot2" />
        <View className="ldots-dot ldots-dot3" />
      </View>
      <Text className="ldots-text">{text}</Text>
    </View>
  );
}
