import { useState } from 'react';
import { SCENARIOS } from '../data/scenarios';
import { useStore } from '../store';
import type { LangId } from '../types';

interface Props { onPick: (lang: LangId, sceneId: string) => void }

const PICKS = [
  { lang: 'ja' as const, sceneId: 'ja-conveni', emoji: '🏪', title: '在东京便利店买饮料', sub: '深夜的东京便利店，买一瓶水', flag: '🇯🇵', color: '#E04A4A' },
  { lang: 'ko' as const, sceneId: 'ko-cafe', emoji: '☕', title: '在首尔咖啡店点咖啡', sub: '街角咖啡店，点一杯咖啡', flag: '🇰🇷', color: '#4A90E2' },
  { lang: 'en' as const, sceneId: '', emoji: '✈️', title: '随机英语挑战', sub: '从机场、餐厅、酒店中随机选择', flag: '🎲', color: '#6C5CE7' },
];

export default function Onboarding({ onPick }: Props) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const onboard = useStore((state) => state.onboard);

  const pick = (lang: LangId, sceneId: string) => {
    const candidates = SCENARIOS.filter((scene) => scene.langId === lang);
    const id = sceneId || candidates[Math.floor(Math.random() * candidates.length)].id;
    onboard(lang, name);
    onPick(lang, id);
  };

  return (
    <div className="paper-texture mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-12 safe-top safe-bottom">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-3xl shadow-float animate-float-slow" aria-hidden="true">🌍</div>
        <h1 className="mt-3 font-display text-2xl font-bold tracking-wide text-ink">LinguaTrip <span className="text-primary-dark">语旅</span></h1>
        <p className="mt-1 text-sm text-ink/70">不是背单词，是体验世界</p>
      </div>

      <div className="mt-8 rounded-3xl bg-white p-5 shadow-card animate-slide-up">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-skyblue-soft text-2xl" aria-hidden="true">🤖</div>
          <div>
            <p className="text-xs font-medium text-skyblue-dark">学习向导 · Kiro</p>
            <p className="mt-1 text-base leading-relaxed text-ink">{step === 0 ? '用短场景练习旅行中真正会用到的表达。无需注册，先听示范，再自行跟读。' : '选一个感兴趣的体验。课程进度和复习记录只保存在这台设备。'}</p>
          </div>
        </div>
      </div>

      {step === 0 ? (
        <div className="mt-6 animate-fade-in">
          <button type="button" onClick={() => setStep(1)} className="min-h-14 w-full rounded-2xl bg-primary py-4 text-base font-bold text-white shadow-float active:scale-95">开始体验</button>
          <p className="mt-3 text-center text-xs text-ink/60">每课约 5–6 分钟 · 无广告 · 不录音 · 本地保存</p>
        </div>
      ) : (
        <div className="mt-6 animate-fade-in">
          <label htmlFor="traveler-name" className="text-sm font-semibold text-ink/80">怎么称呼你？（可选）</label>
          <input id="traveler-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={20} placeholder="旅行者" className="mt-2 min-h-12 w-full rounded-2xl border-2 border-line bg-white px-4 text-sm outline-none focus:border-primary" />
          <p className="mt-4 text-sm font-semibold text-ink/80">你想先体验什么？</p>
          <div className="mt-3 space-y-3">
            {PICKS.map((pickItem) => (
              <button key={pickItem.title} type="button" onClick={() => pick(pickItem.lang, pickItem.sceneId)} className="flex min-h-20 w-full items-center gap-4 rounded-2xl border-2 border-line bg-white p-4 text-left active:scale-[0.98] hover:border-primary">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl" style={{ backgroundColor: `${pickItem.color}1A` }} aria-hidden="true">{pickItem.emoji}</span>
                <span className="flex-1"><span className="block text-base font-semibold text-ink">{pickItem.flag} {pickItem.title}</span><span className="mt-1 block text-xs text-ink/60">{pickItem.sub}</span></span>
                <span className="text-lg text-ink/40" aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto pt-8 text-center text-xs leading-relaxed text-ink/60">
        <p>当前提供 3 种语言、9 个旅行场景。语音示范由设备语音服务生成，不提供自动发音评分。</p>
        <a href="./privacy.html" className="mt-2 inline-block min-h-11 py-3 font-medium text-skyblue-dark underline">查看隐私政策</a>
      </div>
    </div>
  );
}
