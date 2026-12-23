import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useStore } from '../store';

export default function Settings() {
  const app = useStore((state) => state.app);
  const setName = useStore((state) => state.setName);
  const toggleMotion = useStore((state) => state.toggleMotion);
  const resetAll = useStore((state) => state.resetAll);
  const [name, setNameInput] = useState(app.name);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportStatus, setExportStatus] = useState('');

  useEffect(() => setNameInput(app.name), [app.name]);

  const saveName = () => {
    setName(name);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const exportData = async () => {
    const json = JSON.stringify({ app: 'LinguaTrip', version: 1, exportedAt: new Date().toISOString(), data: app }, null, 2);
    setExportStatus('');
    try {
      if (Capacitor.isNativePlatform()) {
        const written = await Filesystem.writeFile({
          path: 'share/lingua-trip-backup.json',
          data: json,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
          recursive: true,
        });
        await Share.share({ title: '语旅学习记录', files: [written.uri], dialogTitle: '保存或分享学习记录' });
        setExportStatus('分享操作已结束，请在系统面板中选择保存位置。');
      } else {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `lingua-trip-backup-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setExportStatus('文件已交给浏览器下载。');
      }
    } catch {
      setExportStatus('导出未完成，请重试。');
    }
  };

  return (
    <div className="min-h-dvh px-5 pb-32 pt-8 safe-top">
      <header>
        <h1 className="text-2xl font-bold text-ink">我的与设置</h1>
        <p className="mt-1 text-sm text-ink/70">无需账号，学习数据留在本机</p>
      </header>

      <section className="mt-6 rounded-3xl bg-white p-5 shadow-card" aria-labelledby="profile-title">
        <h2 id="profile-title" className="font-bold text-ink">旅行者昵称</h2>
        <label htmlFor="settings-name" className="mt-3 block text-xs text-ink/70">显示在首页和成果护照中，最多 20 个字符</label>
        <div className="mt-2 flex gap-2">
          <input id="settings-name" value={name} onChange={(event) => { setNameInput(event.target.value); setSaved(false); }} maxLength={20} className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-line px-4 text-sm outline-none focus:border-primary" />
          <button type="button" onClick={saveName} className="min-h-12 rounded-2xl bg-primary px-5 text-sm font-bold text-white">保存</button>
        </div>
        {saved && <p role="status" className="mt-2 text-xs text-green-700">昵称已保存。</p>}
      </section>

      <section className="mt-4 rounded-3xl bg-white p-5 shadow-card" aria-labelledby="experience-title">
        <h2 id="experience-title" className="font-bold text-ink">使用体验</h2>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div><p className="text-sm font-semibold text-ink">减少动态效果</p><p className="mt-1 text-xs text-ink/60">关闭浮动、弹跳等动画；系统减少动态设置也会自动生效</p></div>
          <button type="button" role="switch" aria-checked={app.reducedMotion} aria-label="减少动态效果" onClick={toggleMotion} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${app.reducedMotion ? 'bg-primary' : 'bg-line'}`}><span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${app.reducedMotion ? 'translate-x-7' : 'translate-x-1'}`} /></button>
        </div>
      </section>

      <section className="mt-4 rounded-3xl bg-white p-5 shadow-card" aria-labelledby="data-title">
        <h2 id="data-title" className="font-bold text-ink">本机数据</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">已学词汇 {app.passport.wordsMastered.length} 个，完成课程 {app.passport.totalDialogs} 次，复习 {app.reviewSessions} 轮。清除应用数据或卸载应用会删除这些记录。</p>
        <button type="button" onClick={exportData} className="mt-4 min-h-12 w-full rounded-2xl bg-skyblue-soft py-3 text-sm font-bold text-skyblue-dark">导出学习记录（JSON）</button>
        {exportStatus && <p role="status" className="mt-2 text-xs text-ink/70">{exportStatus}</p>}
        {!confirmReset ? (
          <button type="button" onClick={() => setConfirmReset(true)} className="mt-2 min-h-12 w-full rounded-2xl bg-paper py-3 text-sm font-semibold text-coral-dark">清除本机学习数据</button>
        ) : (
          <div className="mt-3 rounded-2xl bg-coral-soft p-4">
            <p className="text-sm font-semibold text-ink">确定清除全部进度、复习记录和昵称吗？此操作无法撤销。</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setConfirmReset(false)} className="min-h-11 flex-1 rounded-xl bg-white py-2 text-sm font-semibold text-ink">取消</button>
              <button type="button" onClick={resetAll} className="min-h-11 flex-1 rounded-xl bg-coral-dark py-2 text-sm font-semibold text-white">确认清除</button>
            </div>
          </div>
        )}
      </section>

      <section className="mt-4 rounded-3xl bg-white p-5 shadow-card" aria-labelledby="privacy-title">
        <h2 id="privacy-title" className="font-bold text-ink">隐私与权限</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/70">
          <li>不要求注册，不收集姓名、联系方式、位置或通讯录。</li>
          <li>不录音，不申请麦克风权限，不进行自动发音评分。</li>
          <li>无广告、无埋点统计、无第三方分析 SDK。</li>
          <li>学习进度仅存本机；成果卡只在你主动操作时保存或分享。</li>
          <li>语音示范调用设备语音服务；部分系统语音可能依赖网络，具体以设备设置为准。</li>
        </ul>
        <a href="./privacy.html" className="mt-3 inline-block min-h-11 py-3 text-sm font-semibold text-skyblue-dark underline">查看完整隐私政策</a>
      </section>

      <section className="mt-4 rounded-3xl bg-white p-5 text-center shadow-card">
        <p className="font-display font-bold text-ink">LinguaTrip 语旅</p>
        <p className="mt-1 text-xs text-ink/60">版本 1.0.0 · 3 种语言 · 9 个场景</p>
        <a href="https://github.com/yuan-Sec/lingua-trip/issues" target="_blank" rel="noreferrer" className="mt-2 inline-block min-h-11 py-3 text-sm font-semibold text-skyblue-dark underline">问题反馈与功能建议</a>
      </section>
    </div>
  );
}
