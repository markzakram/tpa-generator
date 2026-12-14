/**
 * Mesin soal kubus: Rotasi, Visualisasi, dan Jaring-jaring.
 *
 * Sebuah sisi kubus disimpan sebagai { tanda, n, u }: tanda pada sisi, arah normal ke luar, dan arah "atas" tanda.
 * Semua kunci diperiksa dari data gambar yang tampil dengan mencoba seluruh 24 putaran kubus, bukan dari cara soalnya dibuat.
 * Pemeriksa kedua memakai geometri `figural dadu` di scripts/verify-figural.ts.
 */
import { hashTeks, rng, type Rng } from '../rng';
import type { Blok, Opsi, Soal, Tingkat } from '../types';
import { HURUF, p, SEMUA_TINGKAT, type Famili } from '../variasi/dasar';
import { pembahasanFigural } from './bersama';

export type V3 = [number, number, number];
export type Sisi = { tanda: string; n: V3; u: V3 };
type M3 = number[][];

const silang = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1] + 0, a[2] * b[0] - a[0] * b[2] + 0, a[0] * b[1] - a[1] * b[0] + 0];
const sama = (a: V3, b: V3) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const kaliV = (M: M3, v: V3): V3 => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2] + 0) as V3;
const kaliM = (A: M3, B: M3): M3 => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j] + 0));
const balikan = (M: M3): M3 => [0, 1, 2].map((i) => [0, 1, 2].map((j) => M[j][i]));
const negatif = (v: V3): V3 => [0 - v[0], 0 - v[1], 0 - v[2]];

const IDENTITAS: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** Ke-24 putaran kubus, dibangun dari dua putaran seperempat. */
export const PUTARAN: M3[] = (() => {
  const RX: M3 = [[1, 0, 0], [0, 0, -1], [0, 1, 0]];
  const RY: M3 = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
  const hasil = new Map<string, M3>([[JSON.stringify(IDENTITAS), IDENTITAS]]);
  const antre = [IDENTITAS];
  while (antre.length) {
    const M = antre.pop()!;
    for (const R of [RX, RY]) {
      const N = kaliM(R, M);
      const k = JSON.stringify(N);
      if (!hasil.has(k)) { hasil.set(k, N); antre.push(N); }
    }
  }
  return [...hasil.values()];
})();

const SEMUA_NORMAL: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** Tiga sisi yang menghadap penonton. */
export const POSISI: { nama: 'atas' | 'kiri' | 'kanan'; n: V3 }[] = [
  { nama: 'atas', n: [0, 1, 0] },
  { nama: 'kiri', n: [0, 0, 1] },
  { nama: 'kanan', n: [1, 0, 0] },
];
const namaPosisi = (n: V3) => POSISI.find((x) => sama(x.n, n))?.nama ?? 'tersembunyi';

/** Arah acuan "atas" setiap sisi, dipakai untuk menyebut arah tanda sebagai bilangan. */
function acuan(n: V3): V3 {
  if (n[1] === 1) return [0, 0, -1];
  if (n[1] === -1) return [0, 0, 1];
  return [0, 1, 0];
}

/** Memutar v seperempat putaran berlawanan jarum jam, dilihat dari luar sisi n. */
const putar90 = (n: V3, v: V3): V3 => silang(n, v);

function putarK(n: V3, v: V3, k: number): V3 {
  let h = v;
  for (let i = 0; i < ((k % 4) + 4) % 4; i++) h = putar90(n, h);
  return h;
}

// ---------------------------------------------------------------- tanda

type Bentuk = { titik: [number, number][]; isi?: string; tebal?: number; terbuka?: boolean };
const HITAM = '#222222';
const ABU = '#B5B5B5';
const PUTIH = '#FFFFFF';

function lingkar(cx: number, cy: number, r: number, isi: string): Bentuk {
  const titik: [number, number][] = [];
  for (let i = 0; i < 24; i++) titik.push([cx + r * Math.cos((i * Math.PI) / 12), cy + r * Math.sin((i * Math.PI) / 12)]);
  return { titik, isi };
}

const persegi = (x1: number, y1: number, x2: number, y2: number, isi: string): Bentuk => ({ titik: [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], isi });

function batangMiring(sudut: number): Bentuk {
  const c = Math.cos(sudut), s = Math.sin(sudut), L = 0.72, T = 0.15;
  const pt = (a: number, b: number): [number, number] => [a * c - b * s, a * s + b * c];
  return { titik: [pt(-L, -T), pt(L, -T), pt(L, T), pt(-L, T)], isi: HITAM };
}

/** Simetri putar setiap tanda: 1 berarti arahnya selalu terlihat, 4 berarti arahnya tidak terlihat. */
export const TANDA: Record<string, { nama: string; simetri: 1 | 2 | 4; bentuk: Bentuk[] }> = {
  panah: { nama: 'panah', simetri: 1, bentuk: [{ titik: [[-0.15, -0.65], [0.15, -0.65], [0.15, 0.1], [0.42, 0.1], [0, 0.7], [-0.42, 0.1], [-0.15, 0.1]], isi: HITAM }] },
  segitiga: { nama: 'segitiga hitam', simetri: 1, bentuk: [{ titik: [[-0.55, -0.45], [0.55, -0.45], [0, 0.6]], isi: HITAM }] },
  setengah: { nama: 'bidang abu-abu setengah sisi', simetri: 1, bentuk: [persegi(-1, 0, 1, 1, ABU)] },
  sudut: { nama: 'bidang abu-abu segitiga', simetri: 1, bentuk: [{ titik: [[-1, 1], [1, 1], [-1, -1]], isi: ABU }] },
  campur: { nama: 'titik hitam-putih', simetri: 1, bentuk: [lingkar(-0.42, 0.42, 0.26, HITAM), lingkar(0.42, -0.42, 0.26, PUTIH)] },
  siku: { nama: 'bentuk siku', simetri: 1, bentuk: [{ titik: [[-0.5, 0.62], [-0.15, 0.62], [-0.15, -0.2], [0.5, -0.2], [0.5, -0.55], [-0.5, -0.55]], isi: HITAM }] },
  'dua-titik': { nama: 'dua titik', simetri: 2, bentuk: [lingkar(-0.42, 0.42, 0.24, HITAM), lingkar(0.42, -0.42, 0.24, HITAM)] },
  'tiga-titik': { nama: 'tiga titik', simetri: 2, bentuk: [lingkar(-0.5, 0.5, 0.2, HITAM), lingkar(0, 0, 0.2, HITAM), lingkar(0.5, -0.5, 0.2, HITAM)] },
  garis: { nama: 'tiga garis', simetri: 2, bentuk: [persegi(-0.68, 0.34, 0.68, 0.5, HITAM), persegi(-0.68, -0.08, 0.68, 0.08, HITAM), persegi(-0.68, -0.5, 0.68, -0.34, HITAM)] },
  batang: { nama: 'batang tegak', simetri: 2, bentuk: [persegi(-0.2, -0.72, 0.2, 0.72, HITAM)] },
  kotak: { nama: 'kotak hitam', simetri: 4, bentuk: [persegi(-0.42, -0.42, 0.42, 0.42, HITAM)] },
  'kotak-putih': { nama: 'kotak putih', simetri: 4, bentuk: [persegi(-0.48, -0.48, 0.48, 0.48, PUTIH)] },
  lingkaran: { nama: 'lingkaran putih', simetri: 4, bentuk: [lingkar(0, 0, 0.5, PUTIH)] },
  silang: { nama: 'tanda silang', simetri: 4, bentuk: [batangMiring(Math.PI / 4), batangMiring((3 * Math.PI) / 4)] },
};
const SEMUA_TANDA = Object.keys(TANDA);
const nama = (t: string) => TANDA[t]?.nama ?? t;
const besarAwal = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Daftar dalam kalimat: "a", "a dan b", "a, b, dan c". */
const daftar = (xs: string[]) => (xs.length < 3 ? xs.join(' dan ') : `${xs.slice(0, -1).join(', ')}, dan ${xs[xs.length - 1]}`);

/** Penanda huruf opsi kunci di dalam alasan pengecoh; diganti saat opsi sudah diurutkan. */
const KUNCI = '{kunci}';

/**
 * Besar putaran k kali seperempat putaran berlawanan arah jarum jam, dilihat dari luar sisi (sama dengan arah pada gambar).
 * Tanda bersimetri 2 tampak sama setelah setengah putaran, jadi arah seperempat putarannya tidak disebut.
 */
function kataPutar(k: number, tanda: string): string {
  const m = ((k % 4) + 4) % 4;
  if (m === 2) return 'setengah putaran';
  if (TANDA[tanda]?.simetri === 2) return 'seperempat putaran';
  return m === 1 ? 'seperempat putaran berlawanan arah jarum jam' : 'seperempat putaran searah jarum jam';
}

/** Banyak seperempat putaran (berlawanan arah jarum jam) dari arah `dari` ke arah `ke` pada sisi n. */
const selisihArah = (n: V3, dari: V3, ke: V3) => [0, 1, 2, 3].find((k) => sama(putarK(n, dari, k), ke)) ?? 0;

/** Tanda tanya digambar sebagai garis, agar tampil sama tanpa bergantung pada huruf yang terpasang. */
const TANYA: Bentuk[] = (() => {
  const titik: [number, number][] = [];
  for (let d = 170; d >= -55; d -= 15) titik.push([0.36 * Math.cos((d * Math.PI) / 180), 0.3 + 0.36 * Math.sin((d * Math.PI) / 180)]);
  titik.push([0, -0.12], [0, -0.3]);
  return [{ titik, terbuka: true, tebal: 4 }, lingkar(0, -0.58, 0.09, HITAM)];
})();

// ---------------------------------------------------------------- arah dan perbandingan

/** Arah tanda sebagai k: u adalah acuan yang diputar k kali seperempat putaran. */
export function arahK(s: Pick<Sisi, 'n' | 'u'>): number {
  for (let k = 0; k < 4; k++) if (sama(putarK(s.n, acuan(s.n), k), s.u)) return k;
  throw new Error('arah tanda bukan garis sisi');
}

const arahKanon = (s: Sisi) => {
  const langkah = 4 / (TANDA[s.tanda]?.simetri ?? 1);
  return arahK(s) % langkah;
};

/** Dua sisi pada posisi yang sama tampak sama bila tandanya sama dan arahnya sama setelah simetri tanda dihitung. */
export const samaTampak = (a: Sisi, b: Sisi) => a.tanda === b.tanda && sama(a.n, b.n) && arahKanon(a) === arahKanon(b);

export const sidikSisi = (s: Sisi) => `${s.tanda}:${arahKanon(s)}`;
export const sidikTampil = (v: Sisi[]) => POSISI.map((x) => { const s = v.find((y) => sama(y.n, x.n)); return s ? sidikSisi(s) : '-'; }).join('|');

const sisiPada = (n: V3, tanda: string, k: number): Sisi => ({ tanda, n, u: putarK(n, acuan(n), k) });
/** Tanda tanya selalu tegak, supaya arahnya tidak membocorkan arah jawaban. */
const sisiTanya = (s: Sisi): Sisi => sisiPada(s.n, '?', 0);
const putarSisi = (s: Sisi, M: M3): Sisi => ({ tanda: s.tanda, n: kaliV(M, s.n), u: kaliV(M, s.u) });

export function tampak(k: Sisi[]): Sisi[] {
  return POSISI.map((x) => k.find((s) => sama(s.n, x.n))).filter((s): s is Sisi => !!s);
}

/**
 * Pemeriksa Rotasi. Sebuah gambar mungkin berasal dari kubus utama bila ada putaran yang membuat semua sisi yang dikenal
 * cocok, dan sisi baru hanya memakai tanda yang belum terlihat, karena setiap sisi punya tanda berbeda.
 */
export function mungkinSamaKubus(utama: Sisi[], calon: Sisi[]): boolean {
  const dikenal = new Set(utama.map((s) => s.tanda));
  if (new Set(calon.map((s) => s.tanda)).size !== calon.length) return false;
  return PUTARAN.some((M) => {
    const pindah = utama.map((s) => putarSisi(s, M));
    return calon.every((c) => {
      const asal = pindah.find((s) => sama(s.n, c.n));
      return asal ? samaTampak(asal, c) : !dikenal.has(c.tanda);
    });
  });
}

/**
 * Pemeriksa Visualisasi: mencoba semua cara menempatkan kubus kedua terhadap kubus pertama, lalu semua cara menempatkan
 * kubus ketiga. Hasilnya himpunan semua isi sisi `?` yang mungkin. Soal sah hanya bila himpunan ini berisi satu jawaban.
 */
export function jawabanVisualisasi(v1: Sisi[], v2: Sisi[], v3: Sisi[]): Set<string> {
  const hasil = new Set<string>();
  const cocokDengan = (dasar: Sisi[], pindah: Sisi[]) => {
    const tandaDasar = new Set(dasar.map((s) => s.tanda));
    return pindah.every((s) => {
      if (s.tanda === '?') return true;
      const ada = dasar.find((d) => sama(d.n, s.n));
      return ada ? samaTampak(ada, s) : !tandaDasar.has(s.tanda);
    });
  };
  for (const M2 of PUTARAN) {
    const k2 = v2.map((s) => putarSisi(s, M2));
    if (!cocokDengan(v1, k2)) continue;
    const gabung = [...v1];
    for (const s of k2) if (!gabung.some((g) => sama(g.n, s.n))) gabung.push(s);
    for (const M3 of PUTARAN) {
      const k3 = v3.map((s) => putarSisi(s, M3));
      if (!cocokDengan(gabung, k3)) continue;
      const tanya = k3.find((s) => s.tanda === '?')!;
      const isi = gabung.find((g) => sama(g.n, tanya.n));
      if (!isi) { hasil.add('tidak-diketahui'); continue; }
      // Tanda yang terlihat pada kubus ketiga tidak bisa sekaligus mengisi sisi `?`.
      if (v3.some((s) => s.tanda === isi.tanda)) continue;
      // Isi sisi dikembalikan ke kedudukan kubus ketiga, sehingga arahnya bisa dibandingkan dengan opsi.
      hasil.add(sidikSisi(putarSisi(isi, balikan(M3))));
    }
  }
  return hasil;
}

// ---------------------------------------------------------------- jaring-jaring

export type SelJaring = { r: number; c: number; tanda: string; k: number };

/** Sebelas jaring-jaring kubus. Mirror dan putarannya juga dipakai agar tampilannya beragam. */
export const JARING_DASAR: { jenis: '1-4-1' | '2-3-1' | '2-2-2' | '3-3'; sel: [number, number][] }[] = [
  ...[[0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [1, 2]].map(([a, b]) => ({ jenis: '1-4-1' as const, sel: [[0, a], [1, 0], [1, 1], [1, 2], [1, 3], [2, b]] as [number, number][] })),
  ...[1, 2, 3].map((b) => ({ jenis: '2-3-1' as const, sel: [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, b]] as [number, number][] })),
  { jenis: '2-2-2', sel: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]] },
  { jenis: '3-3', sel: [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]] },
];

function olahJaring(sel: [number, number][], ubah: number): [number, number][] {
  let h = sel.map(([r, c]) => [r, c] as [number, number]);
  for (let i = 0; i < ubah % 4; i++) h = h.map(([r, c]) => [c, -r]);
  if (ubah >= 4) h = h.map(([r, c]) => [r, -c]);
  const minR = Math.min(...h.map((x) => x[0])), minC = Math.min(...h.map((x) => x[1]));
  return h.map(([r, c]) => [r - minR + 0, c - minC + 0]);
}

/** Melipat jaring ke belakang dengan gambar di sisi luar. */
export function lipatJaring(sel: SelJaring[]): { kubus: Sisi[]; rangka: Map<string, { n: V3; r: V3; u: V3 }> } | null {
  const ada = new Map(sel.map((x) => [`${x.r},${x.c}`, x]));
  const rangka = new Map<string, { n: V3; r: V3; u: V3 }>();
  const awal = sel[0];
  rangka.set(`${awal.r},${awal.c}`, { n: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0] });
  const antre: [number, number][] = [[awal.r, awal.c]];
  while (antre.length) {
    const [r, c] = antre.shift()!;
    const f = rangka.get(`${r},${c}`)!;
    const gerak: [number, number, { n: V3; r: V3; u: V3 }][] = [
      [r, c + 1, { n: f.r, r: negatif(f.n), u: f.u }],
      [r, c - 1, { n: negatif(f.r), r: f.n, u: f.u }],
      [r - 1, c, { n: f.u, r: f.r, u: negatif(f.n) }],
      [r + 1, c, { n: negatif(f.u), r: f.r, u: f.n }],
    ];
    for (const [nr, nc, g] of gerak) {
      const k = `${nr},${nc}`;
      if (!ada.has(k) || rangka.has(k)) continue;
      rangka.set(k, g);
      antre.push([nr, nc]);
    }
  }
  if (rangka.size !== 6) return null;
  const kubus = sel.map((x) => {
    const f = rangka.get(`${x.r},${x.c}`)!;
    return { tanda: x.tanda, n: f.n, u: putarK(f.n, f.u, x.k) };
  });
  if (SEMUA_NORMAL.some((n) => kubus.filter((s) => sama(s.n, n)).length !== 1)) return null;
  return { kubus, rangka };
}

/** Pemeriksa Jaring: mencari putaran kubus hasil lipatan yang cocok dengan dua sisi tampak. */
export function jawabanJaring(sel: SelJaring[], v: Sisi[]): Set<string> {
  const hasil = new Set<string>();
  const l = lipatJaring(sel);
  if (!l) return hasil;
  for (const M of PUTARAN) {
    const k = l.kubus.map((s) => putarSisi(s, M));
    const cocok = v.every((s) => {
      if (s.tanda === '?') return true;
      const a = k.find((x) => sama(x.n, s.n))!;
      return samaTampak(a, s);
    });
    if (!cocok) continue;
    const t = v.find((s) => s.tanda === '?')!;
    hasil.add(sidikSisi(k.find((x) => sama(x.n, t.n))!));
  }
  return hasil;
}

// ---------------------------------------------------------------- gambar

const ang = (x: number) => String(Math.round(x * 100) / 100);
type Peta = (s: number, t: number) => [number, number];

function bentukKeSvg(b: Bentuk[], peta: Peta): string {
  return b.map((x) => {
    const titik = x.titik.map(([s, t]) => peta(s, t).map(ang).join(',')).join(' ');
    if (x.terbuka) return `<polyline points="${titik}" fill="none" stroke="${HITAM}" stroke-width="${x.tebal ?? 3}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<polygon points="${titik}" fill="${x.isi ?? 'none'}" stroke="${HITAM}" stroke-width="0.9" stroke-linejoin="round"/>`;
  }).join('');
}

const bentukTanda = (t: string) => (t === '?' ? TANYA : TANDA[t].bentuk);

const V: [number, number] = [50, 50];
const SA: [number, number] = [-38, -20];
const SB: [number, number] = [38, -20];
const SC: [number, number] = [0, 42];

/** Proyeksi isometrik: sudut (1,1,1) ada di tengah gambar. */
function proyeksi(q: V3, dx = 0, dy = 0): [number, number] {
  const a = (1 - q[0]) / 2, b = (1 - q[2]) / 2, c = (1 - q[1]) / 2;
  return [V[0] + a * SA[0] + b * SB[0] + c * SC[0] + dx, V[1] + a * SA[1] + b * SB[1] + c * SC[1] + dy];
}

function sisiKeSvg(s: Sisi, dx = 0, dy = 0): string {
  const r = silang(s.u, s.n);
  const titik3 = (a: number, b: number): V3 => [s.n[0] + a * r[0] + b * s.u[0], s.n[1] + a * r[1] + b * s.u[1], s.n[2] + a * r[2] + b * s.u[2]];
  const peta: Peta = (a, b) => proyeksi(titik3(a, b), dx, dy);
  const tepi = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => peta(a, b).map(ang).join(',')).join(' ');
  const dasar = `<polygon points="${tepi}" fill="${PUTIH}"/>`;
  const garis = `<polygon points="${tepi}" fill="none" stroke="${HITAM}" stroke-width="1.5" stroke-linejoin="round"/>`;
  // Tanda tanya di sisi atas digambar tegak, karena proyeksi miring membuatnya sulit dibaca.
  const petaTanda: Peta = s.tanda === '?' && s.n[1] === 1 ? (a, b) => [50 + dx + a * 13, 30 + dy - b * 13] : peta;
  return dasar + bentukKeSvg(bentukTanda(s.tanda), petaTanda) + garis;
}

const kubusKeSvg = (v: Sisi[], dx = 0, dy = 0) => v.map((s) => sisiKeSvg(s, dx, dy)).join('');

function dokumen(isi: string, x: number, y: number, w: number, h: number, skala = 1): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w * skala)}" height="${Math.round(h * skala)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFFFFF"/>${isi}</svg>`;
}

export const svgKubus = (v: Sisi[], skala = 1.3) => dokumen(kubusKeSvg(v), 6, 4, 88, 92, skala);

/** Gambar satu sisi dalam bentuk miring yang sama dengan letaknya pada kubus, sehingga arah tanda tidak ambigu. */
export function svgSisiMiring(s: Sisi, skala = 1.25): string {
  const nm = namaPosisi(s.n);
  if (nm === 'atas') return dokumen(sisiKeSvg(s), 8, 6, 84, 48, skala);
  if (nm === 'kiri') return dokumen(sisiKeSvg(s), 8, 26, 46, 70, skala);
  return dokumen(sisiKeSvg(s), 46, 26, 46, 70, skala);
}

const svgDeretKubus = (daftar: Sisi[][], skala = 1.15) => dokumen(daftar.map((v, i) => kubusKeSvg(v, i * 100)).join(''), 6, 4, 88 + (daftar.length - 1) * 100, 92, skala);

const UKURAN_SEL = 30;

function selJaringKeSvg(x: SelJaring, dx: number, dy: number): string {
  const px = dx + x.c * UKURAN_SEL, py = dy + x.r * UKURAN_SEL, m = UKURAN_SEL / 2;
  const cx = px + m, cy = py + m;
  const k = ((x.k % 4) + 4) % 4;
  // Arah k berlawanan jarum jam seperti pada kubus.
  const putar = (s: number, t: number): [number, number] => (k === 0 ? [s, t] : k === 1 ? [-t, s] : k === 2 ? [-s, -t] : [t, -s]);
  const peta: Peta = (s, t) => { const [a, b] = putar(s, t); return [cx + a * m, cy - b * m]; };
  const sudut = `${ang(px)},${ang(py)} ${ang(px + UKURAN_SEL)},${ang(py)} ${ang(px + UKURAN_SEL)},${ang(py + UKURAN_SEL)} ${ang(px)},${ang(py + UKURAN_SEL)}`;
  return `<polygon points="${sudut}" fill="${PUTIH}"/>${bentukKeSvg(bentukTanda(x.tanda), peta)}<polygon points="${sudut}" fill="none" stroke="${HITAM}" stroke-width="1.5"/>`;
}

function svgJaringDanKubus(sel: SelJaring[], v: Sisi[], skala = 1.15): string {
  const baris = Math.max(...sel.map((x) => x.r)) + 1;
  const kolom = Math.max(...sel.map((x) => x.c)) + 1;
  const lebar = kolom * UKURAN_SEL, tinggi = baris * UKURAN_SEL;
  const tinggiTotal = Math.max(tinggi, 92) + 8;
  const dyJ = (tinggiTotal - tinggi) / 2;
  const jaring = sel.map((x) => selJaringKeSvg(x, 4, dyJ)).join('');
  const panahX = 4 + lebar + 8;
  const panahY = tinggiTotal / 2;
  const panah = `<polyline points="${panahX},${panahY} ${panahX + 18},${panahY}" fill="none" stroke="${HITAM}" stroke-width="2"/><polygon points="${panahX + 18},${panahY - 5} ${panahX + 27},${panahY} ${panahX + 18},${panahY + 5}" fill="${HITAM}"/>`;
  const dxK = panahX + 30 - 6;
  const dyK = (tinggiTotal - 92) / 2 - 4;
  return dokumen(jaring + panah + kubusKeSvg(v, dxK, dyK), 0, 0, dxK + 94, tinggiTotal, skala);
}

// ---------------------------------------------------------------- penyusun bersama

function kubusAcak(r: Rng, tanda: string[]): Sisi[] {
  return SEMUA_NORMAL.map((n, i) => sisiPada(n, tanda[i], r.int(0, 3)));
}

const tandaSim = (x: number) => SEMUA_TANDA.filter((t) => TANDA[t].simetri === x);

/** Memilih enam tanda dengan syarat sebaran arah: sim1 tanda bersimetri 1 dan sim2 tanda bersimetri 2, sisanya bebas. */
function pilihTanda(r: Rng, sim1: number, sim2: number): string[] {
  const a = r.shuffle(tandaSim(1)).slice(0, sim1);
  const b = r.shuffle(tandaSim(2)).slice(0, sim2);
  const sisa = r.shuffle(SEMUA_TANDA.filter((t) => !a.includes(t) && !b.includes(t))).slice(0, 6 - sim1 - sim2);
  return r.shuffle([...a, ...b, ...sisa]);
}

const altKubus = (v: Sisi[]) => 'Kubus dengan ' + v.map((s) => `${s.tanda === '?' ? 'tanda tanya' : nama(s.tanda)} di sisi ${namaPosisi(s.n)}`).join(', ');
const altSisi = (s: Sisi) => `Sisi kubus bergambar ${nama(s.tanda)}`;

type Rakitan = {
  f: Famili;
  seed: string;
  t: Tingkat;
  posisi?: number;
  stem: Blok[];
  kunci: Opsi;
  pengecoh: Opsi[];
  konsep: string;
  langkah: (huruf: string) => string[];
  gambar?: Blok[];
  jebakan?: string;
  caraCepat?: string;
  bukti: (urut: number[]) => unknown;
  isiSidik: string;
};

function rakit(a: Rakitan): Soal | null {
  if (a.pengecoh.length !== 4) return null;
  const r = rng(a.seed + '|opsi');
  const posisi = a.posisi ?? r.int(0, 4);
  const asli = [a.kunci, ...a.pengecoh];
  const urutLain = r.shuffle([1, 2, 3, 4]);
  const urut = [...urutLain.slice(0, posisi), 0, ...urutLain.slice(posisi)];
  const opsi = urut.map((i) => asli[i]).map((o) => (o.alasan ? { ...o, alasan: o.alasan.split(KUNCI).join(HURUF[posisi]) } : o));
  if (new Set(opsi.map((o) => o.svg)).size !== 5) return null;
  return {
    id: '',
    subtes: 'penalaran',
    materi: a.f.materi,
    tingkat: a.t,
    stem: a.stem,
    opsi,
    kunci: posisi,
    pembahasan: pembahasanFigural({ konsep: a.konsep, langkah: a.langkah(HURUF[posisi]), gambar: a.gambar, kunci: posisi, opsi, jebakan: a.jebakan, caraCepat: a.caraCepat }),
    sumber: 'figural',
    asal: { famili: a.f.id, seed: a.seed, bukti: a.bukti(urut) },
    sidik: hashTeks(`figural|${a.f.id}|${a.isiSidik}`),
  };
}

function cobaBerulang(seed: string, buat: (r: Rng) => Soal | null): Soal | null {
  for (let i = 0; i < 400; i++) {
    const s = buat(rng(`${seed}#${i}`));
    if (s) return s;
  }
  return null;
}

// ---------------------------------------------------------------- Rotasi

/** Banyak sisi tampak yang tetap tampak setelah putaran. */
const tetapTampak = (M: M3) => POSISI.filter((x) => POSISI.some((y) => sama(kaliV(M, x.n), y.n))).length;
const lewatSudutDepan = (M: M3) => sama(kaliV(M, [1, 1, 1]), [1, 1, 1]) && !sama(kaliV(M, [1, 0, 0]), [1, 0, 0]);
/** Putaran seperempat pada salah satu sumbu kubus: satu sisi tampak tetap di tempatnya. */
const seperempat = (M: M3) => POSISI.some((x) => sama(kaliV(M, x.n), x.n));

type CalonPengecoh = { v: Sisi[]; alasan: string; jenis: 'tukar' | 'putar' | 'campur' };

function calonPengecohRotasi(kunci: Sisi[]): CalonPengecoh[] {
  const hasil: CalonPengecoh[] = [];
  const pasang: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  const tukar = (i: number, j: number) => kunci.map((s, x) => (x === i ? sisiPada(s.n, kunci[j].tanda, arahK(kunci[j])) : x === j ? sisiPada(s.n, kunci[i].tanda, arahK(kunci[i])) : s));
  // Semua alasan membandingkan pengecoh dengan kubus yang benar setelah diputar (tanpa menyebut huruf opsi).
  const banding = 'Dibanding kubus yang benar,';
  const seharusnya = (i: number, j: number) => `${nama(kunci[i].tanda)} seharusnya di sisi ${namaPosisi(kunci[i].n)} dan ${nama(kunci[j].tanda)} di sisi ${namaPosisi(kunci[j].n)}`;
  for (const [i, j] of pasang) {
    hasil.push({ v: tukar(i, j), jenis: 'tukar', alasan: `${banding} letak ${nama(kunci[i].tanda)} dan ${nama(kunci[j].tanda)} tertukar (${seharusnya(i, j)}). Tidak ada putaran kubus yang menghasilkan susunan ini` });
  }
  kunci.forEach((s, i) => {
    for (const k of [1, 2, 3]) {
      if (TANDA[s.tanda].simetri === 4) continue;
      if (TANDA[s.tanda].simetri === 2 && k === 2) continue;
      const v = kunci.map((x, y) => (y === i ? { ...x, u: putarK(x.n, x.u, k) } : x));
      hasil.push({ v, jenis: 'putar', alasan: `${banding} ${nama(s.tanda)} di sisi ${namaPosisi(s.n)} terputar ${kataPutar(k, s.tanda)}, padahal memutar kubus tidak mengubah arah tanda terhadap sisi di sebelahnya` });
    }
  });
  for (const [i, j] of pasang) {
    const dasar = tukar(i, j);
    if (TANDA[dasar[i].tanda].simetri === 4) continue;
    const v = dasar.map((x, y) => (y === i ? { ...x, u: putarK(x.n, x.u, 1) } : x));
    // Setelah ditukar, sisi i berisi tanda kunci[j]; tanda itulah yang arahnya ikut diubah.
    hasil.push({ v, jenis: 'campur', alasan: `${banding} letak ${nama(kunci[i].tanda)} dan ${nama(kunci[j].tanda)} tertukar (${seharusnya(i, j)}), dan arah ${nama(kunci[j].tanda)} yang kini di sisi ${namaPosisi(kunci[i].n)} juga berubah. Tidak ada putaran kubus yang menghasilkan susunan ini` });
  }
  return hasil;
}

function buatRotasi(f: Famili, seed: string, t: Tingkat, posisi?: number): Soal | null {
  return cobaBerulang(seed, (r) => {
    const tanda = t === 'mudah' ? pilihTanda(r, 2, 2) : t === 'sedang' ? pilihTanda(r, 3, 2) : pilihTanda(r, 5, 1);
    const kubus = kubusAcak(r, tanda);
    const utama = tampak(kubus);
    const simUtama = utama.map((s) => TANDA[s.tanda].simetri);
    if (t === 'mudah' && simUtama.filter((x) => x < 4).length < 2) return null;
    if (t === 'sedang' && simUtama.filter((x) => x < 4).length < 2) return null;
    if (t === 'sulit' && simUtama.filter((x) => x === 1).length < 2) return null;

    let daftarPutaran: M3[];
    if (t === 'mudah') daftarPutaran = PUTARAN.filter(lewatSudutDepan);
    else if (t === 'sedang') daftarPutaran = PUTARAN.filter((M) => tetapTampak(M) === 2 && seperempat(M));
    else daftarPutaran = PUTARAN.filter((M) => tetapTampak(M) === 2 && !seperempat(M));
    if (!daftarPutaran.length) daftarPutaran = PUTARAN.filter((M) => tetapTampak(M) === 2);
    const M = r.pick(daftarPutaran);
    const kuncinya = tampak(kubus.map((s) => putarSisi(s, M)));
    if (!mungkinSamaKubus(utama, kuncinya)) return null;

    const sah = calonPengecohRotasi(kuncinya).filter((c) => !mungkinSamaKubus(utama, c.v));
    const pakai = new Set([sidikTampil(kuncinya)]);
    const pilih: CalonPengecoh[] = [];
    const urut = [...r.shuffle(sah.filter((c) => c.jenis === 'tukar')).slice(0, 2), ...r.shuffle(sah.filter((c) => c.jenis === 'putar')), ...r.shuffle(sah.filter((c) => c.jenis === 'campur'))];
    for (const c of urut) {
      const k = sidikTampil(c.v);
      if (pakai.has(k)) continue;
      pakai.add(k);
      pilih.push(c);
      if (pilih.length === 4) break;
    }
    if (pilih.length < 4) return null;

    const kunciOpsi: Opsi = { svg: svgKubus(kuncinya), alt: altKubus(kuncinya) };
    const pengecoh: Opsi[] = pilih.map((c) => ({ svg: svgKubus(c.v), alt: altKubus(c.v), alasan: c.alasan }));
    const tetap = utama.map((s) => ({ s, ke: putarSisi(s, M) })).filter((x) => POSISI.some((y) => sama(y.n, x.ke.n)));
    const baru = kuncinya.filter((s) => !utama.some((u) => u.tanda === s.tanda));
    return rakit({
      f, seed, t, posisi,
      stem: [
        p('Perhatikan kubus berikut. Setiap sisinya bertanda berbeda. Gambar mana yang mungkin merupakan kubus yang sama setelah diputar?'),
        { t: 'svg', svg: svgKubus(utama, 1.45), alt: altKubus(utama) },
      ],
      kunci: kunciOpsi,
      pengecoh,
      konsep: 'Memutar kubus mengubah letak sisi, tetapi tidak mengubah sisi yang bertetangga dan arah tanda terhadap sisi tetangganya.',
      langkah: () => [
        `Catat kubus utama: ${daftar(utama.map((s) => `${nama(s.tanda)} di sisi ${namaPosisi(s.n)}`))}.`,
        `Pada kubus yang benar, ${tetap.map((x) => {
          if (!sama(x.s.n, x.ke.n)) return `${nama(x.s.tanda)} berpindah dari sisi ${namaPosisi(x.s.n)} ke sisi ${namaPosisi(x.ke.n)}`;
          const diam = `${nama(x.s.tanda)} tetap di sisi ${namaPosisi(x.ke.n)} karena kubus diputar pada sumbu yang menembus sisi itu`;
          if (TANDA[x.s.tanda].simetri === 4) return diam;
          const k = selisihArah(x.ke.n, x.s.u, x.ke.u);
          const samaRupa = TANDA[x.s.tanda].simetri === 2 && k === 2 ? ' (bentuknya tetap tampak sama karena simetris)' : '';
          return `${diam}, sehingga tandanya ikut berputar ${kataPutar(k, x.s.tanda)}${samaRupa}`;
        }).join('; ')}.`,
        'Perubahan itu berasal dari satu putaran yang sama, dan arah setiap tanda sesuai dengan putaran tersebut.',
        ...(baru.length ? [`${besarAwal(nama(baru[0].tanda))} menempati sisi yang semula tidak terlihat, jadi tidak bertentangan dengan kubus utama.`] : []),
      ],
      jebakan: 'Opsi yang tandanya benar belum tentu sah. Periksa juga urutan sisi dan arah tandanya.',
      caraCepat: 'Mulai dari tanda yang arahnya paling jelas, lalu periksa tetangganya pada opsi.',
      bukti: (u) => ({ jenis: 'rotasi', utama, opsi: u.map((i) => (i === 0 ? kuncinya : pilih[i - 1].v)) }),
      isiSidik: `${sidikTampil(utama)}>${sidikTampil(kuncinya)}`,
    });
  });
}

function periksaRotasi(s: Soal): string | null {
  const b = s.asal.bukti as { utama: Sisi[]; opsi: Sisi[][] } | undefined;
  if (!b?.utama || b.opsi?.length !== 5) return 'bukti rotasi tidak ada';
  const sah = b.opsi.map((v, i) => (mungkinSamaKubus(b.utama, v) ? i : -1)).filter((i) => i >= 0);
  if (sah.length !== 1) return `opsi yang mungkin ada ${sah.length}`;
  if (sah[0] !== s.kunci) return `opsi sah ${HURUF[sah[0]]}, kunci ${HURUF[s.kunci]}`;
  for (let i = 0; i < 5; i++) if (s.opsi[i].svg !== svgKubus(b.opsi[i])) return `gambar opsi ${HURUF[i]} berbeda dari data`;
  return null;
}

// ---------------------------------------------------------------- pengecoh sisi

type CalonSisi = { s: Sisi; alasan: string };

/**
 * Pengecoh berupa satu sisi: tanda benar dengan arah salah, tanda sisi berhadapan, atau tanda lain pada kubus.
 * Hanya tanda yang pernah terlihat oleh peserta yang dipakai, karena alasan salahnya harus bisa ditelusuri.
 */
function pengecohSisi(r: Rng, kunci: Sisi, kubusPose: Sisi[], tampakLain: Sisi[], arahSaja: number, terlihat: (tanda: string) => boolean, tempat: string): CalonSisi[] {
  const hasil: CalonSisi[] = [];
  const pakai = new Set([sidikSisi(kunci)]);
  const tambah = (s: Sisi, alasan: string) => {
    const k = sidikSisi(s);
    if (pakai.has(k) || hasil.length >= 4 || !terlihat(s.tanda)) return;
    pakai.add(k);
    hasil.push({ s, alasan });
  };
  const n = kunci.n;
  // Arah salah pada tanda yang benar.
  const arahLain = r.shuffle([1, 2, 3]).map((d) => ({ ...kunci, u: putarK(n, kunci.u, d) }));
  let pakaiArah = 0;
  for (const s of arahLain) {
    if (pakaiArah >= arahSaja) break;
    if (sidikSisi(s) === sidikSisi(kunci)) continue;
    // Arah s adalah arah kunci yang diputar (s.u dibanding kunci.u); arah yang benar tampak pada opsi kunci dan gambar penjelas.
    tambah(s, `Tandanya benar, yaitu ${nama(kunci.tanda)}, tetapi terputar ${kataPutar(selisihArah(n, kunci.u, s.u), kunci.tanda)} dibanding arah yang benar pada gambar penjelas`);
    pakaiArah = hasil.length;
  }
  // Tanda sisi berhadapan.
  const lawan = kubusPose.find((x) => sama(x.n, negatif(n)));
  if (lawan) tambah(sisiPada(n, lawan.tanda, r.int(0, 3)), `${nama(lawan.tanda)} berhadapan dengan ${nama(kunci.tanda)}, tanda yang mengisi sisi ${namaPosisi(n)}, sehingga ${nama(lawan.tanda)} justru tersembunyi di sisi belakang`);
  // Tanda yang sudah tampak.
  for (const x of r.shuffle(tampakLain)) tambah(sisiPada(n, x.tanda, r.int(0, 3)), `${nama(x.tanda)} sudah tampak pada sisi ${namaPosisi(x.n)} ${tempat}, padahal setiap sisi bertanda berbeda, sehingga tanda itu tidak mungkin muncul lagi di sisi ${namaPosisi(n)}`);
  // Tanda yang tersembunyi karena berhadapan dengan sisi yang tampak.
  for (const x of r.shuffle(tampakLain)) {
    const belakang = kubusPose.find((y) => sama(y.n, negatif(x.n)));
    if (belakang) tambah(sisiPada(n, belakang.tanda, r.int(0, 3)), `${nama(belakang.tanda)} berhadapan dengan ${nama(x.tanda)} yang tampak di sisi ${namaPosisi(x.n)}, sehingga ${nama(belakang.tanda)} tersembunyi di sisi belakang pada kedudukan ini`);
  }
  return hasil;
}

// ---------------------------------------------------------------- Visualisasi

function buatVisualisasi(f: Famili, seed: string, t: Tingkat, posisi?: number): Soal | null {
  return cobaBerulang(seed, (r) => {
    const tanda = t === 'mudah' ? pilihTanda(r, 1, 2) : t === 'sedang' ? pilihTanda(r, 3, 2) : pilihTanda(r, 5, 1);
    const kubus = kubusAcak(r, tanda);
    const M1 = r.pick(PUTARAN);
    const v1 = tampak(kubus.map((s) => putarSisi(s, M1)));
    const M2 = r.pick(PUTARAN);
    const v2 = tampak(kubus.map((s) => putarSisi(s, M2)));
    const bersama = v1.filter((a) => v2.some((b) => b.tanda === a.tanda)).length;
    if (t === 'mudah' && bersama !== 2) return null;
    if (t === 'sedang' && bersama < 1) return null;
    if (t === 'sulit' && bersama !== 1) return null;
    if (bersama === 3) return null;

    const M3 = r.pick(PUTARAN);
    const pose = kubus.map((s) => putarSisi(s, M3));
    const v3Penuh = tampak(pose);
    // Kubus ketiga yang kedudukannya sama dengan kubus sebelumnya membuat jawaban tinggal disalin.
    if (sidikTampil(v3Penuh) === sidikTampil(v1) || sidikTampil(v3Penuh) === sidikTampil(v2)) return null;
    const dilihat = (x: Sisi) => v1.some((a) => a.tanda === x.tanda) || v2.some((a) => a.tanda === x.tanda);
    const calonTanya = v3Penuh.filter(dilihat);
    if (!calonTanya.length) return null;
    const tanya = r.pick(calonTanya);
    const lain = v3Penuh.filter((x) => x !== tanya);
    if (!lain.every(dilihat)) return null;
    const sim = TANDA[tanya.tanda].simetri;
    if (t === 'mudah' && sim === 1) return null;
    if (t === 'sulit' && sim !== 1) return null;
    const dariSatuKubus = [v1, v2].some((v) => v3Penuh.filter((x) => v.some((a) => a.tanda === x.tanda)).length === 3);
    if (t === 'mudah' && !dariSatuKubus) return null;
    if (t === 'sulit' && dariSatuKubus) return null;

    const v3 = v3Penuh.map((x) => (x === tanya ? sisiTanya(x) : x));
    const jawaban = jawabanVisualisasi(v1, v2, v3);
    if (jawaban.size !== 1 || !jawaban.has(sidikSisi(tanya))) return null;

    const terlihat = (tanda: string) => v1.some((a) => a.tanda === tanda) || v2.some((a) => a.tanda === tanda);
    const calon = pengecohSisi(r, tanya, pose, lain, t === 'mudah' ? 1 : t === 'sedang' ? 2 : 3, terlihat, 'di kubus ketiga');
    if (calon.length < 4) return null;
    if (calon.some((c) => jawaban.has(sidikSisi(c.s)))) return null;

    const pasangan = SEMUA_NORMAL.filter((n) => n[0] + n[1] + n[2] > 0).map((n) => [pose.find((x) => sama(x.n, n))!, pose.find((x) => sama(x.n, negatif(n)))!]);
    const terbukti = pasangan.filter(([a, b]) => dilihat(a) && dilihat(b));
    const gambarJawab: Blok = { t: 'svg', svg: svgKubus(v3Penuh, 1.2), alt: 'Gambar penjelas. ' + altKubus(v3Penuh) };
    return rakit({
      f, seed, t, posisi,
      stem: [
        p('Tiga gambar berikut menunjukkan kubus yang sama dari sudut pandang berbeda. Setiap sisinya bertanda berbeda. Gambar apa yang tepat untuk sisi bertanda tanya pada kubus ketiga?'),
        { t: 'svg', svg: svgDeretKubus([v1, v2, v3]), alt: `Tiga kubus. Pertama: ${altKubus(v1)}. Kedua: ${altKubus(v2)}. Ketiga: ${altKubus(v3)}.` },
      ],
      kunci: { svg: svgSisiMiring(tanya), alt: altSisi(tanya) },
      pengecoh: calon.map((c) => ({ svg: svgSisiMiring(c.s), alt: altSisi(c.s), alasan: c.alasan })),
      konsep: 'Beberapa tampilan kubus yang sama dapat digabung untuk mengetahui letak semua tanda. Tanda yang muncul pada dua tampilan menjadi patokan.',
      langkah: () => [
        `Tanda yang muncul pada kubus pertama dan kedua, yaitu ${daftar(v1.filter((a) => v2.some((b) => b.tanda === a.tanda)).map((a) => nama(a.tanda)))}, dipakai sebagai patokan untuk menggabungkan kedua tampilan.`,
        ...(terbukti.length ? [`Dari penggabungan itu, sisi yang berhadapan dapat ditentukan: ${daftar(terbukti.map(([a, b]) => `${nama(a.tanda)} dengan ${nama(b.tanda)}`))}.`] : []),
        `Kubus ketiga memperlihatkan ${daftar(lain.map((x) => `${nama(x.tanda)} di sisi ${namaPosisi(x.n)}`))}. Putar kubus gabungan ke kedudukan itu.`,
        `Sisi ${namaPosisi(tanya.n)} kemudian berisi ${nama(tanya.tanda)}, dengan arah seperti pada gambar berikut.`,
      ],
      gambar: [gambarJawab],
      jebakan: TANDA[tanya.tanda].simetri < 4 ? 'Selain tandanya, arah tanda juga harus cocok dengan kedudukan kubus ketiga.' : undefined,
      caraCepat: 'Coret dulu tanda yang sudah tampak pada kubus ketiga dan tanda yang berhadapan dengan sisi bertanda tanya.',
      bukti: (u) => ({ jenis: 'visualisasi', v1, v2, v3, opsi: u.map((i) => (i === 0 ? tanya : calon[i - 1].s)) }),
      isiSidik: `${sidikTampil(v1)}>${sidikTampil(v2)}>${sidikTampil(v3)}`,
    });
  });
}

function periksaVisualisasi(s: Soal): string | null {
  const b = s.asal.bukti as { v1: Sisi[]; v2: Sisi[]; v3: Sisi[]; opsi: Sisi[] } | undefined;
  if (!b?.v1 || b.opsi?.length !== 5) return 'bukti visualisasi tidak ada';
  const diketahui = b.v3.filter((x) => x.tanda !== '?');
  if ([b.v1, b.v2].some((v) => diketahui.every((x) => v.some((y) => sama(y.n, x.n) && sidikSisi(y) === sidikSisi(x))))) return 'kubus ketiga sama kedudukannya dengan kubus sebelumnya';
  const j = jawabanVisualisasi(b.v1, b.v2, b.v3);
  if (j.size !== 1) return `jawaban yang mungkin ada ${j.size}`;
  const sah = b.opsi.map((x, i) => (j.has(sidikSisi(x)) ? i : -1)).filter((i) => i >= 0);
  if (sah.length !== 1) return `opsi yang cocok ada ${sah.length}`;
  if (sah[0] !== s.kunci) return `opsi cocok ${HURUF[sah[0]]}, kunci ${HURUF[s.kunci]}`;
  for (let i = 0; i < 5; i++) if (s.opsi[i].svg !== svgSisiMiring(b.opsi[i])) return `gambar opsi ${HURUF[i]} berbeda dari data`;
  return null;
}

// ---------------------------------------------------------------- Jaring-jaring

function buatJaring(f: Famili, seed: string, t: Tingkat, posisi?: number): Soal | null {
  return cobaBerulang(seed, (r) => {
    const kelompok = t === 'mudah' ? JARING_DASAR.filter((x) => x.jenis === '1-4-1') : t === 'sedang' ? JARING_DASAR : JARING_DASAR.filter((x) => x.jenis !== '1-4-1');
    const dasar = r.pick(kelompok);
    const koordinat = olahJaring(dasar.sel, t === 'mudah' ? r.int(0, 1) * 2 : r.int(0, 7));
    const tanda = t === 'mudah' ? pilihTanda(r, 1, 2) : t === 'sedang' ? pilihTanda(r, 3, 2) : pilihTanda(r, 5, 1);
    const sel: SelJaring[] = koordinat.map(([baris, kolom], i) => ({ r: baris, c: kolom, tanda: tanda[i], k: r.int(0, 3) }));
    const hasil = lipatJaring(sel);
    if (!hasil) return null;
    const M = r.pick(PUTARAN);
    const pose = hasil.kubus.map((s) => putarSisi(s, M));
    const penuh = tampak(pose);
    const pilihan = penuh.filter((x) => (t === 'mudah' ? TANDA[x.tanda].simetri > 1 : t === 'sulit' ? TANDA[x.tanda].simetri === 1 : true));
    if (!pilihan.length) return null;
    const tanya = r.pick(pilihan);
    const lain = penuh.filter((x) => x !== tanya);
    const v = penuh.map((x) => (x === tanya ? sisiTanya(x) : x));
    const j = jawabanJaring(sel, v);
    if (j.size !== 1 || !j.has(sidikSisi(tanya))) return null;

    const calon = pengecohSisi(r, tanya, pose, lain, t === 'mudah' ? 1 : t === 'sedang' ? 2 : 3, () => true, 'di kubus hasil lipatan');
    if (calon.length < 4) return null;
    if (calon.some((c) => j.has(sidikSisi(c.s)))) return null;

    const pasangan = SEMUA_NORMAL.filter((n) => n[0] + n[1] + n[2] > 0).map((n) => [pose.find((x) => sama(x.n, n))!, pose.find((x) => sama(x.n, negatif(n)))!]);
    return rakit({
      f, seed, t, posisi,
      stem: [
        p('Jaring-jaring di sebelah kiri dilipat ke belakang dengan gambar berada di sisi luar sehingga membentuk kubus di sebelah kanan. Gambar apa yang tepat untuk sisi bertanda tanya?'),
        { t: 'svg', svg: svgJaringDanKubus(sel, v), alt: `Jaring-jaring kubus berisi ${sel.map((x) => nama(x.tanda)).join(', ')}, dan ${altKubus(v)}.` },
      ],
      kunci: { svg: svgSisiMiring(tanya), alt: altSisi(tanya) },
      pengecoh: calon.map((c) => ({ svg: svgSisiMiring(c.s), alt: altSisi(c.s), alasan: c.alasan })),
      konsep: 'Lipat jaring-jaring dalam pikiran dengan satu persegi sebagai alas. Sisi yang berhadapan tidak pernah terlihat bersamaan, dan arah tanda mengikuti lipatan.',
      langkah: () => [
        `Pasangan sisi berhadapan pada jaring-jaring ini: ${daftar(pasangan.map(([a, b]) => `${nama(a.tanda)} dengan ${nama(b.tanda)}`))}.`,
        `Kubus memperlihatkan ${daftar(lain.map((x) => `${nama(x.tanda)} di sisi ${namaPosisi(x.n)}`))}, sehingga pasangan berhadapan keduanya, yaitu ${daftar(lain.map((x) => nama(pose.find((y) => sama(y.n, negatif(x.n)))!.tanda)))}, tersembunyi.`,
        `Sisi bertanda tanya hanya mungkin berisi ${nama(tanya.tanda)} atau pasangan berhadapannya. Urutan sisi di sudut kubus menentukan bahwa sisi ${namaPosisi(tanya.n)} berisi ${nama(tanya.tanda)}, dengan arah seperti pada gambar berikut.`,
      ],
      gambar: [{ t: 'svg', svg: svgKubus(penuh, 1.2), alt: 'Gambar penjelas. ' + altKubus(penuh) }],
      jebakan: TANDA[tanya.tanda].simetri < 4 ? 'Tanda yang benar dengan arah yang salah tetap keliru, jadi perhatikan arah lipatan.' : undefined,
      caraCepat: 'Tentukan dulu pasangan sisi yang berhadapan. Biasanya dua opsi langsung gugur.',
      bukti: (u) => ({ jenis: 'jaring', sel, v, opsi: u.map((i) => (i === 0 ? tanya : calon[i - 1].s)) }),
      isiSidik: `${sel.map((x) => `${x.r},${x.c},${x.tanda}:${((x.k % (4 / TANDA[x.tanda].simetri)))}`).join(';')}>${sidikTampil(v)}`,
    });
  });
}

function periksaJaring(s: Soal): string | null {
  const b = s.asal.bukti as { sel: SelJaring[]; v: Sisi[]; opsi: Sisi[] } | undefined;
  if (!b?.sel || b.opsi?.length !== 5) return 'bukti jaring tidak ada';
  const j = jawabanJaring(b.sel, b.v);
  if (j.size !== 1) return `jawaban yang mungkin ada ${j.size}`;
  const sah = b.opsi.map((x, i) => (j.has(sidikSisi(x)) ? i : -1)).filter((i) => i >= 0);
  if (sah.length !== 1) return `opsi yang cocok ada ${sah.length}`;
  if (sah[0] !== s.kunci) return `opsi cocok ${HURUF[sah[0]]}, kunci ${HURUF[s.kunci]}`;
  for (let i = 0; i < 5; i++) if (s.opsi[i].svg !== svgSisiMiring(b.opsi[i])) return `gambar opsi ${HURUF[i]} berbeda dari data`;
  return null;
}

// ---------------------------------------------------------------- famili

function famili(id: string, materi: string, buat: typeof buatRotasi, periksa: (s: Soal) => string | null): Famili {
  const f: Famili = {
    id, subtes: 'penalaran', materi, tingkat: SEMUA_TINGKAT, kapasitas: 5000, sumber: 'figural',
    buat: () => null,
    periksa,
    buatLangsung: (seed, t, posisi) => buat(f, seed, t, posisi),
  };
  return f;
}

export const FAMILI_KUBUS: Famili[] = [
  famili('kubus-rotasi', 'rotasi-kubus', buatRotasi, periksaRotasi),
  famili('kubus-visualisasi', 'visualisasi-kubus', buatVisualisasi, periksaVisualisasi),
  famili('kubus-jaring', 'jaring-kubus', buatJaring, periksaJaring),
];
