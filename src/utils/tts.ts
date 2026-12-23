import type { LangId } from '../types';

export const TTS_LANG: Record<LangId, string> = {
  ja: 'ja-JP',
  ko: 'ko-KR',
  en: 'en-GB',
};

function waitForVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isSupport()) return Promise.resolve([]);
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => {
      window.speechSynthesis.removeEventListener('voiceschanged', onVoices);
      resolve(window.speechSynthesis.getVoices());
    }, 900);
    const onVoices = () => {
      window.clearTimeout(timeout);
      window.speechSynthesis.removeEventListener('voiceschanged', onVoices);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', onVoices);
  });
}

export async function speak(text: string, langKey: LangId): Promise<boolean> {
  if (!isSupport() || !text.trim()) return false;
  const voices = await waitForVoices();

  return new Promise((resolve) => {
    let settled = false;
    const finish = (spoken: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      resolve(spoken);
    };
    const timeout = window.setTimeout(() => {
      window.speechSynthesis.cancel();
      finish(false);
    }, 12000);

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = TTS_LANG[langKey];
      utterance.rate = 0.82;
      utterance.pitch = 1;
      const voice =
        voices.find((item) => item.lang === utterance.lang && item.localService) ||
        voices.find((item) => item.lang === utterance.lang) ||
        voices.find((item) => item.lang.startsWith(utterance.lang.slice(0, 2)) && item.localService) ||
        voices.find((item) => item.lang.startsWith(utterance.lang.slice(0, 2)));
      if (voice) utterance.voice = voice;
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      finish(false);
    }
  });
}

export function stopSpeaking(): void {
  if (isSupport()) window.speechSynthesis.cancel();
}

export function isSupport(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
