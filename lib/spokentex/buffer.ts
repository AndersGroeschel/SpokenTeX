// Speech buffer: the equation being dictated, as words plus a cursor.
// Recognized speech is inserted at the cursor; control phrases edit the buffer instead.
import { GREEK_ALIASES, NUMBER_WORDS, stripThousandsCommas } from './lexicon';

export interface BufferState { words: string[]; cur: number; }
/** A word the recognizer wrote that is shown as what was meant ("sign" -> "sin"). */
export interface Fix { heard: string; shown: string; }
export type BufferEvent = 'show-commands' | 'hide-commands';
export interface FeedResult extends BufferState {
  /** Equations finished by "end equation". */
  commits: string[];
  fixes: Fix[];
  /** UI commands spoken in this chunk. */
  events: BufferEvent[];
}

const CONTROL_SOURCE = String.raw`show commands|hide commands|end equation|finish equation|next equation|back ?space|scratch that|forward delete|(?:move|cursor|go) (?:the )?(?:cursor )?(?:left|right)(?: (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten))?(?: words?)?|(?:move|cursor|go|jump) to (?:the )?(?:start|beginning|front|end)`;
/** Control phrases. The capture group makes split() keep them. */
const CONTROL = new RegExp(String.raw`\b(${CONTROL_SOURCE})\b`, 'i');
/** A control phrase still being spoken at the end of interim (not yet final) speech. */
const TRAILING_CONTROL = /\b(show commands|hide commands|end equation|finish equation|next equation|back ?space|scratch that|forward delete|(?:move|cursor|go|jump) .*)$/i;

/** Board-level command, handled by the UI rather than the buffer. */
export const ERASE_BOARD = /^(erase board|clear board|erase the board|clear worksheet)$/;

// Show what was meant, not what the recognizer guessed (sign -> sin, fee -> phi).
// Aliases that are also everyday words stay as spoken.
const KEEP_AS_SPOKEN = new Set(['new', 'ro', 'ki']);
const DISPLAY: Record<string, string> = {
  ...Object.fromEntries(Object.entries(GREEK_ALIASES).filter(([w]) => !KEEP_AS_SPOKEN.has(w))),
  sign: 'sin', sinn: 'sin', cosign: 'cos', coz: 'cos', sinch: 'sinh', shine: 'sinh',
};

/** Interim speech as it should be previewed: without a half-spoken control phrase. */
export function cleanInterim(text: string): string {
  return stripThousandsCommas(text.trim().replace(TRAILING_CONTROL, '').trim());
}

/** Apply a chunk of final speech to the buffer. Pure: returns a new state. */
export function feed(state: BufferState, chunk: string): FeedResult {
  let words = state.words.slice(), cur = Math.min(state.cur, words.length);
  const commits: string[] = [], fixes: Fix[] = [], events: BufferEvent[] = [];
  const fixWord = (w: string) => {
    const shown = DISPLAY[w.toLowerCase()];
    if (!shown) return w;
    fixes.push({ heard: w, shown });
    return shown;
  };
  stripThousandsCommas(String(chunk)).split(CONTROL).forEach((p, i) => {
    if (i % 2 === 0) { // plain speech between control phrases
      const t = p.replace(/^[\s.,;!?]+|[\s.,;!?]+$/g, '');
      if (t) { const w = t.split(/\s+/).map(fixWord); words.splice(cur, 0, ...w); cur += w.length; }
      return;
    }
    const c = p.toLowerCase();
    if (c === 'show commands' || c === 'hide commands') events.push(c === 'show commands' ? 'show-commands' : 'hide-commands');
    else if (/^back ?space$/.test(c)) { if (cur > 0) { words.splice(cur - 1, 1); cur--; } }
    else if (c === 'scratch that') { words = []; cur = 0; }
    else if (c === 'forward delete') { if (cur < words.length) words.splice(cur, 1); }
    else if (/(end|finish|next) equation/.test(c)) { if (words.length) commits.push(words.join(' ')); words = []; cur = 0; }
    else if (/to (the )?(start|beginning|front)/.test(c)) cur = 0;
    else if (/to (the )?end/.test(c)) cur = words.length;
    else { // move left / right [n] [words]
      const m = c.match(/(left|right)(?: (\d+|\w+))?/)!;
      const n = m[2] ? (isNaN(+m[2]) ? (NUMBER_WORDS[m[2]] || 1) : +m[2]) : 1;
      cur = m[1] === 'left' ? Math.max(0, cur - n) : Math.min(words.length, cur + n);
    }
  });
  return { words, cur, commits, fixes, events };
}
