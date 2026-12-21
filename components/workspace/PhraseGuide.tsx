import { useEffect, useMemo, useRef, useState } from 'react';
import { convert } from '@/lib/spokentex';
import { COMMANDS, PHRASE_TOPICS, STRUCTURE } from '@/lib/workspace/phrases';
import { Tex } from './Tex';
import { CloseIcon, SearchIcon } from './icons';
import { btn } from './ui';

const TABS = [...PHRASE_TOPICS.map(t => t.name), 'Commands'];

/** "What can I say?": every example is rendered by the real parser, so it can't drift. */
export function PhraseGuide({ open, onClose, onInsert }: { open: boolean; onClose(): void; onInsert(words: string[]): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState(TABS[0]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const q = query.trim().toLowerCase();
  const phrases = useMemo(() => {
    const pool = q ? PHRASE_TOPICS.flatMap(t => t.phrases) : PHRASE_TOPICS.find(t => t.name === tab)?.phrases || [];
    return pool.filter(p => !q || p.includes(q)).map(p => ({ say: p, tex: convert(p).tex }));
  }, [tab, q]);
  const commands = [...COMMANDS, ...STRUCTURE].filter(c => !q || c.say.includes(q) || c.does.includes(q));
  const showCommands = q ? commands.length > 0 : tab === 'Commands';

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="guide-title"
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-[760px] border-0 border-l border-line bg-white p-0 text-ink backdrop:bg-[rgba(18,24,38,.35)]">
      <div className="flex flex-col gap-5 p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <h2 id="guide-title" className="m-0 flex-1 text-2xl font-bold">What can I say?</h2>
          <button type="button" className={btn} aria-label="Close" onClick={onClose}><CloseIcon /></button>
        </div>
        <label className="flex h-13 items-center gap-2.5 rounded-xl border border-control px-4 focus-within:outline-2 focus-within:outline-accent">
          <SearchIcon />
          <span className="sr-only">Search phrases</span>
          <input type="search" placeholder="Search" value={query} onChange={e => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-base outline-none" />
        </label>
        {!q && (
          <div role="tablist" aria-label="Topics" className="flex flex-wrap gap-2">
            {TABS.map(t => (
              <button key={t} type="button" role="tab" aria-selected={t === tab} onClick={() => setTab(t)}
                className={'h-11 rounded-full px-4 text-[15px] ' + (t === tab ? 'bg-ink font-semibold text-white' : 'border border-control bg-white font-medium')}>
                {t}
              </button>
            ))}
          </div>
        )}
        {(q || tab !== 'Commands') && phrases.length > 0 && (
          <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-[14px] border border-line">
            <thead>
              <tr className="bg-[#f7f8fa] text-left text-[13px] font-semibold text-muted">
                <th className="px-4 py-3 font-semibold">Say</th><th className="px-4 py-3 font-semibold">You get</th><th><span className="sr-only">Insert</span></th>
              </tr>
            </thead>
            <tbody>
              {phrases.map(p => (
                <tr key={p.say}>
                  <td className="border-t border-[#eceef2] px-4 py-2 font-mono text-[15px]">{p.say}</td>
                  <td className="border-t border-[#eceef2] px-4 py-2"><Tex tex={p.tex} className="math math-guide overflow-x-auto" /></td>
                  <td className="border-t border-[#eceef2] px-3 py-2 text-right">
                    <button type="button" className={btn} aria-label={`Insert “${p.say}”`} onClick={() => onInsert(p.say.split(' '))}>Insert</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {showCommands && (
          <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 rounded-[14px] border border-line p-5 text-[15px]">
            {commands.map(c => (
              <div key={c.say} className="contents"><dt className="font-mono font-medium">{c.say}</dt><dd className="m-0 text-muted">{c.does}</dd></div>
            ))}
          </dl>
        )}
        {q && !phrases.length && !commands.length && <p className="m-0 text-muted">No matches.</p>}
      </div>
    </dialog>
  );
}
