# SpokenTeX

Speak math out loud and watch it turn into LaTeX on a whiteboard. Next.js (App Router) + Tailwind CSS v4 + KaTeX.

## Develop

```bash
npm install
npm run dev   # http://localhost:3000
```

Speech recognition uses the browser's Web Speech API (Chrome, Edge, Safari).

## Layout

- `app/page.tsx`: the whiteboard markup (client component)
- `app/globals.css`: Tailwind import + the board styles (in `@layer components`, so Tailwind utilities override them)
- `lib/spokentex/engine.js`: the spoken-math → LaTeX parser (pure, no DOM)
- `lib/spokentex/board.js`: UI wiring: speech, cursor, board, export, localStorage
- `SpokenTeX.html`: the original single-file version, kept for reference

## Deploy

Push to GitHub and import the repo at https://vercel.com/new (zero config), or run `npx vercel`.
