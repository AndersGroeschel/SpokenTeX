// The workspace's document state and every edit to it, as a pure reducer.
// Speech, typing, buttons and voice commands all become actions here.
import { feed, ERASE_BOARD, type Fix } from '@/lib/spokentex';

export interface Entry { id: number; spoken: string; keep: boolean; }

export interface DocState {
  entries: Entry[];
  nextId: number;
  /** The equation being dictated, as words, and the cursor (a word index). */
  words: string[];
  cur: number;
  /** The buffer holds typed or re-opened words: keep their capitals. */
  typed: boolean;
  /** The latest mishearing correction still in the buffer. */
  lastFix: Fix | null;
  commandsOpen: boolean;
  selectedId: number | null;
}

export type Action =
  | { type: 'speech'; text: string; keepCaps: boolean }
  | { type: 'insert'; words: string[] }
  | { type: 'backspace' }
  | { type: 'forwardDelete' }
  | { type: 'move'; by: number }
  | { type: 'moveTo'; index: number }
  | { type: 'clearBuffer' }
  | { type: 'commit'; keepCaps: boolean }
  | { type: 'edit'; id: number }
  | { type: 'delete'; id: number }
  | { type: 'select'; id: number | null }
  | { type: 'eraseAll' }
  | { type: 'useHeard' }
  | { type: 'commands'; open: boolean };

export function initialState(entries: { spoken: string; keep: boolean }[] = []): DocState {
  return {
    entries: entries.map((e, i) => ({ id: i + 1, spoken: e.spoken, keep: e.keep })),
    nextId: entries.length + 1,
    words: [], cur: 0, typed: false, lastFix: null, commandsOpen: false, selectedId: null,
  };
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function addEntries(s: DocState, spokens: string[], keep: boolean): DocState {
  if (!spokens.length) return s;
  const added = spokens.map((spoken, k) => ({ id: s.nextId + k, spoken, keep }));
  return { ...s, entries: [...s.entries, ...added], nextId: s.nextId + added.length };
}

export function reducer(s: DocState, a: Action): DocState {
  switch (a.type) {
    case 'speech': {
      const said = a.text.toLowerCase().replace(/[.,!?]+$/, '').trim();
      if (ERASE_BOARD.test(said)) return { ...s, entries: [], selectedId: null };
      const r = feed({ words: s.words, cur: s.cur }, a.text);
      let next = addEntries(s, r.commits, a.keepCaps || s.typed);
      if (r.commits.length) next = { ...next, typed: false, lastFix: null };
      const fix = [...r.fixes].reverse().find(f => r.words.includes(f.shown));
      let commandsOpen = next.commandsOpen;
      for (const e of r.events) commandsOpen = e === 'show-commands';
      return { ...next, words: r.words, cur: r.cur, lastFix: fix || next.lastFix, commandsOpen };
    }
    case 'insert': {
      if (!a.words.length) return s;
      const words = [...s.words.slice(0, s.cur), ...a.words, ...s.words.slice(s.cur)];
      return { ...s, words, cur: s.cur + a.words.length, typed: true };
    }
    case 'backspace':
      if (s.cur === 0) return s;
      return { ...s, words: s.words.filter((_, i) => i !== s.cur - 1), cur: s.cur - 1 };
    case 'forwardDelete':
      if (s.cur >= s.words.length) return s;
      return { ...s, words: s.words.filter((_, i) => i !== s.cur) };
    case 'move':
      return { ...s, cur: clamp(s.cur + a.by, 0, s.words.length) };
    case 'moveTo':
      return { ...s, cur: clamp(a.index, 0, s.words.length) };
    case 'clearBuffer':
      return { ...s, words: [], cur: 0, typed: false, lastFix: null };
    case 'commit': {
      if (!s.words.length) return s;
      const next = addEntries(s, [s.words.join(' ')], a.keepCaps || s.typed);
      return { ...next, words: [], cur: 0, typed: false, lastFix: null };
    }
    case 'edit': {
      const e = s.entries.find(x => x.id === a.id);
      if (!e || s.words.length) return s;
      const words = e.spoken.split(/\s+/);
      return { ...s, entries: s.entries.filter(x => x.id !== a.id), words, cur: words.length, typed: true, selectedId: null };
    }
    case 'delete':
      return { ...s, entries: s.entries.filter(x => x.id !== a.id), selectedId: s.selectedId === a.id ? null : s.selectedId };
    case 'select':
      return { ...s, selectedId: a.id };
    case 'eraseAll':
      return { ...s, entries: [], selectedId: null };
    case 'useHeard': {
      if (!s.lastFix) return s;
      const i = s.words.lastIndexOf(s.lastFix.shown);
      if (i < 0) return { ...s, lastFix: null };
      const words = s.words.slice(); words[i] = s.lastFix.heard;
      return { ...s, words, lastFix: null };
    }
    case 'commands':
      return { ...s, commandsOpen: a.open };
  }
}
