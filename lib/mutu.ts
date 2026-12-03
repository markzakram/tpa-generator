import type { Batch, Soal } from './types';
import { SEMUA_FAMILI } from './variasi';

/** Pemeriksaan otomatis satu soal, ditampilkan di Hasil paket. */
export type Mutu = { level: 'ok' | 'catatan' | 'galat'; teks: string };

const FAMILI = new Map(SEMUA_FAMILI.map((f) => [f.id, f]));
const simpanan = new WeakMap<Soal, Mutu[]>();

function periksa(s: Soal): Mutu[] {
  const hasil: Mutu[] = [];
  const isi = s.opsi.map((o) => o.teks ?? o.svg ?? '');
  if (s.opsi.length !== 5 || isi.some((x) => !x.trim())) hasil.push({ level: 'galat', teks: 'Opsi harus lima dan tidak boleh kosong.' });
  else if (new Set(isi).size !== 5) hasil.push({ level: 'galat', teks: 'Ada opsi yang sama.' });
  else hasil.push({ level: 'ok', teks: 'Lima opsi berbeda.' });

  const jawaban = s.pembahasan.map((b) => (b.t === 'p' ? /^\*\*Jawaban:\*\*\s*([A-E])\b/.exec(b.teks)?.[1] : undefined)).find(Boolean);
  if (!jawaban) hasil.push({ level: 'catatan', teks: 'Pembahasan tidak memuat baris Jawaban.' });
  else if (jawaban !== 'ABCDE'[s.kunci]) hasil.push({ level: 'galat', teks: `Pembahasan menulis ${jawaban}, kuncinya ${'ABCDE'[s.kunci]}.` });
  else hasil.push({ level: 'ok', teks: 'Kunci dan pembahasan sama.' });

  if (s.sumber === 'ai') {
    const qc = s.asal.qc;
    if (qc?.cocok === true) hasil.push({ level: 'ok', teks: 'Penjawab buta memilih kunci yang sama.' });
    else hasil.push({ level: qc?.cocok === false ? 'galat' : 'catatan', teks: qc?.cocok === false ? 'Penjawab buta memilih opsi lain.' : 'Belum diuji penjawab buta.' });
    for (const w of qc?.peringatan ?? []) hasil.push({ level: 'catatan', teks: w });
    if (s.telaah?.keputusan === 'lolos') hasil.push({ level: 'ok', teks: `Lolos telaah${s.telaah.oleh ? ` oleh ${s.telaah.oleh}` : ''}.` });
  } else {
    const f = s.asal.famili ? FAMILI.get(s.asal.famili) : undefined;
    let masalah: string | null = 'Famili soal tidak ditemukan.';
    try { if (f) masalah = f.periksa(s); } catch (e) { masalah = (e as Error).message; }
    if (!masalah) hasil.push({ level: 'ok', teks: 'Kunci dihitung ulang oleh pemeriksa terpisah.' });
    else if (s.asal.disunting) hasil.push({ level: 'catatan', teks: `Soal disunting, jadi pemeriksa famili tidak berlaku (${masalah}).` });
    else hasil.push({ level: 'galat', teks: masalah });
  }
  return hasil;
}

export function mutuSoal(s: Soal): Mutu[] {
  let m = simpanan.get(s);
  if (!m) { m = periksa(s); simpanan.set(s, m); }
  return m;
}

export function levelSoal(s: Soal): Mutu['level'] {
  const m = mutuSoal(s);
  return m.some((x) => x.level === 'galat') ? 'galat' : m.some((x) => x.level === 'catatan') ? 'catatan' : 'ok';
}

export type Suntingan = Partial<Pick<Soal, 'stem' | 'opsi' | 'kunci' | 'tingkat' | 'pembahasan'>>;

/** Menerapkan suntingan pada salinan batch. Batch lama tidak diubah. */
export function suntingSoal(b: Batch, id: string, u: Suntingan): Batch {
  const lama = b.soal[id];
  if (!lama) return b;
  return { ...b, soal: { ...b.soal, [id]: { ...lama, ...u, asal: { ...lama.asal, disunting: true } } } };
}
