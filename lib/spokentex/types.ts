// Shared types for the SpokenTeX pipeline: spoken text -> tokens -> TeX.

/** The special parse routine a keyword triggers (see Parser.parseKw). */
export type SpecialForm =
  | 'over' | 'sub' | 'pow' | 'begin' | 'sqrt' | 'nroot' | 'frac' | 'int' | 'bigop'
  | 'lim' | 'deriv' | 'partial' | 'matrix' | 'style' | 'delim';

/**
 * A spoken keyword's behaviour. Which fields are set decides how the parser treats it;
 * a keyword can play more than one role (e.g. "dot" is both an accent and an operator).
 */
export interface KwDef {
  name: string;
  // --- roles between expressions
  /** Relation / separator emitted verbatim between expressions ("equals" -> " = "). */
  rel?: string;
  /** Additive operator (+, -, \pm). */
  add?: string;
  /** Multiplicative operator (\times, \cdot). */
  bin?: string;
  // --- roles that start an atom
  /** The keyword can start an atom. */
  atom?: boolean;
  /** Fixed TeX for a symbol, constant, quantity or named equation. */
  atomTex?: string;
  /** Item kind for an atomTex keyword. */
  kind?: 'sym' | 'eq' | 'var';
  /** The atom can be applied with "of" ("pressure of t" -> P(t)). */
  callable?: boolean;
  /** Special parse routine. */
  sp?: SpecialForm;
  // --- postfix modifiers ("squared", "prime", "hat", units)
  post?: 'sup' | 'prime' | 'raw' | 'accent';
  /** Argument for postfix keywords: the exponent, suffix or accent command. */
  arg?: string;
  /** Postfix only when no atom follows ("x dot" vs "a dot b"). */
  ambiguous?: boolean;
  // --- delimiters and structure
  /** Opening delimiter. */
  open?: string;
  /** Closes a group, cell or structure. */
  closer?: boolean;
  /** Closing delimiter character. */
  ch?: string;
  /** An "end ..." keyword; consumed by whichever structure it ends. */
  endlike?: boolean;
  // --- parameters of special forms
  /** "to the power of": exponent runs to "end power". */
  long?: boolean;
  /** Root index (cube root -> 3). */
  idx?: string;
  /** TeX command for functions, integrals and big operators. */
  tex?: string;
  /** Derivative symbol (\mathrm{d} or \partial). */
  cmd?: string;
  /** Derivative order. */
  order?: number;
  /** Matrix environment (bmatrix, pmatrix, vmatrix, cases). */
  env?: string;
  /** Style command (\mathbf, \hat, ...) or 'cap' for uppercase. */
  style?: string;
  /** Left / right delimiter pair for "absolute value of" etc. */
  l?: string; r?: string;
  // --- function flags
  func?: boolean;
  /** The argument is a whole term ("log x over y" -> \log(x/y)). */
  termArg?: boolean;
  /** Never parenthesize the argument (\nabla f). */
  bare?: boolean;
  /** Wrap the argument in braces (\mathcal{L}\{f\}). */
  brace?: boolean;
  /** "log base B of X". */
  logbase?: boolean;
}
export type KwProps = Omit<KwDef, 'name'>;

export interface Token {
  k: 'num' | 'var' | 'kw' | 'word' | 'diff' | 'textlit';
  /** Value: the number, variable letter/Greek name, or keyword name ('' for other kinds). */
  v: string;
  /** The spoken text the token came from. */
  src: string;
  tex?: string;
  letter?: boolean;
  greek?: boolean;
  /** Number spoken as a word ("twenty"). */
  word?: boolean;
  /** A literal "|" (treated as a separator, not a function-argument comma). */
  vbar?: boolean;
  /** "R by C matrix". */
  dims?: [number, number];
}

export type ItemKind =
  | 'num' | 'var' | 'sym' | 'eq' | 'text' | 'diff' | 'dpre' | 'group' | 'call'
  | 'frac' | 'rad' | 'big' | 'matrix' | 'acc' | 'post';

/** A parsed piece of TeX plus what the parser needs to know about it. */
export interface Item {
  tex: string;
  kind?: ItemKind;
  /** A binary operator between items. */
  op?: boolean;
  callable?: boolean;
  hasSup?: boolean;
  hasSub?: boolean;
}

export interface ConvertOpts {
  /** Trust the recognizer's capitalization ("A" stays A instead of a). */
  keepCase?: boolean;
}
export interface ConvertResult { tex: string; ok: boolean; error?: string; }
