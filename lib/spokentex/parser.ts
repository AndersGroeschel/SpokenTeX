// Parser: tokens -> TeX. A hand-written recursive-descent parser over these levels:
//
//   expr     := (relation | sum)*                 "a plus b equals c"
//   sum      := term ((plus | minus) term)*
//   term     := [negative] product (over product)*  "over" binds loosest inside a term
//   product  := postfix (binop? postfix)*         implicit multiplication by juxtaposition
//   postfix  := primary (sub | pow | squared | prime | hat | unit | "of" args)*
//   primary  := number | variable | word | keyword form (root, integral, matrix, ...)
//
// "Stops" are keywords that end the current sub-expression without being consumed
// (e.g. "to" while reading the lower bound of "integral from 0 to 1").
import type { ConvertOpts, ConvertResult, Item, KwDef, Token } from './types';
import { KW, GREEK_UP } from './lexicon';
import { tokenize } from './tokenizer';

interface Product { items: Item[]; tex: string; }
interface ParseOpts { implicitOnly?: boolean; }
interface PostfixOpts { noRaw?: boolean; }

/** Safety net against parser bugs that would loop forever. */
const MAX_STEPS = 200000;

/** Default closing delimiter for each opening one. */
const CLOSE_FOR: Record<string, string> = { '(': ')', '[': ']', '\\{': '\\}', '|': '|', '\\lVert': '\\rVert', '\\langle': '\\rangle' };

/** Keywords that are silently dropped when they appear where an expression was expected. */
const SILENT_STRAYS = new Set(['of', 'by', 'sub', 'pow', 'over']);

/** Letters that run together in a subscript ("x sub i j" -> x_{ij}). */
const INDEX_LETTERS = 'ijklmnpq';

class Parser {
  i = 0;
  private stops: Set<string>[] = [new Set()];
  /** > 0 while parsing an integrand, where "dx" ends the body. */
  private inIntegral = 0;
  private steps = 0;

  constructor(private t: Token[]) {}

  get done() { return this.i >= this.t.length; }

  // ---- token helpers
  private peek(o = 0): Token | null { return this.t[this.i + o] || null; }
  private kwOf(tok: Token | null): KwDef | null { return tok && tok.k === 'kw' ? KW[tok.v] : null; }
  private isKw(tok: Token | null, name: string) { return !!tok && tok.k === 'kw' && tok.v === name; }
  private isStop(tok: Token | null) { return !!tok && tok.k === 'kw' && this.stops[this.stops.length - 1].has(tok.v); }
  private isCloser(tok: Token | null) { return !!this.kwOf(tok)?.closer; }
  private atBoundary(tok: Token | null) { return !tok || this.isCloser(tok) || this.isStop(tok); }
  private skipKw(name: string) { if (this.isKw(this.peek(), name)) this.i++; }
  private isNegation(tok: Token | null) { return this.isKw(tok, 'neg') || this.isKw(tok, 'minus'); }
  private withStops<T>(names: string[], fn: () => T): T {
    this.stops.push(new Set(names));
    try { return fn(); } finally { this.stops.pop(); }
  }
  private tick() { if (++this.steps > MAX_STEPS) throw new Error('parser loop'); }

  private startsAtom(tok: Token | null) {
    if (!tok) return false;
    if (tok.k !== 'kw') return true;
    return !this.isStop(tok) && !!KW[tok.v]?.atom;
  }
  /** Inside an integrand, a differential ("dx", "d x") ends the body. */
  private isDiffBreak(tok: Token | null, nxt: Token | null) {
    if (!this.inIntegral || !tok) return false;
    if (tok.k === 'diff') return true;
    return tok.k === 'var' && tok.v === 'd' && !!nxt && nxt.k === 'var';
  }
  /** Is there an unnested `name` keyword ahead ("end root", "end power")? */
  private aheadEnd(name: string) {
    let depth = 0;
    for (let j = this.i; j < this.t.length; j++) {
      const tk = this.t[j]; if (tk.k !== 'kw') continue;
      const d = KW[tk.v];
      if (d.open) depth++;
      else if (d.closer && !d.endlike) { if (--depth < 0) return false; }
      else if (tk.v === name) return true;
    }
    return false;
  }
  private consumeEnd() { if (this.kwOf(this.peek())?.endlike) this.i++; }

  private joinItems(items: Item[]) {
    let s = '';
    for (const it of items) {
      if (it.op) s += ' ' + it.tex + ' ';
      else s += (s && !s.endsWith(' ') ? ' ' : '') + it.tex;
    }
    return s.trim();
  }

  // ---- expression levels
  parseExpr(): string {
    let out = '';
    for (;;) {
      this.tick();
      const tk = this.peek();
      if (this.atBoundary(tk)) break;
      const d = this.kwOf(tk);
      if (d?.rel) { this.i++; out += d.rel; continue; }
      const before = this.i;
      const s = this.parseSum();
      if (this.i === before) { out += this.recoverStray(); continue; }
      // Keep a space between pieces so "\mu" + "b" cannot fuse into "\mub".
      out += (out && !out.endsWith(' ') ? ' ' : '') + s;
    }
    return out.trim();
  }
  /** parseSum made no progress: emit the stray token as best we can and move past it. */
  private recoverStray(): string {
    const saved = this.inIntegral; this.inIntegral = 0;
    const t0 = this.peek()!;
    let out = '';
    if (t0.k === 'kw' && !KW[t0.v].atom) {
      this.i++;
      if (!SILENT_STRAYS.has(t0.v)) out = '\\text{' + t0.src + '} ';
    } else {
      const a = this.parsePostfix();
      if (a) out = a.tex + ' '; else this.i++;
    }
    this.inIntegral = saved;
    return out;
  }
  private parseSum(opts?: ParseOpts): string {
    let out = '', any = false;
    for (;;) {
      this.tick();
      const tk = this.peek();
      if (this.atBoundary(tk)) break;
      const d = this.kwOf(tk);
      if (d?.add) {
        this.i++;
        out += out ? ' ' + d.add + ' ' : d.add + (d.add.length > 1 ? ' ' : '');
        const t = this.parseTerm(opts); if (t) out += t.tex;
        any = true; continue;
      }
      if (any) break;
      const t = this.parseTerm(opts); if (!t) break;
      out += t.tex; any = true;
    }
    return out;
  }
  private parseTerm(opts: ParseOpts = {}): { tex: string; items?: Item[] } | null {
    let neg = false, signed = false;
    while (this.isNegation(this.peek())) { this.i++; neg = !neg; signed = true; }
    let left = this.parseProduct(opts);
    for (;;) {
      const tk = this.peek();
      if (this.kwOf(tk)?.sp !== 'over' || this.isStop(tk) || !left.items.length) break;
      const save = this.i; this.i++;
      const right = this.parseProduct(opts);
      if (!right.items.length) { this.i = save; break; }
      left = tk!.v === 'choose' ? this.makeBinom(left, right) : this.makeFrac(left, right);
    }
    if (!left.items.length) return signed ? { tex: neg ? '-' : '' } : null;
    return { tex: (neg ? '-' : '') + left.tex, items: left.items };
  }
  /** a over b. In "2 dy over dx" the coefficient stays outside the fraction. */
  private makeFrac(l: Product, r: Product): Product {
    const isD = (it: Item | undefined) => !!it && (it.kind === 'diff' || it.kind === 'dpre');
    const k = l.items.findIndex(isD);
    let outside: Item[] = [], num = l.items;
    if (k > 0 && isD(r.items[0])) { outside = l.items.slice(0, k); num = l.items.slice(k); }
    const f = '\\frac{' + this.joinItems(num) + '}{' + r.tex + '}';
    const tex = outside.length ? this.joinItems(outside) + ' ' + f : f;
    return { items: [{ tex, kind: 'frac' }], tex };
  }
  private makeBinom(l: Product, r: Product): Product {
    const tex = '\\binom{' + l.tex + '}{' + r.tex + '}';
    return { items: [{ tex, kind: 'frac' }], tex };
  }

  private parseProduct(opts: ParseOpts = {}): Product {
    const items: Item[] = [];
    for (;;) {
      this.tick();
      const tk = this.peek();
      if (this.atBoundary(tk) || this.isDiffBreak(tk, this.peek(1))) break;
      const d = this.kwOf(tk);
      if (d?.bin) {
        if (opts.implicitOnly || !items.length || items[items.length - 1].op) break;
        const nx = this.peek(1);
        if (!(this.startsAtom(nx) || this.isNegation(nx))) break;
        this.i++; items.push({ op: true, tex: d.bin });
        const a = this.parseSignedPostfix();
        if (!a) { items.pop(); break; }
        items.push(a); continue;
      }
      if (!this.startsAtom(tk)) break;
      const a = this.parsePostfix();
      if (!a) break;
      items.push(a);
    }
    return { items, tex: this.joinItems(items) };
  }
  private parseSignedPostfix(popts?: PostfixOpts): Item | null {
    let neg = false;
    for (let tk = this.peek(); this.isNegation(tk) || this.isKw(tk, 'plus'); tk = this.peek()) {
      if (!this.isKw(tk, 'plus')) neg = !neg;
      this.i++;
    }
    const a = this.parsePostfix(popts);
    if (!a) return null;
    return neg ? { ...a, tex: '-' + a.tex } : a;
  }

  // ---- postfix / primary
  private addSup(a: Item, e: string): Item {
    return { ...a, tex: (a.hasSup ? '{' + a.tex + '}' : a.tex) + '^{' + e + '}', hasSup: true };
  }
  private addSub(a: Item, e: string): Item {
    return { ...a, tex: (a.hasSub ? '{' + a.tex + '}' : a.tex) + '_{' + e + '}', hasSub: true };
  }
  private parsePostfix(popts: PostfixOpts = {}): Item | null {
    let a = this.parsePrimary();
    if (!a) return null;
    for (;;) {
      this.tick();
      const tk = this.peek(); if (!tk || tk.k !== 'kw' || this.isStop(tk)) break;
      const d = KW[tk.v];
      if (tk.v === 'of' && a.callable) {
        this.i++;
        a = { tex: a.tex + '\\left(' + this.parseCallArgs() + '\\right)', kind: 'call' };
        continue;
      }
      if (d.sp === 'sub') { this.i++; a = this.addSub(a, this.parseSubArg()); continue; }
      if (d.sp === 'pow') { this.i++; a = this.addSup(a, this.parseExponent(a, d.long)); continue; }
      if (!d.post) break;
      if (popts.noRaw && d.post === 'raw') break;
      if (d.ambiguous && this.startsAtom(this.peek(1))) break;
      this.i++;
      switch (d.post) {
        case 'sup': a = this.addSup(a, d.arg!); break;
        case 'raw': a = { ...a, tex: a.tex + d.arg, kind: 'post' }; break;
        // A prime after a superscript wraps the base: {x^{2}}'.
        case 'prime': a = a.hasSup ? { tex: '{' + a.tex + '}' + d.arg, hasSup: false } : { ...a, tex: a.tex + d.arg, hasSup: false }; break;
        case 'accent': a = { tex: d.arg + '{' + a.tex + '}', kind: 'acc', callable: a.callable }; break;
      }
    }
    return a;
  }
  /** Arguments after "f of": a delimited group, or a term plus simple ", y" extras. */
  private parseCallArgs(): string {
    return this.withStops([], () => {
      if (this.kwOf(this.peek())?.open) return this.parseDelim().inner;
      const first = this.parseTerm({ implicitOnly: false });
      let s = first ? first.tex : '';
      while (this.isKw(this.peek(), 'comma') && !this.peek()!.vbar) {
        const n1 = this.peek(1), n2 = this.peek(2);
        const simple = n1 && (n1.k === 'var' || n1.k === 'num');
        const ends = !n2 || this.isCloser(n2) || this.isKw(n2, 'comma') || this.isStop(n2);
        if (!(simple && ends)) break;
        this.i++; const t = this.parseTerm(); s += ',\\,' + (t ? t.tex : '');
      }
      return s;
    });
  }
  private parseDelim(): { tex: string; inner: string } {
    const open = KW[this.t[this.i].v].open!; this.i++;
    const inner = this.withStops([], () => this.parseExpr());
    let close = CLOSE_FOR[open];
    const c = this.peek();
    if (this.isCloser(c) && KW[c!.v].ch) { close = KW[c!.v].ch!; this.i++; }
    else if (this.isKw(c, 'end')) this.i++;
    const L = open === '\\{' ? '\\left\\{' : '\\left' + open + (open.startsWith('\\') ? ' ' : '');
    return { tex: L + ' ' + inner + ' \\right' + close, inner };
  }
  /** "begin ... end": the group's contents, without the braces. */
  private parseGroupContent(): string {
    this.i++;
    const inner = this.withStops([], () => this.parseExpr());
    if (this.kwOf(this.peek())?.endlike) this.i++;
    return inner;
  }
  private parseSubArg(): string {
    const tk = this.peek(); if (!tk) return '';
    if (this.isKw(tk, 'begin')) return this.parseGroupContent();
    if (this.kwOf(tk)?.open) return this.parseDelim().inner;
    let neg = '';
    if (this.isNegation(tk)) { this.i++; neg = '-'; }
    const t = this.peek(); if (!t) return neg;
    if (t.k === 'var') {
      this.i++; let s = t.tex!;
      if (!t.greek && INDEX_LETTERS.includes(t.v)) {
        for (;;) {
          const n = this.peek(), n2 = this.peek(1);
          const continues = n && n.k === 'var' && !n.greek && INDEX_LETTERS.includes(n.v)
            && !(n2 && n2.k === 'kw' && (n2.v === 'sub' || n2.v === 'of'));
          if (!continues) break;
          s += n.tex!; this.i++;
        }
      }
      return neg + s;
    }
    if (t.k === 'num') { this.i++; return neg + t.v; }
    const a = this.parsePrimary();
    return neg + (a ? a.tex : '');
  }
  private parseExponent(base: Item, long?: boolean): string {
    if (this.isKw(this.peek(), 'begin')) return this.parseGroupContent();
    if (long && this.aheadEnd('endpower')) {
      const s = this.withStops([], () => this.parseSum()); this.consumeEnd(); return s;
    }
    // "e to the minus t over tau" takes the whole term as its exponent.
    if (long || (base.kind === 'var' && base.tex === 'e')) {
      const t = this.parseTerm({ implicitOnly: true });
      if (t) return t.tex;
    }
    const a = this.parseSignedPostfix({ noRaw: true });
    return a ? a.tex : '';
  }
  private parsePrimary(): Item | null {
    const tk = this.peek(); if (!tk) return null;
    switch (tk.k) {
      case 'num': this.i++; return { tex: tk.v, kind: 'num' };
      case 'diff': this.i++; return { tex: '\\mathrm{d}' + tk.tex, kind: 'diff' };
      case 'word':
      case 'textlit': this.i++; return { tex: '\\text{' + tk.src + '}', kind: 'text' };
      case 'var': {
        this.i++;
        const n = this.peek();
        // "d y over d x", "d squared y": a d that prefixes a differential
        if (tk.v === 'd' && n && (n.k === 'var' || this.isKw(n, 'sq') || this.isKw(n, 'cu')))
          return { tex: '\\mathrm{d}', kind: 'dpre' };
        return { tex: tk.tex!, kind: 'var', callable: true };
      }
      case 'kw': return this.parseKw(tk);
    }
  }
  private parseKw(tk: Token): Item | null {
    const d = KW[tk.v];
    if (d.atomTex) { this.i++; return { tex: d.atomTex, kind: d.kind || 'sym', callable: d.callable }; }
    if (d.open) return { tex: this.parseDelim().tex, kind: 'group' };
    if (d.func) return this.parseFunc(d, tk);
    switch (d.sp) {
      case 'begin': return { tex: '{' + this.parseGroupContent() + '}', kind: 'group' };
      case 'sqrt': return this.parseSqrt(d);
      case 'nroot': {
        this.i++; const idx = this.parsePrimary(); this.skipKw('of');
        return { tex: '\\sqrt[' + (idx ? idx.tex : '') + ']{' + this.radicand() + '}', kind: 'rad' };
      }
      case 'frac': {
        this.i++;
        const num = this.withStops(['over'], () => this.parseSum());
        this.skipKw('over');
        const den = this.withStops([], () => this.parseSum()); this.consumeEnd();
        return { tex: '\\frac{' + num + '}{' + den + '}', kind: 'frac' };
      }
      case 'int': return this.parseIntegral(d);
      case 'bigop': {
        this.i++; const b = this.parseBounds();
        const body = this.parseTerm();
        return { tex: d.tex + this.limits(b) + ' ' + (body ? body.tex : ''), kind: 'big' };
      }
      case 'lim': {
        this.i++; this.skipKw('as');
        const lo = this.withStops(['of'], () => this.parseExpr());
        this.skipKw('of');
        return { tex: '\\lim_{' + lo + '} ' + this.parseSum(), kind: 'big' };
      }
      case 'deriv': return this.parseDeriv(d);
      case 'partial': {
        this.i++; const n = this.peek();
        if (n && (n.k === 'var' || this.isKw(n, 'sq') || this.isKw(n, 'cu'))) return { tex: '\\partial', kind: 'dpre' };
        return { tex: '\\partial', kind: 'sym' };
      }
      case 'matrix': return this.parseMatrix(d, tk);
      case 'style': return this.parseStyle(d);
      case 'delim': {
        this.i++;
        if (this.isKw(this.peek(), 'begin')) return { tex: d.l + this.parseGroupContent() + d.r, kind: 'group' };
        return { tex: d.l + this.parseProduct({ implicitOnly: false }).tex + d.r, kind: 'group' };
      }
    }
    this.i++; return { tex: '\\text{' + tk.src + '}', kind: 'text' };
  }
  private limits(b: { lo: string; hi: string }) {
    return (b.lo ? '_{' + b.lo + '}' : '') + (b.hi ? '^{' + b.hi + '}' : '');
  }
  private radicand(): string {
    if (this.isKw(this.peek(), 'begin')) return this.parseGroupContent();
    if (this.aheadEnd('endroot')) { const s = this.withStops([], () => this.parseSum()); this.consumeEnd(); return s; }
    const a = this.parsePostfix();
    if (!a) return '';
    // \sqrt{(x+1)} reads better without the parentheses.
    return a.kind === 'group' && a.tex.startsWith('\\left(') ? a.tex.replace(/^\\left\(\s*/, '').replace(/\s*\\right\)$/, '') : a.tex;
  }
  private parseSqrt(d: KwDef): Item {
    this.i++; this.skipKw('of');
    const r = this.radicand();
    return { tex: d.idx ? '\\sqrt[' + d.idx + ']{' + r + '}' : '\\sqrt{' + r + '}', kind: 'rad' };
  }
  private parseFunc(d: KwDef, tk: Token): Item {
    this.i++;
    const hadOf = / of$/.test(tk.src);
    let name = d.tex!;
    if (d.logbase) {
      name = '\\log_{' + this.parseSubArg() + '}';
      this.skipKw('of');
    } else {
      // sin squared x, sin inverse x
      for (;;) {
        const t = this.peek();
        if (this.isKw(t, 'sq')) name += '^{2}';
        else if (this.isKw(t, 'cu')) name += '^{3}';
        else if (this.isKw(t, 'inv')) name += '^{-1}';
        else break;
        this.i++;
      }
      if (hadOf || this.isKw(this.peek(), 'of')) {
        if (!hadOf) this.i++;
        if (this.kwOf(this.peek())?.open) {
          const g = this.parseDelim().tex;
          return { tex: name + (d.brace ? g.replace(/^\\left\(/, '\\left\\{').replace(/\\right\)$/, '\\right\\}') : g), kind: 'call' };
        }
        const p = (d.brace || d.termArg) ? this.parseTerm() : this.parseProduct({ implicitOnly: false });
        const arg = p ? p.tex : '';
        const single = p && p.items && p.items.length === 1 && !/\s/.test(arg) && !d.brace && !/^\\frac/.test(arg);
        if (d.brace) return { tex: name + '\\left\\{' + arg + '\\right\\}', kind: 'call' };
        if (d.bare || single) return { tex: name + ' ' + arg, kind: 'call' };
        return { tex: name + '\\left(' + arg + '\\right)', kind: 'call' };
      }
    }
    if (this.startsAtom(this.peek()) && !this.isDiffBreak(this.peek(), this.peek(1))) {
      const a = this.parsePostfix();
      if (a) return { tex: name + ' ' + (d.brace ? '\\left\\{' + a.tex + '\\right\\}' : a.tex), kind: 'call' };
    }
    return { tex: name, kind: 'sym' };
  }
  private parseStyle(d: KwDef): Item | null {
    this.i++;
    const t = this.peek();
    if (d.style === 'cap') {
      if (t && t.k === 'var') {
        this.i++;
        return { tex: t.greek ? (GREEK_UP[t.v] || t.tex!) : t.tex!.toUpperCase(), kind: 'var', callable: true };
      }
      return this.parsePrimary();
    }
    const a = this.parsePrimary();
    if (!a) return { tex: '', kind: 'sym' };
    return { tex: d.style + '{' + a.tex + '}', kind: 'var', callable: true };
  }
  /** "from A to B of", "over D of", "in S of". */
  private parseBounds(): { lo: string; hi: string } {
    let lo = '', hi = '';
    const t = this.peek();
    if (this.isKw(t, 'from')) {
      this.i++;
      lo = this.withStops(['to', 'of'], () => this.parseExpr());
      if (this.isKw(this.peek(), 'to')) { this.i++; hi = this.withStops(['of'], () => this.parseExpr()); }
    } else if (this.isKw(t, 'over') || this.isKw(t, 'in')) {
      this.i++; lo = this.withStops(['of'], () => this.parseSum());
    }
    this.skipKw('of');
    return { lo, hi };
  }
  private tryDiff(): string | null {
    const t = this.peek(); if (!t) return null;
    if (t.k === 'diff') { this.i++; return '\\mathrm{d}' + t.tex; }
    const n = this.peek(1);
    if (t.k === 'var' && t.v === 'd' && n && n.k === 'var') { this.i += 2; return '\\mathrm{d}' + n.tex; }
    return null;
  }
  private parseIntegral(d: KwDef): Item {
    this.i++;
    const b = this.parseBounds();
    let body: string, diffs = '';
    this.inIntegral++;
    try {
      body = this.parseSum();
      for (let x; (x = this.tryDiff());) diffs += '\\,' + x;
    } finally { this.inIntegral--; }
    return { tex: d.tex + this.limits(b) + ' ' + body + diffs, kind: 'big' };
  }
  private parseDeriv(d: KwDef): Item {
    this.i++; this.skipKw('of');
    const num = this.withStops(['wrt'], () => this.parseSum());
    let v = '';
    if (this.isKw(this.peek(), 'wrt')) { this.i++; const a = this.parsePostfix(); v = a ? a.tex : ''; }
    const o = (d.order || 1) > 1 ? '^{' + d.order + '}' : '';
    return { tex: '\\frac{' + d.cmd + o + ' ' + num + '}{' + d.cmd + ' ' + v + o + '}', kind: 'frac' };
  }
  private parseMatrix(d: KwDef, tk: Token): Item {
    this.i++;
    const rows: string[][] = [];
    if (tk.dims && !this.hasCellSeparators()) {
      // "3 by 3 matrix 1 0 0 ...": fill cells in order
      const [nr, nc] = tk.dims;
      for (let r = 0; r < nr; r++) {
        const row: string[] = [];
        for (let c = 0; c < nc; c++) { const a = this.parseSignedPostfix(); row.push(a ? a.tex : ''); }
        rows.push(row);
      }
      this.consumeEnd();
    } else {
      let cur: string[] = [];
      for (;;) {
        this.tick();
        cur.push(this.withStops([], () => this.parseExpr()));
        const t = this.peek();
        if (this.isKw(t, 'next')) { this.i++; continue; }
        if (this.isKw(t, 'row')) { this.i++; rows.push(cur); cur = []; continue; }
        if (this.kwOf(t)?.endlike) this.i++;
        break;
      }
      if (cur.length > 1 || (cur.length === 1 && cur[0] !== '') || !rows.length) rows.push(cur);
    }
    const body = rows.map(r => {
      const s = r.join(' & ');
      if (d.env !== 'cases') return s;
      // Put the condition of each case in its own column.
      return s.replace(/\\text\{ (if|for|when) \}/, '& \\text{$1}\\; ').replace(/^(?!.*&)(.*?)\\text\{otherwise\}/, '$1& \\text{otherwise}');
    }).join(' \\\\ ');
    return { tex: '\\begin{' + d.env + '} ' + body + ' \\end{' + d.env + '}', kind: 'matrix' };
  }
  /** Does the matrix use "next"/"row" before its end? */
  private hasCellSeparators(): boolean {
    for (let j = this.i; j < this.t.length; j++) {
      const x = this.t[j];
      if (x.k !== 'kw') continue;
      if (x.v === 'next' || x.v === 'row') return true;
      if (KW[x.v].endlike) return false;
    }
    return false;
  }
}

/** Convert spoken math to TeX. Never throws: on an internal error, ok is false. */
export function convert(text: unknown, opts: ConvertOpts = {}): ConvertResult {
  try {
    const toks = tokenize(String(text || '').trim(), opts);
    const p = new Parser(toks);
    let out = '';
    while (!p.done) {
      out += (out ? ' ' : '') + p.parseExpr();
      // parseExpr stops at an unmatched closer; skip it and carry on.
      if (!p.done) p.i++;
    }
    return { tex: out.replace(/\s+/g, ' ').trim(), ok: true };
  } catch (e) {
    return { tex: '\\text{' + String(text).replace(/[{}\\]/g, '') + '}', ok: false, error: (e as Error).message };
  }
}
