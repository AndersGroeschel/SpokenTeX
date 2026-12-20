import { describe, expect, test } from 'vitest';
import katex from 'katex';
import { convert, PH } from '../lib/spokentex';
import { CORPUS } from './corpus';

const PHRASES = Object.keys(PH).sort();

function katexError(tex: string): string | null {
  try { katex.renderToString(tex, { throwOnError: true, strict: false }); return null; }
  catch (e) { return (e as Error).message; }
}

describe('lexicon', () => {
  test('phrases are lowercase words separated by single spaces', () => {
    const bad = PHRASES.filter(p => !/^[a-z']+( [a-z']+)*$/.test(p));
    expect(bad).toEqual([]);
  });

  test('phrases are at most 8 words (the tokenizer window)', () => {
    expect(PHRASES.filter(p => p.split(' ').length > 8)).toEqual([]);
  });

  // Every phrase alone, between operands, and followed by "of": the output must be TeX KaTeX accepts.
  test('every phrase produces valid TeX in context', () => {
    const inputs = [...CORPUS, ...PHRASES.flatMap(p => [p, 'x ' + p + ' y', 'a plus ' + p + ' of b'])];
    const bad = inputs
      .map(s => { const t = convert(s).tex; const err = katexError(t); return err && `${s}  =>  ${t}  (${err.slice(0, 60)})`; })
      .filter(Boolean);
    expect(bad).toEqual([]);
  });
});
