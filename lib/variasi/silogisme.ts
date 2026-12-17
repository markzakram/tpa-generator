import { famili, p, teksKunci, teksStem, type Draf, type Famili, type Pengecoh } from './dasar';
import type { Rng } from '../rng';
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

/**
 * Syarat silogisme kategoris, ditulis sekali untuk semua pola. M adalah istilah penengah (muncul di kedua premis),
 * A dan B adalah istilah yang dihubungkan oleh kesimpulan.
 */
const SYARAT_KATEGORIS = 'Syarat: istilah penengah M muncul di kedua premis dan seluruh anggotanya dibicarakan pada sekurang-kurangnya satu premis (sebagai subjek kalimat "semua", atau dalam kalimat "tidak ada"). Bila ada premis negatif, kesimpulannya negatif; bila ada premis khusus ("beberapa"), kesimpulannya khusus.';
const ingkaranKuantor = (b: Bentuk, A = 'p', B = 'q') => {
  const t = (q: Bentuk) => (q === 'semua' ? `semua } ${A} \\text{ adalah } ${B}` : q === 'beberapa' ? `beberapa } ${A} \\text{ adalah } ${B}` : q === 'tidak-ada' ? `tidak ada } ${A} \\text{ yang merupakan } ${B}` : `beberapa } ${A} \\text{ bukan } ${B}`);
  return `$\\neg(\\text{${t(b)}) \\equiv \\text{${t(LAWAN[b])}$`;
};

/**
 * `uraian` menjelaskan dalam huruf P, Q, R mengapa pola itu menghasilkan (atau tidak menghasilkan) kesimpulan.
 * `aturan` adalah bentuk umum silogisme kategorisnya dalam huruf A, B, M; `m` dan `b` adalah indeks istilah yang
 * menggantikan M dan B (A selalu R). `langgar` menjelaskan syarat yang tidak terpenuhi pada pola tanpa kesimpulan.
 */
const POLA_PREMIS: { p: Pernyataan[]; kunci?: Pernyataan; uraian: string; aturan: string; m: number; b: number; langgar?: string }[] = [
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], kunci: { b: 'semua', x: 2, y: 1 }, m: 0, b: 1, aturan: 'Semua M adalah B; Semua A adalah M; maka Semua A adalah B.', uraian: 'Seluruh R berada di dalam P, dan seluruh P berada di dalam Q. Akibatnya, seluruh R pasti berada di dalam Q.' },
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 0 }], kunci: { b: 'beberapa', x: 2, y: 1 }, m: 0, b: 1, aturan: 'Semua M adalah B; Beberapa A adalah M; maka Beberapa A adalah B.', uraian: 'Sebagian R termasuk P. Karena setiap P adalah Q, sebagian R itu pasti juga termasuk Q.' },
  { p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], kunci: { b: 'tidak-ada', x: 2, y: 1 }, m: 0, b: 1, aturan: 'Tidak ada M yang merupakan B; Semua A adalah M; maka Tidak ada A yang merupakan B.', uraian: 'Seluruh R termasuk P, sedangkan tidak satu pun P yang merupakan Q. Akibatnya, tidak satu pun R yang merupakan Q.' },
  { p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 0 }], kunci: { b: 'beberapa-bukan', x: 2, y: 1 }, m: 0, b: 1, aturan: 'Tidak ada M yang merupakan B; Beberapa A adalah M; maka Beberapa A bukan B.', uraian: 'Sebagian R termasuk P. Karena tidak ada P yang merupakan Q, sebagian R itu pasti bukan Q.' },
  { p: [{ b: 'semua', x: 0, y: 1 }, { b: 'tidak-ada', x: 2, y: 1 }], kunci: { b: 'tidak-ada', x: 2, y: 0 }, m: 1, b: 0, aturan: 'Semua B adalah M; Tidak ada A yang merupakan M; maka Tidak ada A yang merupakan B.', uraian: 'Setiap P berada di dalam Q, sedangkan seluruh R berada di luar Q. Akibatnya, tidak ada R yang termasuk P.' },
  // Tidak menghasilkan simpulan pasti antara istilah 0 dan 2.
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 1 }], m: 1, b: 0,
    aturan: 'Bentuk tidak sah: Semua B adalah M; Beberapa A adalah M. M hanya menjadi predikat kalimat positif, jadi tidak ada kesimpulan yang sah.',
    langgar: 'Q hanya menjadi predikat kalimat positif pada kedua premis, sehingga seluruh anggota Q tidak pernah dibicarakan. Syarat istilah penengah tidak terpenuhi.',
    uraian: 'Q menjadi predikat pada kedua premis, dan tidak ada premis yang membicarakan seluruh anggota Q. R yang termasuk Q bisa saja berada di luar P, karena Q dapat memiliki anggota selain P.',
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 1 }], m: 1, b: 0,
    aturan: 'Bentuk tidak sah: Semua B adalah M; Semua A adalah M. M hanya menjadi predikat kalimat positif, jadi tidak ada kesimpulan yang sah.',
    langgar: 'Q hanya menjadi predikat kalimat positif pada kedua premis, sehingga seluruh anggota Q tidak pernah dibicarakan. Syarat istilah penengah tidak terpenuhi.',
    uraian: 'Q menjadi predikat pada kedua premis. P dan R sama-sama berada di dalam Q, tetapi keduanya bisa terpisah, beririsan sebagian, atau saling mencakup.',
  },
  {
    p: [{ b: 'beberapa', x: 0, y: 1 }, { b: 'beberapa', x: 1, y: 2 }], m: 1, b: 0,
    aturan: 'Bentuk tidak sah: Beberapa B adalah M; Beberapa M adalah A. Dua premis khusus ("beberapa") tidak menghasilkan kesimpulan yang sah.',
    langgar: 'Kedua premis khusus, dan tidak ada premis yang membicarakan seluruh anggota Q. Syarat istilah penengah tidak terpenuhi.',
    uraian: 'Kedua premis hanya membicarakan sebagian Q. Q yang merupakan P dan Q yang merupakan R bisa saja anggota yang berbeda.',
  },
  {
    p: [{ b: 'beberapa-bukan', x: 0, y: 1 }, { b: 'semua', x: 1, y: 2 }], m: 1, b: 0,
    aturan: 'Bentuk tidak sah: Beberapa B bukan M; Semua M adalah A. Premis negatif menuntut kesimpulan negatif "Beberapa B bukan A", padahal A hanya dibicarakan sebagian pada premis kedua.',
    langgar: 'Premis 1 negatif, jadi kesimpulan yang mungkin hanya "Beberapa P bukan R". Kesimpulan itu membicarakan seluruh anggota R, padahal premis 2 tidak membicarakan seluruh R. Syarat tidak terpenuhi.',
    uraian: 'Premis 1 hanya membicarakan P yang berada di luar Q, sedangkan premis 2 hanya membicarakan Q yang berada di dalam R. P yang berada di luar Q bisa termasuk R, bisa juga tidak.',
  },
];

const HURUF_ISTILAH = ['P', 'Q', 'R'];
const kecil = (t: string) => t[0].toLowerCase() + t.slice(1);
const besar = (t: string) => t[0].toUpperCase() + t.slice(1);
/** Pernyataan kategoris dalam huruf P, Q, R. */
const simbolik = (q: Pernyataan) => tulis(q, HURUF_ISTILAH);
/** Baris pemisalan gaya FR: "Misalkan:" lalu satu baris per istilah. */
const misalkan = (istilah: string[]) => ['Misalkan:', ...istilah.map((x, i) => `${HURUF_ISTILAH[i]} = ${x}`)];
const premisFr = (q: Pernyataan, tema: string[], label: string) => `${label}: ${simbolik(q)}. Artinya, ${kecil(tulis(q, tema))}.`;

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
    // Istilah penghubung adalah istilah yang muncul di kedua premis.
    const tengah = [pola.p[1].x, pola.p[1].y].find((i) => i === pola.p[0].x || i === pola.p[0].y) ?? 0;
    const awalPenyelesaian = [
      ...misalkan(tema),
      premisFr(pola.p[0], tema, 'Premis 1'),
      premisFr(pola.p[1], tema, 'Premis 2'),
      JUDUL_ATURAN,
      `Silogisme kategoris: ${pola.aturan}`,
      SYARAT_KATEGORIS,
      `Penerapan: istilah penengahnya ${HURUF_ISTILAH[tengah]} (${tema[tengah]}), jadi M = ${HURUF_ISTILAH[pola.m]}, A = R, dan B = ${HURUF_ISTILAH[pola.b]}.${pola.langgar ? ` ${pola.langgar}` : ''}`,
      pola.uraian,
    ];
    if (kunciQ) {
      const kunci = tulis(kunciQ, tema);
      return {
        stem: [p(`Pilihlah kesimpulan yang paling tepat dari premis berikut.`), p(`${tulis(pola.p[0], tema)}.`), p(`${tulis(pola.p[1], tema)}.`)],
        kunci, pengecoh,
        konsep: 'Kesimpulan yang sah harus benar pada setiap keadaan yang memenuhi semua premis. Hubungkan kedua premis lewat istilah yang muncul di keduanya.',
        langkah: [`Hubungkan kedua premis lewat istilah yang sama, yaitu ${tema[tengah]}.`, `Kesimpulan yang pasti: ${kunci}.`],
        penyelesaian: [
          ...awalPenyelesaian,
          `Dengan silogisme kategoris: ${simbolik(pola.p[0])}; ${simbolik(pola.p[1])}; maka ${simbolik(kunciQ)}.`,
          `Jadi, ${kecil(kunci)}.`,
        ],
        caraCepat: 'Gambar dua premis sebagai diagram Venn, lalu uji setiap opsi.',
        bukti: { tema },
      } satisfies Draf;
    }
    return {
      stem: [p(`Pilihlah kesimpulan yang paling tepat dari premis berikut.`), p(`${tulis(pola.p[0], tema)}.`), p(`${tulis(pola.p[1], tema)}.`)],
      kunci: TAK_BISA,
      pengecoh,
      konsep: 'Jika istilah penghubung tidak mencakup seluruh anggotanya, kedua premis belum mengikat kesimpulan apa pun. Kesimpulan yang sah harus benar pada setiap keadaan yang memenuhi premis.',
      langkah: ['Periksa apakah ada keadaan yang memenuhi premis tetapi membuat setiap opsi salah.', 'Setiap opsi punya contoh yang menyangkal, jadi tidak ada kesimpulan yang pasti.'],
      penyelesaian: [
        ...awalPenyelesaian,
        'Karena itu, hubungan antara P dan R tidak dapat dipastikan. Setiap opsi masih bisa salah walaupun kedua premis benar.',
        'Jadi, tidak dapat ditarik kesimpulan.',
      ],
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
  const sq = `"${simbolik(q)}"`, st = `"${simbolik(tahu)}"`;
  if (salah && samaPernyataan(q, asal)) return `${sq} sama dengan pernyataan pada soal, yang diketahui salah; yang benar justru ingkarannya, ${st}`;
  if (model.every((m) => !berlaku(q, m, 2))) {
    if (samaPernyataan(q, ingkar(tahu))) return `${sq} adalah ingkaran dari ${st}, yang pasti benar (${frasa(tahu, tema)}), jadi tidak mungkin ${frasa(q, tema)}`;
    return `${sq} bertentangan dengan ${st}, yang pasti benar (${frasa(tahu, tema)}), sehingga pasti ${sangkal}`;
  }
  if (q.b === tahu.b && q.x === tahu.y && q.y === tahu.x) {
    return `${sq} adalah pembalikan (konversi) yang tidak sah dari ${st}: ${frasa(tahu, tema)} tidak berarti ${frasa(q, tema)}; bisa saja ${sangkal}`;
  }
  return `${sq} belum tentu benar: soal hanya memastikan ${st}, yaitu ${frasa(tahu, tema)}, sehingga bisa saja ${sangkal}`;
}

/**
 * Alasan pengecoh logika kuantor. Opsi yang salah pada setiap keadaan dikaitkan dengan premis yang menyangkalnya,
 * atau dengan kesimpulan sah bila perlu kedua premis. Opsi yang kadang benar diberi keadaan yang menyangkalnya;
 * keadaan itu diambil dari model kedua premis, jadi premis tetap terpenuhi.
 */
function alasanKuantor(q: Pernyataan, premis: Pernyataan[], kunci: Pernyataan | undefined, model: number[], tema: string[]): string {
  const sangkal = frasa(ingkar(q), tema);
  const ke = ['pertama', 'kedua'];
  const sq = `"${simbolik(q)}"`;
  if (model.every((m) => !berlaku(q, m, 3))) {
    const i = premis.findIndex((x) => modelPremis([x], 3).every((m) => !berlaku(q, m, 3)));
    if (i >= 0 && samaPernyataan(q, ingkar(premis[i]))) return `${sq} adalah ingkaran dari premis ${ke[i]} ("${simbolik(premis[i])}": ${frasa(premis[i], tema)}), jadi tidak mungkin ${frasa(q, tema)}`;
    if (i >= 0) return `${sq} bertentangan dengan premis ${ke[i]} ("${simbolik(premis[i])}": ${frasa(premis[i], tema)}), sehingga pasti ${sangkal}`;
    if (kunci && samaPernyataan(q, ingkar(kunci))) return `${sq} adalah ingkaran dari kesimpulan yang sah menurut silogisme kategoris, yaitu "${simbolik(kunci)}": ${frasa(kunci, tema)}`;
    if (kunci) return `${sq} bertentangan dengan kesimpulan yang sah dari kedua premis ("${simbolik(kunci)}": ${frasa(kunci, tema)}), sehingga pasti ${sangkal}`;
    return `${sq} bertentangan dengan kedua premis, sehingga pasti ${sangkal}`;
  }
  const dikenal = [...premis.map((x, i) => ({ q: x, nama: `premis ${ke[i]}` })), ...(kunci ? [{ q: kunci, nama: 'kesimpulan yang sah' }] : [])];
  const balik = (q.b === 'semua' || q.b === 'beberapa-bukan') ? dikenal.find((d) => d.q.b === q.b && d.q.x === q.y && d.q.y === q.x) : undefined;
  if (balik) return `${sq} adalah pembalikan (konversi) yang tidak sah dari ${balik.nama}, "${simbolik(balik.q)}": ${frasa(balik.q, tema)} tidak berarti ${frasa(q, tema)}; bisa saja ${sangkal}`;
  if (!kunci) return `${sq} belum tentu benar, sebab syarat silogisme kategoris tidak terpenuhi: bisa saja ${sangkal}, dan kedua premis tetap terpenuhi`;
  return `${sq} belum tentu benar, sebab tidak diturunkan dari kedua premis oleh silogisme kategoris: bisa saja ${sangkal}, dan kedua premis tetap terpenuhi`;
}

const KONSEP_INGKARAN: Record<Bentuk, string> = {
  semua: 'Ingkaran dari “Semua A adalah B” adalah “Beberapa A bukan B”.',
  beberapa: 'Ingkaran dari “Beberapa A adalah B” adalah “Tidak ada A yang B”.',
  'tidak-ada': 'Ingkaran dari “Tidak ada A yang B” adalah “Ada atau beberapa A yang B”.',
  'beberapa-bukan': 'Ingkaran dari “Beberapa A bukan B” adalah “Semua A adalah B”.',
};

const ALASAN_INGKARAN: Record<Bentuk, string> = {
  semua: 'Untuk menyangkal "semua", cukup ada sebagian P yang bukan Q.',
  beberapa: 'Untuk menyangkal "beberapa", tidak boleh ada satu pun P yang merupakan Q.',
  'tidak-ada': 'Untuk menyangkal "tidak ada", cukup ada sebagian P yang merupakan Q.',
  'beberapa-bukan': 'Untuk menyangkal "beberapa bukan", setiap P harus termasuk Q.',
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
    const kunci = tulis(kunciQ, tema);
    const bentukPQ = pola.bentuk('P', 'Q');
    const inti = pola.benar
      ? [
        JUDUL_ATURAN,
        `Ekuivalensi kuantor: "tidak ada p yang bukan q" sama dengan $\\neg(\\text{beberapa } p \\text{ bukan } q)$, dan ${ingkaranKuantor('beberapa-bukan')}.`,
        `Penerapan: "${bentukPQ}" $\\equiv$ "${simbolik(kunciQ)}".`,
        'Kalimat itu berarti tidak ada P yang berada di luar Q. Dengan kata lain, setiap P pasti termasuk Q.',
        `Bentuk setaranya: ${simbolik(kunciQ)}.`,
      ]
      : [
        JUDUL_ATURAN,
        `Ingkaran kuantor: ${ingkaranKuantor(asal.b)}. Pernyataan yang salah berarti ingkarannya benar.`,
        `Penerapan: pernyataan "${bentukPQ}" salah, jadi ingkarannya benar: ${ingkaranKuantor(asal.b, 'P', 'Q')}.`,
        `Ingkaran dari "${bentukPQ}" adalah "${simbolik(kunciQ)}". ${ALASAN_INGKARAN[asal.b]}`,
      ];
    const alasanTakBisa = pola.benar
      ? `pernyataan yang benar selalu dapat ditulis ulang dalam bentuk setaranya: "${bentukPQ}" $\\equiv$ "${simbolik(kunciQ)}", sehingga "${kunci}" pasti benar`
      : `pernyataan yang salah selalu memiliki ingkaran yang pasti benar; menurut ${ingkaranKuantor(asal.b, 'P', 'Q')}, kesimpulannya adalah "${kunci}"`;
    return {
      stem: [p(`Jika pernyataan "${pola.bentuk(tema[0], tema[1])}" ${pola.benar ? 'benar' : 'salah'}, maka pernyataan yang pasti benar adalah …`)],
      kunci,
      pengecoh: [
        ...pakai.map((q) => ({ teks: tulis(q, tema), alasan: alasanEkuivalen(q, kunciQ, asal, !pola.benar, model, tema) })),
        { teks: TAK_BISA, alasan: alasanTakBisa },
      ],
      konsep: pola.benar ? 'Pernyataan yang benar bisa ditulis ulang dalam bentuk lain yang setara. "Tidak ada A yang bukan B" sama artinya dengan "Semua A adalah B".' : KONSEP_INGKARAN[asal.b],
      langkah: [`${pola.benar ? 'Bentuk setaranya' : 'Ingkarannya'}: ${tulis(kunciQ, tema)}.`],
      penyelesaian: [
        ...misalkan(tema),
        `Pernyataan pada soal: ${pola.bentuk(tema[0], tema[1])}. Bentuk logikanya: ${bentukPQ}.`,
        ...inti,
        `Artinya, ${kecil(kunci)}.`,
        `Jadi, pernyataan yang pasti benar adalah "${kunci}".`,
      ],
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
/**
 * `aturan` adalah aturan logika yang dipakai (bentuk umum dalam huruf A, B, M atau rumus ingkaran), `peta` adalah
 * penggantian hurufnya pada soal, dan `langgar` menyebut syarat yang dilanggar pada penalaran yang tidak valid.
 */
const POLA_PERIKSA: { p: Pernyataan[]; s: Pernyataan; alasan?: (t: string[]) => string; bertentangan?: boolean; uraian?: string; aturan: string[]; peta: string; langgar?: string }[] = [
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 0, y: 2 }], s: { b: 'beberapa', x: 1, y: 2 },
    aturan: ['Silogisme kategoris: Semua M adalah A; Beberapa M adalah B; maka Beberapa A adalah B.', SYARAT_KATEGORIS], peta: 'M = P, A = Q, B = R',
    uraian: 'Sebagian P termasuk R, dan setiap P termasuk Q. Jadi, P yang termasuk R itu juga termasuk Q, sehingga pasti ada Q yang merupakan R.',
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], s: { b: 'semua', x: 2, y: 1 },
    aturan: ['Silogisme kategoris: Semua M adalah B; Semua A adalah M; maka Semua A adalah B.', SYARAT_KATEGORIS], peta: 'M = P, A = R, B = Q',
    uraian: 'Seluruh R berada di dalam P, dan seluruh P berada di dalam Q. Akibatnya, seluruh R pasti berada di dalam Q.',
  },
  {
    p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'semua', x: 2, y: 0 }], s: { b: 'tidak-ada', x: 2, y: 1 },
    aturan: ['Silogisme kategoris: Tidak ada M yang merupakan B; Semua A adalah M; maka Tidak ada A yang merupakan B.', SYARAT_KATEGORIS], peta: 'M = P, A = R, B = Q',
    uraian: 'Seluruh R termasuk P, sedangkan tidak satu pun P yang merupakan Q. Akibatnya, tidak satu pun R yang merupakan Q.',
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 0, y: 2 }], s: { b: 'beberapa-bukan', x: 0, y: 1 }, bertentangan: true,
    aturan: [`Ingkaran kuantor: ${ingkaranKuantor('semua')}. Kesimpulan yang merupakan ingkaran dari salah satu premis pasti tidak valid.`], peta: 'p = P, q = Q',
    langgar: 'kesimpulannya adalah ingkaran dari premis mayor "Semua P adalah Q"',
    alasan: (t) => `Premis mayor menyatakan semua ${t[0]} adalah ${t[1]}. Kesimpulan bahwa beberapa ${t[0]} bukan ${t[1]} justru bertentangan dengan premis itu.`,
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa-bukan', x: 0, y: 2 }], s: { b: 'beberapa-bukan', x: 0, y: 1 }, bertentangan: true,
    aturan: [`Ingkaran kuantor: ${ingkaranKuantor('semua')}. Kesimpulan yang merupakan ingkaran dari salah satu premis pasti tidak valid.`], peta: 'p = P, q = Q',
    langgar: 'kesimpulannya adalah ingkaran dari premis mayor "Semua P adalah Q"',
    alasan: (t) => `Premis mayor menyatakan semua ${t[0]} adalah ${t[1]}. Premis minor hanya menyatakan beberapa ${t[0]} bukan ${t[2]}, jadi kesimpulan bahwa beberapa ${t[0]} bukan ${t[1]} bertentangan dengan premis mayor.`,
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 1 }], s: { b: 'beberapa', x: 2, y: 0 },
    aturan: [SYARAT_KATEGORIS, 'Bentuk tidak sah: Semua B adalah M; Beberapa A adalah M; maka Beberapa A adalah B. M hanya menjadi predikat kalimat positif.'], peta: 'M = Q, A = R, B = P',
    langgar: 'istilah penengah Q hanya menjadi predikat kalimat positif, sehingga seluruh anggota Q tidak pernah dibicarakan',
    alasan: (t) => `Semua ${t[0]} termasuk ${t[1]}, dan beberapa ${t[2]} juga termasuk ${t[1]}. Kelompok ${t[1]} bisa memiliki anggota di luar ${t[0]}, jadi ${t[2]} yang termasuk ${t[1]} belum tentu ${t[0]}.`,
  },
  {
    p: [{ b: 'semua', x: 0, y: 1 }, { b: 'semua', x: 2, y: 1 }], s: { b: 'semua', x: 2, y: 0 },
    aturan: [SYARAT_KATEGORIS, 'Bentuk tidak sah: Semua B adalah M; Semua A adalah M; maka Semua A adalah B. M hanya menjadi predikat kalimat positif.'], peta: 'M = Q, A = R, B = P',
    langgar: 'istilah penengah Q hanya menjadi predikat kalimat positif, sehingga seluruh anggota Q tidak pernah dibicarakan',
    alasan: (t) => `Semua ${t[0]} dan semua ${t[2]} sama-sama termasuk ${t[1]}. Dua kelompok yang sama-sama termasuk ${t[1]} belum tentu saling mencakup, jadi ${t[2]} belum tentu ${t[0]}.`,
  },
  {
    p: [{ b: 'tidak-ada', x: 0, y: 1 }, { b: 'beberapa', x: 2, y: 1 }], s: { b: 'tidak-ada', x: 2, y: 0 },
    aturan: [SYARAT_KATEGORIS, 'Bentuk sahnya: Tidak ada B yang merupakan M; Beberapa A adalah M; maka Beberapa A bukan B. Kesimpulan "Tidak ada A yang merupakan B" tidak sah karena premis kedua khusus.'], peta: 'M = Q, A = R, B = P',
    langgar: 'premis minor khusus ("Beberapa R adalah Q"), jadi kesimpulan yang sah hanya berbentuk khusus, yaitu "Beberapa R bukan P", bukan "Tidak ada R yang merupakan P"',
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
    const kesimpulan = tulis(pola.s, tema);
    const bentukPola = `${simbolik(pola.p[0])}; ${simbolik(pola.p[1])}; maka ${simbolik(pola.s)}`;
    const pengecoh = OPSI_PERIKSA.filter((o) => o !== kunci).map((o) => ({
      teks: o,
      alasan: o === OPSI_PERIKSA[1] ? `premis mayor, "${tulis(pola.p[0], tema)}", adalah pernyataan yang diberikan dan dianggap benar; yang dinilai hanyalah apakah kesimpulan mengikuti premis`
        : o === OPSI_PERIKSA[2] ? `premis minor, "${tulis(pola.p[1], tema)}", adalah pernyataan yang diberikan dan dianggap benar; yang dinilai hanyalah apakah kesimpulan mengikuti premis`
        : sah ? (o === OPSI_PERIKSA[3] ? `kesimpulan "${kesimpulan}" pasti benar bila kedua premis benar, sesuai silogisme kategoris yang sah (${bentukPola})`
          : `kedua premis sudah cukup untuk menilai penalaran: bentuk ${bentukPola} memenuhi syarat silogisme kategoris, sehingga kesimpulannya selalu berlaku`)
        : o === 'Benar' ? `kesimpulan "${kesimpulan}" tidak mengikuti premis: ${pola.langgar}`
          : `keabsahan penalaran dapat dinilai dari kedua premis: ${pola.langgar}; karena itu penalarannya tidak valid`,
    }));
    const contohTandingan = pola.alasan?.(tema) ?? 'Ada keadaan yang memenuhi kedua premis tetapi kesimpulannya tidak berlaku.';
    const penutup = pola.bertentangan
      ? 'Kesimpulan tidak mengikuti premis, sehingga penalarannya tidak valid.'
      : 'Kesimpulan tidak dapat dipastikan dari premis. Penalaran ini tidak valid meskipun isi kesimpulannya mungkin saja benar.';
    const awal = [
      ...misalkan(tema),
      premisFr(pola.p[0], tema, 'Premis 1 (premis mayor)'),
      premisFr(pola.p[1], tema, 'Premis 2 (premis minor)'),
      premisFr(pola.s, tema, 'Kesimpulan yang dibuat'),
      'Kedua premis dianggap benar, jadi yang diperiksa hanya apakah kesimpulan pasti mengikuti keduanya.',
      JUDUL_ATURAN,
      ...pola.aturan,
    ];
    const penyelesaian = sah
      ? [
        ...awal,
        `Penerapan: ${pola.peta}. Istilah penengah P dibicarakan seluruh anggotanya pada premis mayor, jadi syaratnya terpenuhi.`,
        pola.uraian ?? 'Pada setiap keadaan yang memenuhi kedua premis, kesimpulan selalu berlaku.',
        `Dengan silogisme kategoris: ${bentukPola}. Kesimpulan mengikuti kedua premis.`,
        'Jadi, penalaran di atas benar.',
      ]
      : [
        ...awal,
        `Penerapan: ${pola.peta}. Pola penalarannya: ${bentukPola}. Penalaran ini tidak valid karena ${pola.langgar}.`,
        contohTandingan,
        `${penutup} Kesalahan terletak pada kesimpulan, bukan pada premis mayor atau premis minor.`,
        'Jadi, penalaran di atas salah pada kesimpulan.',
      ];
    return {
      stem: [p('Perhatikan penalaran berikut.'), p(`${tulis(pola.p[0], tema)}.`), p(`${tulis(pola.p[1], tema)}.`), p(`Jadi: ${tulis(pola.s, tema)}.`), p('Penalaran di atas …')],
      kunci, pengecoh,
      konsep: 'Anggap kedua premis benar. Periksa apakah kesimpulan pasti mengikuti keduanya; bila ada keadaan yang memenuhi premis tetapi kesimpulannya tidak berlaku, penalaran salah pada kesimpulan.',
      langkah: sah
        ? ['Pada setiap keadaan yang memenuhi kedua premis, kesimpulan selalu berlaku.', 'Jadi penalarannya valid.']
        : [contohTandingan, penutup],
      penyelesaian,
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

// ---------------------------------------------------------------------------------------------------------------
// Logika kondisional: modus ponens, modus tollens, silogisme hipotetis, silogisme disjungtif, dan bentuk tidak sah.
// Soal orisinal atas permintaan tim akademik; FR tidak memuat bentuk ini.
// ---------------------------------------------------------------------------------------------------------------

/** Literal: atom ke-i, atau ingkarannya. */
type Lit = { i: number; neg: boolean };
/** Rumus sederhana: literal, atau dua literal yang dihubungkan "jika ... maka", "atau", "dan". */
type Rumus = { k: 'l'; a: Lit } | { k: 'jika' | 'atau' | 'dan'; a: Lit; b: Lit };
/** Setiap atom ditulis dalam bentuk positif dan negatifnya. Tidak boleh memuat " dan ", " atau ", atau ", maka ". */
type TemaKondisional = [string, string][];

const L = (i: number, neg = false): Lit => ({ i, neg });
const lawan = (a: Lit): Lit => ({ i: a.i, neg: !a.neg });
const lit = (a: Lit): Rumus => ({ k: 'l', a });
const jika = (a: Lit, b: Lit): Rumus => ({ k: 'jika', a, b });
const atau = (a: Lit, b: Lit): Rumus => ({ k: 'atau', a, b });
const dan = (a: Lit, b: Lit): Rumus => ({ k: 'dan', a, b });
const samaLit = (a: Lit, b: Lit) => a.i === b.i && a.neg === b.neg;
const samaRumus = (x: Rumus, y: Rumus) => x.k === y.k && samaLit(x.a, y.a) && (x.k === 'l' || (y.k !== 'l' && samaLit(x.b, y.b)));

const nilaiLit = (a: Lit, m: number) => (((m >> a.i) & 1) === 1) !== a.neg;
function nilaiRumus(f: Rumus, m: number): boolean {
  const a = nilaiLit(f.a, m);
  if (f.k === 'l') return a;
  const b = nilaiLit(f.b, m);
  return f.k === 'jika' ? !a || b : f.k === 'atau' ? a || b : a && b;
}
/** Semua baris tabel kebenaran (atas n atom) yang membuat semua premis benar. */
const modelK = (premis: Rumus[], n: number) => Array.from({ length: 2 ** n }, (_, m) => m).filter((m) => premis.every((f) => nilaiRumus(f, m)));
const akibatK = (premis: Rumus[], x: Rumus, n: number) => {
  const md = modelK(premis, n);
  return md.length > 0 && md.every((m) => nilaiRumus(x, m));
};

const teksLit = (a: Lit, tema: TemaKondisional) => tema[a.i][a.neg ? 1 : 0];
function kalimatK(f: Rumus, tema: TemaKondisional): string {
  if (f.k === 'l') return besar(teksLit(f.a, tema));
  if (f.k === 'jika') return `Jika ${teksLit(f.a, tema)}, maka ${teksLit(f.b, tema)}`;
  return `${besar(teksLit(f.a, tema))} ${f.k} ${teksLit(f.b, tema)}`;
}
/** Rumus sebagai frasa di tengah kalimat (huruf awal tidak dikecilkan supaya singkatan seperti APBD tetap utuh). */
function frasaK(f: Rumus, tema: TemaKondisional): string {
  if (f.k === 'l') return teksLit(f.a, tema);
  if (f.k === 'jika') return `jika ${teksLit(f.a, tema)}, maka ${teksLit(f.b, tema)}`;
  return `${teksLit(f.a, tema)} ${f.k} ${teksLit(f.b, tema)}`;
}
/** Literal sebagai potongan LaTeX (tanpa tanda dolar), misalnya `\neg P`. Pengekspor Word mengenali \neg, \rightarrow, \land, \lor. */
const sL = (a: Lit) => `${a.neg ? '\\neg ' : ''}${HURUF_ISTILAH[a.i]}`;
/** Rumus sebagai potongan LaTeX tanpa tanda dolar. */
const ltx = (f: Rumus) => (f.k === 'l' ? sL(f.a) : `${sL(f.a)} ${f.k === 'jika' ? '\\rightarrow' : f.k === 'atau' ? '\\lor' : '\\land'} ${sL(f.b)}`);
/** Rumus sebagai LaTeX sebaris, misalnya `$P \rightarrow \neg Q$`. */
const simbolK = (f: Rumus) => `$${ltx(f)}$`;
/** Literal sebagai LaTeX sebaris. */
const mL = (a: Lit) => `$${sL(a)}$`;
/** Premis dan kesimpulan sebagai deretan simbol, misalnya `$P \rightarrow Q$; $P$; $\therefore Q$`. */
const polaSimbol = (premis: Rumus[], kesimpulan: Rumus) => `${premis.map(simbolK).join('; ')}; $\\therefore ${ltx(kesimpulan)}$`;

/** Rumus aturan logika baku dalam huruf kecil p, q, r. */
const RUMUS = {
  mp: 'Modus ponens: $p \\rightarrow q$; $p$; $\\therefore q$.',
  mt: 'Modus tollens: $p \\rightarrow q$; $\\neg q$; $\\therefore \\neg p$.',
  hs: 'Silogisme hipotetis (silogisme berantai): $p \\rightarrow q$; $q \\rightarrow r$; $\\therefore p \\rightarrow r$.',
  ds: 'Silogisme disjungtif: $p \\lor q$; $\\neg p$; $\\therefore q$ (begitu pula $p \\lor q$; $\\neg q$; $\\therefore p$).',
  kontra: 'Kontraposisi: $p \\rightarrow q \\equiv \\neg q \\rightarrow \\neg p$.',
  ac: 'Menegaskan konsekuen (tidak valid): $p \\rightarrow q$; $q$; $\\therefore p$.',
  da: 'Menyangkal anteseden (tidak valid): $p \\rightarrow q$; $\\neg p$; $\\therefore \\neg q$.',
  sahDua: 'Dari $p \\rightarrow q$, yang sah hanya modus ponens (premis $p$, kesimpulan $q$) dan modus tollens (premis $\\neg q$, kesimpulan $\\neg p$).',
  setara: 'Kontraposisi dan ekuivalensi: $p \\rightarrow q \\equiv \\neg q \\rightarrow \\neg p \\equiv \\neg p \\lor q$.',
  konversInvers: 'Konvers ($q \\rightarrow p$) dan invers ($\\neg p \\rightarrow \\neg q$) tidak setara dengan $p \\rightarrow q$.',
  ingkaran: 'Ingkaran implikasi: $\\neg(p \\rightarrow q) \\equiv p \\land \\neg q$.',
};
const JUDUL_ATURAN = '**Aturan Logika:**';

/** Keterangan substitusi bila huruf aturan diganti bentuk ingkar, misalnya p = ~P. Kosong bila tidak ada ingkaran. */
function substitusi(pasangan: [string, Lit][]): string[] {
  if (!pasangan.some(([, a]) => a.neg)) return [];
  const contoh = pasangan.find(([, a]) => a.neg)![1];
  return [`Di sini ${pasangan.map(([h, a]) => `$${h} = ${sL(a)}$`).join(', ')}. Ingkaran dari bentuk ingkar kembali ke bentuk positif: $\\neg(${sL(contoh)}) \\equiv ${sL(lawan(contoh))}$.`];
}

/** Mengurai kalimat kembali menjadi rumus; dipakai pemeriksa supaya tidak memercayai data pembuat. */
function uraiK(kalimat: string, tema: TemaKondisional): Rumus | null {
  const t = kalimat.trim().replace(/\.$/, '');
  const cari = (s: string): Lit | null => {
    const x = s.trim().toLowerCase();
    for (let i = 0; i < tema.length; i++) for (const neg of [false, true]) if (tema[i][neg ? 1 : 0].toLowerCase() === x) return L(i, neg);
    return null;
  };
  const j = /^Jika (.+), maka (.+)$/.exec(t);
  if (j) {
    const [a, b] = [cari(j[1]), cari(j[2])];
    return a && b ? jika(a, b) : null;
  }
  for (const k of ['atau', 'dan'] as const) {
    const pisah = ` ${k} `;
    for (let i = t.indexOf(pisah); i >= 0; i = t.indexOf(pisah, i + 1)) {
      const [a, b] = [cari(t.slice(0, i)), cari(t.slice(i + pisah.length))];
      if (a && b) return { k, a, b };
    }
  }
  const a = cari(t);
  return a ? lit(a) : null;
}

const daftarTeks = (xs: string[]) => (xs.length <= 1 ? xs.join('') : xs.length === 2 ? `${xs[0]} dan ${xs[1]}` : `${xs.slice(0, -1).join(', ')}, dan ${xs[xs.length - 1]}`);
/** Satu baris tabel kebenaran sebagai kalimat, misalnya "jalan diperbaiki dan waktu tempuh tidak berkurang". */
const keadaanK = (m: number, n: number, tema: TemaKondisional) => daftarTeks(Array.from({ length: n }, (_, i) => teksLit(L(i, ((m >> i) & 1) === 0), tema)));

/** Rantai sebab-akibat yang wajar: atom 0 menyebabkan atom 1, atom 1 menyebabkan atom 2. */
const TEMA_RANTAI: TemaKondisional[] = [
  [['musrenbang desa dilaksanakan', 'musrenbang desa tidak dilaksanakan'], ['usulan warga tercatat dalam RKP desa', 'usulan warga tidak tercatat dalam RKP desa'], ['usulan warga dapat dibiayai dana desa', 'usulan warga tidak dapat dibiayai dana desa']],
  [['laporan keuangan daerah diserahkan tepat waktu', 'laporan keuangan daerah tidak diserahkan tepat waktu'], ['pemeriksaan BPK selesai sesuai jadwal', 'pemeriksaan BPK tidak selesai sesuai jadwal'], ['opini audit terbit sebelum akhir Mei', 'opini audit tidak terbit sebelum akhir Mei']],
  [['sekolah menerima dana BOS', 'sekolah tidak menerima dana BOS'], ['sekolah wajib menyusun laporan penggunaan dana', 'sekolah tidak wajib menyusun laporan penggunaan dana'], ['laporan sekolah diperiksa pengawas dinas', 'laporan sekolah tidak diperiksa pengawas dinas']],
  [['cakupan imunisasi desa mencapai target', 'cakupan imunisasi desa tidak mencapai target'], ['kasus campak di desa itu menurun', 'kasus campak di desa itu tidak menurun'], ['puskesmas menerima insentif kinerja', 'puskesmas tidak menerima insentif kinerja']],
  [['jalan kabupaten diperbaiki', 'jalan kabupaten tidak diperbaiki'], ['waktu tempuh ke pasar berkurang', 'waktu tempuh ke pasar tidak berkurang'], ['biaya angkut hasil panen turun', 'biaya angkut hasil panen tidak turun']],
  [['pegawai lulus uji kompetensi', 'pegawai tidak lulus uji kompetensi'], ['pegawai diusulkan naik jabatan', 'pegawai tidak diusulkan naik jabatan'], ['tunjangan jabatan pegawai bertambah', 'tunjangan jabatan pegawai tidak bertambah']],
  [['dokumen lelang lengkap', 'dokumen lelang tidak lengkap'], ['tender pembangunan pasar dapat dimulai', 'tender pembangunan pasar tidak dapat dimulai'], ['kontrak pekerjaan ditandatangani bulan ini', 'kontrak pekerjaan tidak ditandatangani bulan ini']],
  [['hujan deras turun sepanjang malam', 'hujan deras tidak turun sepanjang malam'], ['debit sungai meningkat', 'debit sungai tidak meningkat'], ['pintu air bendungan dibuka', 'pintu air bendungan tidak dibuka']],
  [['saluran irigasi berfungsi baik', 'saluran irigasi tidak berfungsi baik'], ['petani dapat menanam padi dua kali setahun', 'petani tidak dapat menanam padi dua kali setahun'], ['produksi padi kabupaten meningkat', 'produksi padi kabupaten tidak meningkat']],
  [['suku bunga kredit turun', 'suku bunga kredit tidak turun'], ['permintaan kredit usaha kecil naik', 'permintaan kredit usaha kecil tidak naik'], ['penyaluran KUR melampaui target', 'penyaluran KUR tidak melampaui target']],
  [['APBD disahkan sebelum Desember', 'APBD tidak disahkan sebelum Desember'], ['kegiatan dinas dapat dimulai pada Januari', 'kegiatan dinas tidak dapat dimulai pada Januari'], ['serapan anggaran triwulan pertama meningkat', 'serapan anggaran triwulan pertama tidak meningkat']],
  [['data kependudukan sudah terintegrasi', 'data kependudukan belum terintegrasi'], ['bantuan sosial tersalurkan tepat sasaran', 'bantuan sosial tidak tersalurkan tepat sasaran'], ['keluhan warga tentang bantuan berkurang', 'keluhan warga tentang bantuan tidak berkurang']],
  [['akses jalan ke kawasan wisata dibuka', 'akses jalan ke kawasan wisata tidak dibuka'], ['jumlah wisatawan meningkat', 'jumlah wisatawan tidak meningkat'], ['pendapatan pedagang lokal bertambah', 'pendapatan pedagang lokal tidak bertambah']],
  [['posyandu buka setiap bulan', 'posyandu tidak buka setiap bulan'], ['pertumbuhan balita terpantau', 'pertumbuhan balita tidak terpantau'], ['kasus tengkes dapat ditangani sejak dini', 'kasus tengkes tidak dapat ditangani sejak dini']],
  [['guru mengikuti pelatihan kurikulum', 'guru tidak mengikuti pelatihan kurikulum'], ['guru mampu menyusun asesmen diagnostik', 'guru tidak mampu menyusun asesmen diagnostik'], ['kebutuhan belajar siswa teridentifikasi', 'kebutuhan belajar siswa tidak teridentifikasi']],
  [['jalur kereta komuter baru beroperasi', 'jalur kereta komuter baru tidak beroperasi'], ['kepadatan jalan tol dalam kota berkurang', 'kepadatan jalan tol dalam kota tidak berkurang'], ['waktu tempuh pekerja ke kantor lebih singkat', 'waktu tempuh pekerja ke kantor tidak lebih singkat']],
  [['berkas izin usaha lengkap', 'berkas izin usaha tidak lengkap'], ['izin usaha terbit dalam tiga hari', 'izin usaha tidak terbit dalam tiga hari'], ['pelaku usaha dapat segera mengajukan kredit modal', 'pelaku usaha tidak dapat segera mengajukan kredit modal']],
  [['rencana tata ruang ditetapkan', 'rencana tata ruang tidak ditetapkan'], ['izin pembangunan perumahan dapat diproses', 'izin pembangunan perumahan tidak dapat diproses'], ['pengembang dapat memulai pembangunan', 'pengembang tidak dapat memulai pembangunan']],
  [['indeks kepuasan layanan mencapai target', 'indeks kepuasan layanan tidak mencapai target'], ['unit layanan memperoleh predikat pelayanan prima', 'unit layanan tidak memperoleh predikat pelayanan prima'], ['unit layanan menerima tambahan anggaran', 'unit layanan tidak menerima tambahan anggaran']],
  [['stok beras daerah mencukupi', 'stok beras daerah tidak mencukupi'], ['harga beras di pasar stabil', 'harga beras di pasar tidak stabil'], ['inflasi daerah terkendali', 'inflasi daerah tidak terkendali']],
];

/** Dua pilihan yang bisa terjadi salah satu atau keduanya, untuk silogisme disjungtif. */
const TEMA_PILIHAN: TemaKondisional[] = [
  [['anggaran perjalanan dinas dipangkas', 'anggaran perjalanan dinas tidak dipangkas'], ['anggaran rapat di hotel dipangkas', 'anggaran rapat di hotel tidak dipangkas']],
  [['rapat koordinasi digelar di kantor bupati', 'rapat koordinasi tidak digelar di kantor bupati'], ['rapat koordinasi digelar secara daring', 'rapat koordinasi tidak digelar secara daring']],
  [['pemerintah kota menaikkan tarif retribusi parkir', 'pemerintah kota tidak menaikkan tarif retribusi parkir'], ['pemerintah kota memperluas objek pajak daerah', 'pemerintah kota tidak memperluas objek pajak daerah']],
  [['jembatan desa dibiayai APBD kabupaten', 'jembatan desa tidak dibiayai APBD kabupaten'], ['jembatan desa dibiayai dana desa', 'jembatan desa tidak dibiayai dana desa']],
  [['pelatihan guru diadakan pada bulan Juli', 'pelatihan guru tidak diadakan pada bulan Juli'], ['pelatihan guru diadakan pada bulan Agustus', 'pelatihan guru tidak diadakan pada bulan Agustus']],
  [['puskesmas menambah tenaga bidan', 'puskesmas tidak menambah tenaga bidan'], ['puskesmas memperpanjang jam layanan', 'puskesmas tidak memperpanjang jam layanan']],
  [['dinas pertanian menyalurkan pupuk bersubsidi', 'dinas pertanian tidak menyalurkan pupuk bersubsidi'], ['dinas pertanian menyalurkan benih unggul', 'dinas pertanian tidak menyalurkan benih unggul']],
  [['kepala dinas menghadiri rapat anggaran', 'kepala dinas tidak menghadiri rapat anggaran'], ['sekretaris dinas menghadiri rapat anggaran', 'sekretaris dinas tidak menghadiri rapat anggaran']],
  [['data survei diolah oleh tim internal', 'data survei tidak diolah oleh tim internal'], ['data survei diolah oleh konsultan', 'data survei tidak diolah oleh konsultan']],
  [['pasar rakyat direvitalisasi tahun ini', 'pasar rakyat tidak direvitalisasi tahun ini'], ['terminal bus direvitalisasi tahun ini', 'terminal bus tidak direvitalisasi tahun ini']],
  [['bantuan diberikan dalam bentuk tunai', 'bantuan tidak diberikan dalam bentuk tunai'], ['bantuan diberikan dalam bentuk bahan pangan', 'bantuan tidak diberikan dalam bentuk bahan pangan']],
  [['seleksi pegawai memakai tes tertulis', 'seleksi pegawai tidak memakai tes tertulis'], ['seleksi pegawai memakai wawancara', 'seleksi pegawai tidak memakai wawancara']],
];

/**
 * Arah implikasi yang tetap wajar isinya: P → Q (sebab lalu akibat) atau bukan P → bukan Q (syarat perlu).
 * Kontraposisi bukan Q → bukan P hanya dipakai sebagai premis pada pola yang memang menguji kontraposisi,
 * karena kalimatnya terbaca seperti membalik sebab dan akibat.
 */
const ARAH_DUA: [Lit, Lit][] = [[L(0), L(1)], [L(0, true), L(1, true)]];
const ARAH_TIGA: [Lit, Lit, Lit][] = [[L(0), L(1), L(2)], [L(0, true), L(1, true), L(2, true)]];

type KodeK = 'mp' | 'mt' | 'ac' | 'da' | 'hs' | 'hs-kontra' | 'mt-rantai' | 'hs-tak' | 'ds';
const NAMA_POLA: Record<KodeK, string> = {
  mp: 'modus ponens', mt: 'modus tollens', ac: 'menegaskan konsekuen', da: 'menyangkal anteseden', hs: 'silogisme hipotetis',
  'hs-kontra': 'silogisme hipotetis', 'mt-rantai': 'silogisme hipotetis lalu modus tollens', 'hs-tak': 'dua implikasi bersyarat sama', ds: 'silogisme disjungtif',
};

/** Literal pada pola: A, B, C untuk rantai implikasi; A dan C untuk pola dua atom; X ditolak dan Y tersisa untuk disjungsi. */
type Peran = { A: Lit; B: Lit; C: Lit; X: Lit; Y: Lit };

/** Penjelasan gaya FR untuk satu pola, dalam simbol lalu kalimat. Tidak memuat baris "Jadi". */
function uraianPola(kode: KodeK, v: Peran, premis: Rumus[], tema: TemaKondisional, n: number): string[] {
  const { A, B, C, X, Y } = v;
  const f = (a: Lit) => teksLit(a, tema);
  const contohSalah = (x: Rumus) => {
    const m = modelK(premis, n).find((q) => !nilaiRumus(x, q));
    return m === undefined ? '' : keadaanK(m, n, tema);
  };
  const im = (a: Lit, b: Lit) => simbolK(jika(a, b));
  const sub2 = substitusi([['p', A], ['q', C]]);
  const sub3 = substitusi([['p', A], ['q', B], ['r', C]]);
  switch (kode) {
    case 'mp': return [
      JUDUL_ATURAN, RUMUS.mp,
      `Penerapan: premis 1: ${im(A, C)}, premis 2: ${mL(A)}. Dengan modus ponens: $\\therefore ${sL(C)}$.`,
      ...sub2,
      `Premis 1 menjamin bahwa bila ${f(A)}, maka ${f(C)}. Premis 2 memastikan syarat itu terpenuhi, yaitu ${f(A)}.`,
      `Karena syaratnya terpenuhi, akibatnya pasti terjadi: ${f(C)}.`,
    ];
    case 'mt': return [
      JUDUL_ATURAN, RUMUS.mt,
      `Penerapan: premis 1: ${im(A, C)}, premis 2: ${mL(lawan(C))}. Dengan modus tollens: $\\therefore ${sL(lawan(A))}$.`,
      ...sub2,
      `Seandainya ${f(A)}, menurut premis 1 pasti ${f(C)}.`,
      `Kenyataannya, premis 2 menyatakan ${f(lawan(C))}. Karena itu, pengandaian tadi tidak mungkin benar.`,
    ];
    case 'ac': return [
      JUDUL_ATURAN, RUMUS.ac, RUMUS.sahDua,
      `Penerapan: premis 1: ${im(A, C)}, premis 2: ${mL(C)}. Premis 2 menegaskan akibat (konsekuen), bukan syarat, jadi ${mL(A)} tidak dapat disimpulkan; ${mL(lawan(A))} juga tidak.`,
      ...sub2,
      `Premis 1 hanya menjamin arah dari ${mL(A)} ke ${mL(C)}: bila ${f(A)}, maka ${f(C)}. Premis 1 tidak menyatakan bahwa keadaan "${f(C)}" hanya muncul bila ${f(A)}.`,
      `Keadaan "${f(C)}" tetap mungkin muncul walaupun ${f(lawan(A))}, dan kedua premis tetap benar. Dengan kata lain, "${f(A)}" belum tentu benar, dan "${f(lawan(A))}" juga belum tentu benar.`,
    ];
    case 'da': return [
      JUDUL_ATURAN, RUMUS.da, RUMUS.sahDua,
      `Penerapan: premis 1: ${im(A, C)}, premis 2: ${mL(lawan(A))}. Premis 2 menyangkal syarat (anteseden), jadi ${mL(lawan(C))} tidak dapat disimpulkan; ${mL(C)} juga tidak.`,
      ...sub2,
      `Premis 1 hanya membicarakan keadaan ketika ${f(A)}. Bila ${f(lawan(A))}, premis 1 tidak menentukan apa pun tentang ${HURUF_ISTILAH[C.i]}.`,
      `Akibatnya, "${f(C)}" dan "${f(lawan(C))}" sama-sama masih mungkin, dan kedua premis tetap benar.`,
    ];
    case 'hs':
    case 'hs-kontra': return [
      JUDUL_ATURAN,
      ...(kode === 'hs-kontra' ? [RUMUS.kontra] : []),
      RUMUS.hs,
      ...(kode === 'hs-kontra' ? [`Penerapan: premis 2, ${im(lawan(C), lawan(B))}, diubah dengan kontraposisi menjadi ${im(B, C)}: jika ${f(B)}, maka ${f(C)}.`] : []),
      `${kode === 'hs-kontra' ? 'Selanjutnya, premis 1' : 'Penerapan: premis 1'}: ${im(A, B)}, premis 2: ${im(B, C)}. Dengan silogisme hipotetis: $\\therefore ${sL(A)} \\rightarrow ${sL(C)}$.`,
      ...sub3,
      `Bila ${f(A)}, menurut premis 1 ${f(B)}. Bila ${f(B)}, menurut premis ${kode === 'hs-kontra' ? '2 (dalam bentuk kontraposisinya)' : '2'} ${f(C)}.`,
      `Dengan demikian, setiap kali ${f(A)}, pasti ${f(C)}.`,
    ];
    case 'mt-rantai': return [
      JUDUL_ATURAN, RUMUS.hs, RUMUS.mt,
      `Penerapan: premis 1 (${im(A, B)}) dan premis 2 (${im(B, C)}) digabung dengan silogisme hipotetis menjadi ${im(A, C)}: jika ${f(A)}, maka ${f(C)}.`,
      `Premis 3 menyatakan ${mL(lawan(C))}, yaitu ${f(lawan(C))}. Dari ${im(A, C)} dan ${mL(lawan(C))}, dengan modus tollens: $\\therefore ${sL(lawan(A))}$.`,
      ...sub3,
      `Seandainya ${f(A)}, maka ${f(B)}, lalu ${f(C)}. Hal itu bertentangan dengan premis 3, jadi pengandaian tadi tidak mungkin benar.`,
    ];
    case 'hs-tak': return [
      JUDUL_ATURAN, RUMUS.hs,
      `Silogisme hipotetis hanya berlaku bila akibat premis 1 menjadi syarat premis 2. Bentuk $p \\rightarrow q$; $p \\rightarrow r$ (syaratnya sama) tidak valid untuk menyimpulkan $q \\rightarrow r$ maupun $r \\rightarrow q$.`,
      `Penerapan: premis 1: ${im(A, B)}, premis 2: ${im(A, C)}. Kedua premis berawal dari syarat yang sama, yaitu ${mL(A)}, jadi silogisme hipotetis tidak dapat dipakai.`,
      ...sub3,
      `Pola ini hanya menyatakan bahwa ${mL(B)} dan ${mL(C)} sama-sama terjadi bila ${mL(A)} terjadi. Pola ini tidak menghubungkan ${mL(B)} dengan ${mL(C)} secara langsung, karena keduanya bisa terjadi sendiri-sendiri ketika ${f(lawan(A))}.`,
      `Misalnya, bisa saja ${contohSalah(jika(B, C))}. Kedua premis tetap benar, tetapi "jika ${f(B)}, maka ${f(C)}" salah.`,
      `Sebaliknya, bisa saja ${contohSalah(jika(C, B))}. Kedua premis tetap benar, tetapi "jika ${f(C)}, maka ${f(B)}" salah.`,
    ];
    case 'ds': return [
      JUDUL_ATURAN, RUMUS.ds,
      `Penerapan: premis 1: ${simbolK(atau(L(0), L(1)))}, premis 2: ${mL(lawan(X))}. Dengan silogisme disjungtif: $\\therefore ${sL(Y)}$.`,
      'Pernyataan "atau" benar bila sekurang-kurangnya satu bagiannya terjadi.',
      `Premis 2 menyatakan ${f(lawan(X))}, jadi bagian yang tersisa pasti terjadi.`,
    ];
  }
}

const KONSEP_K: Record<KodeK, string> = {
  mp: 'Modus ponens: dari "jika P, maka Q" dan "P" dapat disimpulkan "Q". Kesimpulan yang sah harus benar pada setiap keadaan yang memenuhi semua premis.',
  mt: 'Modus tollens: dari "jika P, maka Q" dan "bukan Q" dapat disimpulkan "bukan P". Implikasi setara dengan kontraposisinya.',
  ac: 'Dari "jika P, maka Q" dan "Q" tidak dapat disimpulkan "P" maupun "bukan P". Kesalahan ini disebut menegaskan konsekuen.',
  da: 'Dari "jika P, maka Q" dan "bukan P" tidak dapat disimpulkan "Q" maupun "bukan Q". Kesalahan ini disebut menyangkal anteseden.',
  hs: 'Silogisme hipotetis: dari "jika P, maka Q" dan "jika Q, maka R" dapat disimpulkan "jika P, maka R".',
  'hs-kontra': 'Silogisme hipotetis: dari "jika P, maka Q" dan "jika Q, maka R" dapat disimpulkan "jika P, maka R". Premis yang berbentuk kontraposisi diubah dulu ke bentuk setaranya.',
  'mt-rantai': 'Rangkaian implikasi digabung dengan silogisme hipotetis, lalu disimpulkan dengan modus tollens: dari "jika P, maka R" dan "bukan R" diperoleh "bukan P".',
  'hs-tak': 'Dua implikasi yang hanya sama pada syaratnya, "jika P, maka Q" dan "jika P, maka R", tidak menghubungkan Q dengan R. Silogisme hipotetis memerlukan akibat premis pertama menjadi syarat premis kedua.',
  ds: 'Silogisme disjungtif: dari "P atau Q" dan "bukan P" dapat disimpulkan "Q". Kata "atau" berarti sekurang-kurangnya satu bagian terjadi.',
};

/** Literal dan implikasi atas n atom, sebagai bahan pengecoh cadangan. */
function kandidatK(n: number): Rumus[] {
  const lits: Lit[] = [];
  for (let i = 0; i < n; i++) lits.push(L(i), L(i, true));
  const hasil: Rumus[] = lits.map(lit);
  for (const a of lits) for (const b of lits) if (a.i !== b.i) hasil.push(jika(a, b));
  for (const a of lits) for (const b of lits) if (a.i < b.i) hasil.push(dan(a, b));
  return hasil;
}

/** Ambil pengecoh: unggulan pertama selalu dipakai bila layak, sisanya acak dari unggulan lalu cadangan. */
function pilihRumus(r: Rng, unggulan: Rumus[], cadangan: Rumus[], layak: (x: Rumus) => boolean, teks: (x: Rumus) => string, sudah: Set<string>, perlu: number): Rumus[] {
  const hasil: Rumus[] = [];
  const ambil = (x: Rumus) => {
    if (hasil.length >= perlu || !layak(x) || sudah.has(teks(x))) return;
    sudah.add(teks(x));
    hasil.push(x);
  };
  if (unggulan.length) ambil(unggulan[0]);
  r.shuffle(unggulan.slice(1)).forEach(ambil);
  r.shuffle(cadangan).forEach(ambil);
  return hasil;
}

/**
 * Alasan pengecoh penalaran kondisional, diturunkan dari tabel kebenaran: bertentangan dengan premis, kesalahan
 * yang punya nama (menegaskan konsekuen, menyangkal anteseden, konvers, invers), atau belum tentu dengan contoh keadaan.
 */
function alasanK(x: Rumus, kode: KodeK, v: Peran, premis: Rumus[], kunci: Rumus | null, tema: TemaKondisional, n: number): string {
  const md = modelK(premis, n);
  const f = (a: Lit) => teksLit(a, tema);
  const sx = simbolK(x);
  if (md.every((m) => !nilaiRumus(x, m))) {
    const i = premis.findIndex((q) => q.k === 'l' && x.k === 'l' && samaLit(q.a, lawan(x.a)));
    if (i >= 0) return `${sx} adalah ingkaran dari premis ${i + 1} (${simbolK(premis[i])}: ${frasaK(premis[i], tema)}), padahal premis dianggap benar`;
    if (kunci && kunci.k === 'l' && x.k === 'l' && samaLit(x.a, lawan(kunci.a))) return `${sx} adalah ingkaran dari kesimpulan yang sah menurut ${NAMA_POLA[kode]}, yaitu $\\therefore ${ltx(kunci)}$: ${frasaK(kunci, tema)}`;
    const pasti: string[] = [];
    for (let a = 0; a < n; a++) {
      const nilai = md.map((m) => (m >> a) & 1);
      if (nilai.every((b) => b === nilai[0])) pasti.push(f(L(a, nilai[0] === 0)));
    }
    return `${sx} bertentangan dengan premis: dari premis sudah pasti ${daftarTeks(pasti)}, sehingga pernyataan ini salah`;
  }
  const m = md.find((q) => !nilaiRumus(x, q))!;
  const contoh = `bisa saja ${keadaanK(m, n, tema)}; semua premis tetap benar, tetapi pernyataan ini salah`;
  if (kode === 'ac' && samaRumus(x, lit(v.A))) return `${sx} diperoleh dengan menegaskan konsekuen ($p \\rightarrow q$; $q$; $\\therefore p$), yang tidak valid: premis 2 hanya menyatakan ${f(v.C)}, padahal hal itu bisa terjadi walaupun ${f(lawan(v.A))}`;
  if (kode === 'da' && samaRumus(x, lit(lawan(v.C)))) return `${sx} diperoleh dengan menyangkal anteseden ($p \\rightarrow q$; $\\neg p$; $\\therefore \\neg q$), yang tidak valid: walaupun ${f(lawan(v.A))}, "${f(v.C)}" masih mungkin terjadi oleh sebab lain`;
  const dikenal = [...premis.map((q, i) => ({ q, nama: `premis ${i + 1}` })), ...(kunci?.k === 'jika' ? [{ q: kunci, nama: 'kesimpulan yang sah' }] : [])];
  for (const d of dikenal) {
    if (d.q.k !== 'jika' || x.k !== 'jika') continue;
    if (samaRumus(x, jika(d.q.b, d.q.a))) return `${sx} adalah konvers (pembalikan) dari ${d.nama}, ${simbolK(d.q)}, dan konvers tidak setara dengan implikasi asalnya; ${contoh}`;
    if (samaRumus(x, jika(lawan(d.q.a), lawan(d.q.b)))) return `${sx} adalah invers dari ${d.nama}, ${simbolK(d.q)}, dan invers tidak setara dengan implikasi asalnya; ${contoh}`;
  }
  if (kode === 'hs-tak' && x.k === 'jika') return `${sx} tidak dapat disimpulkan, sebab kedua premis hanya sama pada syaratnya (${mL(v.A)}), sehingga silogisme hipotetis tidak berlaku; ${contoh}`;
  return `${sx} belum tentu benar: ${contoh}`;
}

type PolaK = { kode: KodeK; premis: Rumus[]; kunci: Rumus | null; unggulan: Rumus[]; n: number; peran: Peran; tawarTakBisa: boolean };

function susunPolaK(kode: KodeK, arah: number, sisi: number): PolaK {
  const [A2, C2] = ARAH_DUA[arah];
  const [A, B, C] = ARAH_TIGA[arah];
  const dua = { A: A2, B: A2, C: C2, X: A2, Y: C2 };
  const tiga = { A, B, C, X: A, Y: C };
  switch (kode) {
    case 'mp': return { kode, n: 2, peran: dua, premis: [jika(A2, C2), lit(A2)], kunci: lit(C2), unggulan: [lit(lawan(C2)), lit(lawan(A2))], tawarTakBisa: true };
    case 'mt': return { kode, n: 2, peran: dua, premis: [jika(A2, C2), lit(lawan(C2))], kunci: lit(lawan(A2)), unggulan: [lit(A2), lit(C2)], tawarTakBisa: true };
    case 'ac': return { kode, n: 2, peran: dua, premis: [jika(A2, C2), lit(C2)], kunci: null, unggulan: [lit(A2), jika(C2, A2), jika(lawan(A2), lawan(C2)), lit(lawan(A2))], tawarTakBisa: false };
    case 'da': return { kode, n: 2, peran: dua, premis: [jika(A2, C2), lit(lawan(A2))], kunci: null, unggulan: [lit(lawan(C2)), jika(lawan(A2), lawan(C2)), jika(C2, A2), lit(C2)], tawarTakBisa: false };
    case 'hs': return { kode, n: 3, peran: tiga, premis: [jika(A, B), jika(B, C)], kunci: jika(A, C), unggulan: [jika(C, A), jika(lawan(A), lawan(C)), jika(B, A)], tawarTakBisa: true };
    case 'hs-kontra': return { kode, n: 3, peran: tiga, premis: [jika(A, B), jika(lawan(C), lawan(B))], kunci: jika(A, C), unggulan: [jika(C, A), jika(lawan(A), lawan(C)), jika(lawan(B), lawan(C))], tawarTakBisa: true };
    case 'mt-rantai': return { kode, n: 3, peran: tiga, premis: [jika(A, B), jika(B, C), lit(lawan(C))], kunci: lit(lawan(A)), unggulan: [lit(A), lit(B), lit(C)], tawarTakBisa: true };
    case 'hs-tak': return { kode, n: 3, peran: tiga, premis: [jika(A, B), jika(A, C)], kunci: null, unggulan: [jika(B, C), jika(C, B), jika(lawan(B), lawan(C)), jika(lawan(C), lawan(B))], tawarTakBisa: false };
    case 'ds': {
      const [X, Y] = sisi === 0 ? [L(0), L(1)] : [L(1), L(0)];
      return { kode, n: 2, peran: { A: X, B: X, C: Y, X, Y }, premis: [atau(L(0), L(1)), lit(lawan(X))], kunci: lit(Y), unggulan: [lit(lawan(Y)), lit(X), dan(L(0), L(1))], tawarTakBisa: true };
    }
  }
}

const JEBAKAN_K: Partial<Record<KodeK, string>> = {
  mt: 'Mengira premis "bukan Q" tidak menghasilkan kesimpulan apa pun, padahal modus tollens berlaku.',
  ac: 'Membalik arah implikasi, seolah-olah akibat yang terjadi membuktikan sebabnya.',
  da: 'Menganggap bila sebab tidak terjadi, akibatnya pasti tidak terjadi.',
  'hs-kontra': 'Premis kedua tidak tampak menyambung karena ditulis dalam bentuk kontraposisi.',
  'hs-tak': 'Mengira dua akibat dari syarat yang sama pasti saling menyebabkan.',
};

const kondisional = famili({
  ...dasar, submateri: 'logika-kuantor', id: 'silogisme-kondisional', kapasitas: 300,
  buat(r, t) {
    const kode: KodeK = r.pick(t === 'mudah' ? ['mp', 'mt', 'ds'] as KodeK[] : t === 'sedang' ? ['mp', 'mt', 'ac', 'da', 'hs', 'ds'] as KodeK[] : ['ac', 'da', 'mt', 'hs', 'hs-kontra', 'mt-rantai', 'hs-tak'] as KodeK[]);
    const temaPenuh = kode === 'ds' ? r.pick(TEMA_PILIHAN) : r.pick(TEMA_RANTAI);
    const arah = t === 'mudah' ? 0 : r.int(0, 1);
    const pola = susunPolaK(kode, arah, r.int(0, 1));
    const tema = temaPenuh.slice(0, pola.n);
    const { premis, kunci: kunciR, n } = pola;
    const teks = (x: Rumus) => kalimatK(x, tema);
    const sudah = new Set<string>([kunciR ? teks(kunciR) : TAK_BISA]);
    const layak = (x: Rumus) => !akibatK(premis, x, n);
    const perlu = kunciR && pola.tawarTakBisa ? 3 : 4;
    const salah = pilihRumus(r, pola.unggulan, kandidatK(n), layak, teks, sudah, perlu);
    if (salah.length < perlu) return null;
    const pengecoh: Pengecoh[] = salah.map((x) => ({ teks: teks(x), alasan: alasanK(x, kode, pola.peran, premis, kunciR, tema, n) }));
    if (kunciR && pola.tawarTakBisa) pengecoh.push({ teks: TAK_BISA, alasan: `premis membentuk pola sah ${NAMA_POLA[kode]} (${polaSimbol(premis, kunciR)}), sehingga kesimpulan pasti dapat ditarik, yaitu ${frasaK(kunciR, tema)}` });
    const penutup = kunciR ? `Jadi, ${frasaK(kunciR, tema)}.` : 'Jadi, tidak dapat ditarik kesimpulan.';
    return {
      stem: [p('Pilihlah kesimpulan yang paling tepat dari premis berikut.'), ...premis.map((x) => p(`${teks(x)}.`))],
      kunci: kunciR ? teks(kunciR) : TAK_BISA,
      pengecoh,
      konsep: KONSEP_K[kode],
      langkah: [`Tulis premis dalam simbol: ${premis.map(simbolK).join('; ')}.`, `Kenali polanya (${NAMA_POLA[kode]}).`, kunciR ? `Kesimpulan: ${teks(kunciR)}.` : 'Tidak ada kesimpulan yang pasti.'],
      penyelesaian: [
        'Misalkan:',
        ...tema.map((x, i) => `${HURUF_ISTILAH[i]} = ${x[0]}`),
        ...premis.map((x, i) => `Premis ${i + 1}: ${teks(x)}. Bentuk simbolnya: ${simbolK(x)}.`),
        ...uraianPola(kode, pola.peran, premis, tema, n),
        penutup,
      ],
      jebakan: JEBAKAN_K[kode],
      caraCepat: 'Ubah setiap premis menjadi simbol, lalu cocokkan dengan pola sah: modus ponens, modus tollens, silogisme hipotetis, atau silogisme disjungtif.',
      bukti: { tema },
    } satisfies Draf;
  },
  periksa(s) {
    const tema = (s.asal.bukti as { tema: TemaKondisional }).tema;
    const baris = s.stem.filter((b) => b.t === 'p').map((b) => (b as { teks: string }).teks).slice(1);
    const premis = baris.map((x) => uraiK(x, tema));
    if (!premis.length || premis.some((x) => !x)) return 'premis tidak terbaca';
    const n = tema.length;
    if (!modelK(premis as Rumus[], n).length) return 'premis saling bertentangan';
    const pasti = s.opsi.map((o) => {
      if (o.teks === TAK_BISA) return false;
      const x = uraiK(o.teks ?? '', tema);
      return x ? akibatK(premis as Rumus[], x, n) : false;
    });
    if (s.opsi.some((o) => o.teks !== TAK_BISA && !uraiK(o.teks ?? '', tema))) return 'opsi tidak terbaca';
    const jumlah = pasti.filter(Boolean).length;
    if (teksKunci(s) === TAK_BISA) return jumlah === 0 ? null : `${jumlah} opsi pasti benar, padahal kunci tidak dapat disimpulkan`;
    return jumlah === 1 && pasti[s.kunci] ? null : `${jumlah} opsi pasti benar`;
  },
});

/** Jenis soal setara/ingkaran untuk implikasi. */
type JenisEk = 'setara' | 'setara-atau' | 'ingkaran' | 'salah';

const ekuivalenKondisional = famili({
  ...dasar, submateri: 'ekuivalen-ingkaran', id: 'silogisme-ekuivalen-kondisional', kapasitas: 150,
  buat(r, t) {
    const jenis: JenisEk = r.pick(t === 'mudah' ? ['setara', 'ingkaran'] as JenisEk[] : t === 'sedang' ? ['setara', 'setara-atau', 'ingkaran'] as JenisEk[] : ['setara-atau', 'ingkaran', 'salah'] as JenisEk[]);
    const tema = r.pick(TEMA_RANTAI).slice(0, 2);
    const [A, C] = ARAH_DUA[t === 'mudah' ? 0 : r.int(0, 1)];
    const dasarR = jika(A, C);
    const tampil = jenis === 'setara-atau' ? atau(lawan(A), C) : dasarR;
    const teks = (x: Rumus) => kalimatK(x, tema);
    const n = 2;
    const semuaM = [0, 1, 2, 3];
    const benarDasar = (m: number) => nilaiRumus(dasarR, m);
    // Syarat kunci menurut jenis soal: setara, ingkaran, atau pasti benar ketika pernyataan salah.
    const cocok = (x: Rumus) => jenis === 'ingkaran' ? semuaM.every((m) => nilaiRumus(x, m) === !benarDasar(m))
      : jenis === 'salah' ? semuaM.filter((m) => !benarDasar(m)).every((m) => nilaiRumus(x, m))
        : semuaM.every((m) => nilaiRumus(x, m) === benarDasar(m));
    const kontra = jika(lawan(C), lawan(A));
    const konvers = jika(C, A);
    const invers = jika(lawan(A), lawan(C));
    const ingkar = dan(A, lawan(C));
    const kunciR: Rumus = jenis === 'setara' ? r.pick([kontra, atau(lawan(A), C)])
      : jenis === 'setara-atau' ? r.pick([dasarR, kontra])
        : jenis === 'ingkaran' ? ingkar
          : r.pick([ingkar, lit(lawan(C)), lit(A)]);
    const unggulan: Rumus[] = jenis === 'ingkaran'
      ? [jika(A, lawan(C)), invers, atau(lawan(A), C), dan(lawan(A), C), dan(lawan(A), lawan(C))]
      : jenis === 'salah'
        ? [dasarR, atau(lawan(A), C), lit(C), lit(lawan(A)), dan(A, C)]
        : [konvers, invers, ingkar, atau(A, lawan(C)), jika(A, lawan(C))];
    const sudah = new Set([teks(kunciR), teks(tampil)]);
    const salah = pilihRumus(r, unggulan, kandidatK(n), (x) => !cocok(x), teks, sudah, 4);
    if (salah.length < 4) return null;
    const sA = mL(A), sC = mL(C);
    const sAC = simbolK(dasarR), sIngkar = simbolK(ingkar);
    const rumusIngkar = `$\\neg(${ltx(dasarR)}) \\equiv ${ltx(ingkar)}$`;
    const alasan = (x: Rumus): string => {
      const sx = simbolK(x);
      if (jenis === 'salah') {
        const keadaan = `${sIngkar}, yaitu ${teksLit(A, tema)} dan ${teksLit(lawan(C), tema)}`;
        if (semuaM.every((q) => nilaiRumus(x, q) === benarDasar(q))) return `${sx} setara dengan pernyataan pada soal (${sAC}), jadi ikut salah`;
        if (x.k === 'l') return `bila pernyataan pada soal salah, yang pasti benar adalah ${keadaan}; jadi ${sx} salah, justru ${teksLit(lawan(x.a), tema)}`;
        if (x.k === 'dan') {
          // Pada satu-satunya keadaan itu, literal benar hanya bila sama dengan A atau dengan bukan C.
          const bagian = [x.a, x.b].find((a) => !samaLit(a, A) && !samaLit(a, lawan(C)))!;
          return `bagian ${mL(bagian)} pada ${sx} tidak terjadi, sebab bila pernyataan pada soal salah, yang pasti benar adalah ${keadaan}`;
        }
        return `${sx} tidak pasti benar: bila pernyataan pada soal salah, yang benar adalah ${keadaan}, dan pada keadaan itu ${sx} salah`;
      }
      const m = semuaM.find((q) => (jenis === 'ingkaran' ? nilaiRumus(x, q) === benarDasar(q) : nilaiRumus(x, q) !== benarDasar(q)))!;
      const nilai = (b: boolean) => (b ? 'benar' : 'salah');
      if (jenis === 'ingkaran') {
        if (semuaM.every((q) => nilaiRumus(x, q) === benarDasar(q))) return `${sx} justru setara dengan pernyataan pada soal, bukan ingkarannya, sebab keduanya selalu bernilai sama; ingkaran yang benar adalah ${rumusIngkar}`;
        const sebut = samaRumus(x, jika(A, lawan(C))) ? `${sx} hanya menyangkal akibatnya, padahal ${rumusIngkar}`
          : samaRumus(x, invers) ? `${sx} adalah invers, bukan ingkaran; menurut aturan, ${rumusIngkar}` : `${sx} bukan ingkaran; menurut aturan, ${rumusIngkar}`;
        return `${sebut}; bila ${keadaanK(m, n, tema)}, pernyataan ini dan pernyataan pada soal sama-sama ${nilai(benarDasar(m))}`;
      }
      const beda = `bila ${keadaanK(m, n, tema)}, pernyataan pada soal ${nilai(benarDasar(m))}, sedangkan pernyataan ini ${nilai(nilaiRumus(x, m))}`;
      if (samaRumus(x, konvers)) return `${sx} adalah konvers dari ${sAC}, dan konvers tidak setara: ${beda}`;
      if (samaRumus(x, invers)) return `${sx} adalah invers dari ${sAC}, dan invers tidak setara: ${beda}`;
      if (semuaM.every((q) => nilaiRumus(x, q) === !benarDasar(q))) return `${sx} justru ingkaran dari pernyataan pada soal (${rumusIngkar}), sehingga nilainya selalu berlawanan`;
      return `${sx} tidak setara dengan ${sAC}: ${beda}`;
    };
    const awal = [
      'Misalkan:',
      ...tema.map((x, i) => `${HURUF_ISTILAH[i]} = ${x[0]}`),
      `Pernyataan pada soal: "${teks(tampil)}". Bentuk simbolnya: ${simbolK(tampil)}.`,
      JUDUL_ATURAN,
      ...(jenis === 'setara' || jenis === 'setara-atau' ? [RUMUS.setara, RUMUS.konversInvers] : jenis === 'ingkaran' ? [RUMUS.ingkaran] : [RUMUS.ingkaran, 'Pernyataan yang salah berarti ingkarannya benar. Bila $p \\land q$ benar, setiap bagiannya ($p$ dan $q$) juga benar.']),
    ];
    const sub = substitusi([['p', A], ['q', C]]);
    const inti: string[] = jenis === 'setara' || jenis === 'setara-atau'
      ? [
        ...(jenis === 'setara-atau'
          ? [`Penerapan: ${simbolK(tampil)} berbentuk $\\neg p \\lor q$ dengan $p = ${sL(A)}$ dan $q = ${sL(C)}$, jadi setara dengan ${sAC}. Keduanya hanya salah bila ${sA} benar dan ${sC} salah.`]
          : [`Penerapan: pernyataan pada soal berbentuk $p \\rightarrow q$ dengan $p = ${sL(A)}$ dan $q = ${sL(C)}$. Implikasi ini hanya salah bila ${sA} benar dan ${sC} salah.`]),
        ...sub,
        `Bentuk yang setara dengan ${sAC} adalah kontraposisinya, ${simbolK(kontra)}, dan ${simbolK(atau(lawan(A), C))}.`,
        `Konvers (${simbolK(konvers)}) dan invers (${simbolK(invers)}) tidak setara dengan pernyataan semula.`,
        `Bentuk setara yang ada pada opsi: ${simbolK(kunciR)}. Artinya, ${frasaK(kunciR, tema)}.`,
        `Jadi, pernyataan yang setara adalah "${teks(kunciR)}".`,
      ]
      : jenis === 'ingkaran'
        ? [
          `Penerapan: ${rumusIngkar}.`,
          ...sub,
          `Implikasi ${sAC} hanya salah pada satu keadaan, yaitu ketika ${sA} benar tetapi ${sC} salah. Karena itu, ingkarannya berbentuk "dan", bukan "jika ... maka".`,
          `Bentuk ${simbolK(jika(A, lawan(C)))} dan ${simbolK(invers)} bukan ingkaran, karena keduanya bisa bernilai sama dengan pernyataan semula.`,
          `Artinya, ${frasaK(ingkar, tema)}.`,
          `Jadi, ingkarannya adalah "${teks(kunciR)}".`,
        ]
        : [
          `Penerapan: pernyataan ${sAC} salah, jadi ingkarannya benar: ${rumusIngkar}.`,
          ...sub,
          `Artinya, yang pasti terjadi adalah ${frasaK(ingkar, tema)}.`,
          `Opsi yang sesuai dengan keadaan itu: ${simbolK(kunciR)}${kunciR.k === 'l' ? `, yaitu salah satu bagian dari ${sIngkar}` : ''}. Artinya, ${frasaK(kunciR, tema)}.`,
          `Jadi, pernyataan yang pasti benar adalah "${teks(kunciR)}".`,
        ];
    const stem = jenis === 'ingkaran' ? `Ingkaran dari pernyataan "${teks(tampil)}" adalah …`
      : jenis === 'salah' ? `Jika pernyataan "${teks(tampil)}" salah, maka pernyataan yang pasti benar adalah …`
        : `Pernyataan yang setara dengan "${teks(tampil)}" adalah …`;
    return {
      stem: [p(stem)],
      kunci: teks(kunciR),
      pengecoh: salah.map((x) => ({ teks: teks(x), alasan: alasan(x) })),
      konsep: jenis === 'ingkaran' || jenis === 'salah'
        ? 'Ingkaran dari "jika P, maka Q" adalah "P dan bukan Q", karena implikasi hanya salah ketika P terjadi tetapi Q tidak terjadi.'
        : '"Jika P, maka Q" setara dengan kontraposisinya, "jika bukan Q, maka bukan P", dan dengan "bukan P atau Q". Konvers dan invers tidak setara.',
      langkah: [`Tulis pernyataan dalam simbol: ${simbolK(tampil)}.`, `${jenis === 'setara' || jenis === 'setara-atau' ? 'Bentuk setaranya' : 'Bentuk yang pasti benar'}: ${simbolK(kunciR)}.`],
      penyelesaian: [...awal, ...inti],
      jebakan: jenis === 'ingkaran' ? 'Mengira ingkaran "jika P, maka Q" adalah "jika P, maka bukan Q".' : jenis === 'salah' ? undefined : 'Memilih konvers atau invers yang terdengar mirip.',
      bukti: { tema },
    } satisfies Draf;
  },
  periksa(s) {
    const tema = (s.asal.bukti as { tema: TemaKondisional }).tema;
    const t = teksStem(s);
    const kutip = /"([^"]+)"/.exec(t);
    const asal = kutip ? uraiK(kutip[1], tema) : null;
    if (!asal) return 'pernyataan soal tidak terbaca';
    const semuaM = [0, 1, 2, 3];
    const syarat = /^Ingkaran dari/.test(t) ? (x: Rumus) => semuaM.every((m) => nilaiRumus(x, m) !== nilaiRumus(asal, m))
      : /" salah, maka/.test(t) ? (x: Rumus) => semuaM.filter((m) => !nilaiRumus(asal, m)).every((m) => nilaiRumus(x, m))
        : /^Pernyataan yang setara/.test(t) ? (x: Rumus) => semuaM.every((m) => nilaiRumus(x, m) === nilaiRumus(asal, m)) : null;
    if (!syarat) return 'jenis soal tidak dikenali';
    const opsi = s.opsi.map((o) => uraiK(o.teks ?? '', tema));
    if (opsi.some((x) => !x)) return 'opsi tidak terbaca';
    const benar = opsi.map((x) => syarat(x!));
    const jumlah = benar.filter(Boolean).length;
    return jumlah === 1 && benar[s.kunci] ? null : `${jumlah} opsi memenuhi syarat`;
  },
});

/** Pola penalaran kondisional untuk periksa kebenaran. Keabsahan tidak disimpan: dihitung dari tabel kebenaran. */
type KodePeriksaK = 'mp' | 'mt' | 'hs' | 'ds' | 'ac' | 'da' | 'hs-konvers' | 'hs-invers' | 'mp-salah' | 'mt-salah' | 'hs-tak';
const NAMA_PERIKSA_K: Record<KodePeriksaK, string> = {
  mp: 'modus ponens', mt: 'modus tollens', hs: 'silogisme hipotetis', ds: 'silogisme disjungtif',
  ac: 'menegaskan konsekuen', da: 'menyangkal anteseden', 'hs-konvers': 'membalik kesimpulan silogisme hipotetis',
  'hs-invers': 'mengingkari kedua bagian kesimpulan silogisme hipotetis', 'mp-salah': 'membalik hasil modus ponens',
  'mt-salah': 'membalik hasil modus tollens', 'hs-tak': 'dua implikasi bersyarat sama',
};
/** Pola sah yang menjadi pembanding bagi penalaran keliru yang tidak punya uraian sendiri. */
const PEMBANDING_K: Partial<Record<KodePeriksaK, string>> = { 'mp-salah': 'modus ponens', 'mt-salah': 'modus tollens', 'hs-konvers': 'silogisme hipotetis', 'hs-invers': 'silogisme hipotetis' };

function susunPeriksaK(kode: KodePeriksaK, arah: number, sisi: number): { premis: Rumus[]; s: Rumus; n: number; peran: Peran; sah: Rumus | null } {
  const [A2, C2] = ARAH_DUA[arah];
  const [A, B, C] = ARAH_TIGA[arah];
  const dua = { A: A2, B: A2, C: C2, X: A2, Y: C2 };
  const tiga = { A, B, C, X: A, Y: C };
  switch (kode) {
    case 'mp': return { n: 2, peran: dua, premis: [jika(A2, C2), lit(A2)], s: lit(C2), sah: lit(C2) };
    case 'mt': return { n: 2, peran: dua, premis: [jika(A2, C2), lit(lawan(C2))], s: lit(lawan(A2)), sah: lit(lawan(A2)) };
    case 'ac': return { n: 2, peran: dua, premis: [jika(A2, C2), lit(C2)], s: lit(A2), sah: null };
    case 'da': return { n: 2, peran: dua, premis: [jika(A2, C2), lit(lawan(A2))], s: lit(lawan(C2)), sah: null };
    case 'mp-salah': return { n: 2, peran: dua, premis: [jika(A2, C2), lit(A2)], s: lit(lawan(C2)), sah: lit(C2) };
    case 'mt-salah': return { n: 2, peran: dua, premis: [jika(A2, C2), lit(lawan(C2))], s: lit(A2), sah: lit(lawan(A2)) };
    case 'hs': return { n: 3, peran: tiga, premis: [jika(A, B), jika(B, C)], s: jika(A, C), sah: jika(A, C) };
    case 'hs-konvers': return { n: 3, peran: tiga, premis: [jika(A, B), jika(B, C)], s: jika(C, A), sah: jika(A, C) };
    case 'hs-invers': return { n: 3, peran: tiga, premis: [jika(A, B), jika(B, C)], s: jika(lawan(A), lawan(C)), sah: jika(A, C) };
    case 'hs-tak': return { n: 3, peran: tiga, premis: [jika(A, B), jika(A, C)], s: jika(B, C), sah: null };
    case 'ds': {
      const [X, Y] = sisi === 0 ? [L(0), L(1)] : [L(1), L(0)];
      return { n: 2, peran: { A: X, B: X, C: Y, X, Y }, premis: [atau(L(0), L(1)), lit(lawan(X))], s: lit(Y), sah: lit(Y) };
    }
  }
}

const periksaKondisional = famili({
  ...dasar, submateri: 'periksa-kebenaran', id: 'silogisme-periksa-kondisional', kapasitas: 380,
  buat(r, t) {
    const kode: KodePeriksaK = r.pick(t === 'mudah' ? ['mp', 'mt', 'ac', 'da', 'mp-salah'] as KodePeriksaK[]
      : t === 'sedang' ? ['mp', 'mt', 'ac', 'da', 'hs', 'ds', 'hs-konvers', 'mt-salah'] as KodePeriksaK[]
        : ['mt', 'ac', 'da', 'hs', 'hs-konvers', 'hs-invers', 'hs-tak', 'mt-salah'] as KodePeriksaK[]);
    const temaPenuh = kode === 'ds' ? r.pick(TEMA_PILIHAN) : r.pick(TEMA_RANTAI);
    const arah = t === 'mudah' ? 0 : r.int(0, 1);
    const pola = susunPeriksaK(kode, arah, r.int(0, 1));
    const tema = temaPenuh.slice(0, pola.n);
    const { premis, s: kesimpulanR, n, peran } = pola;
    const sah = akibatK(premis, kesimpulanR, n);
    const bertentangan = !sah && modelK(premis, n).every((m) => !nilaiRumus(kesimpulanR, m));
    const teks = (x: Rumus) => kalimatK(x, tema);
    const nama = NAMA_PERIKSA_K[kode];
    const kunci = sah ? OPSI_PERIKSA[0] : OPSI_PERIKSA[3];
    const mSalah = modelK(premis, n).find((m) => !nilaiRumus(kesimpulanR, m));
    const contoh = mSalah === undefined ? '' : keadaanK(mSalah, n, tema);
    const kesimpulan = teks(kesimpulanR);
    const bentuk = polaSimbol(premis, kesimpulanR);
    const pengecoh = OPSI_PERIKSA.filter((o) => o !== kunci).map((o) => ({
      teks: o,
      alasan: o === OPSI_PERIKSA[1] ? `premis mayor, "${teks(premis[0])}", adalah ketentuan yang diberikan dan dianggap benar; yang dinilai hanyalah apakah kesimpulan mengikuti premis`
        : o === OPSI_PERIKSA[2] ? `premis minor, "${teks(premis[1])}", adalah keterangan yang diberikan dan dianggap benar; yang dinilai hanyalah apakah kesimpulan mengikuti premis`
        : sah ? (o === OPSI_PERIKSA[3] ? `kesimpulan "${kesimpulan}" sah menurut pola ${nama} (${bentuk}), jadi tidak ada kesalahan pada kesimpulan`
          : `kedua premis sudah cukup untuk menilai penalaran: bentuk ${bentuk} adalah pola sah ${nama}, sehingga kesimpulannya pasti benar`)
        : o === 'Benar' ? (bertentangan ? `kesimpulan ${simbolK(kesimpulanR)} justru ingkaran dari kesimpulan yang sah menurut ${PEMBANDING_K[kode]}, yaitu ${simbolK(pola.sah!)}: ${frasaK(pola.sah!, tema)}`
          : `bentuk ${bentuk} (${nama}) tidak valid: bisa saja ${contoh}; kedua premis tetap benar, tetapi kesimpulannya tidak berlaku`)
          : `keabsahan penalaran dapat dinilai dari kedua premis: bentuk ${bentuk} (${nama}) tidak valid, jadi penalaran pasti salah pada kesimpulan`,
    }));
    // Penjelasan memakai uraian pola yang sama dengan famili kondisional bila bentuknya sama.
    const kodeUraian: Partial<Record<KodePeriksaK, KodeK>> = { mp: 'mp', mt: 'mt', hs: 'hs', ds: 'ds', ac: 'ac', da: 'da', 'hs-tak': 'hs-tak' };
    const ku = kodeUraian[kode];
    const pembanding = pola.sah ? `Penerapan: ${premis.map(simbolK).join('; ')}. Dengan ${PEMBANDING_K[kode]}, kesimpulan yang sah adalah $\\therefore ${ltx(pola.sah)}$: ${frasaK(pola.sah, tema)}.` : '';
    const jenisSalah = kode === 'hs-konvers' ? 'konvers (pembalikan) dari kesimpulan yang sah' : 'invers dari kesimpulan yang sah';
    const rumusPembanding = kode === 'mp-salah' ? RUMUS.mp : kode === 'mt-salah' ? RUMUS.mt : RUMUS.hs;
    const inti: string[] = ku
      ? uraianPola(ku, peran, premis, tema, n)
      : [
        JUDUL_ATURAN,
        rumusPembanding,
        kode === 'hs-konvers' || kode === 'hs-invers' ? RUMUS.konversInvers : 'Kesimpulan yang merupakan ingkaran dari kesimpulan sah pasti tidak valid.',
        pembanding,
        ...(kode === 'mp-salah' || kode === 'mt-salah' ? substitusi([['p', peran.A], ['q', peran.C]]) : substitusi([['p', peran.A], ['q', peran.B], ['r', peran.C]])),
        bertentangan
          ? `Kesimpulan yang dibuat, ${simbolK(kesimpulanR)}, justru berlawanan dengan kesimpulan yang sah, jadi pasti tidak mengikuti premis.`
          : `Kesimpulan yang dibuat, ${simbolK(kesimpulanR)}, adalah ${jenisSalah}, sehingga belum tentu benar. Misalnya, bisa saja ${contoh}; kedua premis tetap benar, tetapi kesimpulan itu tidak berlaku.`,
      ];
    const penyelesaian = [
      'Misalkan:',
      ...tema.map((x, i) => `${HURUF_ISTILAH[i]} = ${x[0]}`),
      `Premis 1 (premis mayor): ${teks(premis[0])}. Bentuk simbolnya: ${simbolK(premis[0])}.`,
      `Premis 2 (premis minor): ${teks(premis[1])}. Bentuk simbolnya: ${simbolK(premis[1])}.`,
      `Kesimpulan yang dibuat: ${kesimpulan}. Bentuk simbolnya: ${simbolK(kesimpulanR)}.`,
      'Kedua premis dianggap benar, jadi yang diperiksa hanya apakah kesimpulan pasti mengikuti keduanya.',
      ...inti,
      ...(sah ? ['Kesimpulan yang dibuat sama dengan kesimpulan yang sah, sehingga penalarannya benar.', 'Jadi, penalaran di atas benar.']
        : ['Kesimpulan tidak pasti mengikuti premis, sehingga penalarannya tidak valid. Kesalahan terletak pada kesimpulan, bukan pada premis mayor atau premis minor.', 'Jadi, penalaran di atas salah pada kesimpulan.']),
    ];
    return {
      stem: [p('Perhatikan penalaran berikut.'), ...premis.map((x) => p(`${teks(x)}.`)), p(`Jadi: ${kesimpulan}.`), p('Penalaran di atas …')],
      kunci, pengecoh,
      konsep: 'Anggap kedua premis benar. Penalaran benar bila kesimpulan pasti mengikuti premis menurut pola yang sah (modus ponens, modus tollens, silogisme hipotetis, silogisme disjungtif); bila tidak, penalaran salah pada kesimpulan.',
      langkah: [`Tulis penalaran dalam simbol: ${premis.map(simbolK).join('; ')}; maka ${simbolK(kesimpulanR)}.`, sah ? `Pola ini ${nama}, jadi penalarannya benar.` : `Pola ini ${nama}, jadi penalaran salah pada kesimpulan.`],
      penyelesaian: penyelesaian.filter(Boolean),
      jebakan: kode === 'ac' || kode === 'da' || kode === 'hs-konvers' || kode === 'hs-invers' ? 'Kesimpulan terdengar wajar menurut isi kalimatnya, padahal tidak mengikuti bentuk penalaran yang sah.' : undefined,
      bukti: { tema },
    } satisfies Draf;
  },
  periksa(s: Soal) {
    const tema = (s.asal.bukti as { tema: TemaKondisional }).tema;
    const baris = s.stem.filter((b) => b.t === 'p').map((b) => (b as { teks: string }).teks);
    const iJadi = baris.findIndex((x) => x.startsWith('Jadi: '));
    if (iJadi < 2) return 'penalaran tidak terbaca';
    const premis = baris.slice(1, iJadi).map((x) => uraiK(x, tema));
    const kesimpulan = uraiK(baris[iJadi].replace(/^Jadi: /, ''), tema);
    if (!kesimpulan || premis.some((x) => !x)) return 'penalaran tidak terbaca';
    const sah = akibatK(premis as Rumus[], kesimpulan, tema.length);
    return teksKunci(s) === (sah ? OPSI_PERIKSA[0] : OPSI_PERIKSA[3]) ? null : 'kunci tidak sesuai dengan keabsahan penalaran';
  },
});

export const FAMILI_SILOGISME: Famili[] = [logikaKuantor, ekuivalen, periksaKebenaran, kondisional, ekuivalenKondisional, periksaKondisional];
