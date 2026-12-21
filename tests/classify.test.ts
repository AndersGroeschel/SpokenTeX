import { describe, expect, test } from 'vitest';
import { classifyWords } from '../lib/spokentex';

const roles = (s: string) => classifyWords(s.split(' '));

describe('classifyWords', () => {
  test('keywords, symbols and plain words', () => {
    expect(roles('x squared plus 2 hello')).toEqual(['symbol', 'keyword', 'keyword', 'symbol', 'text']);
  });
  test('every word of a phrase is a keyword', () => {
    expect(roles('square root of x')).toEqual(['keyword', 'keyword', 'keyword', 'symbol']);
  });
  test('Greek letters and differentials are symbols; filler is marked', () => {
    expect(roles('the alpha dx')).toEqual(['filler', 'symbol', 'symbol']);
  });
  test('text literal', () => {
    expect(roles('text because end text')).toEqual(['text', 'text', 'keyword', 'keyword']);
  });
});
