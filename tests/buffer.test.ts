import { describe, expect, test } from 'vitest';
import { cleanInterim, feed } from '../lib/spokentex';

const empty = { words: [], cur: 0 };

describe('feed', () => {
  test('inserts words at the cursor', () => {
    expect(feed({ words: ['x', 'y'], cur: 1 }, 'plus')).toMatchObject({ words: ['x', 'plus', 'y'], cur: 2, commits: [] });
  });
  test('"end equation" commits and clears', () => {
    expect(feed(empty, 'x squared end equation y')).toMatchObject({ words: ['y'], cur: 1, commits: ['x squared'] });
  });
  test('backspace, scratch that, forward delete', () => {
    expect(feed(empty, 'a b c backspace').words).toEqual(['a', 'b']);
    expect(feed(empty, 'a b scratch that c').words).toEqual(['c']);
    expect(feed({ words: ['a', 'b'], cur: 0 }, 'forward delete').words).toEqual(['b']);
  });
  test('cursor movement', () => {
    expect(feed(empty, 'a b c move left 2 x').words).toEqual(['a', 'x', 'b', 'c']);
    expect(feed(empty, 'a b cursor to start x').words).toEqual(['x', 'a', 'b']);
    expect(feed({ words: ['a', 'b'], cur: 0 }, 'go to the end c').words).toEqual(['a', 'b', 'c']);
  });
  test('shows the intended word for common mishearings', () => {
    expect(feed(empty, 'sign of fee').words).toEqual(['sin', 'of', 'phi']);
    expect(feed(empty, 'new').words).toEqual(['new']);
  });
  test('strips thousands separators', () => {
    expect(feed(empty, '1,000,000').words).toEqual(['1000000']);
  });
});

describe('cleanInterim', () => {
  test('hides a control phrase still being spoken', () => {
    expect(cleanInterim('x plus 1 end equation')).toBe('x plus 1');
    expect(cleanInterim('x move left')).toBe('x');
  });
});

describe('feed: fixes and UI events', () => {
  test('reports each mishearing it corrects', () => {
    expect(feed(empty, 'sign x').fixes).toEqual([{ heard: 'sign', shown: 'sin' }]);
  });
  test('show / hide commands are events, not words', () => {
    const r = feed(empty, 'x show commands plus hide commands');
    expect(r.words).toEqual(['x', 'plus']);
    expect(r.events).toEqual(['show-commands', 'hide-commands']);
  });
});
