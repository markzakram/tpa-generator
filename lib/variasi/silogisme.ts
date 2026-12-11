import { famili, p, teksKunci, teksStem, type Draf, type Famili, type Pengecoh } from './dasar';
import type { Soal } from '../types';

const dasar = { subtes: 'penalaran' as const, materi: 'silogisme' };

/** Pernyataan kategoris atas tiga istilah 0, 1, 2. */
export type Bentuk = 'semua' | 'beberapa' | 'tidak-ada' | 'beberapa-bukan';
export type Pernyataan = { b: Bentuk; x: number; y: number };

/**
 * Model Venn: setiap dari delapan wilayah boleh berisi atau kosong. Setiap istilah wajib punya anggota,
 * sesuai kebiasaan soal silogisme TPA (kata "semua" mengandaikan anggotanya ada).
 */
function modelSah(wilayah: number, banyakIstilah: number): boolean {
  for (let t = 0; t < banyakIstilah; t++) {
    let ada = false;
    for (let w = 0; w < 2 ** banyakIstilah; w++) if ((wilayah >> w) & 1 && (w >> t) & 1) ada = true;
    if (!ada) return false;
  }
  return true;
}

export function berlaku(q: Pernyataan, wilayah: number, banyakIstilah: number): boolean {
  let adaXY = false;
  let adaXbukanY = false;
  for (let w = 0; w < 2 ** banyakIstilah; w++) {
    if (!((wilayah >> w) & 1)) continue;
    if ((w >> q.x) & 1) {
      if ((w >> q.y) & 1) adaXY = true;
      else adaXbukanY = true;
    }
  }
  if (q.b === 'semua') return !adaXbukanY;
  if (q.b === 'beberapa') return adaXY;
  if (q.b === 'tidak-ada') return !adaXY;
  return adaXbukanY;
}

/** Semua model yang memenuhi semua premis. */
export function modelPremis(premis: Pernyataan[], n: number): number[] {
  const hasil: number[] = [];
  for (let m = 0; m < 2 ** (2 ** n); m++) {
    if (modelSah(m, n) && premis.every((q) => berlaku(q, m, n))) hasil.push(m);
  }
  return hasil;
}

export const pasti = (q: Pernyataan, model: number[]) => model.length > 0 && model.every((m) => berlaku(q, m, 3 === 3 ? banyakDari(model) : 3));
function banyakDari(_m: number[]) { void _m; return banyakAktif; }
let banyakAktif = 3;
export function denganIstilah<T>(n: number, kerja: () => T): T {
  const lama = banyakAktif;
  banyakAktif = n;
  try { return kerja(); } finally { banyakAktif = lama; }
}

const TEMA: [string, string, string][] = [
  ['arsiparis', 'pegawai tetap', 'peserta pelatihan'],
  ['perawat', 'tenaga kesehatan', 'anggota koperasi'],
  ['pustakawan', 'pecinta buku', 'pengurus komunitas'],
  ['petani kopi', 'anggota kelompok tani', 'penerima bantuan bibit'],
  ['pilot', 'pegawai bersertifikat', 'peserta uji kesehatan'],
  ['guru fisika', 'sarjana', 'pembina olimpiade'],
  ['nelayan', 'warga pesisir', 'pemilik perahu'],
  ['auditor', 'akuntan', 'anggota asosiasi profesi'],
  ['pelari maraton', 'atlet', 'peserta kejuaraan daerah'],
  ['penyuluh', 'aparatur desa', 'penerima penghargaan'],
  ['apoteker', 'lulusan farmasi', 'pengelola klinik'],
  ['penerjemah', 'penutur bahasa asing', 'pekerja lepas'],
  ['arsitek', 'perancang bangunan', 'anggota ikatan profesi'],
  ['peneliti', 'penulis jurnal', 'penerima hibah'],
  ['sopir bus', 'pemegang SIM khusus', 'karyawan perusahaan otobus'],
  ['teknisi listrik', 'pekerja bersertifikat', 'anggota serikat'],
];

export function tulis(q: Pernyataan, istilah: string[]): string {
  const [x, y] = [istilah[q.x], istilah[q.y]];
  const X = x[0].toUpperCase() + x.slice(1);
  if (q.b === 'semua') return `Semua ${x} adalah ${y}`;
  if (q.b === 'beberapa') return `Beberapa ${x} adalah ${y}`;
  if (q.b === 'tidak-ada') return `Tidak ada ${x} yang merupakan ${y}`;
  void X;
  return `Beberapa ${x} bukan ${y}`;
}

const TAK_BISA = 'Tidak dapat ditarik kesimpulan';

/** Mengurai kembali kalimat pernyataan; dipakai pemeriksa supaya tidak memercayai data pembuat. */
function urai(kalimat: string, istilah: string[]): Pernyataan | null {
  const cari = (teks: string) => istilah.findIndex((x) => x.toLowerCase() === teks.trim().toLowerCase());
  const coba = (pola: RegExp, b: Bentuk): Pernyataan | null => {
    const g = pola.exec(kalimat.trim().replace(/\.$/, ''));
    if (!g) return null;
    const [x, y] = [cari(g[1]), cari(g[2])];
    return x >= 0 && y >= 0 ? { b, x, y } : null;
  };
  return coba(/^Tidak ada (.+) yang merupakan (.+)$/, 'tidak-ada') ?? coba(/^Beberapa (.+) bukan (.+)$/, 'beberapa-bukan') ?? coba(/^Semua (.+) adalah (.+)$/, 'semua') ?? coba(/^Beberapa (.+) adalah (.+)$/, 'beberapa');
}

const POLA_PREMIS: { p: Pernyataan[]; kunci?: Pernyataan }[] = [
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], kunci: { b: 'semua', x: 2, y: 1 } },
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 0 }], kunci: { b: 'beberapa', x: 2, y: 1 } },
  { p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], kunci: { b: 'tidak-ada', x: 2, y: 1 } },
  { p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 0 }], kunci: { b: 'beberapa-bukan', x: 2, y: 1 } },
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'tidak-ada', x: 2, y: 1 }], kunci: { b: 'tidak-ada', x: 2, y: 0 } },
  // Tidak menghasilkan simpulan pasti antara istilah 0 dan 2.
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 1 }] },
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 1 }] },
  { p: [{ b: 'beberapa', x: 0, y: 1 }, { b: 'beberapa', x: 1, y: 2 }] },
  { p: [{ b: 'beberapa-bukan', x: 0, y: 1 }, { b: 'semua', x: 1, y: 2 }] },
];

const BENTUK: Bentuk[] = ['semua', 'beberapa', 'tidak-ada', 'beberapa-bukan'];

const logikaKuantor = famili({
  ...dasar, submateri: 'logika-kuantor', id: 'silogisme-kuantor', kapasitas: 140,
  buat(r, t) {
    const tema = r.pick(TEMA);
    const pola = t === 'mudah' ? r.pick(POLA_PREMIS.slice(0, 3)) : t === 'sedang' ? r.pick(POLA_PREMIS.slice(0, 7)) : r.pick(POLA_PREMIS.slice(3));
    const model = modelPremis(pola.p, 3);
    const kunciQ = pola.kunci;
    // Simpulan salah: pernyataan antar istilah 0, 1, 2 yang tidak pasti benar.
    const calon: Pernyataan[] = [];
    for (const b of BENTUK) for (const [x, y] of [[2, 1], [1, 2], [0, 2], [2, 0], [1, 0]]) calon.push({ b, x, y });
    const tidakPasti = calon.filter((q) => !model.every((m) => berlaku(q, m, 3)));
    const pakai = r.shuffle(tidakPasti).slice(0, 4);
    if (pakai.length < 4) return null;
    const alasan = (q: Pernyataan) => alasanKuantor(q, pola.p, kunciQ, model, tema);
    const pengecoh: Pengecoh[] = pakai.map((q) => ({ teks: tulis(q, tema), alasan: alasan(q) }));
    if (kunciQ) {
      const kunci = tulis(kunciQ, tema);
      // Istilah penghubung adalah istilah yang muncul di kedua premis.
      const tengah = [pola.p[1].x, pola.p[1].y].find((i) => i === pola.p[0].x || i === pola.p[0].y) ?? 0;
      return {
        stem: [p(`Pilihlah kesimpulan yang paling tepat dari premis berikut.`), p(`${tulis(pola.p[0], tema)}.`), p(`${tulis(pola.p[1], tema)}.`)],
        kunci, pengecoh,
        konsep: 'Kesimpulan yang sah harus benar pada setiap keadaan yang memenuhi semua premis.',
        langkah: [`Hubungkan kedua premis lewat istilah yang sama, yaitu ${tema[tengah]}.`, `Kesimpulan yang pasti: ${kunci}.`],
        caraCepat: 'Gambar dua premis sebagai diagram Venn, lalu uji setiap opsi.',
        bukti: { tema },
      } satisfies Draf;
    }
    return {
      stem: [p(`Pilihlah kesimpulan yang paling tepat dari premis berikut.`), p(`${tulis(pola.p[0], tema)}.`), p(`${tulis(pola.p[1], tema)}.`)],
      kunci: TAK_BISA,
      pengecoh,
      konsep: 'Jika istilah penghubung tidak mencakup seluruh anggotanya, kedua premis belum mengikat kesimpulan apa pun.',
      langkah: ['Periksa apakah ada keadaan yang memenuhi premis tetapi membuat setiap opsi salah.', 'Setiap opsi punya contoh yang menyangkal, jadi tidak ada kesimpulan yang pasti.'],
      jebakan: 'Kesimpulan yang terdengar masuk akal belum tentu mengikuti premis.',
      bukti: { tema },
    };
  },
  periksa(s) {
    const tema = (s.asal.bukti as { tema: string[] }).tema;
    const baris = s.stem.filter((b) => b.t === 'p').map((b) => (b as { teks: string }).teks);
    const premis = [urai(baris[1], tema), urai(baris[2], tema)];
    if (premis.some((x) => !x)) return 'premis tidak terbaca';
    const model = modelPremis(premis as Pernyataan[], 3);
    const pastiBenar = s.opsi.map((o) => {
      if (o.teks === TAK_BISA) return false;
      const q = urai(o.teks!, tema);
      return q ? model.every((m) => berlaku(q, m, 3)) : false;
    });
    const n = pastiBenar.filter(Boolean).length;
    const kunciTakBisa = teksKunci(s) === TAK_BISA;
    if (kunciTakBisa) return n === 0 ? null : `${n} opsi pasti benar, padahal kunci tidak dapat disimpulkan`;
    return n === 1 && pastiBenar[s.kunci] ? null : `${n} opsi pasti benar`;
  },
});

/** Bentuk setara dan ingkaran, dua istilah. */
const POLA_EKUIVALEN: { bentuk: (a: string, b: string) => string; setara: Pernyataan; benar: boolean }[] = [
  { bentuk: (a, b) => `Semua ${a} adalah ${b}`, setara: { b: 'beberapa-bukan', x: 0, y: 1 }, benar: false },
  { bentuk: (a, b) => `Beberapa ${a} adalah ${b}`, setara: { b: 'tidak-ada', x: 0, y: 1 }, benar: false },
  { bentuk: (a, b) => `Tidak ada ${a} yang bukan ${b}`, setara: { b: 'semua', x: 0, y: 1 }, benar: true },
  { bentuk: (a, b) => `Tidak ada ${a} yang merupakan ${b}`, setara: { b: 'beberapa', x: 0, y: 1 }, benar: false },
  { bentuk: (a, b) => `Semua ${a} adalah ${b}`, setara: { b: 'semua', x: 0, y: 1 }, benar: true },
];

function modelDua(asal: Pernyataan | null, salah: boolean): number[] {
  const hasil: number[] = [];
  for (let m = 0; m < 16; m++) {
    if (!modelSah(m, 2)) continue;
    if (asal === null || berlaku(asal, m, 2) !== salah) hasil.push(m);
  }
  return hasil;
}

const asalEkuivalen = (i: number): Pernyataan => {
  if (i === 0 || i === 4 || i === 2) return { b: 'semua', x: 0, y: 1 };
  if (i === 1) return { b: 'beberapa', x: 0, y: 1 };
  return { b: 'tidak-ada', x: 0, y: 1 };
};

/** Pernyataan dua istilah sebagai frasa kecil di tengah kalimat alasan. */
function frasa(q: Pernyataan, istilah: string[]): string {
  const [x, y] = [istilah[q.x], istilah[q.y]];
  if (q.b === 'semua') return `semua ${x} adalah ${y}`;
  if (q.b === 'beberapa') return `ada ${x} yang merupakan ${y}`;
  if (q.b === 'tidak-ada') return `tidak ada ${x} yang merupakan ${y}`;
  return `ada ${x} yang bukan ${y}`;
}

const LAWAN: Record<Bentuk, Bentuk> = { semua: 'beberapa-bukan', beberapa: 'tidak-ada', 'tidak-ada': 'beberapa', 'beberapa-bukan': 'semua' };
const ingkar = (q: Pernyataan): Pernyataan => ({ ...q, b: LAWAN[q.b] });
const samaPernyataan = (a: Pernyataan, b: Pernyataan) => a.b === b.b && a.x === b.x && a.y === b.y;

/**
 * Alasan pengecoh soal setara/ingkaran, menurut bentuk opsinya. `tahu` adalah satu-satunya hal yang dipastikan soal
 * (sama dengan kunci). Opsi yang salah pada setiap keadaan disebut bertentangan; opsi yang kadang benar disebut
 * belum tentu, disertai keadaan yang menyangkalnya. Keadaan itu diambil dari model, jadi selalu sesuai dengan soal.
 */
function alasanEkuivalen(q: Pernyataan, tahu: Pernyataan, asal: Pernyataan, salah: boolean, model: number[], tema: string[]): string {
  const sangkal = frasa(ingkar(q), tema);
  if (salah && samaPernyataan(q, asal)) return 'pernyataan ini sama dengan pernyataan pada soal, yang diketahui salah';
  if (model.every((m) => !berlaku(q, m, 2))) {
    if (samaPernyataan(q, ingkar(tahu))) return `bertentangan langsung dengan keterangan soal: ${frasa(tahu, tema)}, jadi tidak mungkin ${frasa(q, tema)}`;
    return `bertentangan dengan keterangan soal: ${frasa(tahu, tema)}, sehingga pasti ${sangkal}`;
  }
  if (q.b === tahu.b && q.x === tahu.y && q.y === tahu.x) {
    return `merupakan pembalikan yang tidak sah: ${frasa(tahu, tema)} tidak berarti ${frasa(q, tema)}; bisa saja ${sangkal}`;
  }
  return `belum tentu benar: soal hanya memastikan ${frasa(tahu, tema)}, sehingga bisa saja ${sangkal}`;
}

/**
 * Alasan pengecoh logika kuantor. Opsi yang salah pada setiap keadaan dikaitkan dengan premis yang menyangkalnya,
 * atau dengan kesimpulan sah bila perlu kedua premis. Opsi yang kadang benar diberi keadaan yang menyangkalnya;
 * keadaan itu diambil dari model kedua premis, jadi premis tetap terpenuhi.
 */
function alasanKuantor(q: Pernyataan, premis: Pernyataan[], kunci: Pernyataan | undefined, model: number[], tema: string[]): string {
  const sangkal = frasa(ingkar(q), tema);
  const ke = ['pertama', 'kedua'];
  if (model.every((m) => !berlaku(q, m, 3))) {
    const i = premis.findIndex((x) => modelPremis([x], 3).every((m) => !berlaku(q, m, 3)));
    if (i >= 0 && samaPernyataan(q, ingkar(premis[i]))) return `bertentangan langsung dengan premis ${ke[i]}: ${frasa(premis[i], tema)}, jadi tidak mungkin ${frasa(q, tema)}`;
    if (i >= 0) return `bertentangan dengan premis ${ke[i]}: ${frasa(premis[i], tema)}, sehingga pasti ${sangkal}`;
    if (kunci && samaPernyataan(q, ingkar(kunci))) return `bertentangan dengan kesimpulan yang sah dari kedua premis, yaitu ${frasa(kunci, tema)}`;
    if (kunci) return `bertentangan dengan kedua premis: dari keduanya, ${frasa(kunci, tema)}, sehingga pasti ${sangkal}`;
    return `bertentangan dengan kedua premis, sehingga pasti ${sangkal}`;
  }
  const dikenal = [...premis.map((x, i) => ({ q: x, nama: `premis ${ke[i]}` })), ...(kunci ? [{ q: kunci, nama: 'kesimpulan yang sah' }] : [])];
  const balik = (q.b === 'semua' || q.b === 'beberapa-bukan') ? dikenal.find((d) => d.q.b === q.b && d.q.x === q.y && d.q.y === q.x) : undefined;
  if (balik) return `merupakan pembalikan yang tidak sah dari ${balik.nama}: ${frasa(balik.q, tema)} tidak berarti ${frasa(q, tema)}; bisa saja ${sangkal}`;
  return `belum tentu benar: bisa saja ${sangkal}, dan kedua premis tetap terpenuhi`;
}

const KONSEP_INGKARAN: Record<Bentuk, string> = {
  semua: 'Ingkaran dari “Semua A adalah B” adalah “Beberapa A bukan B”.',
  beberapa: 'Ingkaran dari “Beberapa A adalah B” adalah “Tidak ada A yang B”.',
  'tidak-ada': 'Ingkaran dari “Tidak ada A yang B” adalah “Ada atau beberapa A yang B”.',
  'beberapa-bukan': 'Ingkaran dari “Beberapa A bukan B” adalah “Semua A adalah B”.',
};

const ekuivalen = famili({
  ...dasar, submateri: 'ekuivalen-ingkaran', id: 'silogisme-ekuivalen', kapasitas: 80,
  buat(r) {
    const tema = r.pick(TEMA).slice(0, 2);
    const indeks = r.int(0, POLA_EKUIVALEN.length - 1);
    const pola = POLA_EKUIVALEN[indeks];
    if (indeks === 4) return null;
    const asal = asalEkuivalen(indeks);
    const model = modelDua(asal, !pola.benar);
    const semua: Pernyataan[] = [];
    for (const b of BENTUK) for (const [x, y] of [[0, 1], [1, 0]]) semua.push({ b, x, y });
    const pastiBenar = semua.filter((q) => model.every((m) => berlaku(q, m, 2)));
    const tidak = semua.filter((q) => !model.every((m) => berlaku(q, m, 2)));
    const kunciQ = pastiBenar.find((q) => q.b === pola.setara.b && q.x === 0) ?? pastiBenar[0];
    if (!kunciQ || tidak.length < 3) return null;
    const pakai = r.shuffle(tidak).slice(0, 3);
    return {
      stem: [p(`Jika pernyataan "${pola.bentuk(tema[0], tema[1])}" ${pola.benar ? 'benar' : 'salah'}, maka pernyataan yang pasti benar adalah …`)],
      kunci: tulis(kunciQ, tema),
      pengecoh: [
        ...pakai.map((q) => ({ teks: tulis(q, tema), alasan: alasanEkuivalen(q, kunciQ, asal, !pola.benar, model, tema) })),
        { teks: TAK_BISA, alasan: 'ada pernyataan lain yang pasti benar' },
      ],
      konsep: pola.benar ? 'Pernyataan yang benar bisa ditulis ulang dalam bentuk lain yang setara.' : KONSEP_INGKARAN[asal.b],
      langkah: [`${pola.benar ? 'Bentuk setaranya' : 'Ingkarannya'}: ${tulis(kunciQ, tema)}.`],
      bukti: { tema, indeks },
    };
  },
  periksa(s) {
    const { tema, indeks } = s.asal.bukti as { tema: string[]; indeks: number };
    const t = teksStem(s);
    const salah = /" salah, maka/.test(t);
    const model = modelDua(asalEkuivalen(indeks), salah);
    const benar = s.opsi.map((o) => {
      if (o.teks === TAK_BISA) return false;
      const q = urai(o.teks!, tema);
      return q ? model.every((m) => berlaku(q, m, 2)) : false;
    });
    const n = benar.filter(Boolean).length;
    return n === 1 && benar[s.kunci] ? null : `${n} opsi pasti benar`;
  },
});

const OPSI_PERIKSA = ['Benar', 'Salah pada premis mayor', 'Salah pada premis minor', 'Salah pada kesimpulan', 'Tak dapat ditentukan benar atau salah'];

/**
 * Pola penalaran untuk submateri periksa kebenaran. Pola yang tidak valid membawa alasan spesifik.
 * Hasil QC 1: pembahasan menyebut kesimpulan tidak mengikuti premis, bukan bahwa isi kesimpulannya pasti salah,
 * kecuali bila kesimpulan memang bertentangan dengan premis.
 */
const POLA_PERIKSA: { p: Pernyataan[]; s: Pernyataan; alasan?: (t: string[]) => string; bertentangan?: boolean }[] = [
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 0, y: 2 }], s: { b: 'beberapa', x: 1, y: 2 } },
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], s: { b: 'semua', x: 2, y: 1 } },
  { p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], s: { b: 'tidak-ada', x: 2, y: 1 } },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 0, y: 2 }], s: { b: 'beberapa-bukan', x: 0, y: 1 }, bertentangan: true,
    alasan: (t) => `Premis mayor menyatakan semua ${t[0]} adalah ${t[1]}. Kesimpulan bahwa beberapa ${t[0]} bukan ${t[1]} justru bertentangan dengan premis itu.`,
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa-bukan', x: 0, y: 2 }], s: { b: 'beberapa-bukan', x: 0, y: 1 }, bertentangan: true,
    alasan: (t) => `Premis mayor menyatakan semua ${t[0]} adalah ${t[1]}. Premis minor hanya menyatakan beberapa ${t[0]} bukan ${t[2]}, jadi kesimpulan bahwa beberapa ${t[0]} bukan ${t[1]} bertentangan dengan premis mayor.`,
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 1 }], s: { b: 'beberapa', x: 2, y: 0 },
    alasan: (t) => `Semua ${t[0]} termasuk ${t[1]}, dan beberapa ${t[2]} juga termasuk ${t[1]}. Kelompok ${t[1]} bisa memiliki anggota di luar ${t[0]}, jadi ${t[2]} yang termasuk ${t[1]} belum tentu ${t[0]}.`,
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 1 }], s: { b: 'semua', x: 2, y: 0 },
    alasan: (t) => `Semua ${t[0]} dan semua ${t[2]} sama-sama termasuk ${t[1]}. Dua kelompok yang sama-sama termasuk ${t[1]} belum tentu saling mencakup, jadi ${t[2]} belum tentu ${t[0]}.`,
  },
  {
    p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 1 }], s: { b: 'tidak-ada', x: 2, y: 0 },
    alasan: (t) => `${t[2][0].toUpperCase()}${t[2].slice(1)} yang termasuk ${t[1]} pasti bukan ${t[0]}. Namun, premis tidak membicarakan ${t[2]} yang lain, jadi sebagian dari mereka bisa saja ${t[0]}.`,
  },
];

function periksaPenalaran(q: { p: Pernyataan[]; s: Pernyataan }) {
  return modelPremis(q.p, 3).every((m) => berlaku(q.s, m, 3));
}

const periksaKebenaran = famili({
  ...dasar, submateri: 'periksa-kebenaran', id: 'silogisme-periksa', kapasitas: 120,
  buat(r) {
    const tema = r.pick(TEMA);
    const pola = r.pick(POLA_PERIKSA);
    const sah = periksaPenalaran(pola);
    const kunci = sah ? OPSI_PERIKSA[0] : OPSI_PERIKSA[3];
    const pengecoh = OPSI_PERIKSA.filter((o) => o !== kunci).map((o) => ({
      teks: o,
      alasan: o.startsWith('Salah pada premis') ? 'kedua premis dianggap benar'
        : sah ? 'kesimpulan mengikuti premis'
        : o === 'Benar' ? (pola.bertentangan ? 'kesimpulan bertentangan dengan premis mayor' : 'kesimpulan tidak pasti mengikuti premis')
          : 'keabsahan penalaran dapat dinilai dari kedua premis',
    }));
    const contohTandingan = pola.alasan?.(tema) ?? 'Ada keadaan yang memenuhi kedua premis tetapi kesimpulannya tidak berlaku.';
    const penutup = pola.bertentangan
      ? 'Kesimpulan tidak mengikuti premis, sehingga penalarannya tidak valid.'
      : 'Kesimpulan tidak dapat dipastikan dari premis. Penalaran ini tidak valid meskipun isi kesimpulannya mungkin saja benar.';
    return {
      stem: [p('Perhatikan penalaran berikut.'), p(`${tulis(pola.p[0], tema)}.`), p(`${tulis(pola.p[1], tema)}.`), p(`Jadi: ${tulis(pola.s, tema)}.`), p('Penalaran di atas …')],
      kunci, pengecoh,
      konsep: 'Anggap kedua premis benar. Periksa apakah kesimpulan pasti mengikuti keduanya.',
      langkah: sah
        ? ['Pada setiap keadaan yang memenuhi kedua premis, kesimpulan selalu berlaku.', 'Jadi penalarannya valid.']
        : [contohTandingan, penutup],
      bukti: { tema },
    };
  },
  periksa(s: Soal) {
    const tema = (s.asal.bukti as { tema: string[] }).tema;
    const baris = s.stem.filter((b) => b.t === 'p').map((b) => (b as { teks: string }).teks);
    const [q1, q2, q3] = [urai(baris[1], tema), urai(baris[2], tema), urai(baris[3].replace(/^Jadi: /, ''), tema)];
    if (!q1 || !q2 || !q3) return 'penalaran tidak terbaca';
    const sah = modelPremis([q1, q2], 3).every((m) => berlaku(q3, m, 3));
    return teksKunci(s) === (sah ? OPSI_PERIKSA[0] : OPSI_PERIKSA[3]) ? null : 'kunci tidak sesuai dengan keabsahan penalaran';
  },
});

export const FAMILI_SILOGISME: Famili[] = [logikaKuantor, ekuivalen, periksaKebenaran];
