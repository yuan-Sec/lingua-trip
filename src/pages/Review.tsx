import { useEffect, useMemo, useRef, useState } from 'react';
import { SCENARIOS } from '../data/scenarios';
import { useStore } from '../store';
import type { Vocab } from '../types';
import { buildReviewOptions, buildReviewQueue } from '../utils/review';
import Modal from '../components/Modal';

interface Props { onClose: () => void }

function wordsForLang(lang: string, learnedIds: string[]): Vocab[] {
  const learned = new Set(learnedIds);
  const seen = new Set<string>();
  return SCENARIOS
    .filter((scene) => scene.langId === lang)
    .flatMap((scene) => scene.words)
    .filter((word) => {
      if (!learned.has(word.id) || seen.has(word.id)) return false;
      seen.add(word.id);
      return true;
    });
}

export default function Review({ onClose }: Props) {
  const app = useStore((state) => state.app);
  const reviewWord = useStore((state) => state.reviewWord);
  const completeReview = useStore((state) => state.completeReview);
  const learnedWords = wordsForLang(app.lang, app.passport.wordsMastered);
  const allWords = useMemo(() => {
    const seen = new Set<string>();
    return SCENARIOS
      .filter((scene) => scene.langId === app.lang)
      .flatMap((scene) => scene.words)
      .filter((word) => seen.has(word.id) ? false : (seen.add(word.id), true));
  }, [app.lang]);
  const [queue, setQueue] = useState(() => buildReviewQueue(learnedWords, app.wordProgress));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);
  const timerRef = useRef<number | null>(null);
  const current = queue[idx];
  const options = useMemo(() => current ? buildReviewOptions(current, allWords) : [], [current, allWords]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const retry = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setQueue(buildReviewQueue(learnedWords, useStore.getState().app.wordProgress));
    setIdx(0);
    setPicked(null);
    setCorrectCount(0);
    setDone(false);
  };

  if (queue.length === 0) {
    return (
      <Modal title="先学一课，再来复习" onClose={onClose}>
        <p className="text-sm leading-relaxed text-ink/70">复习只使用你已经学过的词汇，不会把陌生词当作已掌握内容。完成任意场景后，这里会自动生成复习题。</p>
        <button type="button" onClick={onClose} className="mt-5 min-h-12 w-full rounded-2xl bg-primary py-3 font-bold text-white">去学习</button>
      </Modal>
    );
  }

  if (done) {
    return (
      <Modal title="本轮复习完成" onClose={onClose}>
        <div className="py-5 text-center">
          <p className="font-display text-5xl font-bold text-primary-dark">{correctCount}<span className="text-xl text-ink/60"> / {queue.length}</span></p>
          <p className="mt-3 text-sm leading-relaxed text-ink/70">答对 {correctCount} 题。答对的词会延后复习，答错的词会在约 10 分钟后再次进入到期队列。</p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={retry} className="min-h-12 flex-1 rounded-2xl bg-paper py-3 text-sm font-semibold text-ink">再练一轮</button>
          <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-2xl bg-primary py-3 text-sm font-semibold text-white">完成</button>
        </div>
      </Modal>
    );
  }

  const choose = (word: Vocab) => {
    if (picked || !current) return;
    setPicked(word.id);
    const correct = word.id === current.id;
    reviewWord(current.id, correct);
    if (correct) setCorrectCount((value) => value + 1);
    timerRef.current = window.setTimeout(() => {
      if (idx + 1 >= queue.length) {
        completeReview();
        setDone(true);
      } else {
        setIdx((value) => value + 1);
        setPicked(null);
      }
    }, 700);
  };

  return (
    <Modal title={`快速复习 ${idx + 1} / ${queue.length}`} onClose={onClose}>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-primary transition-all" style={{ width: `${((idx + 1) / queue.length) * 100}%` }} />
      </div>
      <p className="text-center text-xs text-ink/60">选择对应的中文含义</p>
      <p lang={app.lang} className="my-5 text-center font-display text-3xl font-bold text-ink">{current.target}</p>
      <div className="space-y-2.5">
        {options.map((word) => {
          const isCorrect = word.id === current.id;
          const isPicked = picked === word.id;
          let style = 'bg-paper text-ink';
          if (picked && isCorrect) style = 'bg-green-100 text-green-800 ring-2 ring-green-500';
          else if (isPicked) style = 'bg-red-100 text-red-800 ring-2 ring-red-400';
          return (
            <button key={word.id} type="button" onClick={() => choose(word)} disabled={Boolean(picked)} className={`min-h-14 w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold transition-colors ${style}`}>
              {word.zh}
            </button>
          );
        })}
      </div>
      <p className="mt-4 min-h-5 text-center text-sm font-medium" aria-live="polite">
        {picked && (picked === current.id ? '答对了，已安排下次复习' : `正确答案：${current.zh}，稍后会优先复习`)}
      </p>
    </Modal>
  );
}
