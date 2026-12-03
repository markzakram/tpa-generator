import type * as Docx from 'docx';

/** Pohon LaTeX kecil untuk rumus soal: cukup untuk pecahan, pangkat, indeks, akar, kurung, teks, dan simbol. */
type Simpul =
  | { k: 'teks'; s: string; normal?: boolean }
  | { k: 'grup'; isi: Simpul[] }
  | { k: 'frac'; atas: Simpul[]; bawah: Simpul[] }
  | { k: 'sqrt'; isi: Simpul[]; derajat?: Simpul[] }
  | { k: 'garis-atas'; isi: Simpul[] }
  | { k: 'skrip'; dasar: Simpul[]; atas?: Simpul[]; bawah?: Simpul[] }
  | { k: 'kurung'; buka: string; tutup: string; isi: Simpul[] };

const SIMBOL: Record<string, string> = {
  times: '×', div: '÷', lt: '<', gt: '>', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', pm: '±', mp: '∓', cdot: '·', ldots: '…', cdots: '⋯',
  dots: '…', infty: '∞', pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', gamma: 'γ', Delta: 'Δ', delta: 'δ', lambda: 'λ', mu: 'μ', sigma: 'σ',
  Sigma: 'Σ', rho: 'ρ', varphi: 'φ', phi: 'φ', omega: 'ω', Omega: 'Ω', circ: '°', to: '→', rightarrow: '→', Rightarrow: '⇒',
  Leftrightarrow: '⇔', leftrightarrow: '↔', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', emptyset: '∅',
  angle: '∠', triangle: '△', approx: '≈', equiv: '≡', therefore: '∴', because: '∵', land: '∧', lor: '∨', neg: '¬', parallel: '∥',
  perp: '⊥', sum: '∑', prod: '∏', int: '∫', surd: '√', cong: '≅', sim: '∼', langle: '⟨', rangle: '⟩', backslash: '\\', mid: '|',
  lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', '%': '%', '#': '#', '&': '&', '$': '$', '_': '_', '{': '{', '}': '}', ',': ' ',
  ';': ' ', quad: '  ', qquad: '    ', ' ': ' ', '!': '', sin: 'sin', cos: 'cos', tan: 'tan', log: 'log', ln: 'ln', lim: 'lim',
  max: 'max', min: 'min', exp: 'exp', '|': '‖', bar: '', vec: '', hat: '', overline: '', underline: '',
  oplus: '⊕', otimes: '⊗', odot: '⊙',
};

class Pengurai {
  i = 0;
  constructor(private s: string) {}
  urut(berhenti?: string): Simpul[] {
    const hasil: Simpul[] = [];
    while (this.i < this.s.length) {
      const c = this.s[this.i];
      if (c === '}' || (berhenti && this.s.startsWith(berhenti, this.i))) break;
      const atom = this.atom();
      if (!atom) continue;
      let dasar: Simpul[] = [atom];
      let atas: Simpul[] | undefined, bawah: Simpul[] | undefined;
      for (;;) {
        this.spasi();
        if (this.s[this.i] === '^') { this.i++; atas = this.argumen(); continue; }
        if (this.s[this.i] === '_') { this.i++; bawah = this.argumen(); continue; }
        break;
      }
      if (atas || bawah) dasar = [{ k: 'skrip', dasar, atas, bawah }];
      hasil.push(...dasar);
    }
    return hasil;
  }
  spasi() { while (this.s[this.i] === ' ') this.i++; }
  argumen(): Simpul[] {
    this.spasi();
    if (this.s[this.i] === '{') { this.i++; const isi = this.urut(); this.i++; return isi; }
    const a = this.atom();
    return a ? [a] : [];
  }
  perintah(): string {
    this.i++;
    const m = /^([a-zA-Z]+|.)/.exec(this.s.slice(this.i));
    const nama = m ? m[1] : '';
    this.i += nama.length;
    return nama;
  }
  atom(): Simpul | null {
    const c = this.s[this.i];
    if (c === '{') { this.i++; const isi = this.urut(); this.i++; return { k: 'grup', isi }; }
    if (c === '^' || c === '_') { this.i++; return { k: 'skrip', dasar: [], [c === '^' ? 'atas' : 'bawah']: this.argumen() } as Simpul; }
    if (c === '\\') {
      const nama = this.perintah();
      if (nama === 'frac' || nama === 'dfrac' || nama === 'tfrac') return { k: 'frac', atas: this.argumen(), bawah: this.argumen() };
      if (nama === 'sqrt') {
        let derajat: Simpul[] | undefined;
        this.spasi();
        if (this.s[this.i] === '[') { this.i++; derajat = this.urut(']'); this.i++; }
        return { k: 'sqrt', isi: this.argumen(), derajat };
      }
      if (nama === 'left') {
        const buka = this.batas();
        const isi = this.urut('\\right');
        if (this.s.startsWith('\\right', this.i)) this.i += 6;
        return { k: 'kurung', buka, tutup: this.batas(), isi };
      }
      if (nama === 'text' || nama === 'mathrm' || nama === 'operatorname' || nama === 'mathbf') {
        this.spasi();
        if (this.s[this.i] !== '{') return { k: 'teks', s: '' };
        let kedalaman = 0, mulai = ++this.i;
        while (this.i < this.s.length && (this.s[this.i] !== '}' || kedalaman > 0)) {
          if (this.s[this.i] === '{') kedalaman++;
          if (this.s[this.i] === '}') kedalaman--;
          this.i++;
        }
        const t = this.s.slice(mulai, this.i).replace(/\\([%#&$_{}])/g, '$1').replace(/\\\^\{\}/g, '^');
        this.i++;
        return { k: 'teks', s: t, normal: true };
      }
      if (nama === 'mathbb') { const a = this.argumen(); return { k: 'teks', s: a.map(teks).join('') === 'R' ? 'ℝ' : a.map(teks).join('') }; }
      if (nama === 'bar' || nama === 'overline') return { k: 'garis-atas', isi: this.argumen() };
      if (['vec', 'hat', 'underline', 'underset', 'overset', 'dot', 'tilde'].includes(nama)) return { k: 'grup', isi: this.argumen() };
      if (nama === 'begin' || nama === 'end') { this.argumen(); return null; }
      if (nama === '\\') return { k: 'teks', s: '; ' };
      return { k: 'teks', s: SIMBOL[nama] ?? nama, normal: ['sin', 'cos', 'tan', 'log', 'ln', 'lim', 'max', 'min', 'exp'].includes(nama) };
    }
    if (c === '&') { this.i++; return { k: 'teks', s: ' ' }; }
    this.i++;
    return { k: 'teks', s: c === '-' ? '−' : c };
  }
  batas(): string {
    this.spasi();
    if (this.s[this.i] === '\\') {
      const n = this.perintah();
      return ({ '{': '{', '}': '}', langle: '⟨', rangle: '⟩', '|': '‖', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉' } as Record<string, string>)[n] ?? '';
    }
    const c = this.s[this.i++];
    return c === '.' ? '' : c;
  }
}

const teks = (n: Simpul): string => n.k === 'teks' ? n.s : n.k === 'grup' ? n.isi.map(teks).join('') : '';

export function uraiLatex(s: string): Simpul[] {
  return new Pengurai(s).urut();
}

/** LaTeX -> komponen Math pustaka docx (OMML), sehingga rumus di Word bisa disunting. */
export function latexKeDocx(D: typeof Docx, latex: string): Docx.MathComponent[] {
  const ubah = (xs: Simpul[]): Docx.MathComponent[] => {
    const hasil: Docx.MathComponent[] = [];
    let buf = '';
    const dorong = () => { if (buf) hasil.push(new D.MathRun(buf)); buf = ''; };
    for (const n of xs) {
      if (n.k === 'teks') { buf += n.s; continue; }
      if (n.k === 'grup') { dorong(); hasil.push(...ubah(n.isi)); continue; }
      dorong();
      if (n.k === 'frac') hasil.push(new D.MathFraction({ numerator: ubah(n.atas), denominator: ubah(n.bawah) }));
      else if (n.k === 'sqrt') hasil.push(new D.MathRadical({ children: ubah(n.isi), ...(n.derajat?.length ? { degree: ubah(n.derajat) } : {}) }));
      else if (n.k === 'garis-atas') {
        hasil.push(new D.BuilderElement({ name: 'm:bar', children: [
          new D.BuilderElement({ name: 'm:barPr', children: [
            new D.BuilderElement({ name: 'm:pos', attributes: { val: { key: 'm:val', value: 'top' } } }),
          ] }),
          new D.BuilderElement({ name: 'm:e', children: ubah(n.isi) }),
        ] }));
      }
      else if (n.k === 'skrip') {
        const dasar = n.dasar.length ? ubah(n.dasar) : [new D.MathRun('')];
        if (n.atas && n.bawah) hasil.push(new D.MathSubSuperScript({ children: dasar, subScript: ubah(n.bawah), superScript: ubah(n.atas) }));
        else if (n.atas) hasil.push(new D.MathSuperScript({ children: dasar, superScript: ubah(n.atas) }));
        else hasil.push(new D.MathSubScript({ children: dasar, subScript: ubah(n.bawah!) }));
      } else if (n.k === 'kurung') {
        const isi = ubah(n.isi);
        if (n.buka === '(' && n.tutup === ')') hasil.push(new D.MathRoundBrackets({ children: isi }));
        else if (n.buka === '[' && n.tutup === ']') hasil.push(new D.MathSquareBrackets({ children: isi }));
        else if (n.buka === '{' && n.tutup === '}') hasil.push(new D.MathCurlyBrackets({ children: isi }));
        else { hasil.push(new D.MathRun(n.buka)); hasil.push(...isi); hasil.push(new D.MathRun(n.tutup)); }
      }
    }
    dorong();
    return hasil;
  };
  try {
    return ubah(uraiLatex(latex));
  } catch {
    return [new D.MathRun(latex)];
  }
}
