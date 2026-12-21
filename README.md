# SpokenTeX

Speak math out loud and get LaTeX. Built for people who find typing hard,
so they can still do technical homework. The spoken-math → LaTeX translation is a deterministic,
rule-based parser: no language models are involved.

Next.js (App Router) + Tailwind CSS v4 + KaTeX.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # parser tests (vitest)
npm run typecheck
npm run lint
```

Speech recognition uses the browser's Web Speech API (Chrome, Edge, Safari).

## Layout

```
lib/spokentex/          the engine: pure functions, no DOM
  index.ts              public API: convert, tokenize, feed, KW, PH
  types.ts              Token, KwDef, Item, ConvertOpts
  lexicon/              vocabulary: what each spoken phrase means
    registry.ts         KW / PH tables and the def() helpers
    core.ts             relations, operators, structure, calculus, linear algebra, functions
    science.ts          physics / thermo / aero / astro constants, units, named equations
    words.ts            Greek letters, mishearing aliases, number words, typed symbols
  tokenizer.ts          spoken text -> tokens (longest phrase match)
  parser.ts             tokens -> TeX (recursive descent; grammar sketch at the top)
  buffer.ts             dictation buffer: cursor and voice commands ("backspace", "end equation")
lib/workspace/          UI state: reducer, next-word suggestions, phrase lists, export
components/workspace/   React components (sheet, composer, commands, phrase guide)
app/globals.css         Tailwind theme tokens + math styles
tests/                  convert examples + corpus snapshot, lexicon, buffer, word roles, UI state
docs/design.md          UI design: layout, interactions, tokens, future work
SpokenTeX.html          the original single-file version, kept for reference
```

## Adding vocabulary

Add a line to the right file in `lib/spokentex/lexicon/`, e.g.

```ts
sym(['golden ratio'], 'golden', '\\varphi');
```

Each phrase may belong to only one keyword (the lexicon throws on a duplicate). `npm test` checks that
every phrase produces TeX KaTeX can render, alone and in context. Add the phrases you care about to
`tests/corpus.ts`; if a change alters the corpus snapshot, review the diff and accept it with
`npm test -- -u`.

## Deploy

Push to GitHub and import the repo at https://vercel.com/new (zero config), or run `npx vercel`.
