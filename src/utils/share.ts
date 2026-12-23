import type { ShareCardData } from '../types';
import { learningDay } from './progress';

export function shareQuote(langName: string): string {
  const quotes: Record<string, string> = {
    日语: '不是背单词，是体验世界',
    韩语: '从便利店到炸鸡店，用韩语遇见首尔',
    英语: '第一句英语，从机场开始',
  };
  return quotes[langName] || '不是背单词，是体验世界';
}

export function buildShareData(p: {
  langName: string;
  sceneTitle: string;
  sceneEmoji: string;
  practiceCount: number;
  day: number;
  wordsCount: number;
  spiritsCount: number;
}): ShareCardData {
  return {
    ...p,
    quote: shareQuote(p.langName),
    time: new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' }),
  };
}

export function daySince(firstDate: string): number {
  return learningDay(firstDate);
}
