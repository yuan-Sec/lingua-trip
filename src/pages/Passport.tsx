import { useMemo, useState } from 'react';
import { BADGES, useStore } from '../store';
import { CITIES, LANGUAGES } from '../data/cities';
import { SCENARIOS } from '../data/scenarios';
import { SPIRITS } from '../data/spirits';
import { clampPercent } from '../utils/progress';

interface Props { onShare: () => void }

export default function PassportPage({ onShare }: Props) {
  const app = useStore((state) => state.app);
  const [open, setOpen] = useState(true);
  const langInfo = LANGUAGES.find((item) => item.id === app.lang) ?? LANGUAGES[0];
  const cityInfo = CITIES.find((item) => item.langId === app.lang) ?? CITIES[0];
  const langScenes = useMemo(() => SCENARIOS.filter((scene) => scene.langId === app.lang), [app.lang]);
  const doneCount = langScenes.filter((scene) => app.passport.scenesCompleted.includes(scene.id)).length;
  const totalWords = useMemo(() => new Set(SCENARIOS.flatMap((scene) => scene.words.map((word) => word.id))).size, []);
  const ownedBadges = app.passport.badges;
  const unlocked = BADGES.filter((badge) => ownedBadges.includes(badge.id));
  const locked = BADGES.filter((badge) => !ownedBadges.includes(badge.id));

  return (
    <div className="paper-texture min-h-dvh px-5 pb-32 pt-8 safe-top">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">我的能力护照</h1>
          <p className="mt-1 text-xs text-ink/60">记录在本机完成的课程、词汇与练习</p>
        </div>
        <button type="button" aria-pressed={open} onClick={() => setOpen((value) => !value)} className="min-h-11 rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink/70 shadow-card active:scale-95">{open ? '合上护照' : '翻开护照'}</button>
      </div>

      <div className="perspective-scene mt-5">
        <div className="passport-3d relative rounded-3xl bg-gradient-to-br from-[#2C3E50] to-[#1a2733] p-6 text-white shadow-pop" style={{ transform: open ? 'rotateY(4deg)' : 'none' }}>
          <div className="flex items-start justify-between">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.25em] text-white/70">Passport</p>
              <p className="mt-1 font-display text-xl font-bold tracking-widest">LINGUA</p>
              <p className="font-display text-xs font-semibold tracking-[0.2em] text-white/80">TRIP 语旅</p>
            </div>
            <span className="text-4xl opacity-70" aria-hidden="true">🛂</span>
          </div>
          <div className="mt-5 rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
            <InfoRow label="持有者" value={app.name} />
            <InfoRow label="当前目的地" value={`${cityInfo.emoji} ${cityInfo.name} · ${langInfo.name}`} />
            <InfoRow label="开启日期" value={app.firstUseDate} />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Visa label="已学词汇" value={app.passport.wordsMastered.length} target={totalWords} />
            <Visa label="完成场景" value={app.passport.scenesCompleted.length} target={SCENARIOS.length} />
            <Visa label="文化精灵" value={app.passport.spiritsCollected.length} target={SPIRITS.length} />
          </div>
          <div className="mt-4">
            <p className="text-xs uppercase tracking-widest text-white/70">Scenes Completed</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {langScenes.map((scene) => {
                const completed = app.passport.scenesCompleted.includes(scene.id);
                return <span key={scene.id} aria-label={`${scene.title}${completed ? '已完成' : '未完成'}`} className={completed ? 'stamp flex h-14 w-14 flex-col items-center justify-center text-xs font-bold' : 'flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-white/30 text-lg opacity-50'}><span className="text-xl" aria-hidden="true">{scene.emoji}</span>{completed && <span className="mt-0.5">完成</span>}</span>;
              })}
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 text-xs backdrop-blur-sm">
            <span className="text-white/80">{cityInfo.name}进度</span>
            <span className="font-display text-base font-bold">{doneCount}/{langScenes.length}</span>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-primary" style={{ width: `${clampPercent(doneCount, langScenes.length)}%` }} /></div>
          </div>
        </div>
      </div>

      <section className="mt-6" aria-labelledby="badges-title">
        <div className="flex items-center justify-between"><h2 id="badges-title" className="text-base font-bold text-ink">学习成就</h2><span className="text-xs text-ink/60">{ownedBadges.length}/{BADGES.length}</span></div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {[...unlocked, ...locked].map((badge) => {
            const has = ownedBadges.includes(badge.id);
            return <div key={badge.id} className={`rounded-3xl p-3 text-center ${has ? 'bg-white shadow-card' : 'border border-dashed border-line opacity-70'}`}><span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${has ? 'bg-primary-soft' : 'bg-paper grayscale'}`} aria-hidden="true">{has ? badge.emoji : '🔒'}</span><p className="mt-2 text-xs font-bold text-ink">{badge.name}</p><p className="mt-1 text-xs leading-tight text-ink/60">{badge.desc}</p></div>;
          })}
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-5 shadow-card">
        <h2 className="font-bold text-ink">练习记录</h2>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          <Record value={app.passport.totalDialogs} label="完成课程次数" />
          <Record value={app.passport.practiceCount} label="跟读句数" />
          <Record value={app.reviewSessions} label="复习轮数" />
        </div>
      </section>

      <div className="mt-5">
        <button type="button" onClick={onShare} disabled={app.passport.totalDialogs === 0} className="min-h-14 w-full rounded-2xl bg-primary py-4 text-base font-bold text-white shadow-float active:scale-95 disabled:bg-line disabled:text-ink/50 disabled:shadow-none">生成学习回顾 · 分享我的护照</button>
        <p className="mt-2 text-center text-xs text-ink/60">{app.passport.totalDialogs === 0 ? '完成第一课后即可生成真实学习回顾' : '分享前会显示预览，由你决定是否保存或发送'}</p>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return <div className="mt-1.5 flex items-center justify-between gap-3 text-xs first:mt-0"><span className="text-white/75">{label}</span><span className="text-right font-semibold">{value}</span></div>;
}

function Visa({ label, value, target }: { label: string; value: number; target: number }) {
  return <div className="rounded-2xl bg-white/10 px-2 py-3 text-center backdrop-blur-sm"><p className="font-display text-lg font-bold leading-none">{value}<span className="text-xs font-normal text-white/75">/{target}</span></p><p className="mt-1 text-xs text-white/85">{label}</p></div>;
}

function Record({ value, label }: { value: number; label: string }) {
  return <div><p className="font-display text-2xl font-bold text-primary-dark">{value}</p><p className="mt-1 text-xs text-ink/60">{label}</p></div>;
}
