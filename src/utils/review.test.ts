import { describe, expect, it } from 'vitest';
import type { Vocab } from '../types';
import { buildReviewOptions, buildReviewQueue, scheduleReview } from './review';

const words: Vocab[] = ['a', 'b', 'c', 'd'].map((id) => ({ id, target: id, zh: id, romaji: id, emoji: '' }));

describe('间隔复习', () => {
  it('答对后逐步延长复习间隔', () => {
    const now = new Date('2026-12-23T08:00:00Z');
    const first = scheduleReview(undefined, true, now);
    const second = scheduleReview(first, true, now);
    expect(first.level).toBe(1);
    expect(second.level).toBe(2);
    expect(new Date(first.dueDate).getTime() - now.getTime()).toBe(86400000);
    expect(new Date(second.dueDate).getTime() - now.getTime()).toBe(2 * 86400000);
  });

  it('答错后降级并在约 10 分钟后到期', () => {
    const now = new Date('2026-12-23T08:00:00Z');
    const result = scheduleReview({ correctCount: 3, incorrectCount: 0, level: 3, lastReviewed: now.toISOString(), dueDate: now.toISOString() }, false, now);
    expect(result.level).toBe(0);
    expect(result.incorrectCount).toBe(1);
    expect(new Date(result.dueDate).getTime() - now.getTime()).toBe(600000);
  });

  it('只从已学词汇出题，选项包含正确答案且不重复', () => {
    const queue = buildReviewQueue(words.slice(0, 2), {}, 3);
    expect(queue).toHaveLength(2);
    const options = buildReviewOptions(words[0], words);
    expect(options).toHaveLength(3);
    expect(options.some((word) => word.id === words[0].id)).toBe(true);
    expect(new Set(options.map((word) => word.id)).size).toBe(3);
  });
});
