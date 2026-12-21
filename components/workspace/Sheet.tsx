import { useMemo } from 'react';
import type { Action, Entry } from '@/lib/workspace/state';
import { entryTex } from '@/lib/workspace/export';
import { Tex } from './Tex';
import { TrashIcon } from './icons';
import { btn } from './ui';

export function Sheet({ entries, selectedId, canEdit, dispatch, onCopy }: {
  entries: Entry[]; selectedId: number | null; canEdit: boolean;
  dispatch(a: Action): void; onCopy(tex: string): void;
}) {
  const rows = useMemo(() => entries.map(e => ({ e, tex: entryTex(e) })), [entries]);
  if (!rows.length) return null;
  return (
    <ol aria-label="Equations" className="m-0 list-none overflow-hidden rounded-2xl border border-line bg-white p-0">
      {rows.map(({ e, tex }, i) => {
        const selected = e.id === selectedId;
        return (
          <li key={e.id} className={'border-line [&+&]:border-t ' + (selected ? 'bg-selected' : '')}>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-7 sm:py-4">
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`Equation ${i + 1}`}
                onClick={() => dispatch({ type: 'select', id: selected ? null : e.id })}
                className="flex min-w-0 flex-1 items-center gap-5 rounded-lg text-left"
              >
                <span className={'w-8 shrink-0 font-mono text-[15px] ' + (selected ? 'text-accent' : 'text-muted')}>({i + 1})</span>
                <Tex tex={tex} className="math min-w-0 flex-1 overflow-x-auto" />
              </button>
              {selected && (
                <div className="flex gap-2">
                  <button type="button" className={btn} disabled={!canEdit} title={canEdit ? undefined : 'Add or clear the current equation first'}
                    onClick={() => dispatch({ type: 'edit', id: e.id })}>Edit by voice</button>
                  <button type="button" className={btn} onClick={() => onCopy(tex)}>Copy LaTeX</button>
                  <button type="button" className={btn} aria-label={`Delete equation ${i + 1}`} onClick={() => dispatch({ type: 'delete', id: e.id })}><TrashIcon /></button>
                </div>
              )}
            </div>
            {selected && (
              <code className="mx-4 mb-4 block overflow-x-auto whitespace-pre rounded-lg border border-[#d3dcf0] bg-white px-3.5 py-2.5 font-mono text-sm sm:ml-[80px] sm:mr-7">{tex}</code>
            )}
          </li>
        );
      })}
    </ol>
  );
}
