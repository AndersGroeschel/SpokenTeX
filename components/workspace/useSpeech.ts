// The browser's Web Speech API, kept running until the user stops it.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

interface SpeechResultList {
  readonly length: number;
  [i: number]: { readonly isFinal: boolean; [j: number]: { readonly transcript: string } };
}
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: { resultIndex: number; results: SpeechResultList }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}
const noSubscribe = () => () => {};

export interface SpeechHandlers { onFinal(text: string): void; onInterim(text: string): void; }

const ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone blocked. Allow it for this page, then try again.',
  'service-not-allowed': 'Microphone blocked. Allow it for this page, then try again.',
  network: 'Speech service unreachable. Check your connection.',
};

export function useSpeech(lang: string, handlers: SpeechHandlers) {
  const supported = useSyncExternalStore(noSubscribe, () => !!recognitionCtor(), () => true);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const rec = useRef<Recognition | null>(null);
  const wantOn = useRef(false);
  const latest = useRef({ lang, handlers });
  useEffect(() => { latest.current = { lang, handlers }; });

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    wantOn.current = true;
    setError('');
    const r = new Ctor();
    rec.current = r;
    r.lang = latest.current.lang; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onstart = () => setListening(true);
    r.onresult = ev => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) latest.current.handlers.onFinal(res[0].transcript.trim());
        else interim += res[0].transcript;
      }
      latest.current.handlers.onInterim(interim);
    };
    r.onerror = ev => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') wantOn.current = false;
      if (ev.error !== 'aborted' && ev.error !== 'no-speech') setError(ERRORS[ev.error] || 'Speech error: ' + ev.error);
    };
    // Browsers end recognition after silence; restart until the user says stop.
    r.onend = () => {
      latest.current.handlers.onInterim('');
      if (wantOn.current) { try { r.lang = latest.current.lang; r.start(); return; } catch { /* fall through */ } }
      setListening(false);
    };
    try { r.start(); } catch (e) { setError('Could not start: ' + (e as Error).message); }
  }, []);

  const stop = useCallback(() => { wantOn.current = false; rec.current?.stop(); }, []);

  // A new language takes effect on the restart.
  useEffect(() => { if (wantOn.current) rec.current?.stop(); }, [lang]);

  useEffect(() => () => {
    wantOn.current = false;
    if (rec.current) { rec.current.onend = null; try { rec.current.abort(); } catch { /* already stopped */ } }
  }, []);

  return { supported, listening, error, start, stop };
}
