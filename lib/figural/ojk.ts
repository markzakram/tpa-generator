/**
 * The Next Box dan Kotak 3x3 dari mesin Tes OJK Generator.
 * Modul asli ada di ./vendor tanpa perubahan. Berkas ini hanya menyambungkannya ke bentuk Soal TPA,
 * dan menyalin bagian kecil pemeriksa dari validator.js (bacaTampilan, tepatSatu, periksaFiguralAtribut)
 * karena validator.js sendiri membawa banyak modul lain yang tidak dipakai di sini.
 */
import { hashTeks } from '../rng';
import type { Blok, Opsi, Soal, Tingkat } from '../types';
import { HURUF, p, SEMUA_TINGKAT, type Famili } from '../variasi/dasar';
import { pembahasanFigural } from './bersama';
import CekPola from './vendor/cek-pola-riset.js';
import CekCorak from './vendor/cek-serial-corak.js';
import F from './vendor/figural.js';
import Inf from './vendor/inferensi.js';
import P from './vendor/pola-riset.js';
import C from './vendor/serial-corak.js';

/* Vendor berupa JavaScript tanpa tipe, jadi bentuk datanya dijelaskan seperlunya di sini. */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Gambar = { id?: string; jenis: string; model: any; judul?: string };
export type Butir = {
  stimulus: { gambar: Gambar[] };
  opsi: { huruf: string; teks: string; alasan?: string | null; gambar: Gambar }[];
  kunci: number;
  model: any;
  pembahasan: string[];
  gambarPembahasan?: Gambar[];
  pola?: string;
  sidik: { inti: string };
};

const GAMBAR: Record<string, (m: any, judul?: string) => { svg: string }> = { ...P.GAMBAR, ...C.GAMBAR };

/** Gambar dirakit dari data model, seperti gambar.js pada mesin aslinya. */
export function svgDari(d: Gambar): string {
  const m = d.model;
  switch (d.jenis) {
    case 'serial': return F.svgSerial(m.sels, m.ukuran).svg;
    case 'matriks': return F.svgMatriks(m.grid, m.mr, m.mc, m.ukuran).svg;
    case 'sel': return F.svgSel(m.cell, m.ukuran || 120).svg;
    case 'serial-tabel': return F.svgTabelSerial(m, d.judul).svg;
    case 'matriks3-letak': return F.svgLetak3(m, d.judul).svg;
    case 'matriks3-aturan': return F.svgAturan3(m, d.judul).svg;
    default:
      if (GAMBAR[d.jenis]) return GAMBAR[d.jenis](m, d.judul).svg;
      throw new Error('jenis gambar tidak dikenal: ' + d.jenis);
  }
}

const sj = (x: unknown) => JSON.stringify(x);

function periksaPilihan(b: Butir, m: string[], jumlah: number): boolean {
  if (b.opsi?.length !== jumlah) { m.push(`jumlah opsi ${b.opsi?.length ?? 0}, seharusnya ${jumlah}`); return false; }
  if (!(b.kunci >= 0 && b.kunci < b.opsi.length)) { m.push('indeks kunci di luar pilihan'); return false; }
  b.opsi.forEach((o, i) => { if (o.huruf !== HURUF[i]) m.push(`huruf opsi ke-${i + 1} keliru: ${o.huruf}`); });
  const akhir = b.pembahasan[b.pembahasan.length - 1] ?? '';
  if (!akhir.startsWith('Jawaban: ' + HURUF[b.kunci])) m.push(`baris Jawaban pada pembahasan tidak cocok dengan kunci ${HURUF[b.kunci]}`);
  return true;
}

function bacaTampilan(b: Butir, m: string[], jenisSoal: string, jenisOpsi: string, ambilOpsi: (x: any) => unknown) {
  if (!periksaPilihan(b, m, 5)) return null;
  const gd = b.stimulus.gambar?.[0];
  if (!gd || gd.jenis !== jenisSoal || !gd.model) { m.push(`gambar soal berjenis ${jenisSoal} tidak ada`); return null; }
  const opsi = b.opsi.map((o) => (o.gambar?.jenis === jenisOpsi && o.gambar.model ? ambilOpsi(o.gambar.model) : null));
  if (opsi.some((x) => x == null)) { m.push(`ada opsi tanpa gambar ${jenisOpsi}`); return null; }
  if (sj(opsi) !== sj(b.model.pilihan)) m.push('opsi yang tergambar berbeda dari data model');
  if (b.model.kunciIndex !== b.kunci) m.push('indeks kunci pada model tidak sama dengan kunci butir');
  periksaBeda(b, m);
  return { soal: gd.model, opsi };
}

function periksaBeda(b: Butir, m: string[]) {
  const lihat = new Map<string, number>();
  b.opsi.forEach((o, i) => {
    const s = svgDari(o.gambar);
    if (lihat.has(s)) m.push(`gambar opsi ${HURUF[lihat.get(s)!]} dan ${HURUF[i]} identik`);
    lihat.set(s, i);
  });
}

function tepatSatu(b: Butir, m: string[], cocok: number[], nama: string) {
  if (cocok.length !== 1) m.push(`opsi yang memenuhi ${nama} ada ${cocok.length}, seharusnya tepat satu`);
  else if (cocok[0] !== b.kunci) m.push(`opsi yang memenuhi ${nama} adalah ${HURUF[cocok[0]]}, kunci tercetak ${HURUF[b.kunci]}`);
}

const ALAT = { HURUF, sj, Gambar: { svg: (d: Gambar) => ({ svg: svgDari(d) }) }, periksaPilihan, bacaTampilan, tepatSatu };

const sidikSel = (c: Record<string, number>) => Object.keys(c).sort().map((k) => `${k}=${c[k]}`).join(';');

/** Pola atribut: nilai setiap ciri disimpulkan ulang dari kotak yang tampak, tanpa memakai data penyusun. */
function periksaAtribut(b: Butir, m: string[]) {
  if (!periksaPilihan(b, m, 5)) return;
  const mod = b.model;
  const tipe: string = mod.tipe;
  const tampak: Record<string, number>[] = tipe === 'serial' ? mod.sels : mod.grid.flat().filter((c: unknown) => c);
  const kanal = Object.keys(tampak[0]).sort();
  const pred: Record<string, number> = {};
  for (const nm of kanal) {
    const info = Inf.KANAL[nm];
    if (!info) { m.push('kanal tidak dikenal: ' + nm); continue; }
    let r;
    if (tipe === 'serial') r = Inf.deret(info, mod.sels.map((c: Record<string, number>) => c[nm]));
    else {
      const g = mod.grid.map((row: (Record<string, number> | null)[]) => row.map((c) => (c ? c[nm] : null)));
      g[mod.mr][mod.mc] = null;
      r = Inf.matriks3(info, g, mod.mr, mod.mc);
    }
    if (r.status !== 'unik') m.push(`kanal ${nm}: aturan ${r.status}`);
    else pred[nm] = r.nilai;
  }
  if (Object.keys(pred).length !== kanal.length) return;
  const cocok: number[] = [];
  mod.pilihan.forEach((c: Record<string, number>, i: number) => {
    if (kanal.every((nm) => c[nm] === pred[nm])) cocok.push(i);
  });
  tepatSatu(b, m, cocok, 'pola');
  if (new Set(mod.pilihan.map(sidikSel)).size !== 5) m.push('ada dua opsi berisi kotak yang sama');
  periksaBeda(b, m);
}

/** Pemeriksa asli OJK dijalankan pada butir: jawaban dihitung ulang dari gambar yang tampil. */
export function periksaButir(b: Butir): string[] {
  const m: string[] = [];
  const tipe: string = b.model.tipe;
  if (tipe === 'pola-riset') CekPola.TIPE['pola-riset'].periksa(b, m, ALAT);
  else if (tipe.startsWith('serial-corak-')) CekCorak.TIPE[tipe].periksa(b, m, ALAT);
  else periksaAtribut(b, m);
  return m;
}

/** Daftar pola corak per tingkat, sama dengan riset-figural.js. */
const CORAK: Record<'putar' | 'ganti', Record<Tingkat, string[]>> = {
  putar: { mudah: ['tetap-satu'], sedang: ['tetap-utuh', 'lapis-diam'], sulit: ['dua-arah', 'dua-langkah', 'berarah'] },
  ganti: { mudah: ['jalar'], sedang: ['siklus-satu', 'jalar'], sulit: ['siklus-putar', 'bentuk-putar', 'siklus-geser'] },
};

type Resep = {
  id: string;
  materi: 'next-box' | 'kotak-3x3';
  tingkat: Tingkat[];
  konsep: string;
  caraCepat: string;
  buat: (t: Tingkat, benih: number, target: number) => Butir | null;
};

const PERINTAH = {
  'next-box': 'Pilih kotak yang melanjutkan deret gambar berikut.',
  'kotak-3x3': 'Pilih gambar yang tepat untuk menggantikan tanda tanya pada matriks berikut.',
};
const ALT = {
  'next-box': 'Deret kotak bergambar dengan pola yang berubah dari kiri ke kanan.',
  'kotak-3x3': 'Matriks tiga baris dan tiga kolom dengan satu kotak bertanda tanya.',
};

const RESEP: Resep[] = [
  {
    id: 'next-atribut', materi: 'next-box', tingkat: ['sedang', 'sulit'],
    konsep: 'Setiap ciri gambar, seperti bentuk wadah, warna, dan jumlah unsur kecil, berubah menurut aturannya sendiri.',
    caraCepat: 'Periksa satu ciri pada satu waktu, lalu coret opsi yang menyalahi ciri itu.',
    buat: (t, b, k) => F.buat('serial', t, b, { target: k }),
  },
  {
    id: 'next-jumlah-ukuran', materi: 'next-box', tingkat: SEMUA_TINGKAT,
    konsep: 'Banyak objek atau ukuran dan arah objek berubah dengan langkah tetap pada setiap kotak.',
    caraCepat: 'Tulis jumlah atau arah pada tiap kotak sebagai barisan angka, lalu teruskan barisan itu.',
    buat: (t, b, k) => P.buat('serial', t, b, { target: k }),
  },
  {
    id: 'next-corak-putar', materi: 'next-box', tingkat: SEMUA_TINGKAT,
    konsep: 'Corak berpindah antarbagian gambar dengan arah dan langkah yang tetap.',
    caraCepat: 'Ikuti satu corak yang paling mudah dikenali, misalnya hitam penuh, dari kotak ke kotak.',
    buat: (t, b, k) => C.buat('serial-corak-putar', t, b, { riset: true, polaBoleh: CORAK.putar[t], target: k }),
  },
  {
    id: 'next-corak-ganti', materi: 'next-box', tingkat: SEMUA_TINGKAT,
    konsep: 'Setiap bagian gambar berganti corak mengikuti urutan yang berulang.',
    caraCepat: 'Catat urutan corak pada satu bagian saja, lalu periksa bagian lain pada opsi yang tersisa.',
    buat: (t, b, k) => C.buat('serial-corak-ganti', t, b, { riset: true, polaBoleh: CORAK.ganti[t], target: k }),
  },
  {
    id: 'kotak-distribusi', materi: 'kotak-3x3', tingkat: SEMUA_TINGKAT,
    konsep: 'Setiap baris dan kolom memuat bentuk atau warna yang sama, masing-masing tepat satu kali.',
    caraCepat: 'Cari unsur yang belum muncul pada baris dan kolom kotak kosong.',
    buat: (t, b, k) => P.buat('matriks-3', t, b, { target: k }, 'distribusi'),
  },
  {
    id: 'kotak-posisi', materi: 'kotak-3x3', tingkat: ['sedang', 'sulit'],
    konsep: 'Posisi objek dan objek yang diberi isian berubah menurut dua aturan yang terpisah.',
    caraCepat: 'Selesaikan aturan posisi lebih dulu, baru aturan isian.',
    buat: (t, b, k) => P.buat('matriks-3', t, b, { target: k }, 'posisi'),
  },
  {
    id: 'kotak-gabung', materi: 'kotak-3x3', tingkat: SEMUA_TINGKAT,
    konsep: 'Kotak ketiga diperoleh dari operasi pada dua kotak sebelumnya, seperti penggabungan atau pengurangan unsur.',
    caraCepat: 'Uji operasinya pada baris yang lengkap, lalu terapkan pada baris yang kosong.',
    buat: (t, b, k) => P.buat('matriks-3', t, b, { target: k }, 'gabung'),
  },
  {
    id: 'kotak-atribut', materi: 'kotak-3x3', tingkat: ['sedang', 'sulit'],
    konsep: 'Ciri gambar, termasuk jumlah unsur kecil pada setiap baris, mengikuti aturan yang berlaku pada seluruh baris atau kolom.',
    caraCepat: 'Hitung jumlah unsur per baris lebih dulu karena paling mudah diperiksa.',
    buat: (t, b, k) => F.buat('matriks-3', t, b, { target: k }),
  },
];

const benihDari = (seed: string) => parseInt(hashTeks(seed).slice(0, 8), 16);

function bangun(r: Resep, t: Tingkat, benih: number, target: number): Butir | null {
  try {
    return r.buat(t, benih, target);
  } catch {
    return null;
  }
}

function keSoal(r: Resep, b: Butir, f: Famili, seed: string, t: Tingkat, benih: number, target: number): Soal {
  const opsi: Opsi[] = b.opsi.map((o, i) => ({
    svg: svgDari(o.gambar),
    alt: `Gambar opsi ${HURUF[i]}`,
    ...(i !== b.kunci && o.alasan ? { alasan: o.alasan } : {}),
  }));
  const stem: Blok[] = [p(PERINTAH[r.materi]), { t: 'svg', svg: svgDari(b.stimulus.gambar[0]), alt: ALT[r.materi] }];
  const gambar: Blok[] = (b.gambarPembahasan ?? []).map((g) => ({ t: 'svg', svg: svgDari(g), alt: g.judul ?? 'Gambar pembahasan' }));
  const langkah = b.pembahasan.filter((l) => !/^Jenis soal: |^Jawaban: /.test(l));
  return {
    id: '',
    subtes: 'penalaran',
    materi: r.materi,
    tingkat: t,
    stem,
    opsi,
    kunci: b.kunci,
    pembahasan: pembahasanFigural({ konsep: r.konsep, langkah, gambar, kunci: b.kunci, opsi, caraCepat: r.caraCepat }),
    sumber: 'figural',
    asal: { famili: f.id, seed, bukti: { benih, target } },
    sidik: hashTeks(`figural|${r.id}|${b.sidik.inti}`),
  };
}

function periksaSoal(r: Resep, s: Soal): string | null {
  const bukti = s.asal.bukti as { benih: number; target: number } | undefined;
  if (!bukti) return 'bukti soal tidak ada';
  const b = bangun(r, s.tingkat, bukti.benih, bukti.target);
  if (!b) return 'butir tidak bisa dibuat ulang';
  const masalah = periksaButir(b);
  if (masalah.length) return masalah.join('; ');
  if (s.kunci !== b.kunci) return `kunci ${s.kunci}, hasil hitung ulang ${b.kunci}`;
  // Gambar pada soal harus sama dengan gambar yang lolos pemeriksa.
  for (let i = 0; i < 5; i++) {
    if (s.opsi[i]?.svg !== svgDari(b.opsi[i].gambar)) return `gambar opsi ${HURUF[i]} berbeda dari model`;
  }
  const utama = s.stem.find((x) => x.t === 'svg');
  if (!utama || utama.t !== 'svg' || utama.svg !== svgDari(b.stimulus.gambar[0])) return 'gambar soal berbeda dari model';
  return null;
}

export const FAMILI_OJK: Famili[] = RESEP.map((r) => {
  const f: Famili = {
    id: r.id,
    subtes: 'penalaran',
    materi: r.materi,
    tingkat: r.tingkat,
    kapasitas: 1000,
    sumber: 'figural',
    buat: () => null,
    periksa: (s) => periksaSoal(r, s),
    buatLangsung: (seed, t, posisi) => {
      const benih = benihDari(seed);
      const target = posisi ?? benih % 5;
      const b = bangun(r, t, benih, target);
      return b ? keSoal(r, b, f, seed, t, benih, target) : null;
    },
  };
  return f;
});
