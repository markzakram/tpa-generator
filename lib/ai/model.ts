import fs from 'node:fs';
import path from 'node:path';
import type Anthropic from '@anthropic-ai/sdk';
import { hashTeks } from '../rng';

export const MODEL = 'claude-opus-5-5';
/** Harga per juta token untuk claude-opus-5-5. */
export const HARGA = { input: 4, output: 20, cacheTulis: 5, cacheBaca: 0.4 };

export type Pemakaian = { input: number; output: number; cacheTulis: number; cacheBaca: number };
export const nolPakai = (): Pemakaian => ({ input: 0, output: 0, cacheTulis: 0, cacheBaca: 0 });
export const tambahPakai = (a: Pemakaian, b: Pemakaian): Pemakaian => ({ input: a.input + b.input, output: a.output + b.output, cacheTulis: a.cacheTulis + b.cacheTulis, cacheBaca: a.cacheBaca + b.cacheBaca });
export const biayaPakai = (p: Pemakaian, batch = false) => ((p.input * HARGA.input + p.output * HARGA.output + p.cacheTulis * HARGA.cacheTulis + p.cacheBaca * HARGA.cacheBaca) / 1e6) * (batch ? 0.5 : 1);

export type Panggilan = { sistem: string; pengguna: string; skema: object; effort: 'low' | 'medium' | 'high'; maksToken: number };
export type HasilPanggilan = { json: unknown; pakai: Pemakaian; catatan?: string };
export type Model = { nama: string; panggil: (p: Panggilan) => Promise<HasilPanggilan> };

/** Parameter pesan yang sama untuk jalur langsung dan Message Batches. */
export function paramPesan(p: Panggilan) {
  return {
    model: MODEL,
    max_tokens: p.maksToken,
    system: [{ type: 'text' as const, text: p.sistem, cache_control: { type: 'ephemeral' as const } }],
    messages: [{ role: 'user' as const, content: p.pengguna }],
    thinking: { type: 'adaptive' as const },
    output_config: { effort: p.effort, format: { type: 'json_schema' as const, schema: p.skema as Record<string, unknown> } },
  };
}

type PesanHasil = { usage: { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null }; stop_reason: string | null; content: { type: string; text?: string }[] };

/** Membaca satu pesan hasil, termasuk penolakan dan keluaran yang terpotong. */
export function bacaPesan(pesan: PesanHasil): HasilPanggilan {
  const pakai: Pemakaian = {
    input: pesan.usage.input_tokens,
    output: pesan.usage.output_tokens,
    cacheTulis: pesan.usage.cache_creation_input_tokens ?? 0,
    cacheBaca: pesan.usage.cache_read_input_tokens ?? 0,
  };
  if (pesan.stop_reason === 'refusal') return { json: null, pakai, catatan: 'ditolak model (refusal)' };
  if (pesan.stop_reason === 'max_tokens') return { json: null, pakai, catatan: 'terpotong max_tokens' };
  const teks = pesan.content.map((b) => (b.type === 'text' ? b.text ?? '' : '')).join('');
  try {
    return { json: JSON.parse(teks), pakai };
  } catch {
    return { json: null, pakai, catatan: 'JSON tidak valid' };
  }
}

/** Claude API jalur langsung: adaptive thinking, structured outputs, dan fallback sisi server. */
export function modelClaude(client: Anthropic): Model {
  return {
    nama: MODEL,
    async panggil(p) {
      const stream = client.beta.messages.stream({ ...paramPesan(p), betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
      return bacaPesan((await stream.finalMessage()) as unknown as PesanHasil);
    },
  };
}

/**
 * Model tiruan untuk menguji alur tanpa API. Hasilnya bukan soal sungguhan dan tidak pernah ditulis ke data/.
 * Penjawabnya memilih huruf yang ditanam pada teks kunci.
 */
export function modelTiruan(): Model {
  let n = 0;
  return {
    nama: 'tiruan',
    async panggil(p) {
      n += 1;
      const pakai: Pemakaian = { input: Math.ceil((p.sistem.length + p.pengguna.length) / 4), output: 800, cacheTulis: 0, cacheBaca: 0 };
      if ('jawaban' in ((p.skema as { properties?: object }).properties ?? {})) {
        const blok = p.pengguna.split(/\n\n(?=Soal \d+:)/).filter((x) => /^Soal \d+:/.test(x));
        return {
          json: {
            jawaban: blok.map((b, i) => {
              const m = /([A-E])\. [^\n]*KUNCITIRUAN/i.exec(b);
              return { nomor: i + 1, jawaban: m ? m[1] : 'A', yakin: !/RAGUTIRUAN/.test(b) };
            }),
          },
          pakai,
        };
      }
      const butir = [...p.pengguna.matchAll(/^\d+\. materi (\w+); submateri (\S+)(?: \(kosong\))?; tingkat (\w+)/gm)];
      const calon = [...p.pengguna.matchAll(/^- (\S+) \[/gm)].map((m) => m[1]);
      const adaBacaan = /SATU teks bacaan/.test(p.pengguna);
      const kataMinta = Number(/sekitar (\d+) kata/.exec(p.pengguna)?.[1] ?? 0);
      const jumlahPar = Number(/terbagi (\d+) paragraf/.exec(p.pengguna)?.[1] ?? 3);
      const paragraf = adaBacaan ? Array.from({ length: jumlahPar }, (_, i) => Array.from({ length: Math.round(kataMinta / jumlahPar) }, (_u, j) => `kata${n}x${i}x${j}`).join(' ') + '.') : [];
      return {
        json: {
          bacaan: { judul: adaBacaan ? `Bacaan tiruan ${n}` : '', topik: adaBacaan ? `topik tiruan ${n}` : '', paragraf },
          soal: butir.map((b, i) => {
            const materi = b[1];
            const sub = b[2].startsWith('(') ? '' : b[2];
            const kata = materi === 'sinonim' || materi === 'antonim' ? calon[i] ?? `katatiruan${n}x${i}` : '';
            return {
              materi, submateri: sub, tingkat: b[3], kata_uji: kata,
              hubungan: materi === 'analogi' || materi === 'bacaan' ? 'hubungan tiruan' : '',
              stem: materi === 'analogi' ? (sub === 'lengkapi-pasangan' ? `AWAL${n}X${i} : TENGAH${n}X${i} = Kiri${n}x${i} : ...` : `AWAL${n}X${i} : TENGAH${n}X${i} = ...`) : materi === 'bacaan' ? `Pertanyaan tiruan ${n} nomor ${i + 1}?` : '',
              jawaban: sub === 'pilih-pasangan' ? `Kunci${n}x${i} : KUNCITIRUAN` : `KUNCITIRUAN${n}x${i}`,
              // Pengecoh sengaja sedikit lebih panjang, agar kunci tiruan tidak selalu menjadi opsi terpanjang.
              pengecoh: [0, 1, 2, 3].map((j) => ({ teks: sub === 'pilih-pasangan' ? `Cobaan${j}${n}x${i} : Lainnya${j}x${n}x${i}x` : `pengecohpanjang${j}x${n}x${i}`, alasan: `Alasan tiruan ${j}.` })),
              pembahasan: { konsep: 'Konsep tiruan.', kata_kunci: 'kata tiruan', langkah: ['Langkah tiruan.'], jebakan: 'Jebakan tiruan.', cara_cepat: 'Cara tiruan.' },
            };
          }),
        },
        pakai,
      };
    },
  };
}

/** Nama berkas jawaban penjawab buta untuk satu kelompok soal. */
export const namaButa = (pengguna: string) => 'buta-' + hashTeks(pengguna).slice(0, 10);

/** Penjawab buta tanpa API: jawaban disimpan sebagai <namaButa>.json di folder `dir` oleh penjawab yang tidak melihat kunci. */
export function modelBerkas(dir: string): Model {
  return {
    nama: 'berkas',
    async panggil(p) {
      const f = path.join(dir, `${namaButa(p.pengguna)}.json`);
      const pakai = nolPakai();
      if (!fs.existsSync(f)) return { json: null, pakai, catatan: 'belum dijawab' };
      const teks = fs.readFileSync(f, 'utf8');
      return { json: JSON.parse(teks.slice(teks.indexOf('{'), teks.lastIndexOf('}') + 1)), pakai };
    },
  };
}
