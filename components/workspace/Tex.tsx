import { useMemo } from 'react';
import katex from 'katex';

/** Display-mode TeX, left aligned. Bad TeX renders in red instead of throwing. */
export function Tex({ tex, className }: { tex: string; className?: string }) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: true, fleqn: true, throwOnError: false, strict: false }),
    [tex],
  );
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
