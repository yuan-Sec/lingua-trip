// ===== 全局类型定义 =====

export type LangId = 'ja' | 'ko' | 'en';

export interface Language {
  id: LangId;
  name: string;
  enName: string;
  flag: string;
  color: string;
  sceneTotal: number;
  spiritTotal: number;
  desc: string;
}

export interface City {
  id: string;
  langId: LangId;
  name: string;
  nameEn: string;
  emoji: string;
  landmark: string;
  desc: string;
}

export interface Vocab {
  id: string;
  target: string;
  zh: string;
  romaji: string;
  emoji: string;
}

export interface Pattern {
  formula: string;
  zh: string;
  example: string;
  exampleZh: string;
  hint: string;
}

export interface DialogueChoice {
  label: string;
  emoji: string;
  next: number;
  target?: string;
  romaji?: string;
}

export interface DialogueNode {
  id: number;
  speaker: 'ai' | 'user' | 'narrator';
  target?: string;
  romaji?: string;
  zh: string;
  choices?: DialogueChoice[];
  next?: number;
  final?: boolean;
}

export interface Scenario {
  id: string;
  langId: LangId;
  cityId: string;
  title: string;
  emoji: string;
  minutes: number;
  desc: string;
  level: 1 | 2 | 3;
  words: Vocab[];
  pattern: Pattern;
  dialogue: DialogueNode[];
  spiritIds: string[];
  rewardTitle: string;
}

export interface Spirit {
  id: string;
  langId: LangId;
  char: string;
  romaji: string;
  name: string;
  color: string;
  fact: string;
  kind: 'kana' | 'hangul' | 'alpha' | 'word';
}

export interface Badge {
  id: string;
  name: string;
  emoji: string;
  desc: string;
}

export interface WordProgress {
  correctCount: number;
  incorrectCount: number;
  level: number;
  lastReviewed: string;
  dueDate: string;
}

export interface LessonDraft {
  nodeId: number;
  visitedNodeIds: number[];
  practicedNodeIds: number[];
  updatedAt: string;
}

export interface PassportState {
  scenesCompleted: string[];
  stamps: string[];
  spiritsCollected: string[];
  wordsMastered: string[];
  badges: string[];
  activeDays: number;
  totalDialogs: number;
  practiceCount: number;
  activityDates: string[];
}

export interface AppState {
  onboarded: boolean;
  lang: LangId;
  name: string;
  passport: PassportState;
  firstUseDate: string;
  lastVisit: string;
  reducedMotion: boolean;
  wordProgress: Record<string, WordProgress>;
  lessonDrafts: Record<string, LessonDraft>;
  reviewSessions: number;
}

export interface ShareCardData {
  langName: string;
  sceneTitle: string;
  sceneEmoji: string;
  practiceCount: number;
  day: number;
  wordsCount: number;
  spiritsCount: number;
  quote: string;
  time: string;
}
