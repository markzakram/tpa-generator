import { hashTeks, rng, type Rng } from '../rng';
import type { Blok, KodeSubtes, Opsi, Soal, SumberSoal, Tingkat } from '../types';

export type Pengecoh = { teks: string; alasan: string };

/** Hasil sebuah famili sebelum opsi diacak dan diberi nomor. */
export type Draf = {
  stem: Blok[];
  kunci: string;
  pengecoh: Pengecoh[];
  konsep: string;
  kataKunci?: string;
  langkah: string[];
  /**
   * Penyelesaian gaya FR: baris-baris hitungan atau uraian, tanpa nomor, ditampilkan di bawah judul "Penyelesaian".
   * Bila ada, menggantikan daftar Langkah. Satu baris boleh berisi satu persamaan, satu kalimat, atau satu paragraf.
   */
  penyelesaian?: string[];
  jebakan?: string;
  caraCepat?: string;
  bukti?: unknown;
};

export type Famili = {
  id: string;
  subtes: KodeSubtes;
  materi: string;
  submateri?: string;
  tingkat: Tingkat[];
  /** Perkiraan banyak soal unik yang bisa dibuat, per tingkat. */
  kapasitas: number;
  /** Variasi angka atau nama pada pola penyelesaian ini sebaiknya tidak terulang dalam satu paket. */
  sekaliPerPaket?: boolean;
  buat: (r: Rng, t: Tingkat) => Draf | null;
  /** Pemeriksa independen: membaca soal jadi lalu menurunkan kunci sendiri. Null bila cocok. */
  periksa: (s: Soal) => string | null;
  sumber?: SumberSoal;
  /** Famili figural membuat soal utuh sendiri karena opsinya gambar, bukan teks. */
  buatLangsung?: (seed: string, t: Tingkat, posisiKunci?: number) => Soal | null;
};

export const SEMUA_TINGKAT: Tingkat[] = ['mudah', 'sedang', 'sulit'];
export const HURUF = 'ABCDE';

export const p = (teks: string): Blok => ({ t: 'p', teks });
export const m = (latex: string) => `$${latex}$`;

export const fpb = (a: number, b: number): number => (b ? fpb(b, a % b) : Math.abs(a));

/** Angka gaya Indonesia: titik ribuan, koma desimal, tanda minus asli. */
export function fmt(n: number, desimal = 4): string {
  const bulat = Math.round(n * 10 ** desimal) / 10 ** desimal;
  const [i, d] = Math.abs(bulat).toString().split('.');
  return (bulat < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : '');
}
export const rp = (n: number) => 'Rp' + fmt(n, 0);

/** Pecahan sederhana sebagai LaTeX; bilangan bulat tampil tanpa garis pecahan. */
export function pecahan(a: number, b: number): string {
  if (b < 0) { a = -a; b = -b; }
  const g = fpb(a, b) || 1;
  const [x, y] = [a / g, b / g];
  return y === 1 ? String(x) : (x < 0 ? '-' : '') + `\\frac{${Math.abs(x)}}{${y}}`;
}
export const mp = (a: number, b: number) => m(pecahan(a, b));

/** Bilangan rasional sebagai pecahan LaTeX, dengan penyebut sekecil mungkin. */
export function mpDari(n: number): string {
  for (let q = 1; q <= 3000; q++) {
    const a = n * q;
    if (Math.abs(a - Math.round(a)) < 1e-7) return mp(Math.round(a), q);
  }
  return fmt(n);
}

/** Teks biasa dari stem, untuk pemeriksa. Rumus tetap LaTeX. */
export const teksStem = (s: Soal) => s.stem.map((b) => (b.t === 'p' ? b.teks : b.t === 'tabel' ? b.baris.flat().join(' ') : '')).join(' ');
export const teksKunci = (s: Soal) => s.opsi[s.kunci].teks ?? '';

/** Angka berurutan dari teks (format Indonesia). `$...$` dibuka dan \frac dibaca sebagai a/b. */
export function angkaDari(teks: string): number[] {
  const bersih = teks
    .replace(/Rp\s?/g, ' ')
    .replace(/\$[^$]*\$/g, (x) => ' ' + x.slice(1, -1).replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 $2').replace(/\{,\}/g, ',') + ' ');
  return [...bersih.matchAll(/(?<![\w.,])[−-]?\d{1,3}(?:\.\d{3})+(?:,\d+)?(?!\d)|(?<![\w.,])[−-]?\d+(?:,\d+)?/g)]
    .map((x) => Number(x[0].replace(/−/g, '-').replace(/\.(?=\d{3})/g, '').replace(',', '.')));
}

/** Nilai ekspresi LaTeX sederhana. Variabel diganti lewat `nilai`. Disesuaikan dari UTBK Generator. */
export function nilaiLatex(sumber: string, nilai: Record<string, number> = {}): number {
  let s = sumber.replace(/\$/g, '').replace(/\\text\{[^}]*\}/g, '').replace(/\\left|\\right/g, '').replace(/\\times|\\cdot/g, '*').replace(/\\div/g, '/').replace(/−/g, '-').replace(/\{,\}/g, '.').replace(/,/g, '.').replace(/\s+/g, '');
  s = s.replace(/(\\[a-zA-Z]+)|([a-zA-Z])/g, (x, perintah: string | undefined, c: string | undefined) => (perintah || !c || !(c in nilai) ? x : `(${nilai[c]})`));
  let i = 0;
  const lihat = () => s[i];
  const ekspresi = (): number => {
    let v = suku();
    while (lihat() === '+' || lihat() === '-') v = s[i++] === '+' ? v + suku() : v - suku();
    return v;
  };
  const suku = (): number => {
    let v = faktor();
    for (;;) {
      if (lihat() === '*') { i++; v *= faktor(); continue; }
      if (lihat() === '/') { i++; v /= faktor(); continue; }
      if (lihat() && /[\d(\\{]/.test(lihat())) { v *= faktor(); continue; }
      return v;
    }
  };
  const grup = (): number => {
    if (s[i] === '{') { i++; const v = ekspresi(); i++; return v; }
    return faktor();
  };
  const pangkat = (v: number): number => {
    if (lihat() === '^') { i++; return v ** grup(); }
    return v;
  };
  const faktor = (): number => {
    if (lihat() === '-') { i++; return -faktor(); }
    if (lihat() === '(' || lihat() === '{') {
      const tutup = lihat() === '(' ? ')' : '}';
      i++;
      const v = ekspresi();
      if (s[i] === tutup) i++;
      return pangkat(v);
    }
    if (s.startsWith('\\frac', i)) { i += 5; const a = grup(), b = grup(); return pangkat(a / b); }
    if (s.startsWith('\\sqrt', i)) { i += 5; return pangkat(Math.sqrt(grup())); }
    const angka = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (!angka) throw new Error('tidak terbaca: ' + s.slice(i) + ' dari ' + sumber);
    i += angka[0].length;
    return pangkat(Number(angka[0]));
  };
  const hasil = ekspresi();
  if (i < s.length) throw new Error('sisa: ' + s.slice(i) + ' dari ' + sumber);
  return hasil;
}

const OP = /\\le\b|\\ge\b|\\ne\b|≤|≥|≠|<|>|=/;

/** Kebenaran pernyataan seperti `$2x + y < 3$` pada nilai variabel tertentu. Rantai a > b > c didukung. */
export function benarkah(pernyataan: string, nilai: Record<string, number>): boolean {
  const t = pernyataan.replace(/\$/g, '').replace(/\\lt\b/g, '<').replace(/\\gt\b/g, '>');
  const potongan: string[] = [];
  const ops: string[] = [];
  let sisa = t;
  for (;;) {
    const x = OP.exec(sisa);
    if (!x) { potongan.push(sisa); break; }
    potongan.push(sisa.slice(0, x.index));
    ops.push(x[0]);
    sisa = sisa.slice(x.index + x[0].length);
  }
  const v = potongan.map((e) => nilaiLatex(e, nilai));
  return ops.every((o, i) => {
    const [a, b] = [v[i], v[i + 1]];
    if (o === '<') return a < b - 1e-9;
    if (o === '>') return a > b + 1e-9;
    if (o === '=') return Math.abs(a - b) < 1e-9;
    if (o === '≤' || o === '\\le') return a <= b + 1e-9;
    if (o === '≥' || o === '\\ge') return a >= b - 1e-9;
    return Math.abs(a - b) > 1e-9;
  });
}

export const sama = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));

/** Nilai angka teks opsi: rumus dulu, lalu angka pertama. */
export function nilaiOpsi(teks: string): number {
  const rumus = /\$([^$]+)\$/.exec(teks);
  if (rumus) {
    try { return nilaiLatex(rumus[1]); } catch { /* jatuh ke pembacaan angka */ }
  }
  const a = angkaDari(teks);
  return a.length ? a[0] : NaN;
}

export function cocok(s: Soal, harus: number): string | null {
  const dapat = nilaiOpsi(teksKunci(s));
  return sama(dapat, harus) ? null : `kunci ${dapat}, hitung ulang ${harus}`;
}

/** Pernyataan pada indeks kunci harus satu-satunya yang benar pada setiap contoh nilai. */
export function satuBenar(s: Soal, contoh: Record<string, number>[]): string | null {
  const benar = s.opsi.map((o) => contoh.every((c) => benarkah(o.teks ?? '', c)));
  const jumlah = benar.filter(Boolean).length;
  if (jumlah !== 1) return `${jumlah} opsi selalu benar`;
  return benar[s.kunci] ? null : 'kunci bukan opsi yang selalu benar';
}

/** Pengecoh angka dari daftar salah hitung; kembar dibuang, kekurangan diisi geseran. */
export function pengecohAngka(kunci: number, calon: { n: number; alasan: string }[], tampil: (n: number) => string, geser = [1, -1, 2, -2, 3, -3]): Pengecoh[] {
  const hasil: Pengecoh[] = [];
  const pakai = new Set([tampil(kunci)]);
  for (const c of calon) {
    const t = tampil(c.n);
    // Pengecoh negatif pada soal berjawaban positif terlalu mudah dibuang peserta.
    if (!Number.isFinite(c.n) || pakai.has(t) || (c.n < 0 && kunci >= 0)) continue;
    pakai.add(t);
    hasil.push({ teks: t, alasan: c.alasan });
    if (hasil.length === 4) return hasil;
  }
  const langkah = Math.max(1, Math.round(Math.abs(kunci) * 0.1));
  for (const g of geser) {
    const n = kunci + g * langkah;
    const t = tampil(n);
    if (pakai.has(t) || (n < 0 && kunci >= 0)) continue;
    pakai.add(t);
    hasil.push({ teks: t, alasan: `nilai ${t} tidak diperoleh dari langkah hitung yang benar` });
    if (hasil.length === 4) break;
  }
  return hasil;
}

/** Soal berjawaban angka. */
export function drafAngka(a: Omit<Draf, 'kunci' | 'pengecoh'> & { nilai: number; salah: { n: number; alasan: string }[]; tampil?: (n: number) => string }): Draf | null {
  const tampil = a.tampil ?? ((n: number) => fmt(n));
  const pengecoh = pengecohAngka(a.nilai, a.salah, tampil);
  if (pengecoh.length < 4) return null;
  const { nilai, salah, tampil: _t, ...sisa } = a;
  void salah; void _t;
  return { ...sisa, kunci: tampil(nilai), pengecoh };
}

/** Mengubah draf menjadi soal: opsi diacak, pembahasan dirakit, soal tidak layak ditolak. */
export function jadikanSoal(f: Famili, d: Draf, seed: string, t: Tingkat, posisiKunci?: number): Soal | null {
  const semua: Opsi[] = [{ teks: d.kunci }, ...d.pengecoh.map((x) => ({ teks: x.teks, alasan: x.alasan }))];
  if (semua.length !== 5 || semua.some((o) => !o.teks?.trim())) return null;
  if (new Set(semua.map((o) => o.teks!.replace(/\s+/g, ' ').trim())).size !== 5) return null;
  const r = rng(seed + '|opsi');
  const lain = r.shuffle(semua.slice(1));
  const posisi = posisiKunci ?? r.int(0, 4);
  const opsi = [...lain.slice(0, posisi), semua[0], ...lain.slice(posisi)];
  // Kuantitatif: alasan sudah dibuka dengan nilai opsi dan hitungannya, jadi tanpa awalan kalimat (revisi tim akademik, 14 Desember 2026).
  const alasanBaris = (a: string) => (f.subtes === 'kuantitatif' ? a.charAt(0).toUpperCase() + a.slice(1) : `Tidak tepat karena ${a}`);
  const opsiLain = opsi.map((o, i) => (o.alasan ? `${HURUF[i]}. ${alasanBaris(o.alasan)}` : null)).filter((x): x is string => !!x);
  // Jawaban di baris pertama agar peserta langsung tahu kunci sebelum membaca uraian (tim akademik, 14 Desember 2026).
  const pembahasan: Blok[] = [p(`**Jawaban:** ${HURUF[posisi]}. ${d.kunci}`), p('**Konsep:** ' + d.konsep)];
  if (d.kataKunci) pembahasan.push(p('**Kata Kunci:** ' + d.kataKunci));
  if (d.penyelesaian?.length) {
    pembahasan.push(p('**Penyelesaian:**'));
    d.penyelesaian.forEach((l) => pembahasan.push(p(l)));
  } else {
    pembahasan.push(p('**Langkah:**'));
    d.langkah.forEach((l, i) => pembahasan.push(p(`${i + 1}. ${l}`)));
  }
  pembahasan.push(p('**Pembahasan Opsi Lain:**'));
  opsiLain.forEach((l) => pembahasan.push(p(l)));
  if (d.jebakan) pembahasan.push(p('**Jebakan Soal:** ' + d.jebakan));
  if (d.caraCepat) pembahasan.push(p('**Cara Cepat:** ' + d.caraCepat));
  return {
    id: '',
    subtes: f.subtes,
    materi: f.materi,
    submateri: f.submateri,
    tingkat: t,
    stem: d.stem,
    opsi,
    kunci: posisi,
    pembahasan,
    sumber: f.sumber ?? 'variasi',
    asal: { famili: f.id, seed, bukti: d.bukti },
    sidik: hashTeks(f.id + '|' + JSON.stringify(d.stem) + '|' + [...semua].map((o) => o.teks).sort().join('|')),
  };
}

export function buatDariFamili(f: Famili, seed: string, t: Tingkat, posisiKunci?: number): Soal | null {
  if (f.buatLangsung) return f.buatLangsung(seed, t, posisiKunci);
  const r = rng(seed);
  for (let coba = 0; coba < 25; coba++) {
    const d = f.buat(r, t);
    if (!d) continue;
    const s = jadikanSoal(f, d, seed, t, posisiKunci);
    if (s) return s;
  }
  return null;
}

/** Pembentuk famili ringkas. */
export function famili(a: Omit<Famili, 'tingkat' | 'kapasitas'> & { tingkat?: Tingkat[]; kapasitas: number }): Famili {
  return { tingkat: SEMUA_TINGKAT, ...a };
}

export const NAMA = ['Ayu', 'Bima', 'Citra', 'Dimas', 'Eka', 'Fajar', 'Gita', 'Hana', 'Irfan', 'Joko', 'Kirana', 'Laras', 'Made', 'Nadia', 'Oki', 'Putri', 'Raka', 'Sinta', 'Tono', 'Wulan', 'Yusuf', 'Zahra'];
