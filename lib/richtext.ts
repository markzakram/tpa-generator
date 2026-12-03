/** Potongan teks sebaris: **tebal**, *miring*, ~~coret~~, $LaTeX$, dan ![](gambar). */
export type Potong =
  | { t: 'teks'; s: string; b?: boolean; i?: boolean; coret?: boolean }
  | { t: 'math'; s: string }
  | { t: 'img'; src: string };

const MATH = /(?<!\\)\$([^$]+?)(?<!\\)\$/g;

export function potong(sumber: string): Potong[] {
  const hasil: Potong[] = [];
  let akhir = 0;
  for (const m of sumber.matchAll(MATH)) {
    if (m.index! > akhir) gaya(sumber.slice(akhir, m.index), hasil);
    if (m[1].trim()) hasil.push({ t: 'math', s: m[1].trim() });
    else gaya(' ', hasil);
    akhir = m.index! + m[0].length;
  }
  if (akhir < sumber.length) gaya(sumber.slice(akhir), hasil);
  return hasil;
}

function gaya(s: string, keluar: Potong[]) {
  let b = false, i = false, coret = false, buf = '';
  const dorong = () => {
    if (buf) keluar.push({ t: 'teks', s: buf.replace(/\\\$/g, '$'), ...(b && { b }), ...(i && { i }), ...(coret && { coret }) });
    buf = '';
  };
  for (let k = 0; k < s.length; k++) {
    if (s.startsWith('![', k)) {
      const m = /^!\[[^\]]*\]\(([^)]+)\)/.exec(s.slice(k));
      if (m) { dorong(); keluar.push({ t: 'img', src: m[1] }); k += m[0].length - 1; continue; }
    }
    if (s.startsWith('**', k)) { dorong(); b = !b; k++; continue; }
    if (s.startsWith('~~', k)) { dorong(); coret = !coret; k++; continue; }
    if (s[k] === '*' && /\S/.test(s[k + 1] ?? '') && (k === 0 || /[\s(]/.test(s[k - 1]) || i)) { dorong(); i = !i; continue; }
    buf += s[k];
  }
  dorong();
}

/** Teks polos untuk pencarian, ekspor sederhana, dan pemeriksaan. */
export function polos(s: string): string {
  return potong(s).map((p) => (p.t === 'teks' ? p.s : p.t === 'math' ? latexPolos(p.s) : '[gambar]')).join('').replace(/\s+/g, ' ').trim();
}

/** Perkiraan bacaan LaTeX sebagai teks biasa (untuk pencarian/CSV, bukan tampilan). */
export function latexPolos(s: string): string {
  return s
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\(times)/g, '×').replace(/\\(div)/g, '÷').replace(/\\le\b/g, '≤').replace(/\\ge\b/g, '≥').replace(/\\ne\b/g, '≠')
    .replace(/\\pi\b/g, 'π').replace(/\\cdot\b/g, '·').replace(/\\circ\b/g, '°').replace(/\\left|\\right/g, '')
    .replace(/\{,\}/g, ',').replace(/[{}]/g, '').replace(/\\([a-zA-Z]+)/g, '$1').replace(/\s+/g, ' ').trim();
}
