import { BLUEPRINT, kebutuhanBatch, PROFIL_PRODUKSI } from '../blueprint';
import { kataUjiDipakai, normalisasi } from '../kemiripan';
import { bagiTingkat } from '../perakit';
import { rng } from '../rng';
import type { Pengaturan, Soal, Tingkat } from '../types';
import type { Kosakata } from './kosakata';
import { JENIS_HUBUNGAN, JENIS_PERTANYAAN_PANJANG, JENIS_PERTANYAAN_PENDEK, TOPIK_PANJANG, TOPIK_PENDEK, type Butir, type Permintaan } from './prompt';

/** Cadangan 10% cukup untuk menu ganti soal, karena batch produksi sudah jauh lebih besar dari kebutuhan awal. */
export const FAKTOR_CADANGAN = 1.1;

export type BarisRencana = { materi: Butir['materi']; submateri?: string; kebutuhan: number; target: number; hidup: number; sisa: number };

/** Sasaran soal Verbal: kebutuhan batch produksi dikali faktor cadangan, dikurangi draf yang masih hidup dan soal yang disetujui. */
export function rencanaVerbal(ada: Soal[], faktor = FAKTOR_CADANGAN, produksi: Pick<Pengaturan, 'profil' | 'jumlahPaket'> = { profil: PROFIL_PRODUKSI, jumlahPaket: 0 }): BarisRencana[] {
  return kebutuhanBatch(produksi)
    .filter((q) => q.sumber === 'ai')
    .map((q) => {
      const kebutuhan = q.soal;
      const satuan = q.submateri === 'bacaan-pendek' ? 5 : q.submateri === 'bacaan-panjang' ? 10 : 1;
      // Dibulatkan lebih dulu, karena 100 × 1,1 pada bilangan pecahan komputer sedikit melewati 110.
      const target = Math.ceil(Number(((kebutuhan * faktor) / satuan).toFixed(6))) * satuan;
      // Soal yang dikembalikan penelaah tidak ikut masuk stok, jadi tidak dihitung hidup.
      const hidup = ada.filter((s) => s.status !== 'ditolak' && s.telaah?.keputusan !== 'revisi' && s.materi === q.materi && (s.submateri ?? undefined) === q.submateri).length;
      return { materi: q.materi as Butir['materi'], submateri: q.submateri, kebutuhan, target, hidup, sisa: Math.max(0, target - hidup) };
    });
}

export const JUMLAH_PILOT: Record<string, number> = { sinonim: 20, antonim: 20, 'lengkapi-pasangan': 10, 'pilih-pasangan': 10, 'bacaan-pendek': 5, 'bacaan-panjang': 10 };
const UKURAN_KELOMPOK: Record<string, number> = { sinonim: 10, antonim: 10, analogi: 8 };

function tingkatUntuk(jumlah: number, seed: string): Tingkat[] {
  return rng(seed).shuffle(bagiTingkat(jumlah, BLUEPRINT.tingkat));
}

/** Menyiapkan calon kata uji: belum dipakai, bukan kata uji FR, dan sesuai tingkat bila ada. */
function calonKata(k: Kosakata, materi: 'sinonim' | 'antonim', tingkat: Tingkat[], dipakai: Set<string>, kataUjiFr: ReadonlySet<number> | undefined, r: ReturnType<typeof rng>) {
  const dasar = (materi === 'sinonim' ? k.sinonim : k.antonim).filter((c) => !dipakai.has(c.kata) && !(kataUjiFr && kataUjiDipakai(c.kata, kataUjiFr)));
  // Stok antonim jauh lebih sedikit, jadi kelipatannya lebih kecil agar tidak habis sebelum rencana selesai.
  const kelipatan = materi === 'sinonim' ? 4 : 2;
  const hasil: typeof dasar = [];
  for (const t of (['mudah', 'sedang', 'sulit'] as Tingkat[])) {
    const butuh = tingkat.filter((x) => x === t).length;
    if (!butuh) continue;
    hasil.push(...r.shuffle(dasar.filter((c) => c.tingkat === t)).slice(0, butuh * kelipatan));
  }
  // Tingkat yang stoknya kurang diisi dari tingkat lain. Label tingkat tetap ditentukan penulis soal.
  const sisa = r.shuffle(dasar.filter((c) => !hasil.includes(c)));
  return [...hasil, ...sisa.slice(0, Math.max(0, tingkat.length * kelipatan - hasil.length))];
}

/** Model sering merumuskan ulang topik saran, jadi topik dibandingkan lewat kata pentingnya, bukan teks persisnya. */
export function temaBeririsan(a: string, b: string): boolean {
  const kata = (t: string) => new Set(normalisasi(t).filter((w) => w.length >= 5));
  const A = kata(a);
  return [...kata(b)].filter((w) => A.has(w)).length >= 2;
}

/** Hal yang sudah dipakai untuk materi ini: kata uji, pasangan analogi, atau topik bacaan. */
export function daftarHindari(ada: Soal[], materi: Butir['materi']): string[] {
  const hidup = ada.filter((s) => s.status !== 'ditolak' && s.materi === materi);
  if (materi === 'analogi') {
    return [...new Set(hidup.flatMap((s) => (s.stem[1]?.t === 'p' ? [s.stem[1].teks.split('=')[0].trim()] : [])))];
  }
  if (materi === 'bacaan') return [...new Set(hidup.map((s) => s.asal.tema).filter((x): x is string => !!x))];
  return [...new Set(hidup.map((s) => s.asal.kataUji).filter((x): x is string => !!x))];
}

/** Menyusun daftar permintaan ke model. Deterministik menurut seed. */
export function susunPermintaan(rencana: BarisRencana[], opsi: { seed: string; pilot?: boolean; kamus?: Kosakata; ada: Soal[]; kataUjiFr?: ReadonlySet<number>; materi?: string[] }): Permintaan[] {
  const hasil: Permintaan[] = [];
  const dipakai = new Set(opsi.ada.filter((s) => s.status !== 'ditolak').map((s) => s.asal.kataUji).filter((x): x is string => !!x));
  const temaDipakai = new Set(opsi.ada.filter((s) => s.status !== 'ditolak').map((s) => s.asal.tema).filter((x): x is string => !!x));
  const r = rng(`${opsi.seed}|rencana`);

  for (const baris of rencana) {
    if (opsi.materi && !opsi.materi.includes(baris.materi)) continue;
    const kode = baris.submateri ?? baris.materi;
    const jumlah = opsi.pilot ? Math.min(JUMLAH_PILOT[kode] ?? 0, baris.sisa || (JUMLAH_PILOT[kode] ?? 0)) : baris.sisa;
    if (jumlah <= 0) continue;

    if (baris.materi === 'bacaan') {
      const satu = baris.submateri === 'bacaan-pendek' ? 5 : 10;
      const topik = r.shuffle(baris.submateri === 'bacaan-pendek' ? TOPIK_PENDEK : TOPIK_PANJANG).filter((t) => ![...temaDipakai].some((d) => temaBeririsan(t, d)));
      const jenis = baris.submateri === 'bacaan-pendek' ? JENIS_PERTANYAAN_PENDEK : JENIS_PERTANYAAN_PANJANG;
      for (let i = 0; i < Math.ceil(jumlah / satu); i++) {
        const t = tingkatUntuk(satu, `${opsi.seed}|${kode}|${i}`);
        hasil.push({
          materi: 'bacaan',
          submateri: baris.submateri,
          butir: jenis.map((h, j) => ({ materi: 'bacaan', submateri: baris.submateri, tingkat: t[j], hubungan: h })),
          bacaan: { kata: satu === 5 ? 250 : 860, ...(satu === 10 ? { paragraf: 20 } : {}), topikSaran: topik[i % Math.max(1, topik.length)] ?? 'topik baru pilihan Anda' },
          hindari: daftarHindari(opsi.ada, 'bacaan'),
        });
      }
      continue;
    }

    const ukuran = UKURAN_KELOMPOK[baris.materi];
    const t = tingkatUntuk(jumlah, `${opsi.seed}|${kode}`);
    for (let i = 0; i < jumlah; i += ukuran) {
      const potong = t.slice(i, i + ukuran);
      const butir: Butir[] = potong.map((x, j) => ({
        materi: baris.materi,
        submateri: baris.submateri,
        tingkat: x,
        ...(baris.materi === 'analogi' ? { hubungan: JENIS_HUBUNGAN[(i + j) % JENIS_HUBUNGAN.length] } : {}),
      }));
      const permintaan: Permintaan = { materi: baris.materi, submateri: baris.submateri, butir, hindari: daftarHindari(opsi.ada, baris.materi) };
      if ((baris.materi === 'sinonim' || baris.materi === 'antonim') && opsi.kamus) {
        permintaan.calon = calonKata(opsi.kamus, baris.materi, potong, dipakai, opsi.kataUjiFr, r);
        permintaan.calon.forEach((c) => dipakai.add(c.kata));
        // Calon yang ditawarkan tetapi tidak dipilih boleh ditawarkan lagi pada jalan berikutnya.
      }
      hasil.push(permintaan);
    }
  }
  return hasil;
}
