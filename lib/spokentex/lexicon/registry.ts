// The keyword registry. Lexicon modules call def() and friends at import time.
import type { KwDef, KwProps } from '../types';

/** Keyword name -> definition. */
export const KW: Record<string, KwDef> = {};
/** Spoken phrase (lowercase, single-spaced) -> keyword name. */
export const PH: Record<string, string> = {};
export function def(phrases: string[], name: string, props: KwProps = {}): void {
  if (KW[name]) throw new Error(`SpokenTeX lexicon: keyword "${name}" defined twice`);
  KW[name] = { name, ...props };
  for (const p of phrases) {
    if (PH[p]) throw new Error(`SpokenTeX lexicon: phrase "${p}" claimed by both "${PH[p]}" and "${name}"`);
    PH[p] = name;
  }
}

// Shorthands for the common keyword shapes.
export const rel = (ph: string[], n: string, tex: string) => def(ph, n, { rel: ' ' + tex + ' ' });
/** A symbol or constant with fixed TeX. */
export const sym = (ph: string[], n: string, tex: string) => def(ph, n, { atom: true, atomTex: tex, kind: 'sym' });
/** A named equation: the whole formula appears. */
export const equation = (ph: string[], n: string, tex: string) => def(ph, n, { atom: true, atomTex: tex, kind: 'eq' });
/** A physical quantity that can be applied ("pressure of t"). */
export const quantity = (ph: string[], n: string, tex: string) => def(ph, n, { atom: true, atomTex: tex, kind: 'var', callable: true });
/** A unit, written after its number with a thin space. */
export const unit = (ph: string[], n: string, tex: string) => def(ph, n, { post: 'raw', arg: '\\,' + tex });
export const fn = (ph: string[], n: string, tex: string, extra: KwProps = {}) => def(ph, n, { atom: true, func: true, tex, ...extra });
export const bigint = (ph: string[], n: string, tex: string) => def(ph, n, { atom: true, sp: 'int', tex });
export const matrix = (ph: string[], n: string, env: string) => def(ph, n, { atom: true, sp: 'matrix', env });
