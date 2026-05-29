import { View, Text } from '@tarojs/components';
import './index.css';

interface AiContentProps {
  text: string;
  streaming?: boolean;
  sectionMatch?: 'bracket' | 'double-bracket';
}

export default function AiContent({ text, streaming, sectionMatch = 'double-bracket' }: AiContentProps) {
  if (!text) return null;
  const lines = text.split('\n');
  const sectionRegex = sectionMatch === 'double-bracket' ? /^\*\*【(.+?)】\*\*$/ : /【(.+?)】/;
  return (
    <View className="aict">
      {lines.map((line, i) => {
        const m = line.match(sectionRegex);
        if (m) {
          return (
            <View key={i} className="aict-section">
              <Text className="aict-section-title">【{m[1]}】</Text>
            </View>
          );
        }
        if (line.trim() === '') return <View key={i} className="aict-gap" />;
        const parts = line.split(/(\*\*.+?\*\*)/g);
        return (
          <View key={i} className="aict-line">
            {parts.map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <Text key={j} className="aict-bold">{part.slice(2, -2)}</Text>;
              }
              return <Text key={j}>{part}</Text>;
            })}
          </View>
        );
      })}
      {streaming && <Text className="aict-cursor" />}
    </View>
  );
}
