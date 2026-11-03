// SpokenTeX board UI: wires the whiteboard markup in app/page.tsx to the engine,
// the Web Speech API and localStorage. Call initBoard() once the markup is mounted;
// it returns a cleanup function.
import katex from 'katex';
import { convert, tokenize, feed, KW } from './engine';

// Minimal Web Speech API types (not part of TypeScript's DOM lib).
interface SpeechResultList {
  readonly length: number;
  [i: number]: { readonly isFinal: boolean; [j: number]: { readonly transcript: string } };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: { resultIndex: number; results: SpeechResultList }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface Entry { spoken: string; keep: boolean; }

const BOARD_KEY = 'spokentex.board.v1';
const PEN_KEY = 'spokentex.pen';

export function initBoard(): () => void {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const ac = new AbortController(), sig = { signal: ac.signal };
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;

  let entries: Entry[] = [], words: string[] = [], cur = 0, pend = '', interim = '';
  let bufKeep = false, wantOn = false, rec: SpeechRecognitionLike | null = null, pen = '#16202c';
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  try { entries = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]'); } catch {}
  try { pen = localStorage.getItem(PEN_KEY) || pen; } catch {}
  const save = () => { try { localStorage.setItem(BOARD_KEY, JSON.stringify(entries)); } catch {} };
  const keep = () => bufKeep || $<HTMLInputElement>('keepcaps').checked;
  const texOf = (s: string, k: boolean) => convert(s, { keepCase: k }).tex;

  function render(el: HTMLElement, tex: string, display: boolean) {
    try { katex.render(tex, el, { displayMode: display, fleqn: true, throwOnError: false, strict: false }); return; } catch {}
    el.textContent = tex;
  }
  function toast(m: string) {
    const t = $('toast'); t.textContent = m;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.textContent = ''), 1800);
  }
  function copy(text: string, msg?: string) {
    const done = () => toast(msg || 'Copied');
    function fb() {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch { toast('Copy failed'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb); else fb();
  }
  function setPen(c: string) {
    pen = c;
    document.querySelectorAll<HTMLElement>('.pen').forEach(p => p.setAttribute('aria-pressed', String(p.dataset.c === c)));
    document.querySelector<HTMLElement>('.board')!.style.setProperty('--pen', c);
    try { localStorage.setItem(PEN_KEY, c); } catch {}
  }
  document.querySelectorAll<HTMLElement>('.pen').forEach(p => (p.onclick = () => setPen(p.dataset.c!)));

  function drawBoard() {
    const S = $('sheet'); S.textContent = '';
    if (!entries.length) {
      const h = document.createElement('div'); h.className = 'hint';
      h.textContent = 'Press Start listening and say an equation. Say "end equation" to put it on the board.';
      S.appendChild(h); return;
    }
    entries.forEach(e => {
      const tex = texOf(e.spoken, e.keep);
      const row = document.createElement('div'); row.className = 'eq';
      const m = document.createElement('div'); m.className = 'math'; render(m, tex, true);
      const src = document.createElement('div'); src.className = 'src'; src.textContent = e.spoken;
      const code = document.createElement('code'); code.textContent = tex;
      const t = document.createElement('div'); t.className = 'tools';
      const mk = (l: string, f: () => void) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.onclick = f; t.appendChild(b);
      };
      mk('Edit', () => {
        if (words.length) { toast('Finish the current equation first'); return; }
        entries = entries.filter(q => q !== e); save();
        words = e.spoken.split(/\s+/); cur = words.length; bufKeep = true;
        drawBoard(); drawCurrent(true);
      });
      mk('LaTeX', () => row.classList.toggle('showtex'));
      mk('Copy', () => copy(tex));
      mk('Erase', () => { entries = entries.filter(q => q !== e); save(); drawBoard(); });
      row.append(m, t, src, code); S.appendChild(row);
    });
    S.scrollTop = S.scrollHeight;
  }

  // ---- current equation: words + cursor
  function liveWords() {
    const ins = (interim + ' ' + pend).trim().split(/\s+/).filter(Boolean);
    return words.slice(0, cur).concat(ins, words.slice(cur));
  }
  function drawCurrent(focus?: boolean) {
    const wl = $('wordline');
    const had = focus || (document.activeElement && document.activeElement.id === 'cin');
    wl.textContent = '';
    const mkInput = () => {
      const inp = document.createElement('input');
      inp.id = 'cin'; inp.className = 'cin'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false;
      inp.setAttribute('aria-label', 'Cursor. Type a word, or use the arrow keys to move.');
      inp.value = pend; inp.style.width = Math.max(4, pend.length * 0.62 * 21 + 8) + 'px';
      inp.addEventListener('input', onCin); inp.addEventListener('keydown', onCinKey);
      inp.addEventListener('blur', () => { if (pend.trim()) { commitPend(); drawCurrent(); } });
      return inp;
    };
    let inp: HTMLInputElement | null = null;
    const place = () => {
      inp = mkInput(); wl.appendChild(inp);
      if (interim) { const s = document.createElement('span'); s.className = 'w interim'; s.textContent = interim; wl.appendChild(s); }
    };
    for (let i = 0; i <= words.length; i++) {
      if (i === cur) place();
      if (i < words.length) {
        const s = document.createElement('span'); s.className = 'w'; s.textContent = words[i];
        s.addEventListener('mousedown', ev => {
          ev.preventDefault();
          const r = s.getBoundingClientRect();
          commitPend(); cur = ev.clientX < r.left + r.width / 2 ? i : i + 1; drawCurrent(true);
        });
        wl.appendChild(s);
      }
    }
    if (had && inp) { const el: HTMLInputElement = inp; el.focus(); const n = el.value.length; el.setSelectionRange(n, n); }
    const full = liveWords().join(' ');
    matrixHint(full);
    const el = $('curMath');
    if (!full) { el.innerHTML = '<span class="placeholder">Start speaking…</span>'; return; }
    render(el, texOf(full, keep()), true);
  }
  function matrixHint(full: string) {
    let depth = 0;
    try {
      for (const t of tokenize(full, {})) {
        if (t.k !== 'kw') continue;
        const d = KW[t.v];
        if (d && d.sp === 'matrix') depth++; else if (t.v === 'endmatrix') depth--;
      }
    } catch {}
    $('hintCmd').textContent = depth > 0
      ? 'Inside a matrix: say "next" for the next entry, "row" for a new row, "end matrix" to get out.'
      : 'Say "end equation" to finish it. Click a word gap to move the cursor.';
  }
  $('wordline').addEventListener('mousedown', ev => {
    if ((ev.target as HTMLElement).id === 'wordline') { ev.preventDefault(); commitPend(); cur = words.length; drawCurrent(true); }
  }, sig);
  function commitPend() {
    const w = pend.trim().split(/\s+/).filter(Boolean); pend = '';
    if (w.length) { words.splice(cur, 0, ...w); cur += w.length; bufKeep = true; }
  }
  function onCin(e: Event) {
    const target = e.target as HTMLInputElement;
    const v = target.value; pend = v;
    if (/\s$/.test(v) && v.trim()) { commitPend(); drawCurrent(true); return; }
    target.style.width = Math.max(4, v.length * 0.62 * 21 + 8) + 'px';
    const full = liveWords().join(' ');
    if (full) render($('curMath'), texOf(full, keep()), true);
  }
  function onCinKey(e: KeyboardEvent) {
    const target = e.target as HTMLInputElement;
    const empty = !target.value;
    if (e.key === 'Enter') { e.preventDefault(); commitPend(); endEquation(); return; }
    if (e.key === 'ArrowLeft' && (empty || target.selectionStart === 0)) { e.preventDefault(); commitPend(); cur = Math.max(0, cur - 1); drawCurrent(true); }
    else if (e.key === 'ArrowRight' && (empty || target.selectionStart === target.value.length)) { e.preventDefault(); commitPend(); cur = Math.min(words.length, cur + 1); drawCurrent(true); }
    else if (e.key === 'Home' && empty) { e.preventDefault(); cur = 0; drawCurrent(true); }
    else if (e.key === 'End' && empty) { e.preventDefault(); cur = words.length; drawCurrent(true); }
    else if (e.key === 'Backspace' && empty) { e.preventDefault(); backspace(); }
    else if (e.key === 'Delete' && empty) { e.preventDefault(); if (cur < words.length) { words.splice(cur, 1); drawCurrent(true); } }
  }
  function backspace() { commitPend(); if (cur > 0) { words.splice(cur - 1, 1); cur--; } drawCurrent(true); }
  function moveCur(d: number) { commitPend(); cur = Math.max(0, Math.min(words.length, cur + d)); drawCurrent(true); }
  function endEquation() {
    commitPend(); const t = words.join(' ').trim();
    if (!t) { toast('Nothing to end'); return; }
    entries.push({ spoken: t, keep: keep() }); words = []; cur = 0; interim = ''; bufKeep = false;
    save(); drawBoard(); drawCurrent(true);
  }
  function takeSpeech(text: string) {
    const low = text.toLowerCase().replace(/[.,!?]+$/, '').trim();
    if (/^(erase board|clear board|erase the board|clear worksheet)$/.test(low)) { entries = []; save(); drawBoard(); return; }
    commitPend();
    const r = feed({ words, cur }, text);
    r.commits.forEach(c => entries.push({ spoken: c, keep: keep() }));
    words = r.words; cur = r.cur;
    if (r.commits.length) { save(); drawBoard(); bufKeep = false; }
  }
  $('back').onclick = backspace;
  $('curL').onclick = () => moveCur(-1);
  $('curR').onclick = () => moveCur(1);
  $('endEq').onclick = endEquation;
  $('scratch').onclick = () => { words = []; cur = 0; pend = ''; interim = ''; drawCurrent(true); };
  $('keepcaps').addEventListener('change', () => drawCurrent(), sig);

  function setStatus(s: string) { $('status').textContent = s; }
  function setUI(on: boolean) {
    $('mic').classList.toggle('on', on);
    $('micLabel').textContent = on ? 'Stop listening' : 'Start listening';
    $('recTag').classList.toggle('on', on);
  }
  if (!SR) {
    $<HTMLButtonElement>('mic').disabled = true;
    setStatus('No speech recognition in this browser. Use Chrome, Edge or Safari, or type / use system dictation at the cursor.');
  } else {
    const start = () => {
      const r = new SR();
      rec = r;
      r.lang = $<HTMLSelectElement>('lang').value; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
      r.onstart = () => { setUI(true); setStatus('Listening. The equation stays open until you say "end equation".'); };
      r.onresult = ev => {
        let im = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i], t = res[0].transcript;
          if (res.isFinal) takeSpeech(t.trim()); else im += t;
        }
        interim = im.trim().replace(/\b(end equation|finish equation|next equation|back ?space|scratch that|forward delete|(?:move|cursor|go|jump) .*)$/i, '').trim();
        interim = interim.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
        drawCurrent();
      };
      r.onerror = ev => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { wantOn = false; setStatus('Microphone blocked. Allow microphone access for this page, then try again.'); }
        else if (ev.error === 'network') setStatus('Speech service unreachable. Check your connection.');
        else if (ev.error !== 'aborted' && ev.error !== 'no-speech') setStatus('Speech error: ' + ev.error);
      };
      r.onend = () => {
        interim = ''; drawCurrent();
        if (wantOn) { try { start(); } catch { setUI(false); } }
        else { setUI(false); setStatus('Stopped. Your current equation is still open.'); }
      };
      try { r.start(); } catch (e) { setStatus('Could not start: ' + (e as Error).message); }
    };
    $('mic').addEventListener('click', () => { if (wantOn) { wantOn = false; rec?.stop(); } else { wantOn = true; start(); } }, sig);
    $('lang').addEventListener('change', () => { if (wantOn) rec?.stop(); }, sig);
  }

  const sheetTex = () => entries.map(e => texOf(e.spoken, e.keep));
  $('copyAll').onclick = () => copy(sheetTex().join('\n\n'), 'LaTeX copied');
  function dl(name: string, text: string, type: string) {
    const b = new Blob([text], { type: type + ';charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  $('dlTex').onclick = () => dl('board.tex',
    '\\documentclass{article}\n\\usepackage{amsmath,amssymb}\n\\begin{document}\n\n'
    + sheetTex().map(t => '\\begin{equation*}\n' + t + '\n\\end{equation*}').join('\n\n')
    + '\n\n\\end{document}\n', 'text/plain');
  $('dlMd').onclick = () => dl('board.md', sheetTex().map(t => '$$\n' + t + '\n$$').join('\n\n') + '\n', 'text/markdown');
  $('clear').onclick = () => { entries = []; save(); drawBoard(); };
  setPen(pen); drawBoard(); drawCurrent();

  return () => {
    wantOn = false; ac.abort(); clearTimeout(toastTimer);
    if (rec) { rec.onend = null; try { rec.abort(); } catch {} }
  };
}
