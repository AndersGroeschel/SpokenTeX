import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/** A button that opens a small panel below it. Closes on Escape or a click outside. */
export function Menu({ label, buttonClass, ariaLabel, align = 'right', children }: {
  label: ReactNode; buttonClass: string; ariaLabel?: string; align?: 'left' | 'right';
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <div ref={root} className="relative">
      <button type="button" className={buttonClass} aria-label={ariaLabel} aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
        {label}
      </button>
      {open && (
        <div id={id} className={`absolute top-full z-20 mt-2 min-w-60 rounded-xl border border-line bg-white p-2 shadow-lg ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
