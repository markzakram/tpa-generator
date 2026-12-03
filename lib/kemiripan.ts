/**
 * Sidik kemiripan terhadap FR tanpa menyimpan teks FR (PRD F2.5).
 * Harus sama persis dengan `normalisasi`, `potongan`, dan `fnv1a` di scripts/impor-fr.py.
 */
export const UKURAN_POTONGAN = 5;

export function normalisasi(teks: string): string[] {
  return teks
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

const penyandi = new TextEncoder();

export function fnv1a(teks: string): number {
  let h = 0x811c9dc5;
  for (const b of penyandi.encode(teks)) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function potongan(teks: string, ukuran = UKURAN_POTONGAN): number[] {
  const kata = normalisasi(teks);
  if (kata.length === 0) return [];
  if (kata.length < ukuran) return [fnv1a(kata.join(' '))];
  const hasil: number[] = [];
  for (let i = 0; i + ukuran <= kata.length; i += 1) {
    hasil.push(fnv1a(kata.slice(i, i + ukuran).join(' ')));
  }
  return hasil;
}

/** Bagian teks (0 sampai 1) yang potongannya juga ada di himpunan sidik. */
export function kemiripan(teks: string, sidik: ReadonlySet<number>): number {
  const daftar = potongan(teks);
  if (daftar.length === 0) return 0;
  const cocok = daftar.filter((h) => sidik.has(h)).length;
  return cocok / daftar.length;
}

export function kataUjiDipakai(kata: string, sidikKata: ReadonlySet<number>): boolean {
  return sidikKata.has(fnv1a(normalisasi(kata).join(' ')));
}
