import { HEXAGRAMS } from './tianji';
import type { Hexagram } from './types';

export interface DailyFortune {
  date: string;
  hexagram: Hexagram;
  score: '大吉' | '吉' | '中吉' | '小吉' | '平' | '末吉';
  luckyDirection: string;
  luckyColor: string;
  luckyNumber: number;
  advice: string;
  career: string;
  love: string;
  health: string;
}

function dateHash(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = ((hash << 5) - hash) + dateStr.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}

const SCORES: DailyFortune['score'][] = ['大吉', '吉', '中吉', '小吉', '平', '末吉'];

const DIRECTIONS = ['东', '南', '西', '北', '东北', '东南', '西南', '西北'];
const COLORS = ['赤', '橙', '黄', '绿', '青', '蓝', '紫', '白'];

const ADVICE_POOL = [
  '今日宜大胆行动，抓住机遇。',
  '稳扎稳打，不宜冒进。',
  '宜静观其变，等待时机。',
  '注意人际沟通，和气生财。',
  '宜学习进修，充实自己。',
  '宜放松身心，顺其自然。',
  '注意细节，防微杜渐。',
  '宜主动出击，拓展人脉。',
  '宜节俭持家，量入为出。',
  '宜灵活应变，顺势而为。',
  '宜坚持己见，不忘初心。',
  '宜包容宽厚，以和为贵。',
  '宜创新突破，打破常规。',
  '宜回归本心，修身养性。',
  '宜合作共赢，借力而行。',
  '宜果断决策，不拖泥带水。',
];

const CAREER_POOL = [
  '事业运势平稳，按计划推进即可。',
  '工作中有新的机会出现，值得把握。',
  '职场人际关系和谐，利于团队协作。',
  '有贵人相助，事业可望突破。',
  '注意工作中的细节，避免小失误。',
  '适合提出新方案或创意。',
  '工作量可能增加，需要合理安排时间。',
  '与上级沟通顺畅，易获得认可。',
];

const LOVE_POOL = [
  '感情运势良好，适合表达心意。',
  '与伴侣关系融洽，宜共度美好时光。',
  '单身者有机会遇到心仪对象。',
  '感情中需要注意沟通方式。',
  '宜多关心对方，增进感情。',
  '适合与伴侣共同规划未来。',
  '桃花运旺盛，但需理性对待。',
  '感情稳定，平淡中见真情。',
];

const HEALTH_POOL = [
  '身体状况良好，注意劳逸结合。',
  '适合运动锻炼，增强体质。',
  '注意饮食规律，避免暴饮暴食。',
  '精神饱满，状态不错。',
  '需注意休息，避免过度劳累。',
  '适合养生调理，关注身心健康。',
];

export function getDailyFortune(date?: Date): DailyFortune {
  const now = date || new Date();
  const dateStr = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const hash = dateHash(dateStr);

  const hexagramIndex = hash % 64;
  const hexagram = HEXAGRAMS[hexagramIndex];

  const scoreIndex = Math.floor(hash / 64) % SCORES.length;
  const dirIndex = Math.floor(hash / 128) % DIRECTIONS.length;
  const colorIndex = Math.floor(hash / 256) % COLORS.length;
  const adviceIndex = Math.floor(hash / 512) % ADVICE_POOL.length;
  const careerIndex = Math.floor(hash / 1024) % CAREER_POOL.length;
  const loveIndex = Math.floor(hash / 2048) % LOVE_POOL.length;
  const healthIndex = Math.floor(hash / 4096) % HEALTH_POOL.length;

  return {
    date: dateStr,
    hexagram,
    score: SCORES[scoreIndex],
    luckyDirection: DIRECTIONS[dirIndex],
    luckyColor: COLORS[colorIndex],
    luckyNumber: (hash % 9) + 1,
    advice: ADVICE_POOL[adviceIndex],
    career: CAREER_POOL[careerIndex],
    love: LOVE_POOL[loveIndex],
    health: HEALTH_POOL[healthIndex],
  };
}

export function getDailyFortuneByDate(year: number, month: number, day: number): DailyFortune {
  return getDailyFortune(new Date(year, month - 1, day));
}
