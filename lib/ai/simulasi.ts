import { polos } from '../richtext';
import { rng } from '../rng';
import type { Blok, Soal, Stimulus } from '../types';
import { nolPakai, tambahPakai, type Model, type Pemakaian } from './model';
import { promptPenjawab } from './prompt';
import { SKEMA_PENJAWAB, type KeluaranPenjawab } from './skema';

/**
 * Simulasi peserta (PRD F6.4).
 *
 * Model tidak bisa benar-benar melupakan arti kata, jadi peserta awam tidak disuruh berpura-pura. Ia memang tidak diberi
 * kata uji, pasangan analogi, atau teks bacaan. Bila skornya jauh di atas 20%, kunci bisa ditebak dari opsinya saja.
 */
export const PERAN = {
  awam: {
    sistem: 'Anda menebak jawaban soal pilihan ganda yang informasi pokoknya sengaja disembunyikan. Pilih opsi yang menurut Anda paling mungkin menjadi kunci, hanya dari bentuk dan ciri opsinya. Isi "yakin" dengan false bila Anda sekadar menebak.',
    effort: 'low',
  },
  menengah: {
    sistem: 'Anda peserta tes yang persiapannya sedang. Anda mengerjakan cepat tanpa analisis panjang, dan mengandalkan kesan pertama. Pilih satu huruf. Isi "yakin" dengan false bila Anda ragu.',
    effort: 'low',
  },
  mahir: {
    sistem: 'Anda peserta tes yang sangat siap dan teliti. Jawab dari soal dan bacaan yang diberikan. Pilih satu huruf. Isi "yakin" dengan false bila ada lebih dari satu jawaban yang masuk akal, tidak ada jawaban yang benar, atau soalnya ambigu.',
    effort: 'medium',
  },
} as const;
export type Peran = keyof typeof PERAN;
const SEMUA_PERAN = Object.keys(PERAN) as Peran[];

export type BarisSimulasi = {
  id: string;
  materi: string;
  submateri?: string;
  tingkat: string;
  kunci: string;
  jawaban: Partial<Record<Peran, { huruf: string; yakin: boolean }>>;
};

/** Sampel merata per materi. Bacaan diambil utuh per teks. */
export function ambilSampelSimulasi(soal: Soal[], seed: string, perMateri = 30): Soal[] {
  const r = rng(`simulasi/${seed}`);
  const hasil: Soal[] = [];
  for (const materi of ['sinonim', 'antonim']) hasil.push(...r.shuffle(soal.filter((s) => s.materi === materi)).slice(0, perMateri));
  for (const sub of ['lengkapi-pasangan', 'pilih-pasangan']) hasil.push(...r.shuffle(soal.filter((s) => s.submateri === sub)).slice(0, Math.ceil(perMateri / 2)));
  for (const [sub, teks] of [['bacaan-pendek', 2], ['bacaan-panjang', 2]] as const) {
    const id = r.shuffle([...new Set(soal.filter((s) => s.submateri === sub).map((s) => s.stimulusId))]).slice(0, teks);
    hasil.push(...soal.filter((s) => id.includes(s.stimulusId)));
  }
  return hasil;
}

const teksBlok = (xs: Blok[]) => xs.map((b) => (b.t === 'p' ? polos(b.teks) : '')).filter(Boolean).join('\n');

/** Soal tanpa informasi pokok: kata uji, pasangan analogi, dan teks bacaan tidak ikut. */
export function promptAwam(xs: Soal[]): string {
  const NAMA: Record<string, string> = { sinonim: 'cari padanan kata yang disembunyikan', antonim: 'cari lawan kata yang disembunyikan', analogi: 'cari pasangan yang hubungannya sama dengan pasangan yang disembunyikan' };
  const bagian = xs.map((s, i) => {
    const kepala = s.materi === 'bacaan' ? teksBlok(s.stem) : `(${NAMA[s.materi] ?? s.materi})`;
    return `Soal ${i + 1}:\n${kepala}\n${s.opsi.map((o, j) => `${'ABCDE'[j]}. ${o.teks}`).join('\n')}`;
  });
  return [...bagian, 'Isi jawaban setiap nomor. Kembalikan hanya JSON sesuai skema.'].join('\n\n');
}

function kelompokkan(xs: Soal[]): Soal[][] {
  const hasil: Soal[][] = [];
  const perTeks = new Map<string, Soal[]>();
  const tunggal: Soal[] = [];
  for (const s of xs) {
    if (s.stimulusId) perTeks.set(s.stimulusId, [...(perTeks.get(s.stimulusId) ?? []), s]);
    else tunggal.push(s);
  }
  hasil.push(...perTeks.values());
  for (let i = 0; i < tunggal.length; i += 15) hasil.push(tunggal.slice(i, i + 15));
  return hasil;
}

export async function jalankanSimulasi(model: Model, sampel: Soal[], stimulus: Record<string, Stimulus>, kabar?: (x: string) => void): Promise<{ baris: BarisSimulasi[]; pakai: Pemakaian; gagal: number }> {
  const baris = new Map<string, BarisSimulasi>(sampel.map((s) => [s.id, { id: s.id, materi: s.materi, submateri: s.submateri, tingkat: s.tingkat, kunci: 'ABCDE'[s.kunci], jawaban: {} }]));
  let pakai = nolPakai();
  let gagal = 0;
  for (const peran of SEMUA_PERAN) {
    for (const xs of kelompokkan(sampel)) {
      const pengguna = peran === 'awam' ? promptAwam(xs) : promptPenjawab(xs[0].stimulusId ? stimulus[xs[0].stimulusId]?.isi : undefined, xs);
      try {
        const h = await model.panggil({ sistem: PERAN[peran].sistem, pengguna, skema: SKEMA_PENJAWAB, effort: PERAN[peran].effort, maksToken: 8000 });
        pakai = tambahPakai(pakai, h.pakai);
        for (const j of (h.json as KeluaranPenjawab | null)?.jawaban ?? []) {
          const s = xs[j.nomor - 1];
          if (s) baris.get(s.id)!.jawaban[peran] = { huruf: j.jawaban, yakin: j.yakin };
        }
      } catch {
        gagal += 1;
      }
    }
    kabar?.(`  peran ${peran} selesai`);
  }
  return { baris: [...baris.values()], pakai, gagal };
}

export type RingkasanSimulasi = { kode: string; n: number; awam: number; menengah: number; mahir: number; mahirYakin: number };

/** Persentase benar per submateri. */
export function ringkasSimulasi(baris: BarisSimulasi[]): RingkasanSimulasi[] {
  const kode = [...new Set(baris.map((b) => b.submateri ?? b.materi))];
  const persen = (xs: BarisSimulasi[], p: Peran) => {
    const ada = xs.filter((b) => b.jawaban[p]);
    return ada.length ? ada.filter((b) => b.jawaban[p]!.huruf === b.kunci).length / ada.length : 0;
  };
  return kode.map((k) => {
    const xs = baris.filter((b) => (b.submateri ?? b.materi) === k);
    const adaMahir = xs.filter((b) => b.jawaban.mahir);
    return { kode: k, n: xs.length, awam: persen(xs, 'awam'), menengah: persen(xs, 'menengah'), mahir: persen(xs, 'mahir'), mahirYakin: adaMahir.length ? adaMahir.filter((b) => b.jawaban.mahir!.yakin).length / adaMahir.length : 0 };
  });
}

/** Soal yang perlu dilihat penelaah: peserta mahir keliru atau ragu. */
export function soalBermasalah(baris: BarisSimulasi[]): { id: string; catatan: string }[] {
  return baris.flatMap((b) => {
    const m = b.jawaban.mahir;
    if (!m) return [];
    if (m.huruf !== b.kunci) return [{ id: b.id, catatan: `simulasi: peserta mahir memilih ${m.huruf}, kunci ${b.kunci}` }];
    if (!m.yakin) return [{ id: b.id, catatan: 'simulasi: peserta mahir memilih kunci, tetapi ragu' }];
    return [];
  });
}
