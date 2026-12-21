import { describe, expect, test } from 'vitest';
import { initialState, reducer, type Action, type DocState } from '../lib/workspace/state';
import { suggestNext } from '../lib/workspace/suggest';

const run = (actions: Action[], s: DocState = initialState()) => actions.reduce(reducer, s);
const say = (text: string): Action => ({ type: 'speech', text, keepCaps: false });

describe('workspace reducer', () => {
  test('speech fills the buffer; "end equation" adds a numbered entry', () => {
    const s = run([say('x squared end equation'), say('y')]);
    expect(s.entries).toEqual([{ id: 1, spoken: 'x squared', keep: false }]);
    expect(s.words).toEqual(['y']);
  });
  test('commit keeps capitals for typed words', () => {
    const s = run([{ type: 'insert', words: ['A'] }, { type: 'commit', keepCaps: false }]);
    expect(s.entries[0].keep).toBe(true);
  });
  test('edit moves an entry back into an empty buffer only', () => {
    const s = run([say('a end equation'), say('b end equation'), { type: 'edit', id: 1 }]);
    expect(s.entries.map(e => e.spoken)).toEqual(['b']);
    expect(s.words).toEqual(['a']);
    expect(reducer(s, { type: 'edit', id: 2 })).toBe(s);
  });
  test('ids stay unique after deletes', () => {
    const s = run([say('a end equation'), { type: 'delete', id: 1 }, say('b end equation')]);
    expect(s.entries).toEqual([{ id: 2, spoken: 'b', keep: false }]);
  });
  test('erase board clears the sheet', () => {
    expect(run([say('a end equation'), say('erase board')]).entries).toEqual([]);
  });
  test('a correction can be undone', () => {
    let s = run([say('sign x')]);
    expect(s.words).toEqual(['sin', 'x']);
    expect(s.lastFix).toEqual({ heard: 'sign', shown: 'sin' });
    s = reducer(s, { type: 'useHeard' });
    expect(s.words).toEqual(['sign', 'x']);
    expect(s.lastFix).toBeNull();
  });
  test('voice opens and closes the commands panel', () => {
    expect(run([say('show commands')]).commandsOpen).toBe(true);
    expect(run([say('show commands'), say('hide commands')]).commandsOpen).toBe(false);
  });
  test('cursor editing', () => {
    const s = run([say('a b c'), { type: 'move', by: -1 }, { type: 'backspace' }, { type: 'insert', words: ['x'] }]);
    expect(s.words).toEqual(['a', 'x', 'c']);
    expect(s.cur).toBe(2);
  });
});

describe('suggestNext', () => {
  const s = (t: string) => suggestNext(t.split(' '));
  test('nothing for an empty buffer', () => expect(suggestNext([])).toEqual([]));
  test('matrix cells', () => expect(s('matrix a next b')).toEqual(['next', 'row', 'end matrix', 'end equation']));
  test('closed structures fall back to the defaults', () => expect(s('matrix a end matrix times x')).toContain('squared'));
  test('open group', () => expect(s('begin a plus b')[0]).toBe('end'));
});

describe('commands reference', () => {
  test('every phrase on the reference sheet renders valid TeX', async () => {
    const katex = (await import('katex')).default;
    const { REFERENCE, PHRASE_TOPICS } = await import('../lib/workspace/phrases');
    const { convert } = await import('../lib/spokentex');
    const phrases = [...REFERENCE.flatMap(s => s.lines.flatMap(l => l.say.split(', '))), ...PHRASE_TOPICS.flatMap(t => t.phrases)];
    for (const p of phrases) {
      const { tex } = convert(p);
      expect(tex, p).not.toBe('');
      expect(() => katex.renderToString(tex, { throwOnError: true }), p).not.toThrow();
    }
  });
});
