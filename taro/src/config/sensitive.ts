export const SENSITIVE_MAP: [RegExp | string, string][] = [
  [/占卜/g, '易学推演'],
  [/算命/g, '命理研习'],
  [/算卦/g, '起卦推演'],
  [/测测你的/g, '了解你的'],
  [/命运/g, '先天特质'],
  [/运势/g, '时局参考'],
  [/吉凶/g, '变化趋势'],
  [/大吉/g, '上佳'],
  [/末吉/g, '待定'],
  [/化解/g, '调适'],
  [/转运/g, '顺势'],
  [/改运/g, '调频'],
  [/财运/g, '财帛趋势'],
  [/事业运/g, '事业走向'],
  [/感情运/g, '情感走向'],
  [/健康运/g, '健康参考'],
  [/大限/g, '十年运程'],
  [/流年/g, '当年趋势'],
  [/命宫/g, '本命宫位'],
  [/命格/g, '先天格局'],
  [/命盘/g, '本命盘'],
  ['紫微命盘', '紫微排盘'],
  ['免费解读', 'AI 分析'],
  ['AI 解读', 'AI 分析'],
  ['命理', '传统文化'],
  ['预测', '推演参考'],
];

export function replaceSensitive(text: string): string {
  let result = text;
  for (const [pattern, replacement] of SENSITIVE_MAP) {
    if (typeof pattern === 'string') {
      result = result.split(pattern).join(replacement);
    } else {
      result = result.replace(pattern, replacement);
    }
  }
  return result;
}
