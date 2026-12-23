import { useEffect, useMemo, useState } from 'react';
import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useStore } from './store';
import { SCENARIOS } from './data/scenarios';
import { LANGUAGES } from './data/cities';
import type { Scenario, ShareCardData } from './types';
import type { TabId } from './components/BottomNav';
import BottomNav from './components/BottomNav';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import SpiritsPage from './pages/Spirits';
import PassportPage from './pages/Passport';
import Settings from './pages/Settings';
import DialoguePage from './pages/Dialogue';
import ReviewModal from './pages/Review';
import ShareCard from './pages/ShareCard';
import { buildShareData, daySince } from './utils/share';
import { stopSpeaking } from './utils/tts';

export default function App() {
  const app = useStore((state) => state.app);
  const touchActivity = useStore((state) => state.touchActivity);
  const [view, setView] = useState<TabId>('home');
  const [activeScene, setActiveScene] = useState<Scenario | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [shareData, setShareData] = useState<ShareCardData | null>(null);
  const langInfo = useMemo(() => LANGUAGES.find((item) => item.id === app.lang) ?? LANGUAGES[0], [app.lang]);

  useEffect(() => { touchActivity(); }, [touchActivity]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', app.reducedMotion);
    return () => document.documentElement.classList.remove('reduce-motion');
  }, [app.reducedMotion]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = NativeApp.addListener('backButton', () => {
      if (shareData) setShareData(null);
      else if (reviewOpen) setReviewOpen(false);
      else if (activeScene) { stopSpeaking(); setActiveScene(null); }
      else if (view !== 'home') setView('home');
      else void NativeApp.minimizeApp();
    });
    return () => { void listener.then((handle) => handle.remove()); };
  }, [shareData, reviewOpen, activeScene, view]);

  const startScene = (sceneId: string) => {
    const scene = SCENARIOS.find((item) => item.id === sceneId);
    if (!scene) return;
    setReviewOpen(false);
    setShareData(null);
    setActiveScene(scene);
  };

  const openShareFromPassport = () => {
    setShareData(buildShareData({
      langName: langInfo.name,
      sceneTitle: '我的能力护照',
      sceneEmoji: '🛂',
      practiceCount: app.passport.practiceCount,
      day: daySince(app.firstUseDate),
      wordsCount: app.passport.wordsMastered.length,
      spiritsCount: app.passport.spiritsCollected.length,
    }));
  };

  const openSceneShare = (practiceCount: number) => {
    if (!activeScene) return;
    setShareData(buildShareData({
      langName: langInfo.name,
      sceneTitle: activeScene.title,
      sceneEmoji: activeScene.emoji,
      practiceCount,
      day: daySince(app.firstUseDate),
      wordsCount: app.passport.wordsMastered.length,
      spiritsCount: app.passport.spiritsCollected.length,
    }));
  };

  if (!app.onboarded) {
    return <Onboarding onPick={(_lang, sceneId) => startScene(sceneId)} />;
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md">
      <main>
        {view === 'home' && <Home onStart={startScene} onReview={() => setReviewOpen(true)} />}
        {view === 'spirits' && <SpiritsPage onLearn={startScene} />}
        {view === 'passport' && <PassportPage onShare={openShareFromPassport} />}
        {view === 'settings' && <Settings />}
      </main>
      <BottomNav current={view} onChange={setView} />

      {activeScene && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-paper">
          <DialoguePage scene={activeScene} onExit={() => { stopSpeaking(); setActiveScene(null); }} onShare={openSceneShare} />
        </div>
      )}
      {reviewOpen && <ReviewModal onClose={() => setReviewOpen(false)} />}
      {shareData && <ShareCard data={shareData} onClose={() => setShareData(null)} />}
    </div>
  );
}
