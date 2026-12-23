import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppState,
  Badge,
  LangId,
  LessonDraft,
  PassportState,
  WordProgress,
} from './types';
import { localDayKey } from './utils/progress';
import { scheduleReview } from './utils/review';

export const BADGES: Badge[] = [
  { id: 'first-dialog', name: '首次对话', emoji: '🎙️', desc: '完成第一次场景对话' },
  { id: 'bronze-traveler', name: '青铜旅行者', emoji: '🥉', desc: '完成 1 个场景，获得第一枚邮戳' },
  { id: 'silver-traveler', name: '白银旅行者', emoji: '🥈', desc: '完成 5 个不同场景' },
  { id: 'word-collector', name: '词汇收藏家', emoji: '📚', desc: '学过 20 个旅行词汇' },
  { id: 'spirit-hunter', name: '精灵猎人', emoji: '🦋', desc: '收集 6 个文化精灵' },
  { id: 'practice-starter', name: '开口练习生', emoji: '🎯', desc: '完成 10 句跟读练习' },
  { id: 'explorer', name: '文化探索家', emoji: '🧭', desc: '体验全部 3 种语言' },
];

export const BADGE_MAP: Record<string, Badge> = Object.fromEntries(
  BADGES.map((badge) => [badge.id, badge])
);

function computeBadges(passport: PassportState): string[] {
  const badges = new Set(passport.badges.filter((id) => id !== 'perfect-voice'));
  if (passport.scenesCompleted.length >= 1) badges.add('bronze-traveler');
  if (passport.scenesCompleted.length >= 5) badges.add('silver-traveler');
  if (passport.wordsMastered.length >= 20) badges.add('word-collector');
  if (passport.spiritsCollected.length >= 6) badges.add('spirit-hunter');
  if (passport.practiceCount >= 10) badges.add('practice-starter');
  if (passport.totalDialogs >= 1) badges.add('first-dialog');
  if (
    passport.scenesCompleted.some((id) => id.startsWith('ja-')) &&
    passport.scenesCompleted.some((id) => id.startsWith('ko-')) &&
    passport.scenesCompleted.some((id) => id.startsWith('en-'))
  ) {
    badges.add('explorer');
  }
  return [...badges];
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string'))] : [];
}

function count(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function createInitialApp(): AppState {
  const today = localDayKey();
  return {
    onboarded: false,
    lang: 'ja',
    name: '旅行者',
    passport: {
      scenesCompleted: [],
      stamps: [],
      spiritsCollected: [],
      wordsMastered: [],
      badges: [],
      activeDays: 0,
      totalDialogs: 0,
      practiceCount: 0,
      activityDates: [],
    },
    firstUseDate: today,
    lastVisit: today,
    reducedMotion: false,
    wordProgress: {},
    lessonDrafts: {},
    reviewSessions: 0,
  };
}

export function normalizeApp(input: unknown): AppState {
  const initial = createInitialApp();
  if (!input || typeof input !== 'object') return initial;
  const raw = input as Partial<AppState>;
  const rawPassport = (raw.passport ?? {}) as Partial<PassportState>;
  const lang: LangId = raw.lang === 'ko' || raw.lang === 'en' ? raw.lang : 'ja';
  const firstUseDate = typeof raw.firstUseDate === 'string'
    ? raw.firstUseDate
    : typeof raw.lastVisit === 'string' ? raw.lastVisit : initial.firstUseDate;
  const activityDates = strings(rawPassport.activityDates);
  if (activityDates.length === 0 && typeof raw.lastVisit === 'string') activityDates.push(raw.lastVisit);

  const passport: PassportState = {
    scenesCompleted: strings(rawPassport.scenesCompleted),
    stamps: strings(rawPassport.stamps),
    spiritsCollected: strings(rawPassport.spiritsCollected),
    wordsMastered: strings(rawPassport.wordsMastered),
    badges: strings(rawPassport.badges),
    activeDays: activityDates.length || Math.max(0, count(rawPassport.activeDays)),
    totalDialogs: count(rawPassport.totalDialogs),
    practiceCount: count(rawPassport.practiceCount),
    activityDates,
  };
  passport.badges = computeBadges(passport);

  const wordProgress: Record<string, WordProgress> = {};
  if (raw.wordProgress && typeof raw.wordProgress === 'object') {
    Object.entries(raw.wordProgress).forEach(([id, progress]) => {
      if (
        progress && typeof progress.lastReviewed === 'string' && typeof progress.dueDate === 'string'
      ) {
        wordProgress[id] = {
          correctCount: count(progress.correctCount),
          incorrectCount: count(progress.incorrectCount),
          level: Math.min(6, count(progress.level)),
          lastReviewed: progress.lastReviewed,
          dueDate: progress.dueDate,
        };
      }
    });
  }

  const lessonDrafts: Record<string, LessonDraft> = {};
  if (raw.lessonDrafts && typeof raw.lessonDrafts === 'object') {
    Object.entries(raw.lessonDrafts).forEach(([id, draft]) => {
      if (draft && typeof draft.nodeId === 'number' && typeof draft.updatedAt === 'string') {
        lessonDrafts[id] = {
          nodeId: draft.nodeId,
          visitedNodeIds: Array.isArray(draft.visitedNodeIds)
            ? draft.visitedNodeIds.filter((value): value is number => typeof value === 'number')
            : [draft.nodeId],
          practicedNodeIds: Array.isArray(draft.practicedNodeIds)
            ? draft.practicedNodeIds.filter((value): value is number => typeof value === 'number')
            : [],
          updatedAt: draft.updatedAt,
        };
      }
    });
  }

  return {
    onboarded: raw.onboarded === true,
    lang,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 20) : initial.name,
    passport,
    firstUseDate,
    lastVisit: typeof raw.lastVisit === 'string' ? raw.lastVisit : initial.lastVisit,
    reducedMotion: raw.reducedMotion === true,
    wordProgress,
    lessonDrafts,
    reviewSessions: count(raw.reviewSessions),
  };
}

function withActivity(app: AppState): AppState {
  const today = localDayKey();
  const activityDates = [...new Set([...app.passport.activityDates, today])].sort();
  return {
    ...app,
    lastVisit: today,
    passport: {
      ...app.passport,
      activityDates,
      activeDays: activityDates.length,
    },
  };
}

interface Store {
  app: AppState;
  onboard: (lang: LangId, name: string) => void;
  touchActivity: () => void;
  completeScene: (sceneId: string, wordIds: string[], practiceSteps: number) => void;
  collectSpirit: (spiritId: string) => void;
  reviewWord: (wordId: string, correct: boolean) => void;
  completeReview: () => void;
  saveDraft: (sceneId: string, draft: Omit<LessonDraft, 'updatedAt'>) => void;
  clearDraft: (sceneId: string) => void;
  resetAll: () => void;
  setLang: (lang: LangId) => void;
  setName: (name: string) => void;
  toggleMotion: () => void;
}

export const useStore = create<Store>()(
  persist(
    (set) => ({
      app: createInitialApp(),
      onboard: (lang, name) => set((state) => ({
        app: withActivity({
          ...state.app,
          onboarded: true,
          lang,
          name: name.trim().slice(0, 20) || '旅行者',
        }),
      })),
      touchActivity: () => set((state) => ({ app: withActivity(state.app) })),
      completeScene: (sceneId, wordIds, practiceSteps) => set((state) => {
        const activeApp = withActivity(state.app);
        const passport = activeApp.passport;
        const scenesCompleted = passport.scenesCompleted.includes(sceneId)
          ? passport.scenesCompleted
          : [...passport.scenesCompleted, sceneId];
        const stamps = passport.stamps.includes(sceneId) ? passport.stamps : [...passport.stamps, sceneId];
        const wordsMastered = [...new Set([...passport.wordsMastered, ...wordIds])];
        const nextPassport: PassportState = {
          ...passport,
          scenesCompleted,
          stamps,
          wordsMastered,
          totalDialogs: passport.totalDialogs + 1,
          practiceCount: passport.practiceCount + practiceSteps,
          badges: [],
        };
        nextPassport.badges = computeBadges({ ...nextPassport, badges: passport.badges });
        return { app: { ...activeApp, passport: nextPassport } };
      }),
      collectSpirit: (spiritId) => set((state) => {
        const activeApp = withActivity(state.app);
        const passport = activeApp.passport;
        if (passport.spiritsCollected.includes(spiritId)) return { app: activeApp };
        const spiritsCollected = [...passport.spiritsCollected, spiritId];
        return {
          app: {
            ...activeApp,
            passport: {
              ...passport,
              spiritsCollected,
              badges: computeBadges({ ...passport, spiritsCollected }),
            },
          },
        };
      }),
      reviewWord: (wordId, correct) => set((state) => ({
        app: withActivity({
          ...state.app,
          wordProgress: {
            ...state.app.wordProgress,
            [wordId]: scheduleReview(state.app.wordProgress[wordId], correct),
          },
        }),
      })),
      completeReview: () => set((state) => ({
        app: { ...withActivity(state.app), reviewSessions: state.app.reviewSessions + 1 },
      })),
      saveDraft: (sceneId, draft) => set((state) => ({
        app: {
          ...state.app,
          lessonDrafts: {
            ...state.app.lessonDrafts,
            [sceneId]: { ...draft, updatedAt: new Date().toISOString() },
          },
        },
      })),
      clearDraft: (sceneId) => set((state) => {
        const lessonDrafts = { ...state.app.lessonDrafts };
        delete lessonDrafts[sceneId];
        return { app: { ...state.app, lessonDrafts } };
      }),
      resetAll: () => set({ app: createInitialApp() }),
      setLang: (lang) => set((state) => ({ app: withActivity({ ...state.app, lang }) })),
      setName: (name) => set((state) => ({
        app: { ...state.app, name: name.trim().slice(0, 20) || '旅行者' },
      })),
      toggleMotion: () => set((state) => ({
        app: { ...state.app, reducedMotion: !state.app.reducedMotion },
      })),
    }),
    {
      name: 'lingua-trip-storage',
      version: 2,
      migrate: (persisted) => {
        const wrapped = persisted as { app?: unknown } | undefined;
        return { app: normalizeApp(wrapped?.app ?? persisted) };
      },
    }
  )
);
