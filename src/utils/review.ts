import type { Vocab, WordProgress } from '../types';

const REVIEW_INTERVALS_DAYS = [1, 2, 4, 7, 14, 30];

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function scheduleReview(
  previous: WordProgress | undefined,
  correct: boolean,
  now = new Date()
): WordProgress {
  const level = correct
    ? Math.min((previous?.level ?? 0) + 1, REVIEW_INTERVALS_DAYS.length)
    : 0;
  const due = new Date(now);
  if (correct) {
    due.setDate(due.getDate() + REVIEW_INTERVALS_DAYS[level - 1]);
  } else {
    due.setMinutes(due.getMinutes() + 10);
  }

  return {
    correctCount: (previous?.correctCount ?? 0) + (correct ? 1 : 0),
    incorrectCount: (previous?.incorrectCount ?? 0) + (correct ? 0 : 1),
    level,
    lastReviewed: now.toISOString(),
    dueDate: due.toISOString(),
  };
}

export function buildReviewQueue(
  learnedWords: Vocab[],
  progress: Record<string, WordProgress>,
  limit = 3,
  now = new Date()
): Vocab[] {
  const due = learnedWords.filter((word) => {
    const dueDate = progress[word.id]?.dueDate;
    return dueDate && new Date(dueDate).getTime() <= now.getTime();
  });
  const notDue = learnedWords.filter((word) => !due.includes(word));
  return [...shuffle(due), ...shuffle(notDue)].slice(0, Math.min(limit, learnedWords.length));
}

export function buildReviewOptions(current: Vocab, allWords: Vocab[]): Vocab[] {
  const distractors = shuffle(allWords.filter((word) => word.id !== current.id)).slice(0, 2);
  return shuffle([current, ...distractors]);
}
