// Next-word suggestions for the equation being dictated, from the structure that is still open.
import { tokenize, KW } from '@/lib/spokentex';

type Open = 'matrix' | 'cases' | 'begin' | 'root' | 'power';

const FOR_OPEN: Record<Open, string[]> = {
  matrix: ['next', 'row', 'end matrix'],
  cases: ['if', 'row', 'otherwise', 'end cases'],
  begin: ['end'],
  root: ['end root'],
  power: ['end power'],
};
const DEFAULT = ['squared', 'plus', 'over', 'end equation'];

/** The structures opened and not yet closed, innermost last. */
export function openStructures(words: string[]): Open[] {
  const stack: Open[] = [];
  const closeTo = (kinds: Open[]) => {
    for (let i = stack.length - 1; i >= 0; i--) if (kinds.includes(stack[i])) { stack.splice(i); return; }
  };
  for (const t of tokenize(words.join(' '))) {
    if (t.k !== 'kw') continue;
    const d = KW[t.v];
    if (d.sp === 'matrix') stack.push(t.v === 'cases' ? 'cases' : 'matrix');
    else if (d.sp === 'begin') stack.push('begin');
    else if (d.sp === 'sqrt' || d.sp === 'nroot') stack.push('root');
    else if (t.v === 'powof') stack.push('power');
    else if (t.v === 'endmatrix') closeTo(['matrix', 'cases']);
    else if (t.v === 'end') closeTo(['begin']);
    else if (t.v === 'endroot') closeTo(['root']);
    else if (t.v === 'endpower') closeTo(['power']);
  }
  return stack;
}

export function suggestNext(words: string[]): string[] {
  if (!words.length) return [];
  const open = openStructures(words);
  if (!open.length) return DEFAULT;
  // A root or power with a single-word argument needs no "end": still offer it.
  return [...FOR_OPEN[open[open.length - 1]], 'end equation'];
}
