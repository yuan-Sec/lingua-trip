import { describe, expect, it } from 'vitest';
import { clampPercent, learningDay, localDayKey } from './progress';

describe('本地日期与进度', () => {
  it('使用本地日期而不是 UTC 日期', () => {
    expect(localDayKey(new Date(2026, 11, 23, 1, 30))).toBe('2026-12-23');
  });

  it('学习天数从首次使用当天算第 1 天', () => {
    expect(learningDay('2026-12-23', new Date(2026, 11, 23, 23, 59))).toBe(1);
    expect(learningDay('2026-12-23', new Date(2026, 11, 24, 0, 1))).toBe(2);
  });

  it('进度不会超过 100%，空总数不会除零', () => {
    expect(clampPercent(12, 9)).toBe(100);
    expect(clampPercent(1, 0)).toBe(0);
  });
});
