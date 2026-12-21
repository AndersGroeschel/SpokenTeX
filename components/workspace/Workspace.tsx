'use client';
// The SpokenTeX workspace: a numbered sheet of equations, the equation being dictated,
// and an optional commands panel. Design notes: docs/design.md.
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { cleanInterim } from '@/lib/spokentex';
import { initialState, reducer, type Action } from '@/lib/workspace/state';
import { download, entryTex, toLatexDocument, toMarkdown } from '@/lib/workspace/export';
import { readStored, useStored, writeStored } from './useStored';
import { useSpeech } from './useSpeech';
import { Sheet } from './Sheet';
import { Composer } from './Composer';
import { CommandsList } from './CommandsList';
import { PhraseGuide } from './PhraseGuide';
import { Menu } from './Menu';
import { CloseIcon, ListIcon, Logo, SettingsIcon } from './icons';
import { btn, btnDark, menuItem } from './ui';

const KEYS = { board: 'spokentex.board.v1', title: 'spokentex.title', scale: 'spokentex.scale', lang: 'spokentex.lang', caps: 'spokentex.keepCaps' };
const SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
const LANGS = [['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['en-IN', 'English (India)'], ['en-AU', 'English (Australia)']];

export default function Workspace() {
  const [doc, rawDispatch] = useReducer(reducer, undefined, () => initialState(readStored(KEYS.board, [])));
  const [title, setTitle] = useStored(KEYS.title, 'Untitled');
  const [scale, setScale] = useStored(KEYS.scale, 1);
  const [lang, setLang] = useStored(KEYS.lang, 'en-US');
  const [keepCaps, setKeepCaps] = useStored(KEYS.caps, false);
  const [pend, setPend] = useState('');
  const [interim, setInterim] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [announce, setAnnounce] = useState('');

  useEffect(() => writeStored(KEYS.board, doc.entries.map(e => ({ spoken: e.spoken, keep: e.keep }))), [doc.entries]);

  // The composer is pinned to the bottom; keep a newly added equation in view just above it.
  const lastCount = useRef(doc.entries.length);
  useEffect(() => {
    if (doc.entries.length > lastCount.current) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    lastCount.current = doc.entries.length;
  }, [doc.entries.length]);

  // Announce new equations to screen readers.
  const dispatch = useCallback((a: Action) => rawDispatch(a), []);
  const count = doc.entries.length;
  const [seen, setSeen] = useState(count);
  if (count !== seen) { setSeen(count); if (count > seen) setAnnounce(`Equation ${count} added.`); }

  const speech = useSpeech(lang, {
    onFinal: text => dispatch({ type: 'speech', text, keepCaps }),
    onInterim: text => setInterim(cleanInterim(text)),
  });

  const [toast, setToast] = useState('');
  const copy = (text: string, done = 'Copied') => navigator.clipboard.writeText(text).then(() => setToast(done), () => setToast('Copy failed'));
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 1800); return () => clearTimeout(t); }, [toast]);

  const stepScale = (d: number) => setScale(s => SCALES[Math.max(0, Math.min(SCALES.length - 1, SCALES.indexOf(s) + d))] ?? 1);

  return (
    <div className="flex min-h-dvh flex-col" style={{ '--math-scale': scale } as React.CSSProperties}>
      <header className="flex items-center gap-2 border-b border-line bg-white px-4 py-3 sm:gap-4 sm:px-6">
        <div className="flex items-center gap-2.5"><Logo /><span className="text-lg font-bold max-sm:sr-only">SpokenTeX</span></div>
        <span className="text-[#9aa3b0] max-sm:hidden" aria-hidden="true">/</span>
        <input aria-label="Title" value={title} onChange={e => setTitle(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-lg px-1.5 text-lg font-semibold hover:bg-ground focus:bg-ground sm:max-w-sm" />
        <span className="flex-1 max-sm:hidden" />
        <div role="group" aria-label="Math size" className="flex overflow-hidden rounded-[10px] border border-control">
          <button type="button" aria-label="Smaller math" onClick={() => stepScale(-1)} className="h-11 w-10 sm:w-11 bg-white text-[15px] font-semibold hover:bg-ground">A−</button>
          <button type="button" aria-label="Larger math" onClick={() => stepScale(1)} className="h-11 w-10 sm:w-11 border-l border-control bg-white text-[19px] font-semibold hover:bg-ground">A+</button>
        </div>
        <button type="button" aria-expanded={doc.commandsOpen} aria-controls="commands"
          onClick={() => dispatch({ type: 'commands', open: !doc.commandsOpen })}
          className={btn + ' font-semibold max-lg:hidden ' + (doc.commandsOpen ? 'border-[#9db6ea] bg-accent-soft' : '')}>
          <ListIcon />Commands
        </button>
        <Menu ariaLabel="Settings" label={<SettingsIcon />} buttonClass={btn + ' px-0'}>
          {() => (
            <div className="flex flex-col gap-3 p-2">
              <label className="flex flex-col gap-1.5 text-sm font-medium">Speech language
                <select value={lang} onChange={e => setLang(e.target.value)} className="h-11 rounded-[10px] border border-control bg-white px-2.5 text-[15px]">
                  {LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label className="flex min-h-11 items-center gap-3 text-[15px]">
                <input type="checkbox" checked={keepCaps} onChange={e => setKeepCaps(e.target.checked)} className="h-5 w-5 accent-accent" />
                Keep capital letters as heard
              </label>
            </div>
          )}
        </Menu>
        <Menu label={<>Export<span className="max-sm:hidden">&nbsp;LaTeX</span></>} buttonClass={btnDark + ' max-sm:px-3'}>
          {close => (
            <div className="flex flex-col">
              <button type="button" className={menuItem} onClick={() => { copy(doc.entries.map(entryTex).join('\n\n'), 'LaTeX copied'); close(); }}>Copy all</button>
              <button type="button" className={menuItem} onClick={() => { download(fileName(title, 'tex'), toLatexDocument(doc.entries), 'text/plain'); close(); }}>Download .tex</button>
              <button type="button" className={menuItem} onClick={() => { download(fileName(title, 'md'), toMarkdown(doc.entries), 'text/markdown'); close(); }}>Download .md</button>
              <hr className="my-1 border-line" />
              <button type="button" className={menuItem + ' text-warn-ink'} disabled={!count} onClick={() => { dispatch({ type: 'eraseAll' }); close(); }}>Erase all equations</button>
            </div>
          )}
        </Menu>
      </header>

      <div className={'mx-auto flex w-full flex-1 flex-wrap items-start gap-6 p-3 sm:p-6 ' + (doc.commandsOpen ? 'max-w-[1440px]' : 'max-w-[1080px]')}>
        <main className="flex min-w-0 flex-[999_1_640px] flex-col gap-4 self-stretch">
          <Sheet entries={doc.entries} selectedId={doc.selectedId} canEdit={!doc.words.length} dispatch={dispatch} onCopy={t => copy(t, 'LaTeX copied')} />
          <Composer doc={doc} number={count + 1} pend={pend} setPend={setPend} interim={interim} keepCaps={keepCaps}
            dispatch={dispatch} speech={speech} onShowPhrases={() => setGuideOpen(true)} />
        </main>
        {doc.commandsOpen && (
          <aside id="commands" aria-labelledby="commands-title"
            className="sticky top-6 flex max-h-[calc(100dvh-48px)] min-w-0 max-w-[380px] flex-[1_1_340px] flex-col gap-4 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-5 max-lg:hidden">
            <div className="flex items-center justify-between">
              <h2 id="commands-title" className="m-0 text-base font-semibold">Commands</h2>
              <button type="button" className={btn + ' border-0'} aria-label="Hide commands" onClick={() => dispatch({ type: 'commands', open: false })}><CloseIcon /></button>
            </div>
            <CommandsList onShowPhrases={() => setGuideOpen(true)} />
          </aside>
        )}
      </div>

      <PhraseGuide open={guideOpen} onClose={() => setGuideOpen(false)}
        onInsert={w => { dispatch({ type: 'insert', words: w }); setGuideOpen(false); }} />
      <div className="sr-only" aria-live="polite">{announce}</div>
      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-[15px] font-medium text-white">{toast}</div>}
    </div>
  );
}

function fileName(title: string, ext: string) {
  const base = title.trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').toLowerCase() || 'equations';
  return `${base}.${ext}`;
}
