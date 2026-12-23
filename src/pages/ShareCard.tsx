import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { ShareCardData } from '../types';
import Modal from '../components/Modal';

interface Props { data: ShareCardData; onClose: () => void }

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function drawCard(data: ShareCardData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1500;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createLinearGradient(0, 0, 0, 1500);
  gradient.addColorStop(0, '#FF8C42');
  gradient.addColorStop(0.55, '#FF6B6B');
  gradient.addColorStop(1, '#4A90E2');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 900, 1500);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 28; i += 1) {
    ctx.beginPath();
    ctx.arc((i * 137) % 900, (i * 263) % 1500, 8 + (i % 4) * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('语旅 LINGUA TRIP', 450, 120);
  ctx.font = '28px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('不是背单词，是体验世界', 450, 170);
  ctx.fillStyle = '#FFFFFF';
  roundedRect(ctx, 80, 240, 740, 980, 40);
  ctx.fillStyle = '#FF8C42';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(`${data.langName} · 学习成果`, 450, 320);
  ctx.font = '150px sans-serif';
  ctx.fillText(data.sceneEmoji, 450, 470);
  ctx.fillStyle = '#2C3E50';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(data.sceneTitle, 450, 580);
  ctx.fillStyle = '#4A90E2';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(`学习第 ${data.day} 天`, 450, 650);
  const stats = [
    { value: `${data.practiceCount}`, label: '跟读句数' },
    { value: `${data.wordsCount}`, label: '已学词汇' },
    { value: `${data.spiritsCount}`, label: '收集精灵' },
  ];
  stats.forEach((stat, index) => {
    const x = 140 + index * 230;
    ctx.fillStyle = '#FFF3E8';
    roundedRect(ctx, x, 730, 200, 180, 24);
    ctx.fillStyle = '#E07020';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(stat.value, x + 100, 815);
    ctx.fillStyle = '#2C3E50';
    ctx.font = '26px sans-serif';
    ctx.fillText(stat.label, x + 100, 870);
  });
  ctx.fillStyle = '#2C3E50';
  ctx.font = 'italic bold 34px sans-serif';
  ctx.fillText(`「${data.quote}」`, 450, 1000);
  ctx.fillStyle = '#607080';
  ctx.font = '28px sans-serif';
  ctx.fillText(data.time, 450, 1080);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('把世界装进口袋', 450, 1320);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('零基础旅行场景学习 · 无广告 · 数据留在本机', 450, 1370);
  return canvas;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export default function ShareCard({ data, onClose }: Props) {
  const [preview, setPreview] = useState('');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const native = Capacitor.isNativePlatform();

  useEffect(() => {
    let active = true;
    const canvas = drawCard(data);
    setPreview(canvas.toDataURL('image/png'));
    canvas.toBlob((result) => { if (active) setBlob(result); }, 'image/png');
    return () => { active = false; };
  }, [data]);

  const saveOrShare = async () => {
    if (!blob || busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      if (native) {
        const path = `share/lingua-trip-${Date.now()}.png`;
        const written = await Filesystem.writeFile({
          path,
          data: await blobToBase64(blob),
          directory: Directory.Cache,
          recursive: true,
        });
        await Share.share({
          title: '语旅学习成果',
          text: `我完成了「${data.sceneTitle}」，跟读 ${data.practiceCount} 句。`,
          files: [written.uri],
          dialogTitle: '保存或分享成果卡',
        });
        setStatus('分享操作已结束。若需要留存，请在系统分享面板中选择保存到相册或文件。');
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `lingua-trip-${data.sceneTitle}.png`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setStatus('图片已交给浏览器下载，请在浏览器下载列表中确认。');
      }
    } catch {
      setError('保存或分享未完成，请重试；也可以直接截图保存上方成果卡。');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="成果分享卡" onClose={onClose}>
      {preview ? <img src={preview} alt={`${data.sceneTitle}学习成果卡，跟读${data.practiceCount}句，已学词汇${data.wordsCount}个`} className="mx-auto max-h-[58dvh] w-auto rounded-2xl shadow-card" /> : <div className="h-64 animate-pulse rounded-2xl bg-paper" />}
      <button type="button" onClick={saveOrShare} disabled={!blob || busy} className="mt-4 min-h-12 w-full rounded-2xl bg-primary py-3.5 text-sm font-bold text-white shadow-float disabled:opacity-60">
        {busy ? '正在处理图片…' : native ? '分享 / 保存成果卡' : '保存成果卡'}
      </button>
      <p className="mt-2 text-center text-xs leading-relaxed text-ink/60">{native ? '将打开系统分享面板，不会自动发送给任何人。' : '浏览器会下载 PNG 图片，不会自动上传。'}</p>
      {status && <p role="status" className="mt-2 text-center text-xs text-green-700">{status}</p>}
      {error && <p role="alert" className="mt-2 text-center text-xs text-coral-dark">{error}</p>}
    </Modal>
  );
}
