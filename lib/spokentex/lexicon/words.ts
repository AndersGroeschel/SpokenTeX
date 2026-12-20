// Word-level tables used by the tokenizer: Greek letters, recognizer mishearings,
// number words, filler words and typed symbols.

export const GREEK = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu',
  'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'chi', 'psi', 'omega'];

/** Greek letters with a distinct uppercase TeX command. */
export const GREEK_UP: Record<string, string> = { gamma: '\\Gamma', delta: '\\Delta', theta: '\\Theta', lambda: '\\Lambda', xi: '\\Xi',
  pi: '\\Pi', sigma: '\\Sigma', upsilon: '\\Upsilon', phi: '\\Phi', psi: '\\Psi', omega: '\\Omega' };

/** What speech recognizers write instead of Greek letter names. */
export const GREEK_ALIASES: Record<string, string> = {
  lamda: 'lambda', mew: 'mu', moo: 'mu', fi: 'phi', fie: 'phi', fye: 'phi', fee: 'phi', bye: 'phi', thigh: 'phi', thy: 'phi', fy: 'phi',
  pie: 'pi', sigh: 'psi', psy: 'psi', sai: 'psi', zai: 'xi', ksi: 'xi', ksai: 'xi', knew: 'nu', new: 'nu', kai: 'chi', kye: 'chi',
  ki: 'chi', tao: 'tau', tow: 'tau', alfa: 'alpha', bayta: 'beta', baita: 'beta', zayta: 'zeta', ayta: 'eta', eata: 'eta',
  thayta: 'theta', tayta: 'theta', capa: 'kappa', roe: 'rho', ro: 'rho', omiga: 'omega',
};

/** Typed Greek characters -> [letter name, uppercase?]. */
export const UNICODE_GREEK: Record<string, [string, boolean]> = {};
{
  const pairs = 'α alpha β beta γ gamma δ delta ε epsilon ζ zeta η eta θ theta ι iota κ kappa λ lambda μ mu ν nu ξ xi π pi ρ rho σ sigma τ tau υ upsilon φ phi ϕ phi χ chi ψ psi ω omega'.split(' ');
  for (let i = 0; i < pairs.length; i += 2) {
    UNICODE_GREEK[pairs[i]] = [pairs[i + 1], false];
    UNICODE_GREEK[pairs[i].toUpperCase()] = [pairs[i + 1], true];
  }
}

/** Spelled-out Latin letters. */
export const LETTER_ALIASES: Record<string, string> = { ex: 'x', why: 'y', zee: 'z', zed: 'z', jay: 'j', kay: 'k', tee: 't', bee: 'b', nth: 'n' };

export const NUMBER_WORDS: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** Ordinals, used after "to the" ("x to the fifth"). */
export const ORDINALS: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };

/** Words dropped when they are not part of a longer phrase. */
export const FILLER = new Set(['the', 'is', 'are', 'then', 'so', 'that', 'um', 'uh']);

/** Typed math symbols -> keyword name. */
export const UNICODE_SYMBOLS: Record<string, string> = {
  '√': 'sqrt', '∫': 'int', '∑': 'sum', '∏': 'prod', '∞': 'inf', '±': 'pm', '∓': 'mp', '×': 'times', '÷': 'div', '·': 'dotprod',
  '⋅': 'dotprod', '≤': 'le', '≥': 'ge', '≠': 'neq', '≈': 'approx', '∂': 'partial', '∇': 'nabla', '°': 'deg', '→': 'arrow',
  '⇒': 'implies', '∈': 'in', '∉': 'notin', '∪': 'cup', '∩': 'cap', '²': 'sq', '³': 'cu', '∝': 'propto', '≡': 'equiv',
  '⊂': 'subset', '∀': 'forall', '∃': 'exists', '∴': 'therefore', '−': 'minus', '–': 'minus', '≪': 'll', '≫': 'gg', '%': 'pct',
  '∮': 'oint', '∬': 'iint', '∭': 'iiint',
};

/** Typed ASCII punctuation -> keyword name. */
export const ASCII_SYMBOLS: Record<string, string> = {
  '+': 'plus', '-': 'minus', '=': 'eq', '<': 'lt', '>': 'gt', '(': 'lp', ')': 'rp', '[': 'lb', ']': 'rb', '{': 'lc', '}': 'rc',
  ',': 'comma', ';': 'semi', ':': 'colon', '!': 'fact', '^': 'pow', '/': 'over', '*': 'times', "'": 'prime',
};

/** Remove thousands separators the recognizer adds ("1,000" -> "1000"). */
export function stripThousandsCommas(s: string): string {
  for (let n = 0; n < 3; n++) s = s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  return s;
}
