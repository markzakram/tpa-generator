import type { Soal } from './types';

/**
 * Nomor paragraf yang dijadikan dasar jawaban, untuk disorot pada bacaan.
 * Bagian alasan pengecoh tidak dihitung, karena paragraf di sana justru bukan bukti jawabannya.
 */
export function paragrafDirujuk(s: Pick<Soal, 'stem' | 'pembahasan'>): Set<number> {
  // Baris Jawaban (berisi teks opsi) dan bagian alasan pengecoh tidak dihitung.
  const batas = s.pembahasan.findIndex((b) => b.t === 'p' && b.teks.startsWith('**Pembahasan Opsi Lain:**'));
  const dasar = (batas >= 0 ? s.pembahasan.slice(0, batas) : s.pembahasan).filter((b) => !(b.t === 'p' && b.teks.startsWith('**Jawaban:**')));
  const teks = [...s.stem, ...dasar].map((b) => (b.t === 'p' ? b.teks : '')).join(' ');
  const hasil = new Set<number>();
  for (const m of teks.matchAll(/[Pp]aragraf\s+(\d+)((?:\s*(?:,\s*dan|,|dan)\s*\d+)*)/g)) {
    hasil.add(Number(m[1]));
    for (const x of m[2].matchAll(/\d+/g)) hasil.add(Number(x[0]));
  }
  return hasil;
}
