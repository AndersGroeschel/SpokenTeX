import { COMMANDS, STRUCTURE, type Command } from '@/lib/workspace/phrases';

const Rows = ({ list }: { list: Command[] }) => (
  <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2.5 text-sm">
    {list.map(c => (
      <div key={c.say} className="contents">
        <dt className="font-mono font-medium">{c.say}</dt>
        <dd className="m-0 text-muted">{c.does}</dd>
      </div>
    ))}
  </dl>
);

export function CommandsList({ onShowPhrases }: { onShowPhrases(): void }) {
  return (
    <div className="flex flex-col gap-4">
      <Rows list={COMMANDS} />
      <h3 className="m-0 text-sm font-semibold text-muted">Structure</h3>
      <Rows list={STRUCTURE} />
      <button type="button" onClick={onShowPhrases} className="min-h-11 self-start text-sm font-semibold text-accent underline hover:text-accent-strong">
        All math phrases
      </button>
    </div>
  );
}
