// SpokenTeX engine: turns spoken math ("x squared over 2") into LaTeX.
// Pure functions, no DOM, no network, no language models.
//
//   lexicon/    vocabulary: what each spoken phrase means
//   tokenizer   spoken text -> tokens
//   parser      tokens -> TeX
//   buffer      dictation buffer with cursor and voice commands
export { convert } from './parser';
export { tokenize, classifyWords } from './tokenizer';
export type { WordRole } from './tokenizer';
export { feed, cleanInterim, ERASE_BOARD } from './buffer';
export type { BufferState, BufferEvent, FeedResult, Fix } from './buffer';
export { KW, PH } from './lexicon';
export type * from './types';
