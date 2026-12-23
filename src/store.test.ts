import { describe, expect, it } from 'vitest';
import { createInitialApp, normalizeApp } from './store';

describe('本地数据迁移', () => {
  it('旧版随机发音分不会迁移成真实练习次数', () => {
    const app = normalizeApp({
      onboarded: true,
      lang: 'ko',
      name: '测试用户',
      lastVisit: '2026-12-20',
      passport: { scenesCompleted: ['ko-cafe', 'ko-cafe'], stamps: ['ko-cafe'], wordsMastered: ['ko-c-w1'], badges: ['perfect-voice'], bestAccuracy: 99, totalDialogs: 1, activeDays: 3 },
    });
    expect(app.passport.practiceCount).toBe(0);
    expect(app.passport.scenesCompleted).toEqual(['ko-cafe']);
    expect(app.passport.badges).not.toContain('perfect-voice');
    expect(app.passport.badges).toContain('bronze-traveler');
    expect(app.firstUseDate).toBe('2026-12-20');
  });

  it('损坏数据回退到安全初始值', () => {
    expect(normalizeApp(null)).toEqual(createInitialApp());
    const app = normalizeApp({ lang: 'invalid', name: '', passport: { activeDays: -1 } });
    expect(app.lang).toBe('ja');
    expect(app.name).toBe('旅行者');
    expect(app.passport.activeDays).toBe(0);
  });
});
