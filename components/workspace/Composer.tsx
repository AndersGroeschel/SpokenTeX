import { useMemo, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { classifyWords, convert, type WordRole } from '@/lib/spokentex';
import type { Action, DocState } from '@/lib/workspace/state';
import { suggestNext } from '@/lib/workspace/suggest';
import { CommandsList } from './CommandsList';
import { Tex } from './Tex';
import { ChevronIcon, MicIcon, Waveform } from './icons';
import { btnLg, btnPrimary } from './ui';

const ROLE_CLASS: Record<WordRole, string> = {
  keyword: 'bg-accent-soft text-accent-ink',
  symbol: 'border border-[#d5d9e0] bg-white font-serif italic text-[1.15em]',
  text: 'border border-warn-line bg-warn-soft text-warn-ink',
  filler: 'text-muted',
};
const chip = 'inline-flex h-9 items-center rounded-lg px-2.5 text-[17px] font-medium';

export interface Speech { supported: boolean; listening: boolean; error: string; start(): void; stop(): void; }

export function Composer({ doc, number, pend, setPend, interim, keepCaps, dispatch, speech, onShowPhrases }: {
  doc: DocState; number: number; pend: string; setPend(v: string): void; interim: string; keepCaps: boolean;
  dispatch(a: Action): void; speech: Speech; onShowPhrases(): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { words, cur } = doc;
  const roles = useMemo(() => classifyWords(words, { keepCase: keepCaps || doc.typed }), [words, keepCaps, doc.typed]);
  const pending = (interim + ' ' + pend).trim().split(/\s+/).filter(Boolean);
  const live = [...words.slice(0, cur), ...pending, ...words.slice(cur)].join(' ');
  const tex = useMemo(() => (live ? convert(live, { keepCase: keepCaps || doc.typed }).tex : ''), [live, keepCaps, doc.typed]);
  const suggestions = useMemo(() => suggestNext(words), [words]);

  const focusCursor = () => requestAnimationFrame(() => input.current?.focus());
  const commitPend = () => {
    const w = pend.trim().split(/\s+/).filter(Boolean);
    if (w.length) dispatch({ type: 'insert', words: w });
    setPend('');
  };
  const act = (a: Action) => { commitPend(); dispatch(a); focusCursor(); };

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    const el = e.currentTarget, empty = !el.value;
    const atStart = empty || el.selectionStart === 0, atEnd = empty || el.selectionStart === el.value.length;
    const handled = () => e.preventDefault();
    if (e.key === 'Enter') { handled(); act({ type: 'commit', keepCaps }); }
    else if (e.key === 'ArrowLeft' && atStart) { handled(); act({ type: 'move', by: -1 }); }
    else if (e.key === 'ArrowRight' && atEnd) { handled(); act({ type: 'move', by: 1 }); }
    else if (e.key === 'Home' && empty) { handled(); act({ type: 'moveTo', index: 0 }); }
    else if (e.key === 'End' && empty) { handled(); act({ type: 'moveTo', index: words.length }); }
    else if (e.key === 'Backspace' && empty) { handled(); act({ type: 'backspace' }); }
    else if (e.key === 'Delete' && empty) { handled(); act({ type: 'forwardDelete' }); }
  }
  function onType(v: string) {
    if (/\s$/.test(v) && v.trim()) {
      dispatch({ type: 'insert', words: v.trim().split(/\s+/) });
      setPend('');
    } else setPend(v);
  }
  /** Click a word: the cursor goes to the nearer side of it. Click empty space: to the end. */
  function placeCursor(e: MouseEvent<HTMLDivElement>) {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-word]');
    if (e.target === input.current) return;
    e.preventDefault();
    let index = words.length;
    if (target) {
      const i = Number(target.dataset.word), r = target.getBoundingClientRect();
      index = e.clientX < r.left + r.width / 2 ? i : i + 1;
    }
    act({ type: 'moveTo', index });
  }

  const cursor = (
    <span className="inline-flex items-center">
      <input
        ref={input}
        aria-label="Cursor. Type words here; arrow keys move between words; Enter adds the equation."
        autoComplete="off" spellCheck={false}
        value={pend} onChange={e => onType(e.target.value)} onKeyDown={onKey} onBlur={commitPend}
        className="cursor-input h-9 bg-transparent px-1 text-[17px] outline-none"
        style={{ width: `${Math.max(1, pend.length + 1)}ch` }}
      />
      {interim && <span className={chip + ' border border-dashed border-[#b8bfca] italic text-[#6b7482]'}>{interim}…</span>}
    </span>
  );

  return (
    <section aria-label={`Equation ${number}, being written`}
      className="flex flex-col gap-4 rounded-2xl border-2 border-accent bg-white p-4 shadow-[0_10px_30px_rgba(18,24,38,.08),0_24px_0_0_var(--color-ground)] sticky bottom-2 mt-auto sm:bottom-6 sm:p-6">
      <div className="flex items-center gap-5">
        <span className="w-8 shrink-0 font-mono text-[15px] text-accent">({number})</span>
        <div className="flex min-h-24 min-w-0 flex-1 items-center overflow-x-auto" aria-live="polite">
          {tex ? <Tex tex={tex} className="math math-live" /> : <span className="text-lg text-muted">Start speaking</span>}
        </div>
      </div>

      <div role="group" aria-label="Words" onMouseDown={placeCursor}
        className="flex min-h-16 cursor-text flex-wrap items-center gap-2 rounded-xl border border-[#e3e6eb] bg-[#f7f8fa] p-3.5">
        {words.map((w, i) => (
          <span key={i} className="contents">
            {i === cur && cursor}
            <span data-word={i} className={chip + ' ' + ROLE_CLASS[roles[i]]}>{w}</span>
          </span>
        ))}
        {cur === words.length && cursor}
      </div>

      {(suggestions.length > 0 || doc.lastFix) && (
        <div className="flex flex-wrap items-center gap-2">
          {suggestions.map(s => (
            <button key={s} type="button" onClick={() => act({ type: 'speech', text: s, keepCaps })}
              className="inline-flex h-11 items-center rounded-lg border border-[#d5d9e0] bg-white px-3 text-[16px] font-medium hover:border-accent">{s}</button>
          ))}
          {doc.lastFix && (
            <span className="ml-auto flex items-center gap-2">
              <span className="text-[15px]">“{doc.lastFix.heard}” → <b>{doc.lastFix.shown}</b></span>
              <button type="button" onClick={() => act({ type: 'useHeard' })}
                className="h-11 rounded-[10px] border border-warn-line bg-warn-soft px-3.5 text-[15px] font-medium text-warn-ink">Use “{doc.lastFix.heard}”</button>
            </span>
          )}
        </div>
      )}

      <details className="group rounded-xl border border-line px-3.5 lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[15px] font-semibold">
          Commands<span className="rotate-180 transition-transform group-open:rotate-0"><ChevronIcon /></span>
        </summary>
        <div className="max-h-[50dvh] overflow-y-auto overscroll-contain pb-3"><CommandsList onShowPhrases={onShowPhrases} /></div>
      </details>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-[#eceef2] pt-4">
        <button type="button" disabled={!speech.supported} onClick={speech.listening ? speech.stop : speech.start}
          className={'inline-flex h-14 items-center gap-2.5 rounded-full px-6 text-[17px] font-semibold text-white disabled:opacity-50 ' + (speech.listening ? 'bg-rec' : 'bg-accent')}>
          {speech.listening ? <Waveform live /> : <MicIcon />}{speech.listening ? 'Stop' : 'Start'}
        </button>
        <button type="button" className={btnLg} onClick={() => act({ type: 'backspace' })}>Delete word</button>
        <button type="button" className={btnLg} aria-label="Move cursor left one word" onClick={() => act({ type: 'move', by: -1 })}>←</button>
        <button type="button" className={btnLg} aria-label="Move cursor right one word" onClick={() => act({ type: 'move', by: 1 })}>→</button>
        <button type="button" className={btnLg} onClick={() => { setPend(''); dispatch({ type: 'clearBuffer' }); focusCursor(); }}>Start over</button>
        <button type="button" className={btnPrimary + ' ml-auto'} disabled={!words.length && !pend.trim()} onClick={() => act({ type: 'commit', keepCaps })}>Add ⏎</button>
      </div>
      {(!speech.supported || speech.error) && (
        <p role="status" className="m-0 text-sm text-warn-ink">
          {speech.error || 'Speech recognition isn’t available in this browser. Type at the cursor instead.'}
        </p>
      )}
    </section>
  );
}
