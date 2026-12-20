import { describe, expect, test } from 'vitest';
import { convert } from '../lib/spokentex';
import { CORPUS } from './corpus';

const tex = (s: string, keepCase = false) => convert(s, { keepCase }).tex;

// Readable examples: what a student says, and the TeX they should get.
const EXAMPLES: [string, string][] = [
  ['x squared plus 2 x', 'x^{2} + 2 x'],
  ['2 x over 3', '\\frac{2 x}{3}'],
  ['square root of x plus 1 end root', '\\sqrt{x + 1}'],
  ['e to the minus t over tau', 'e^{-\\frac{t}{\\tau}}'],
  ['x sub i j', 'x_{ij}'],
  ['n choose k', '\\binom{n}{k}'],
  ['integral from 0 to 1 of x squared dx', '\\int_{0}^{1} x^{2}\\,\\mathrm{d}x'],
  ['sum from n equals 1 to infinity of 1 over n squared', '\\sum_{n = 1}^{\\infty} \\frac{1}{n^{2}}'],
  ['limit as x approaches 0 of sine x over x', '\\lim_{x \\to 0} \\frac{\\sin x}{x}'],
  ['dy over dx', '\\frac{\\mathrm{d}y}{\\mathrm{d}x}'],
  ['matrix a next b row c next d end matrix', '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}'],
  ['3 by 3 matrix 1 0 0 0 1 0 0 0 1', '\\begin{bmatrix} 1 & 0 & 0 \\\\ 0 & 1 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix}'],
  ['f of x comma y', 'f\\left(x,\\,y\\right)'],
  ['twenty one plus 1,000', '21 + 1000'],
  ['3 point 1 4', '3.14'],
  ['fee plus sigh', '\\phi + \\psi'],
  ['temperature equals 300 kelvin', 'T = 300\\,\\mathrm{K}'],
  ['text because end text', '\\text{because}'],
  // regressions
  ['x comma y', 'x,\\; y'],                              // "\;" was emitted as ";"
  ['x such that y', 'x \\;\\text{s.t.}\\; y'],
  ['pressure of t', 'P\\left(t\\right)'],                 // physical quantities are callable
  ['a plus infinity of b', 'a + \\infty b'],             // was "\inftyb"
];

describe('convert', () => {
  test.each(EXAMPLES)('%s', (spoken, expected) => {
    expect(tex(spoken)).toBe(expected);
  });

  test('capital letters only with keepCase or "capital"', () => {
    expect(tex('A transpose')).toBe('a^{\\mathsf{T}}');
    expect(tex('A transpose', true)).toBe('A^{\\mathsf{T}}');
    expect(tex('capital a transpose')).toBe('A^{\\mathsf{T}}');
  });

  test('never throws, even on junk', () => {
    for (const s of ['', 'end', 'over over over', ')))', 'integral integral of', 'matrix next row row']) {
      expect(convert(s).ok).toBe(true);
    }
  });

  // Records today's output for the whole corpus. If a change to the parser alters any
  // of these, review the diff and run `npm test -- -u` to accept it.
  test('corpus snapshot', () => {
    expect(Object.fromEntries(CORPUS.map(s => [s, tex(s)]))).toMatchSnapshot();
  });
});
