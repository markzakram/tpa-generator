import {
  FAMILI_KUBUS, JARING_DASAR, jawabanVisualisasi, lipatJaring, mungkinSamaKubus, PUTARAN, sidikSisi, svgKubus, TANDA,
  type SelJaring, type Sisi, type V3,
} from '../lib/figural/kubus';
import { FAMILI_OJK } from '../lib/figural/ojk';
import Geo from '../lib/figural/vendor/geometry-dadu.js';
import { buatDariFamili } from '../lib/variasi/dasar';
import type { Soal, Tingkat } from '../lib/types';
import { svgKePngCli } from './png';

/**
 * Pemeriksaan khusus figural. Kunci kubus diuji sekali lagi memakai geometri `figural dadu`,
 * yang ditulis terpisah dari mesin soal, dan setiap gambar harus benar-benar bisa dirender.
 */
const SAMPEL = Number(process.argv[2] ?? 60);

let gagal = 0;
function cek(nama: string, lulus: boolean, rincian = '') {
  console.log(`${lulus ? 'LULUS' : 'GAGAL'}  ${nama}${rincian ? ` (${rincian})` : ''}`);
  if (!lulus) gagal += 1;
}

// --- Dasar geometri ---------------------------------------------------------------------------
cek('Ada 24 putaran kubus', PUTARAN.length === 24, String(PUTARAN.length));
cek('Ada 11 jaring-jaring', JARING_DASAR.length === 11, String(JARING_DASAR.length));
const urutan = (x: [number, number][]) => x.map(([a, b]) => `${a},${b}`).sort().join(' ');
const bentukUnik = (s: [number, number][]) => {
  // Bentuk sama bila hasil putar atau cerminnya sama.
  const hasil: string[] = [];
  let h = s;
  for (let m = 0; m < 2; m++) {
    for (let i = 0; i < 4; i++) {
      h = h.map(([r, c]) => [c, -r]);
      const a = Math.min(...h.map((x) => x[0])), b = Math.min(...h.map((x) => x[1]));
      hasil.push(urutan(h.map(([r, c]) => [r - a, c - b])));
    }
    h = h.map(([r, c]) => [r, -c]);
  }
  return hasil.sort()[0];
};
cek('Sebelas jaring-jaring berbeda bentuk', new Set(JARING_DASAR.map((j) => bentukUnik(j.sel))).size === 11);

// Setiap jaring dilipat oleh dua mesin yang terpisah, dan hasilnya harus sama.
let lipatBeda = 0;
const semuaTanda = Object.keys(TANDA);
for (const j of JARING_DASAR) {
  const sel: SelJaring[] = j.sel.map(([r, c], i) => ({ r, c, tanda: semuaTanda[i], k: i % 4 }));
  const milikKita = lipatJaring(sel);
  const milikDadu = Geo.foldNet(j.sel.map(([r, c]) => ({ r, c })));
  if (!milikKita || !milikDadu.valid) { lipatBeda += 1; continue; }
  for (const x of sel) {
    const f = milikDadu.map[`${x.r},${x.c}`];
    const rangka = milikKita.rangka.get(`${x.r},${x.c}`)!;
    const up: V3 = Geo.upVector(f.face, f.rot);
    if (rangka.n.join() !== Geo.NORMALS[f.face].join() || rangka.u.join() !== up.join()) lipatBeda += 1;
  }
}
cek('Lipatan jaring sama dengan geometri figural dadu', lipatBeda === 0, `beda ${lipatBeda}`);

// Simetri yang diklaim setiap tanda harus sesuai dengan gambarnya.
type BentukUji = { titik: [number, number][]; isi?: string };
const kunciBentuk = (bentuk: BentukUji[]) => bentuk.map((b) => `${b.isi}:${b.titik.map(([s, t]) => `${s.toFixed(3)},${t.toFixed(3)}`.replace(/-0\.000/g, '0.000')).sort().join(' ')}`).sort().join('|');
let simetriSalah = 0;
for (const [kode, t] of Object.entries(TANDA)) {
  const putar = (k: number): BentukUji[] => t.bentuk.map((b) => ({ isi: b.isi, titik: b.titik.map(([s, u]): [number, number] => (k === 1 ? [-u, s] : k === 2 ? [-s, -u] : [u, -s])) }));
  const tetap = (k: number) => kunciBentuk(putar(k)) === kunciBentuk(t.bentuk);
  const dapat = tetap(1) ? 4 : tetap(2) ? 2 : 1;
  if (dapat !== t.simetri) { simetriSalah += 1; console.log(`        ${kode}: tertulis ${t.simetri}, terhitung ${dapat}`); }
}
cek('Simetri setiap tanda sesuai gambarnya', simetriSalah === 0, `salah ${simetriSalah}`);

// --- Pemeriksa kedua dengan geometri figural dadu ----------------------------------------------
type Dadu = { art: string | null; rot: number }[];
const putarDadu = (s: Sisi) => Geo.rotFromUp(Geo.faceFromNormal(s.n), s.u) as number;
function kubusDadu(sisi: Sisi[]): Dadu {
  const f: Dadu = Array.from({ length: 6 }, () => ({ art: null, rot: 0 }));
  for (const s of sisi) f[Geo.faceFromNormal(s.n)] = { art: s.tanda, rot: putarDadu(s) };
  return f;
}
const simetriDerajat = (tanda: string) => 360 / (TANDA[tanda]?.simetri ?? 1);
const samaDadu = (a: { art: string | null; rot: number }, tanda: string, rot: number) => a.art === tanda && (((a.rot - rot) % simetriDerajat(tanda)) + simetriDerajat(tanda)) % simetriDerajat(tanda) === 0;

/** Rotasi: tiga sisi yang dikenal diputar dengan seluruh orientasi figural dadu, dibandingkan dengan opsi. */
function mungkinDadu(utama: Sisi[], calon: Sisi[]): boolean {
  const dikenal = new Set(utama.map((s) => s.tanda));
  return Geo.orientations().some((M: number[][]) => {
    const hasil: Dadu = Geo.rotateCube(kubusDadu(utama), M);
    return calon.every((c) => {
      const i = Geo.faceFromNormal(c.n);
      if (hasil[i].art) return samaDadu(hasil[i], c.tanda, putarDadu(c));
      return !dikenal.has(c.tanda);
    });
  });
}

/** Jaring: lipat dengan figural dadu, cari kedudukan yang cocok, lalu baca isi sisi bertanda tanya. */
function jawabanJaringDadu(sel: SelJaring[], v: Sisi[]): Set<string> {
  const lipat = Geo.foldNet(sel.map((x) => ({ r: x.r, c: x.c })));
  const hasil = new Set<string>();
  if (!lipat.valid) return hasil;
  const art: Record<string, { nama: string; rot: number }> = {};
  // Arah k berlawanan jarum jam sama dengan 360 - 90k derajat searah jarum jam.
  for (const x of sel) art[`${x.r},${x.c}`] = { nama: x.tanda, rot: (360 - 90 * (((x.k % 4) + 4) % 4)) % 360 };
  const kubus = Geo.buildCube(lipat.map, art);
  for (const M of Geo.orientations() as number[][][]) {
    const h = Geo.rotateCube(kubus, M) as { art: { nama: string }; rot: number }[];
    const ok = v.filter((s) => s.tanda !== '?').every((s) => {
      const i = Geo.faceFromNormal(s.n);
      return samaDadu({ art: h[i].art.nama, rot: h[i].rot }, s.tanda, putarDadu(s));
    });
    if (!ok) continue;
    const t = v.find((s) => s.tanda === '?')!;
    const i = Geo.faceFromNormal(t.n);
    const u: V3 = Geo.upVector(i, h[i].rot);
    hasil.add(sidikSisi({ tanda: h[i].art.nama, n: t.n, u }));
  }
  return hasil;
}

let dibuat = 0;
let bedaRotasi = 0;
let bedaJaring = 0;
let bedaVisual = 0;
const tingkat: Tingkat[] = ['mudah', 'sedang', 'sulit'];
const sebaranGagal: Record<string, number> = {};

for (const f of FAMILI_KUBUS) {
  for (const t of tingkat) {
    for (let i = 0; i < SAMPEL; i++) {
      const s = buatDariFamili(f, `uji-figural/${f.id}/${t}/${i}`, t);
      if (!s) { sebaranGagal[`${f.id}/${t}`] = (sebaranGagal[`${f.id}/${t}`] ?? 0) + 1; continue; }
      dibuat += 1;
      const b = s.asal.bukti as { jenis: string; utama: Sisi[]; opsi: (Sisi[] | Sisi)[]; sel: SelJaring[]; v: Sisi[]; v1: Sisi[]; v2: Sisi[]; v3: Sisi[] };
      if (b.jenis === 'rotasi') {
        const sah = (b.opsi as Sisi[][]).map((o, x) => (mungkinDadu(b.utama, o) ? x : -1)).filter((x) => x >= 0);
        const sendiri = (b.opsi as Sisi[][]).map((o, x) => (mungkinSamaKubus(b.utama, o) ? x : -1)).filter((x) => x >= 0);
        if (sah.length !== 1 || sah[0] !== s.kunci || sendiri.join() !== sah.join()) bedaRotasi += 1;
      } else if (b.jenis === 'jaring') {
        const j = jawabanJaringDadu(b.sel, b.v);
        if (j.size !== 1 || !j.has(sidikSisi((b.opsi as Sisi[])[s.kunci]))) bedaJaring += 1;
      } else {
        // Tampilan ketiga harus berasal dari kubus yang sama: diuji dengan menggabungkan dua kubus lalu memutarnya.
        const j = jawabanVisualisasi(b.v1, b.v2, b.v3);
        if (j.size !== 1 || !j.has(sidikSisi((b.opsi as Sisi[])[s.kunci]))) bedaVisual += 1;
        const jawab = (b.opsi as Sisi[])[s.kunci];
        const penuh = b.v3.map((x) => (x.tanda === '?' ? jawab : x));
        if (!mungkinDadu(b.v1.filter((x) => penuh.some((y) => y.tanda === x.tanda)), penuh)) bedaVisual += 1;
      }
    }
  }
}
cek('Kunci Rotasi sama pada dua pemeriksa', bedaRotasi === 0, `beda ${bedaRotasi}`);
cek('Kunci Jaring sama pada dua pemeriksa', bedaJaring === 0, `beda ${bedaJaring}`);
cek('Kunci Visualisasi konsisten dengan kubus yang sama', bedaVisual === 0, `beda ${bedaVisual}`);
cek('Soal kubus terbentuk pada setiap tingkat', Object.keys(sebaranGagal).length === 0, JSON.stringify(sebaranGagal));
console.log(`        soal kubus diuji: ${dibuat}`);

// Uji rusak: mengubah satu tanda pada opsi kunci harus membuatnya tidak mungkin.
let rusakLolos = 0;
for (let i = 0; i < SAMPEL; i++) {
  const s = buatDariFamili(FAMILI_KUBUS[0], `uji-rusak/${i}`, 'sedang');
  if (!s) continue;
  const b = s.asal.bukti as { utama: Sisi[]; opsi: Sisi[][] };
  const kunci = b.opsi[s.kunci];
  const a = kunci.find((x) => TANDA[x.tanda].simetri === 1 && b.utama.some((y) => y.tanda === x.tanda));
  if (!a) continue;
  const rusak = kunci.map((x) => (x === a ? { ...x, u: x.u.map((v) => 0 - v) as V3 } : x));
  if (mungkinSamaKubus(b.utama, rusak)) rusakLolos += 1;
}
cek('Arah tanda yang dibalik langsung ditolak', rusakLolos === 0, `lolos ${rusakLolos}`);

// --- Gambar dan mesin OJK ----------------------------------------------------------------------
function gambarSoal(s: Soal): string[] {
  const dariBlok = (bs: Soal['stem']) => bs.flatMap((b) => (b.t === 'svg' ? [b.svg] : []));
  return [...dariBlok(s.stem), ...s.opsi.flatMap((o) => (o.svg ? [o.svg] : [])), ...dariBlok(s.pembahasan)];
}

let gagalRender = 0;
let tanpaTeks = 0;
let bukanEmpat = 0;
let opsiKembar = 0;
let tanpaAlasan = 0;
const semua = [...FAMILI_KUBUS, ...FAMILI_OJK];
for (const f of semua) {
  for (const t of f.tingkat) {
    for (let i = 0; i < 8; i++) {
      const s = buatDariFamili(f, `render/${f.id}/${t}/${i}`, t);
      if (!s) continue;
      if (!s.stem.some((b) => b.t === 'p' && b.teks.length > 10)) tanpaTeks += 1;
      if (s.opsi.length !== 5) bukanEmpat += 1;
      if (new Set(s.opsi.map((o) => o.svg)).size !== 5) opsiKembar += 1;
      if (s.opsi.some((o, x) => x !== s.kunci && !o.alasan)) tanpaAlasan += 1;
      for (const svg of gambarSoal(s)) {
        try {
          const png = svgKePngCli(svg, 1);
          if (png.lebar < 20 || png.tinggi < 20) gagalRender += 1;
        } catch {
          gagalRender += 1;
        }
      }
    }
  }
}
cek('Semua gambar bisa dirender', gagalRender === 0, `gagal ${gagalRender}`);
cek('Semua soal punya perintah bertulis', tanpaTeks === 0, `tanpa ${tanpaTeks}`);
cek('Semua soal punya lima opsi', bukanEmpat === 0, `salah ${bukanEmpat}`);
cek('Gambar kelima opsi selalu berbeda', opsiKembar === 0, `kembar ${opsiKembar}`);
cek('Setiap pengecoh punya alasan', tanpaAlasan === 0, `tanpa ${tanpaAlasan}`);
cek('Gambar kubus memuat ukuran untuk ekspor', /width="\d+" height="\d+"/.test(svgKubus([{ tanda: 'kotak', n: [0, 1, 0], u: [0, 0, -1] }])));

console.log(`RINGKASAN -> verify:figural ${gagal === 0 ? 'lulus' : `gagal ${gagal}`}`);
if (gagal > 0) process.exit(1);
