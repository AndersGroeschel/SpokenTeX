// Tokenizer: spoken text -> tokens. Multi-word phrases are matched longest-first
// against the lexicon; leftovers become numbers, variables, Greek letters or plain words.
import type { ConvertOpts, Token } from './types';
import {
  KW, PH, GREEK, GREEK_UP, GREEK_ALIASES, UNICODE_GREEK, LETTER_ALIASES, NUMBER_WORDS, ORDINALS, FILLER,
  UNICODE_SYMBOLS, ASCII_SYMBOLS, stripThousandsCommas,
} from './lexicon';

/** Longest phrase in the lexicon, in words. */
const MAX_PHRASE_WORDS = 8;

const varTok = (v: string, src: string): Token => ({ k: 'var', v, tex: v, letter: true, src });
const greekTok = (name: string, upper: boolean, src: string): Token =>
  ({ k: 'var', v: name, tex: upper ? GREEK_UP[name] : '\\' + name, letter: true, greek: true, src });
const diffTok = (tex: string, src: string): Token => ({ k: 'diff', v: '', tex, src });

/** Classify a single word that is not part of a lexicon phrase. */
function wordTok(r: string, keepCase?: boolean): Token {
  let lower = r.toLowerCase();
  if (NUMBER_WORDS[lower] !== undefined) return { k: 'num', v: String(NUMBER_WORDS[lower]), src: r, word: true };
  if (GREEK_ALIASES[lower]) lower = GREEK_ALIASES[lower];
  if (GREEK.includes(lower)) return greekTok(lower, !!(keepCase && r[0] !== r[0].toLowerCase() && GREEK_UP[lower]), r);
  if (lower === 'omicron') return varTok('o', r);
  if (LETTER_ALIASES[lower]) return varTok(LETTER_ALIASES[lower], r);
  // differentials: dx, dt, dA, dtheta
  let m = lower.match(/^d([xyzturvwspqnk])$/);
  if (m) return diffTok(m[1], r);
  m = r.match(/^d([A-Z])$/);
  if (m && keepCase) return diffTok(m[1], r);
  if (lower === 'da') return diffTok('A', r);
  m = lower.match(/^d(theta|phi|omega|tau|rho|lambda|mu|alpha|beta|gamma|sigma|psi|xi|eta)$/);
  if (m) return diffTok('\\' + m[1], r);
  if (/^[A-Za-z]$/.test(r)) return varTok(keepCase ? r : lower, r);
  return { k: 'word', v: '', src: r };
}

export function tokenize(text: string, opts: ConvertOpts = {}): Token[] {
  const s = stripThousandsCommas(text.replace(/[.?!]+\s*$/, ''));
  const raw = s.match(/\d+(?:\.\d+)?|[A-Za-z]+(?:'[A-Za-z]+)?|[-+=<>()\[\]{}|,;:!^\/*']|\S/g) || [];
  const toks: Token[] = [];
  for (let i = 0; i < raw.length;) {
    const r = raw[i];
    if (/^\d/.test(r)) { toks.push({ k: 'num', v: r, src: r }); i++; continue; }
    if (UNICODE_GREEK[r]) {
      const [name, upper] = UNICODE_GREEK[r];
      toks.push(greekTok(name, !!(upper && GREEK_UP[name]), r)); i++; continue;
    }
    if (!/^[A-Za-z]/.test(r)) {
      const kw = UNICODE_SYMBOLS[r] || ASCII_SYMBOLS[r];
      if (kw) toks.push({ k: 'kw', v: kw, src: r });
      else if (r === '|') toks.push({ k: 'kw', v: 'comma', src: r, vbar: true });
      else toks.push({ k: 'word', v: '', src: r });
      i++; continue;
    }
    const n = matchPhrase(raw, i);
    if (n) {
      const key = raw.slice(i, i + n).join(' ').toLowerCase();
      if (PH[key] === 'text') { i = readTextLiteral(raw, i + n, toks); continue; }
      toks.push({ k: 'kw', v: PH[key], src: key }); i += n; continue;
    }
    if (!FILLER.has(r.toLowerCase())) toks.push(wordTok(r, opts.keepCase));
    i++;
  }
  return postPass(toks);
}

/** Length in words of the longest lexicon phrase starting at raw[i], or 0. */
function matchPhrase(raw: string[], i: number): number {
  for (let n = Math.min(MAX_PHRASE_WORDS, raw.length - i); n >= 1; n--) {
    const win = raw.slice(i, i + n);
    if (win.every(w => /^[A-Za-z']+$/.test(w)) && PH[win.join(' ').toLowerCase()]) return n;
  }
  return 0;
}

/** "text because end text": everything up to "end" (and an optional "text") is literal. */
function readTextLiteral(raw: string[], j: number, toks: Token[]): number {
  const words: string[] = [];
  while (j < raw.length && raw[j].toLowerCase() !== 'end') words.push(raw[j++]);
  if (j < raw.length) { j++; if (raw[j] && raw[j].toLowerCase() === 'text') j++; }
  toks.push({ k: 'textlit', v: '', src: words.join(' ') });
  return j;
}

const isKwTok = (t: Token | undefined, name?: string) => !!t && t.k === 'kw' && (name === undefined || t.v === name);

/** Merge decimals, ordinal exponents, "R by C matrix" and "twenty one". */
function postPass(toks: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i], p = out[out.length - 1];
    // decimals: "3 point 1 4"
    if (isKwTok(t, 'point') && p && p.k === 'num' && toks[i + 1] && toks[i + 1].k === 'num') {
      let dec = '', j = i + 1;
      while (toks[j] && toks[j].k === 'num' && /^\d+$/.test(toks[j].v)) dec += toks[j++].v;
      if (dec) { p.v = p.v + '.' + dec; i = j - 1; continue; }
    }
    // ordinal exponents: "to the fifth"
    if (t.k === 'word' && ORDINALS[t.src.toLowerCase()] && p && (isKwTok(p, 'pow') || isKwTok(p, 'powof'))) {
      out.push({ k: 'num', v: String(ORDINALS[t.src.toLowerCase()]), src: t.src }); continue;
    }
    // "R by C matrix"
    const m = toks[i + 3];
    if (t.k === 'num' && isKwTok(toks[i + 1], 'by') && toks[i + 2] && toks[i + 2].k === 'num'
        && isKwTok(m) && KW[m.v] && KW[m.v].sp === 'matrix' && m.v !== 'cases') {
      out.push({ k: 'kw', v: m.v, src: 'matrix', dims: [+t.v, +toks[i + 2].v] }); i += 3; continue;
    }
    // tens + units: "twenty one"
    if (t.k === 'num' && p && p.k === 'num' && /^[2-9]0$/.test(p.v) && /^[1-9]$/.test(t.v) && p.word && t.word) { p.v = String(+p.v + +t.v); continue; }
    out.push(t);
  }
  return out;
}

/** How the parser reads a dictated word; drives the word colours in the editor. */
export type WordRole = 'keyword' | 'symbol' | 'text' | 'filler';

/**
 * Classify each word of a dictation buffer, using the same phrase matching as tokenize():
 * every word of a multi-word phrase ("square root of") is a keyword.
 */
export function classifyWords(words: string[], opts: ConvertOpts = {}): WordRole[] {
  const roles: WordRole[] = [];
  for (let i = 0; i < words.length;) {
    const w = words[i];
    if (!/^[A-Za-z']+$/.test(w)) { roles.push('symbol'); i++; continue; }
    const n = matchPhrase(words, i);
    if (n) {
      const isText = PH[words.slice(i, i + n).join(' ').toLowerCase()] === 'text';
      for (let k = 0; k < n; k++) roles.push(isText ? 'text' : 'keyword');
      i += n;
      if (isText) { // "text ... end text" is literal
        while (i < words.length && words[i].toLowerCase() !== 'end') { roles.push('text'); i++; }
        if (i < words.length) { roles.push('keyword'); i++; } // "end"
        if (i < words.length && words[i].toLowerCase() === 'text') { roles.push('keyword'); i++; }
      }
      continue;
    }
    if (FILLER.has(w.toLowerCase())) roles.push('filler');
    else roles.push(wordTok(w, opts.keepCase).k === 'word' ? 'text' : 'symbol');
    i++;
  }
  return roles;
}
