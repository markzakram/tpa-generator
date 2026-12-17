import { hashTeks } from '../rng';
import type { Blok, Opsi, Soal, Stimulus, Tingkat } from '../types';

/**
 * Skema keluaran model untuk structured outputs. Jawaban dan pengecoh ditulis sebagai teks, bukan huruf,
 * sehingga perakit bebas memindahkan posisi kunci tanpa merusak pembahasan.
 */
export const SKEMA_KELOMPOK = {
  type: 'object',
  additionalProperties: false,
  required: ['bacaan', 'soal'],
  properties: {
    bacaan: {
      type: 'object',
      additionalProperties: false,
      required: ['judul', 'topik', 'paragraf'],
      properties: {
        judul: { type: 'string', description: 'Judul bacaan. Kosong bila soalnya bukan soal bacaan.' },
        topik: { type: 'string', description: 'Topik bacaan dalam 3-8 kata. Kosong bila soalnya bukan soal bacaan.' },
        paragraf: { type: 'array', items: { type: 'string' }, description: 'Paragraf bacaan tanpa nomor. Kosong bila soalnya bukan soal bacaan.' },
      },
    },
    soal: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['materi', 'submateri', 'tingkat', 'kata_uji', 'hubungan', 'stem', 'jawaban', 'pengecoh', 'pembahasan'],
        properties: {
          materi: { type: 'string', enum: ['sinonim', 'antonim', 'analogi', 'bacaan'] },
          submateri: { type: 'string', enum: ['', 'lengkapi-pasangan', 'pilih-pasangan', 'bacaan-pendek', 'bacaan-panjang'] },
          tingkat: { type: 'string', enum: ['mudah', 'sedang', 'sulit'] },
          kata_uji: { type: 'string', description: 'Sinonim dan Antonim: kata yang diuji. Selain itu kosong.' },
          hubungan: { type: 'string', description: 'Analogi: jenis hubungan pasangan kata. Bacaan: jenis pertanyaan. Selain itu kosong.' },
          stem: { type: 'string', description: 'Analogi: "A : B = C : ..." atau "A : B = ...". Bacaan: kalimat tanya. Sinonim dan Antonim: kosong.' },
          jawaban: { type: 'string', description: 'Teks jawaban benar, tanpa huruf opsi.' },
          pengecoh: {
            type: 'array',
            description: 'Tepat empat pengecoh.',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['teks', 'alasan'],
              properties: { teks: { type: 'string' }, alasan: { type: 'string', description: 'Alasan spesifik opsi ini salah, tanpa menyebut huruf opsi.' } },
            },
          },
          pembahasan: {
            type: 'object',
            additionalProperties: false,
            required: ['konsep', 'kata_kunci', 'langkah', 'jebakan', 'cara_cepat'],
            properties: {
              konsep: { type: 'string', description: 'Sinonim dan Antonim: makna kata uji, serta asal kata bila relevan. Lainnya: konsep yang diuji.' },
              kata_kunci: { type: 'string' },
              langkah: { type: 'array', items: { type: 'string' }, description: '2 sampai 3 paragraf penjelasan, tanpa menyebut huruf opsi.' },
              jebakan: { type: 'string' },
              cara_cepat: { type: 'string' },
            },
          },
        },
      },
    },
  },
} as const;

export type KeluaranSoal = {
  materi: 'sinonim' | 'antonim' | 'analogi' | 'bacaan';
  submateri: string;
  tingkat: Tingkat;
  kata_uji: string;
  hubungan: string;
  stem: string;
  jawaban: string;
  pengecoh: { teks: string; alasan: string }[];
  pembahasan: { konsep: string; kata_kunci: string; langkah: string[]; jebakan: string; cara_cepat: string };
};

export type KeluaranKelompok = {
  bacaan: { judul: string; topik: string; paragraf: string[] };
  soal: KeluaranSoal[];
};

export const SKEMA_PENJAWAB = {
  type: 'object',
  additionalProperties: false,
  required: ['jawaban'],
  properties: {
    jawaban: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['nomor', 'jawaban', 'yakin'],
        properties: { nomor: { type: 'integer' }, jawaban: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] }, yakin: { type: 'boolean' } },
      },
    },
  },
} as const;

export type KeluaranPenjawab = { jawaban: { nomor: number; jawaban: string; yakin: boolean }[] };

const p = (teks: string): Blok => ({ t: 'p', teks: teks.trim() });

export const INSTRUKSI: Record<string, string> = {
  sinonim: 'Pilih kata yang maknanya SETARA dengan kata berhuruf KAPITAL berikut.',
  antonim: 'Pilih kata yang maknanya BERKEBALIKAN dengan kata berhuruf KAPITAL berikut.',
  analogi: 'Pilih kata atau pasangan kata yang hubungannya paling serupa dengan pasangan kata berikut.',
};

/** Pembahasan selalu memakai dua baris penanda ini, yang disusun ulang setiap kali posisi kunci berubah. */
export const PENANDA_JAWABAN = '**Jawaban:**';
export const PENANDA_OPSI_LAIN = '**Pembahasan Opsi Lain:**';
const HURUF = 'ABCDE';

export function barisOpsiLain(opsi: Opsi[], kunci: number): Blok[] {
  return opsi.flatMap((o, i) => (i !== kunci && o.alasan ? [p(`${HURUF[i]}. ${o.alasan}`)] : []));
}

/** Menyusun ulang bagian pembahasan yang menyebut huruf, setelah opsi dipindah. */
export function tataPembahasan(s: Pick<Soal, 'pembahasan' | 'opsi' | 'kunci'>): Blok[] {
  const hasil: Blok[] = [];
  let lewati = false;
  for (const b of s.pembahasan) {
    if (b.t === 'p' && b.teks.startsWith(PENANDA_JAWABAN)) {
      hasil.push(p(`${PENANDA_JAWABAN} ${HURUF[s.kunci]}. ${s.opsi[s.kunci].teks ?? ''}`));
      continue;
    }
    if (b.t === 'p' && b.teks.startsWith(PENANDA_OPSI_LAIN)) {
      hasil.push(b, ...barisOpsiLain(s.opsi, s.kunci));
      lewati = true;
      continue;
    }
    if (lewati && b.t === 'p' && b.teks.startsWith('**')) lewati = false;
    if (!lewati) hasil.push(b);
  }
  return hasil;
}

const kapitalSemua = (t: string) => /\p{L}/u.test(t) && t === t.toUpperCase();
/** Huruf pertama dibuat kapital. Huruf lain hanya diubah bila seluruh teks kapital, supaya "vitamin D" dan "DNA" tetap utuh. */
const hurufAwal = (t: string) => {
  const k = t.trim();
  const dasar = kapitalSemua(k) && k.length > 3 ? k.toLowerCase() : k;
  return dasar.charAt(0).toUpperCase() + dasar.slice(1);
};

/** Menyeragamkan penulisan: A dan B kapital pada Analogi, dan titik-titik selalu tiga pada akhir soal. */
export function rapikanStem(materi: string, submateri: string | undefined, stem: string): string {
  const t = stem.trim().replace(/\s*\.{3,}\s*$/, ' ...');
  if (materi !== 'analogi') return t;
  const lengkap = /^(.+?)\s*:\s*(.+?)\s*=\s*(.+?)\s*:\s*\.\.\.$/.exec(t);
  if (submateri === 'lengkapi-pasangan' && lengkap) return `${lengkap[1].toUpperCase()} : ${lengkap[2].toUpperCase()} = ${hurufAwal(lengkap[3])} : ...`;
  const pilih = /^(.+?)\s*:\s*(.+?)\s*=\s*\.\.\.$/.exec(t);
  if (submateri === 'pilih-pasangan' && pilih) return `${pilih[1].toUpperCase()} : ${pilih[2].toUpperCase()} = ...`;
  return t;
}

/** Opsi pilih pasangan selalu "Xxx : Yyy", dan opsi lengkapi pasangan tidak ditulis kapital semua. */
export function rapikanOpsi(submateri: string | undefined, teks: string[]): string[] {
  const t = teks.map((x) => x.trim());
  if (submateri === 'lengkapi-pasangan' && t.every(kapitalSemua)) return t.map((x) => x.toLowerCase());
  if (submateri !== 'pilih-pasangan') return t;
  return t.map((x) => {
    const m = /^(.+?)\s*:\s*(.+)$/.exec(x);
    return m ? `${hurufAwal(m[1])} : ${hurufAwal(m[2])}` : x;
  });
}

export function stemSoal(x: KeluaranSoal): Blok[] {
  if (x.materi === 'sinonim' || x.materi === 'antonim') return [p(INSTRUKSI[x.materi]), p(`**${x.kata_uji.trim().toUpperCase()}**`)];
  if (x.materi === 'analogi') return [p(INSTRUKSI.analogi), p(rapikanStem(x.materi, x.submateri, x.stem))];
  return [p(rapikanStem(x.materi, x.submateri, x.stem))];
}

/** Keluaran model menjadi soal berstatus draf-ai, dengan masalah struktur yang sudah bisa dikenali. */
export function keSoal(k: KeluaranKelompok, meta: { model: string; dibuat: string }): { soal: Soal[]; stimulus: Record<string, Stimulus>; masalah: string[] } {
  const masalah: string[] = [];
  const stimulus: Record<string, Stimulus> = {};
  let sid: string | undefined;
  const paragraf = k.bacaan?.paragraf?.filter((x) => x.trim()) ?? [];
  if (paragraf.length) {
    const isi: Blok[] = [...(k.bacaan.judul?.trim() ? [p(`**${k.bacaan.judul.trim()}**`)] : []), ...paragraf.map((x, i) => p(`${i + 1}) ${x.trim().replace(/^\d+[.)]\s*/, '')}`))];
    sid = 'AI-B-' + hashTeks(JSON.stringify(isi)).slice(0, 12);
    stimulus[sid] = { id: sid, judul: k.bacaan.judul?.trim() || undefined, isi };
  }
  const soal: Soal[] = [];
  k.soal.forEach((x, i) => {
    if (x.pengecoh?.length !== 4) { masalah.push(`soal ${i + 1}: pengecoh ${x.pengecoh?.length ?? 0}, seharusnya 4`); return; }
    const sidik = hashTeks(JSON.stringify([x.materi, x.kata_uji, x.stem, x.jawaban, x.pengecoh.map((o) => o.teks).sort(), sid ?? '']));
    const posisi = parseInt(sidik.slice(0, 4), 16) % 5;
    const [jawaban, ...teksLain] = rapikanOpsi(x.submateri, [x.jawaban, ...x.pengecoh.map((o) => o.teks)]);
    const lain: Opsi[] = x.pengecoh.map((o, n) => ({ teks: teksLain[n], alasan: o.alasan.trim() }));
    const opsi: Opsi[] = [...lain.slice(0, posisi), { teks: jawaban }, ...lain.slice(posisi)];
    const pembahasan: Blok[] = [
      p(`${PENANDA_JAWABAN} ${HURUF[posisi]}. ${jawaban}`),
      p(`**Konsep:** ${x.pembahasan.konsep}`),
      ...(x.pembahasan.kata_kunci.trim() ? [p(`**Kata Kunci:** ${x.pembahasan.kata_kunci}`)] : []),
      // Tim akademik 14 Desember 2026: pembahasan berupa paragraf seperti FR, bukan langkah bernomor.
      p('**Pembahasan:**'),
      ...x.pembahasan.langkah.map((l) => p(l.trim().replace(/^\d+[.)]\s*/, ''))),
      p(PENANDA_OPSI_LAIN),
      ...barisOpsiLain(opsi, posisi),
      ...(x.pembahasan.jebakan.trim() ? [p(`**Jebakan Soal:** ${x.pembahasan.jebakan}`)] : []),
      ...(x.pembahasan.cara_cepat.trim() ? [p(`**Cara Cepat:** ${x.pembahasan.cara_cepat}`)] : []),
    ];
    const berbacaan = x.materi === 'bacaan';
    if (berbacaan && !sid) masalah.push(`soal ${i + 1}: soal bacaan tanpa teks bacaan`);
    soal.push({
      id: `AI-${x.materi}-${sidik.slice(0, 12)}`,
      subtes: 'verbal',
      materi: x.materi,
      ...(x.submateri ? { submateri: x.submateri } : {}),
      tingkat: x.tingkat,
      ...(berbacaan && sid ? { stimulusId: sid } : {}),
      stem: stemSoal(x),
      opsi,
      kunci: posisi,
      pembahasan,
      sumber: 'ai',
      asal: {
        model: meta.model,
        ...(x.kata_uji.trim() ? { kataUji: x.kata_uji.trim().toLowerCase() } : {}),
        ...(x.hubungan.trim() ? { hubungan: x.hubungan.trim() } : {}),
        ...(berbacaan && k.bacaan.topik ? { tema: k.bacaan.topik.trim() } : {}),
        dibuat: meta.dibuat,
      },
      status: 'draf-ai',
      sidik,
    });
  });
  return { soal, stimulus, masalah };
}
