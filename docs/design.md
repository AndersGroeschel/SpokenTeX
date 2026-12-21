# SpokenTeX design

SpokenTeX turns spoken math into LaTeX. It is built for people who find typing hard, so every part of the
interface has to work by voice. A mouse, keyboard or touch screen is a backup, not a requirement.

Design canvas: https://claude.ai/artifact/Sq94DzEa6vZdkJRevCqA6h

## Principles

- **Deterministic.** The same words always give the same math. No LLM is involved in the translation.
  If the parser gets something wrong, the fix goes in the lexicon or grammar.
- **Voice first.** Anything you can click, you can also say.
- **Show the math, not the machinery.** The screen holds the equations, the words heard, and the controls.
  Don't add helper paragraphs, status captions or labels that repeat what is already visible. Add text
  only when it changes what the user will do next.
- **Large targets.** Every control is at least 44 × 44 px. You can make the math bigger with A− / A+.

## Layout

```
┌ header: logo / title ............ A− A+  [Commands]  ⚙  [Export LaTeX] ┐
│ ┌ sheet ───────────────────────────────┐  ┌ commands (optional) ┐     │
│ │ (1)  x² + 2x                         │  │ end equation  …     │     │
│ │ (2)  ∫₀¹ x dx          ← selected    │  │ backspace     …     │     │
│ └──────────────────────────────────────┘  │ Calculus            │     │
│ ┌ composer ────────────────────────────┐  │ All math phrases    │     │
│ │ (3)  live preview                    │  └─────────────────────┘     │
│ │ [x] [squared] [plus] |               │                              │
│ │ suggestions · correction             │                              │
│ │ Start  Delete word ← → Start over  Add ⏎                            │
│ └──────────────────────────────────────┘                              │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Header.** Editable document title, math size, Commands toggle (desktop only), settings (speech language,
  keep capitals) and Export (copy all, `.tex`, `.md`, erase all).
- **Sheet.** A numbered list of finished equations. Select one to see its LaTeX, copy it, delete it, or
  pull it back into the composer to edit by voice.
- **Composer.** The equation in progress, numbered as the next equation. It contains:
  - a live preview;
  - the words heard, shown as chips with a cursor between them;
  - next-word suggestions;
  - the last spelling correction;
  - the controls.

  It is pinned to the bottom of the window on every screen size, even when the sheet is empty, so the
  input is always in the same place. Adding an equation scrolls the sheet so the new one sits just above it.
- **Commands panel.** A reference sheet you can read while dictating. It lists the editing commands, then
  example phrases grouped by topic (Structure, Algebra, Calculus, Linear algebra, Engineering, Physics), like a
  printed cheat sheet. It is closed by default. When open, it docks to the right of the composer and scrolls on
  its own. On phones it is a collapsed row inside the composer. Say "show commands" or "hide commands" to
  toggle it. The content is `REFERENCE` in `lib/workspace/phrases.ts`, and a test checks that every phrase
  on it renders.
- **Phrase guide.** A side sheet opened by "Search all phrases". It has search and topic tabs (Algebra,
  Calculus, Linear algebra, Physics, Engineering, Commands). Each row shows what to say and what you get,
  plus an Insert button. The "You get" column is rendered by the real parser, so it can't go out of date.

## The composer

**Word chips.** Each word is coloured by the role the tokenizer gives it (`classifyWords`):

| Role    | Look                    | Example           |
|---------|-------------------------|-------------------|
| keyword | blue fill               | squared, over     |
| symbol  | outlined, serif italic  | x, alpha, two     |
| text    | outlined, plain         | words in "text …" |
| filler  | dimmed                  | the, um           |

Click a chip to move the cursor to the nearer side of it. You can also type at the cursor, which is a real
text input:

| Key           | Action                                  |
|---------------|-----------------------------------------|
| Space         | add the word                            |
| Enter         | add the equation to the sheet           |
| ← / →         | move between words (when the input is empty) |
| Backspace / Delete | remove a word (when the input is empty) |

**Corrections.** Some words are often misheard (`sign` → sine, `new` → nu). When the buffer swaps one, the
composer shows `“sign” → sine [Use “sign”]`. Clicking the button puts the original word back.

**Suggestions.** `suggestNext` looks at which structures are still open (matrix, cases, begin group, root,
power) and suggests how to continue or close the innermost one. When nothing is open it offers a few common
words. Clicking a suggestion acts as if you had said it.

## Voice commands

| Say                     | Does                         |
|-------------------------|------------------------------|
| end equation            | add to sheet                 |
| backspace / forward delete | delete a word             |
| scratch that            | clear the equation           |
| move left 3, cursor to end | move the cursor           |
| erase board             | clear the sheet              |
| show / hide commands    | toggle the commands panel    |

Structure words (begin … end, end root, end power, next / row, end matrix) are part of the grammar, not
commands. The parser owns them.

## Visual tokens

Defined in `app/globals.css` with `@theme`:

- **Ground** `#f6f7f9`, **ink** `#121826`, **muted** `#5b6474`, **line** `#e3e6eb`.
- **Accent** `#2f6fdf`. Used for the primary action, the active composer border, keyword chips and the cursor.
- **Fonts.** Inter for the interface, JetBrains Mono for spoken words and LaTeX, KaTeX for math.
- **Math size.** Controlled by `--math-scale`. The sheet uses `1.9rem × scale`; the live preview is a step
  larger.

## Accessibility

- Every control has a visible label or an `aria-label`.
- Focus is always visible.
- New equations are announced through a polite live region.
- Motion (waveform, blinking cursor) stops under `prefers-reduced-motion`.
- The phrase guide is a native `<dialog>`, so focus is trapped and Escape closes it.

## Code map

| Path                       | Role                                                    |
|----------------------------|---------------------------------------------------------|
| `lib/spokentex/`           | parser (lexicon, tokenizer, parser, dictation buffer)   |
| `lib/workspace/state.ts`   | pure reducer for the document and composer              |
| `lib/workspace/suggest.ts` | next-word suggestions                                    |
| `lib/workspace/export.ts`  | LaTeX / Markdown export                                  |
| `components/workspace/`    | React components                                        |

The state logic is pure and unit-tested in `tests/workspace.test.ts`. The components stay thin.

## Future work

- **Dark mode.** Tokens are in place; the dark palette still needs defining and checking for contrast.
- **Real audio level.** The waveform is decorative. Drive it from an `AnalyserNode` so users can see that the
  mic is picking them up.
- **Formal grammar.** Write the parser's grammar down and generate suggestions from it instead of the
  hand-written table.
- **Edit by number.** "edit equation 2", "delete equation 2".
- **Read aloud.** Speak an equation back (speech synthesis) to check it without reading.
- **Custom vocabulary.** Let users add their own corrections and phrases.
