import { COMMANDS, REFERENCE, type Command } from '@/lib/workspace/phrases';

const h3 = 'm-0 text-[13px] font-semibold text-muted';

const Rows = ({ list }: { list: Command[] }) => (
  <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 text-sm">
    {list.map(c => (
      <div key={c.say} className="contents">
        <dt className="font-mono font-medium">{c.say}</dt>
        <dd className="m-0 text-muted">{c.does}</dd>
      </div>
    ))}
  </dl>
);

/** The commands reference: editing commands, then a cheat sheet of things to say by topic. */
export function CommandsList({ onShowPhrases }: { onShowPhrases(): void }) {
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2.5">
        <h3 className={h3}>Editing</h3>
        <Rows list={COMMANDS} />
      </section>
      {REFERENCE.map(sec => (
        <section key={sec.name} className="flex flex-col gap-2 border-t border-line pt-4">
          <h3 className={h3}>{sec.name}</h3>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 font-mono text-[13.5px] leading-snug [text-wrap:pretty]">
            {sec.lines.map(l => (
              <li key={l.say}>
                {l.say.split(', ').map((p, i) => (
                  <span key={p}>{i > 0 && <span className="text-muted">, </span>}<b className="font-medium">{p}</b></span>
                ))}
                {l.note && <span className="font-sans text-muted"> · {l.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <button type="button" onClick={onShowPhrases} className="min-h-11 self-start text-sm font-semibold text-accent underline hover:text-accent-strong">
        Search all phrases
      </button>
    </div>
  );
}
