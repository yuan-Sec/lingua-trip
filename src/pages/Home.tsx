import { useMemo } from 'react';
import { CITIES, LANGUAGES } from '../data/cities';
import { SCENARIOS } from '../data/scenarios';
import { useStore } from '../store';
import { clampPercent } from '../utils/progress';

interface Props {
  onStart: (sceneId: string) => void;
  onReview: () => void;
}

export default function Home({ onStart, onReview }: Props) {
  const app = useStore((state) => state.app);
  const setLang = useStore((state) => state.setLang);
  const { passport } = app;
  const langInfo = LANGUAGES.find((item) => item.id === app.lang) ?? LANGUAGES[0];
  const city = CITIES.find((item) => item.langId === app.lang) ?? CITIES[0];
  const scenes = SCENARIOS.filter((scene) => scene.langId === app.lang);
  const langWords = useMemo(() => {
    const seen = new Set<string>();
    return SCENARIOS
      .filter((scene) => scene.langId === app.lang)
      .flatMap((scene) => scene.words)
      .filter((word) => seen.has(word.id) ? false : (seen.add(word.id), true));
  }, [app.lang]);
  const learnedIds = new Set(passport.wordsMastered);
  const learnedInLang = langWords.filter((word) => learnedIds.has(word.id)).length;
  const completedInLang = scenes.filter((scene) => passport.scenesCompleted.includes(scene.id)).length;
  const dueCount = langWords.filter((word) => {
    const dueDate = app.wordProgress[word.id]?.dueDate;
    return dueDate && new Date(dueDate).getTime() <= Date.now();
  }).length;
  const drafts = Object.entries(app.lessonDrafts)
    .filter(([id]) => scenes.some((scene) => scene.id === id))
    .sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt));
  const resumeScene = drafts.length > 0 ? scenes.find((scene) => scene.id === drafts[0][0]) : undefined;
  const nextScene = scenes.find((scene) => !passport.scenesCompleted.includes(scene.id)) ?? scenes[0];
  const primaryScene = resumeScene ?? nextScene;
  const sceneProgress = clampPercent(completedInLang, scenes.length);

  return (
    <div className="pb-28">
      <header className="bg-gradient-to-br from-primary to-coral px-5 pb-7 pt-6 text-white safe-top">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-white/80">你好，{app.name}</p>
            <h1 className="mt-1 text-2xl font-bold">今天想去哪儿？</h1>
          </div>
          <div className="rounded-2xl bg-white/15 px-4 py-2 text-center backdrop-blur">
            <div className="font-display text-2xl font-bold">{passport.activeDays}</div>
            <div className="text-xs text-white/80">活跃天数</div>
          </div>
        </div>

        <div className="mt-5 flex gap-2" role="group" aria-label="选择学习语言">
          {LANGUAGES.map((language) => (
            <button key={language.id} type="button" aria-pressed={app.lang === language.id} onClick={() => setLang(language.id)} className={`min-h-11 flex-1 rounded-2xl px-3 py-2.5 text-sm font-semibold ${app.lang === language.id ? 'bg-white text-primary-dark shadow-card' : 'bg-white/15 text-white'}`}>
              <span aria-hidden="true" className="mr-1">{language.flag}</span>{language.name}
            </button>
          ))}
        </div>
      </header>

      <section className="px-5 pt-5" aria-labelledby="continue-title">
        <div className="rounded-3xl bg-white p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-primary-dark">{resumeScene ? '继续上次进度' : '推荐下一课'}</p>
              <h2 id="continue-title" className="mt-1 text-lg font-bold text-ink">{primaryScene.emoji} {primaryScene.title}</h2>
              <p className="mt-1 text-xs text-ink/70">{city.name} · 约 {primaryScene.minutes} 分钟 · {primaryScene.words.length} 个词汇</p>
            </div>
            <span className="text-4xl" aria-hidden="true">{city.landmark}</span>
          </div>
          <button type="button" onClick={() => onStart(primaryScene.id)} className="mt-4 min-h-12 w-full rounded-2xl bg-primary py-3 text-sm font-bold text-white shadow-float active:scale-[0.98]">
            {resumeScene ? '继续学习' : completedInLang === scenes.length ? '再练一次' : '开始这一课'}
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 px-5 pt-4" aria-label="学习统计">
        <StatCard label="场景进度" value={`${completedInLang}/${scenes.length}`} detail={`${sceneProgress}% 已完成`} />
        <StatCard label="已学词汇" value={`${learnedInLang}/${langWords.length}`} detail="当前语言" />
        <StatCard label="文化精灵" value={`${passport.spiritsCollected.filter((id) => id.startsWith(`${app.lang}-`)).length}/${langInfo.spiritTotal}`} detail="完成课程后解锁" />
        <StatCard label="旅行邮戳" value={`${passport.stamps.length}`} detail="不同场景首次完成" />
      </section>

      <section className="px-5 pt-4">
        <button type="button" onClick={onReview} className="flex min-h-20 w-full items-center justify-between gap-4 rounded-3xl bg-skyblue-soft p-5 text-left shadow-card">
          <div>
            <h2 className="font-bold text-ink">快速复习</h2>
            <p className="mt-1 text-xs text-ink/70">{learnedInLang === 0 ? '完成一课后解锁已学词汇复习' : dueCount > 0 ? `${dueCount} 个词已到期，优先复习` : '暂无到期词，也可主动巩固'}</p>
          </div>
          <span className="rounded-full bg-skyblue px-3 py-2 text-xs font-bold text-white">3 题</span>
        </button>
      </section>

      <section className="px-5 pt-6" aria-labelledby="scene-list-title">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="scene-list-title" className="text-base font-bold text-ink">{city.emoji} {city.name}场景</h2>
          <span className="text-xs text-ink/60">{scenes.length} 个可学习场景</span>
        </div>
        <div className="space-y-3">
          {scenes.map((scene) => {
            const completed = passport.scenesCompleted.includes(scene.id);
            const hasDraft = Boolean(app.lessonDrafts[scene.id]);
            return (
              <button key={scene.id} type="button" onClick={() => onStart(scene.id)} className="flex min-h-24 w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-card active:scale-[0.99]">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-3xl" aria-hidden="true">{scene.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-ink">{scene.title}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-ink/70">{scene.desc}</span>
                  <span className={`mt-1 block text-xs font-medium ${completed ? 'text-green-700' : hasDraft ? 'text-skyblue-dark' : 'text-primary-dark'}`}>{completed ? '已完成 · 可重复练习' : hasDraft ? '有未完成的进度' : `约 ${scene.minutes} 分钟`}</span>
                </span>
                <span className="text-xl text-ink/40" aria-hidden="true">›</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card">
      <p className="text-xs text-ink/70">{label}</p>
      <p className="mt-1 font-display text-xl font-bold text-ink">{value}</p>
      <p className="mt-1 text-xs text-ink/60">{detail}</p>
    </div>
  );
}
