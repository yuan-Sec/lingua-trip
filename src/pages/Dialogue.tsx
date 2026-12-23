import { useEffect, useMemo, useRef, useState } from 'react';
import type { Scenario, LangId, DialogueNode } from '../types';
import { CITIES } from '../data/cities';
import { useStore } from '../store';
import { speak, stopSpeaking } from '../utils/tts';

interface Props {
  scene: Scenario;
  onExit: () => void;
  onShare: (practiceCount: number) => void;
}

type Phase = 'intro' | 'chat' | 'done';

const SPEAKER_EMOJI: Record<string, string> = { ai: '🧑‍💼', user: '🙋' };

function validDraftNodes(scene: Scenario, ids: number[] | undefined): number[] | null {
  if (!ids?.length) return null;
  const validIds = new Set(scene.dialogue.map((node) => node.id));
  return ids.every((id) => validIds.has(id)) ? ids : null;
}

export default function Dialogue({ scene, onExit, onShare }: Props) {
  const initialDraft = useRef(useStore.getState().app.lessonDrafts[scene.id]).current;
  const validVisited = validDraftNodes(scene, initialDraft?.visitedNodeIds);
  const validPracticed = validDraftNodes(scene, initialDraft?.practicedNodeIds) ?? [];
  const validNodeId = validVisited?.includes(initialDraft?.nodeId ?? -1)
    ? initialDraft!.nodeId
    : scene.dialogue[0].id;

  const [phase, setPhase] = useState<Phase>('intro');
  const [visitedIds, setVisitedIds] = useState<number[]>(validVisited ?? [scene.dialogue[0].id]);
  const [nodeId, setNodeId] = useState(validNodeId);
  const [practicedIds, setPracticedIds] = useState<number[]>(validPracticed);
  const [speaking, setSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const wasCompleted = useRef(useStore.getState().app.passport.scenesCompleted.includes(scene.id)).current;
  const stampCount = useStore((state) => state.app.passport.stamps.length);
  const completeScene = useStore((state) => state.completeScene);
  const saveDraft = useStore((state) => state.saveDraft);
  const clearDraft = useStore((state) => state.clearDraft);

  const city = CITIES.find((item) => item.id === scene.cityId);
  const node = scene.dialogue.find((item) => item.id === nodeId) ?? scene.dialogue[0];
  const nodeById = useMemo(() => new Map(scene.dialogue.map((item) => [item.id, item])), [scene]);
  const history = visitedIds
    .filter((id) => id !== nodeId)
    .map((id) => nodeById.get(id))
    .filter((item): item is DialogueNode => Boolean(item));
  const hasDraft = Boolean(validVisited && visitedIds.length > 1);
  const progress = node.final ? 100 : Math.min(92, Math.round((visitedIds.length / scene.dialogue.length) * 100));

  useEffect(() => {
    if (phase !== 'chat') return;
    saveDraft(scene.id, { nodeId, visitedNodeIds: visitedIds, practicedNodeIds: practicedIds });
  }, [phase, scene.id, nodeId, visitedIds, practicedIds, saveDraft]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [nodeId, visitedIds.length, phase]);

  useEffect(() => {
    if (phase !== 'chat' || node.speaker !== 'ai' || !node.target) return;
    let active = true;
    setSpeaking(true);
    setSpeechError(false);
    speak(node.target, scene.langId).then((spoken) => {
      if (!active) return;
      setSpeaking(false);
      setSpeechError(!spoken);
    });
    return () => {
      active = false;
      stopSpeaking();
    };
  }, [phase, nodeId, node.speaker, node.target, scene.langId]);

  const playDemo = async (text: string) => {
    setSpeaking(true);
    setSpeechError(false);
    const spoken = await speak(text, scene.langId);
    setSpeaking(false);
    setSpeechError(!spoken);
  };

  const enterNode = (nextId: number) => {
    if (!nodeById.has(nextId)) return;
    stopSpeaking();
    setVisitedIds((current) => [...current, nextId]);
    setNodeId(nextId);
    setSpeechError(false);
  };

  const finishPractice = () => {
    if (!node.next) return;
    setPracticedIds((current) => current.includes(nodeId) ? current : [...current, nodeId]);
    enterNode(node.next);
  };

  const finishScene = () => {
    if (practicedIds.length === 0) return;
    stopSpeaking();
    completeScene(scene.id, scene.words.map((word) => word.id), practicedIds.length);
    clearDraft(scene.id);
    setPhase('done');
  };

  if (phase === 'intro') {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-gradient-to-b from-primary-soft via-white to-white px-6 safe-top safe-bottom">
        <button type="button" onClick={onExit} aria-label="退出课程" className="mt-2 flex h-11 w-11 items-center justify-center self-start rounded-full bg-white text-xl shadow-card active:scale-95">×</button>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="animate-float-slow text-7xl" aria-hidden="true">{scene.emoji}</div>
          <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-primary-dark">
            {city?.name} · 旅行任务
          </div>
          <h1 className="mt-1 text-2xl font-bold text-ink">{scene.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink/70">{scene.desc}</p>
          <div className="mt-6 flex gap-3 text-xs text-ink/70">
            <span className="rounded-full bg-white px-3 py-1.5 shadow-card">约 {scene.minutes} 分钟</span>
            <span className="rounded-full bg-white px-3 py-1.5 shadow-card">{scene.words.length} 个词汇</span>
            <span className="rounded-full bg-white px-3 py-1.5 shadow-card">难度 {'★'.repeat(scene.level)}</span>
          </div>
          {hasDraft && <p className="mt-4 rounded-xl bg-skyblue-soft px-4 py-2 text-xs text-skyblue-dark">已找到上次进度，将从第 {visitedIds.length} 步继续。</p>}
          <p className="mt-4 max-w-[300px] text-xs leading-relaxed text-ink/60">
            先听设备语音示范，再自行跟读。本功能不录音、不采集声音，也不提供自动发音评分。
          </p>
        </div>
        <button type="button" onClick={() => setPhase('chat')} className="mb-4 w-full rounded-2xl bg-primary py-4 text-base font-bold text-white shadow-float active:scale-[0.98]">
          {hasDraft ? '继续上次进度' : '开始挑战'}
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <DoneView
        scene={scene}
        stampCount={stampCount}
        practiceCount={practicedIds.length}
        firstCompletion={!wasCompleted}
        onShare={() => onShare(practicedIds.length)}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-paper">
      <header className="sticky top-0 z-10 border-b border-line bg-white/95 px-4 pb-3 backdrop-blur safe-top">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onExit} aria-label="保存进度并退出" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paper text-xl active:scale-95">×</button>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
          <span className="shrink-0 text-xs text-ink/70">第 {visitedIds.length} 步</span>
        </div>
        <div className="mt-1 text-center text-xs text-ink/60">{city?.emoji} {city?.name} · {scene.title}</div>
      </header>

      <main className="flex-1 space-y-4 px-4 py-4">
        {history.map((item) => (
          <Bubble key={item.id} node={item} langId={scene.langId} compact />
        ))}
        <Bubble node={node} langId={scene.langId} speaking={speaking && node.speaker === 'ai'} />
        {speechError && (
          <p role="status" className="rounded-xl bg-primary-soft px-3 py-2 text-xs leading-relaxed text-ink/70">
            当前设备暂时无法播放该语言语音。你仍可查看原文和发音标注完成跟读；也可在系统设置中安装对应语音包。
          </p>
        )}
        <div ref={bottomRef} />
      </main>

      <div className="sticky bottom-0 border-t border-line bg-white px-4 py-3 safe-bottom">
        {node.speaker === 'ai' && node.choices && (
          <div>
            <p className="mb-2 text-center text-xs text-ink/60">选择你的回应，继续对话</p>
            <div className="flex gap-2">
              {node.choices.map((choice) => (
                <button key={`${choice.label}-${choice.next}`} type="button" onClick={() => enterNode(choice.next)} className="min-h-14 flex-1 rounded-2xl bg-primary-soft px-3 py-3 text-sm font-semibold text-ink shadow-card active:scale-95">
                  <span aria-hidden="true" className="mr-1 text-xl">{choice.emoji}</span>
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {node.speaker === 'user' && (
          <div>
            <p className="mb-2 text-center text-xs text-ink/60">听示范后自行跟读，再确认完成</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => node.target && playDemo(node.target)} disabled={speaking || !node.target} className="min-h-12 flex-1 rounded-2xl bg-paper px-3 py-3 text-sm font-semibold text-ink disabled:opacity-60">
                {speaking ? '正在播放…' : '听示范'}
              </button>
              <button type="button" onClick={finishPractice} disabled={speaking} className="min-h-12 flex-[1.4] rounded-2xl bg-primary px-3 py-3 text-sm font-semibold text-white shadow-float disabled:opacity-60">
                我已跟读，继续
              </button>
            </div>
          </div>
        )}

        {node.final && (
          <button type="button" onClick={finishScene} disabled={speaking || practicedIds.length === 0} className="min-h-14 w-full rounded-2xl bg-primary py-4 text-base font-bold text-white shadow-float disabled:opacity-60">
            {speaking ? '正在播放结束语…' : '完成任务'}
          </button>
        )}
      </div>
    </div>
  );
}

function Bubble({ node, langId, speaking, compact = false }: {
  node: DialogueNode;
  langId: LangId;
  speaking?: boolean;
  compact?: boolean;
}) {
  const isUser = node.speaker === 'user';
  return (
    <div className={`animate-slide-up flex gap-2 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg ${isUser ? 'bg-primary-soft' : 'bg-skyblue-soft'}`} aria-hidden="true">{SPEAKER_EMOJI[node.speaker]}</div>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${isUser ? 'rounded-tr-sm bg-primary text-white' : 'rounded-tl-sm bg-white text-ink shadow-card'} ${compact ? 'opacity-80' : ''}`}>
        {node.target && <p lang={langId === 'ja' ? 'ja' : langId === 'ko' ? 'ko' : 'en'} className={`font-semibold ${compact ? 'text-sm' : 'text-base'} ${speaking ? 'animate-pulse' : ''}`}>{node.target}</p>}
        {node.romaji && !compact && <p className={`mt-0.5 text-xs italic ${isUser ? 'text-white/80' : 'text-ink/60'}`}>{node.romaji}</p>}
        <p className={`mt-1 text-xs ${isUser ? 'text-white/90' : 'text-ink/70'}`}>{node.zh}</p>
        {speaking && <p className="mt-1 text-xs text-ink/60" role="status">正在播放语音示范…</p>}
      </div>
    </div>
  );
}

function DoneView({ scene, stampCount, practiceCount, firstCompletion, onShare, onExit }: {
  scene: Scenario;
  stampCount: number;
  practiceCount: number;
  firstCompletion: boolean;
  onShare: () => void;
  onExit: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-gradient-to-b from-primary-soft via-white to-white px-6 safe-top safe-bottom">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-primary/10 animate-pop" />
          <span className="animate-stamp-in text-7xl" aria-hidden="true">{scene.emoji}</span>
        </div>
        <div className="animate-stamp-in mt-2 rounded-lg border-2 border-coral-dark px-4 py-1 text-sm font-bold text-coral-dark">
          {firstCompletion ? '任务完成 · 新邮戳' : '再次完成 · 巩固练习'}
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ink">{firstCompletion ? scene.rewardTitle : '这句旅行表达更熟练了'}</h1>
        <p className="mt-2 text-sm text-ink/70">{firstCompletion ? '学习记录已保存到本机' : '本次复习同样计入练习记录，不会重复发放邮戳'}</p>
        <div className="mt-6 grid w-full grid-cols-3 gap-3">
          <Stat label="跟读" value={practiceCount} suffix="句" />
          <Stat label={firstCompletion ? '学过词汇' : '复习词汇'} value={scene.words.length} suffix="个" />
          <Stat label="邮戳" value={stampCount} suffix="枚" />
        </div>
        {firstCompletion && scene.spiritIds.length > 0 && (
          <p className="mt-4 text-sm text-ink/70">已解锁 {scene.spiritIds.length} 个文化精灵，去「精灵图鉴」描红收集。</p>
        )}
      </div>
      <button type="button" onClick={onShare} className="mb-3 min-h-14 w-full rounded-2xl bg-primary py-4 text-base font-bold text-white shadow-float active:scale-[0.98]">生成成果分享卡</button>
      <button type="button" onClick={onExit} className="mb-4 min-h-12 w-full rounded-2xl bg-ink/10 py-3 text-sm font-semibold text-ink active:scale-95">继续学习</button>
    </div>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div className="rounded-2xl bg-white py-4 shadow-card">
      <div className="font-display text-2xl font-bold text-primary-dark">{value}<span className="ml-0.5 text-xs">{suffix}</span></div>
      <div className="mt-0.5 text-xs text-ink/70">{label}</div>
    </div>
  );
}
