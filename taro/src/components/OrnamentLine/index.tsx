import { View, Text } from '@tarojs/components';
import './index.css';

interface OrnamentLineProps {
  label: string;
}

export default function OrnamentLine({ label }: OrnamentLineProps) {
  return (
    <View className="orn">
      <View className="orn-line" />
      <Text className="orn-label">{label}</Text>
      <View className="orn-line" />
    </View>
  );
}
