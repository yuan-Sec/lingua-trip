import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { LANGUAGES } from '../data/cities';
import { SCENARIOS } from '../data/scenarios';
import { SPIRITS } from '../data/spirits';
import { useStore } from '../store';
import type { Spirit } from '../types';
import Modal from '../components/Modal';

interface Props { onLearn: (sceneId: string) => void }

export default function Spirits({ onLearn }: Props) {
  const lang = useStore((state) => state.app.lang);
  const collected = useStore((state) => state.app.passport.spiritsCollected);
  const completedScenes = useStore((state) => state.app.passport.scenesCompleted);
  const collectSpirit = useStore((state) => state.collectSpirit);
  const [filter, setFilter] = useState<'all' | 'collected' | 'uncollected'>('all');
  const [selected, setSelected] = useState<Spirit | null>(null);
  const [phase, setPhase] = useState<'draw' | 'caught'>('draw');
  const [strokes, setStrokes] = useState(0);
  const [inkLength, setInkLength] = useState(0);
  const [typed, setTyped] = useState('');
  const [inputError, setInputError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });
  const langInfo = LANGUAGES.find((item) => item.id === lang) ?? LANGUAGES[0];
  const spirits = SPIRITS.filter((spirit) => spirit.langId === lang);
  const unlockedIds = useMemo(() => new Set(
    SCENARIOS
      .filter((scene) => scene.langId === lang && completedScenes.includes(scene.id))
      .flatMap((scene) => scene.spiritIds)
  ), [lang, completedScenes]);
  const filtered = spirits.filter((spirit) => {
    if (filter === 'collected') return collected.includes(spirit.id);
    if (filter === 'uncollected') return !collected.includes(spirit.id);
    return true;
  });
  const selectedUnlocked = selected ? unlockedIds.has(selected.id) : false;
  const requiredScene = selected ? SCENARIOS.find((scene) => scene.langId === lang && scene.spiritIds.includes(selected.id)) : undefined;
  const canComplete = strokes >= 2 && inkLength >= 120;

  const drawBase = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selected) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#E1E8ED';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(44,62,80,0.14)';
    ctx.font = `bold ${size * 0.62}px "Noto Sans SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(selected.char, size / 2, size / 2 + 4);
    setStrokes(0);
    setInkLength(0);
  }, [selected]);

  useEffect(() => {
    if (selected && phase === 'draw' && selectedUnlocked) drawBase();
    setTyped('');
    setInputError(false);
  }, [selected, phase, selectedUnlocked, drawBase]);

  const openSpirit = (spirit: Spirit) => {
    setSelected(spirit);
    setPhase(collected.includes(spirit.id) ? 'caught' : 'draw');
    setStrokes(0);
    setInkLength(0);
  };

  const position = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const pointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!selectedUnlocked) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    lastRef.current = position(event);
    setStrokes((value) => value + 1);
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#2C3E50';
    ctx.beginPath();
    ctx.arc(lastRef.current.x, lastRef.current.y, 5, 0, Math.PI * 2);
    ctx.fill();
    setInkLength((value) => value + 10);
  };

  const pointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const next = position(event);
    ctx.strokeStyle = '#2C3E50';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastRef.current.x, lastRef.current.y);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
    const distance = Math.hypot(next.x - lastRef.current.x, next.y - lastRef.current.y);
    setInkLength((value) => value + distance);
    lastRef.current = next;
  };

  const completeCollection = () => {
    if (!selected || !selectedUnlocked) return;
    collectSpirit(selected.id);
    setPhase('caught');
  };

  const submitTyped = () => {
    if (typed.trim() === selected?.char) completeCollection();
    else setInputError(true);
  };

  return (
    <div className="pb-28">
      <header className="bg-gradient-to-br from-primary to-coral px-5 pb-8 pt-6 text-white safe-top">
        <h1 className="text-xl font-bold">精灵图鉴</h1>
        <p className="mt-1 text-sm text-white/80">{langInfo.flag} {langInfo.name}文化精灵 · 已收集 {spirits.filter((spirit) => collected.includes(spirit.id)).length}/{spirits.length}</p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/25">
          <div className="h-full rounded-full bg-white transition-all" style={{ width: `${spirits.length ? spirits.filter((spirit) => collected.includes(spirit.id)).length / spirits.length * 100 : 0}%` }} />
        </div>
      </header>

      <div className="flex gap-2 px-5 pt-4" role="group" aria-label="筛选精灵">
        {([['all', '全部'], ['collected', '已收集'], ['uncollected', '未收集']] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`min-h-10 rounded-full px-4 py-2 text-xs font-medium ${filter === value ? 'bg-primary text-white' : 'bg-white text-ink/70 shadow-card'}`}>{label}</button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-2.5 px-5 pt-4 sm:grid-cols-5">
        {filtered.map((spirit) => {
          const isCollected = collected.includes(spirit.id);
          const unlocked = unlockedIds.has(spirit.id);
          return (
            <button key={spirit.id} type="button" onClick={() => openSpirit(spirit)} aria-label={`${spirit.name}，${isCollected ? '已收集' : unlocked ? '可练习' : '未解锁'}`} className={`flex aspect-square flex-col items-center justify-center rounded-2xl p-1 shadow-card ${isCollected ? 'bg-white' : 'bg-paper'}`}>
              <span className={`text-2xl font-bold ${isCollected ? 'text-ink' : unlocked ? 'text-ink/40' : 'text-ink/25'}`} style={isCollected ? { color: spirit.color } : undefined}>{isCollected || unlocked ? spirit.char : '?'}</span>
              <span className="mt-0.5 text-xs text-ink/70">{isCollected ? '已收集' : unlocked ? '去描红' : '未解锁'}</span>
            </button>
          );
        })}
      </div>
      {filtered.length === 0 && <p className="px-5 py-12 text-center text-sm text-ink/60">这个筛选下还没有精灵。</p>}

      {selected && (
        <Modal title={`${selected.name} · ${selected.char}`} onClose={() => setSelected(null)}>
          {phase === 'caught' ? (
            <div className="text-center">
              <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full text-6xl font-bold" style={{ background: `${selected.color}18`, color: selected.color }}>{selected.char}</div>
              <p className="mt-4 text-sm font-semibold" style={{ color: selected.color }}>{selected.romaji}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{selected.fact}</p>
              <p className="mt-3 rounded-xl bg-green-50 px-3 py-2 text-xs text-green-800">已加入本机收藏，不会重复计数。</p>
              <button type="button" onClick={() => setSelected(null)} className="mt-4 min-h-12 w-full rounded-2xl bg-primary py-3 text-sm font-bold text-white">继续收集</button>
            </div>
          ) : !selectedUnlocked ? (
            <div className="text-center">
              <div className="text-5xl text-ink/30" aria-hidden="true">{selected.char}</div>
              <h3 className="mt-4 font-bold text-ink">完成关联课程后解锁</h3>
              <p className="mt-2 text-sm text-ink/70">先完成「{requiredScene?.title ?? '对应场景'}」，再回来描红收集。</p>
              <button type="button" onClick={() => { if (requiredScene) { setSelected(null); onLearn(requiredScene.id); } }} className="mt-5 min-h-12 w-full rounded-2xl bg-primary py-3 text-sm font-bold text-white">去学习解锁</button>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-center text-xs leading-relaxed text-ink/70">跟着浅色字形描红。完成至少两笔后可收集；本功能不做笔迹评分。</p>
              <canvas
                ref={canvasRef}
                width={280}
                height={280}
                onPointerDown={pointerDown}
                onPointerMove={pointerMove}
                onPointerUp={() => { drawingRef.current = false; }}
                onPointerCancel={() => { drawingRef.current = false; }}
                aria-label={`${selected.char} 的描红练习画布`}
                className="mx-auto block w-full max-w-[280px] touch-none rounded-2xl border-2 border-line bg-white"
              >请使用下方输入方式完成练习。</canvas>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={drawBase} className="min-h-12 flex-1 rounded-2xl bg-paper py-3 text-sm font-semibold text-ink">重写</button>
                <button type="button" onClick={completeCollection} disabled={!canComplete} className="min-h-12 flex-[1.5] rounded-2xl bg-primary py-3 text-sm font-semibold text-white disabled:bg-line disabled:text-ink/50">完成描红并收集</button>
              </div>
              <div className="mt-4 border-t border-line pt-4">
                <label htmlFor="spirit-input" className="text-xs text-ink/70">不便手写？输入字符「{selected.char}」也可完成练习</label>
                <div className="mt-2 flex gap-2">
                  <input id="spirit-input" value={typed} onChange={(event) => { setTyped(event.target.value); setInputError(false); }} className="min-h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm outline-none focus:border-primary" maxLength={8} />
                  <button type="button" onClick={submitTyped} className="min-h-11 rounded-xl bg-skyblue px-4 text-sm font-semibold text-white">确认</button>
                </div>
                {inputError && <p role="alert" className="mt-1 text-xs text-coral-dark">字符不匹配，请再试一次。</p>}
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
