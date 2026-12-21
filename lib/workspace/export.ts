import { convert } from '@/lib/spokentex';
import type { Entry } from './state';

export const entryTex = (e: Entry) => convert(e.spoken, { keepCase: e.keep }).tex;

export function toLatexDocument(entries: Entry[]): string {
  return '\\documentclass{article}\n\\usepackage{amsmath,amssymb}\n\\begin{document}\n\n'
    + entries.map(e => '\\begin{equation*}\n' + entryTex(e) + '\n\\end{equation*}').join('\n\n')
    + '\n\n\\end{document}\n';
}

export function toMarkdown(entries: Entry[]): string {
  return entries.map(e => '$$\n' + entryTex(e) + '\n$$').join('\n\n') + '\n';
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
