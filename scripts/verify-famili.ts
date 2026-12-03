import { BLUEPRINT, kebutuhanBatch, PROFIL_PRODUKSI } from '../lib/blueprint';
import { buatDariFamili, nilaiLatex, nilaiOpsi, teksKunci, type Famili } from '../lib/variasi/dasar';
import { SEMUA_FAMILI } from '../lib/variasi';
import { kemiripan } from '../lib/kemiripan';
import { readFileSync } from 'node:fs';
import type { SidikFr, Soal, Tingkat } from '../lib/types';

const SAMPEL = Number(process.argv[2] ?? 120);
const FILTER = process.argv[3];

const sidik = JSON.parse(readFileSync('data/fr-sidik.json', 'utf8')) as SidikFr;
const himpunanFr = new Set(sidik.potongan);
const teks = (s: Soal) => s.stem.map((b) => (b.t === 'p' ? b.teks : b.t === 'tabel' ? b.baris.flat().join(' ') : '')).join(' ') + ' ' + s.opsi.map((o) => o.teks ?? '').join(' ');

let gagalTotal = 0;
const unikPerSub = new Map<string, number>();

function ujiFamili(f: Famili) {
  const unik = new Set<string>();
  const masalah: string[] = [];
  let dibuat = 0;
  let mirip = 0;
  for (const t of f.tingkat as Tingkat[]) {
    for (let i = 0; i < SAMPEL; i++) {
      const seed = `${f.id}/${t}/${i}`;
      let s: Soal | null = null;
      try {
        s = buatDariFamili(f, seed, t);
      } catch (e) {
        masalah.push(`${seed}: galat buat: ${(e as Error).message}`);
        continue;
      }
      if (!s) continue;
      dibuat += 1;
      unik.add(s.sidik);
      if (s.opsi.length !== 5) masalah.push(`${seed}: opsi ${s.opsi.length}`);
      if (new Set(s.opsi.map((o) => o.teks ?? o.svg)).size !== 5) masalah.push(`${seed}: opsi kembar`);
      if (!teksKunci(s) && !s.opsi[s.kunci].svg) masalah.push(`${seed}: kunci kosong`);
      if (kemiripan(teks(s), himpunanFr) > 0.5) mirip += 1;
      let hasil: string | null;
      try {
        hasil = f.periksa(s);
      } catch (e) {
        hasil = `galat periksa: ${(e as Error).message}`;
      }
      if (hasil) masalah.push(`${seed}: ${hasil} :: ${teks(s).slice(0, 160)}`);
      // Pemeriksa harus menolak kunci yang dirusak.
      const rusak = { ...s, kunci: (s.kunci + 1) % 5 };
      let hasilRusak: string | null = 'x';
      try {
        hasilRusak = f.periksa(rusak);
      } catch {
        hasilRusak = 'galat';
      }
      if (hasilRusak === null) masalah.push(`${seed}: kunci rusak tidak terdeteksi`);
    }
  }
  const harapan = SAMPEL * f.tingkat.length;
  if (dibuat < harapan * 0.6) masalah.push(`hanya ${dibuat}/${harapan} soal terbentuk`);
  const kunci = `${f.subtes}/${f.materi}/${f.submateri ?? '-'}`;
  unikPerSub.set(kunci, (unikPerSub.get(kunci) ?? 0) + unik.size);
  const status = masalah.length === 0 ? 'LULUS' : 'GAGAL';
  console.log(`${status}  ${f.id.padEnd(34)} unik ${String(unik.size).padStart(4)}  mirip-FR ${mirip}${masalah.length ? `  masalah ${masalah.length}` : ''}`);
  for (const x of masalah.slice(0, 4)) console.log(`        ${x}`);
  if (masalah.length) gagalTotal += 1;
}

const daftar = FILTER ? SEMUA_FAMILI.filter((f) => f.id.includes(FILTER)) : SEMUA_FAMILI;
daftar.forEach(ujiFamili);

// ---------- Penyelesai deret mandiri ----------
// Telaah putaran 1 menemukan kunci salah pada deret-selang-tambah-kali, dan pemeriksanya lolos karena mengulang logika pembuatnya.
// Penyelesai ini tidak tahu asal soalnya: ia hanya membaca barisan, mencari pola yang cocok dengan semua suku, lalu meramal suku berikutnya.

const samaKira = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const tetap = (xs: number[]) => xs.every((x) => samaKira(x, xs[0]));

/** Ramalan langkah berikutnya untuk satu kelompok langkah. Kosong berarti kelompok itu tidak berpola. */
function ramalLangkah(lama: number, selisih: number[], rasio: number[]): number[] {
  const hasil: number[] = [];
  const n = selisih.length;
  const akhir = selisih[n - 1];
  if (n >= 2 && tetap(selisih)) hasil.push(lama + akhir);
  if (n >= 2 && rasio.every(Number.isFinite) && tetap(rasio)) hasil.push(lama * rasio[n - 1]);
  if (n >= 3) {
    const beda2 = selisih.slice(1).map((d, i) => d - selisih[i]);
    if (tetap(beda2)) hasil.push(lama + akhir + beda2[0]);
    const kali2 = selisih.slice(1).map((d, i) => d / selisih[i]);
    if (kali2.every(Number.isFinite) && tetap(kali2)) hasil.push(lama + akhir * kali2[0]);
  }
  return hasil;
}

/** Semua suku berikutnya yang didukung oleh pola bergiliran atau larik terpisah. */
function ramalanDeret(x: number[]): number[] {
  const hasil: number[] = [];
  const n = x.length;
  const lama = x[n - 1];
  for (const per of [1, 2, 3]) {
    let semuaBerpola = true;
    let target: number[] = [];
    for (let g = 0; g < per; g++) {
      const idx = Array.from({ length: n - 1 }, (_, i) => i).filter((i) => i % per === g);
      const r = ramalLangkah(lama, idx.map((i) => x[i + 1] - x[i]), idx.map((i) => x[i + 1] / x[i]));
      if (!r.length) semuaBerpola = false;
      if (g === (n - 1) % per) target = r;
    }
    if (semuaBerpola) hasil.push(...target);
  }
  for (const per of [2, 3]) {
    const larik = Array.from({ length: per }, (_, g) => x.filter((_, i) => i % per === g));
    const bagian = n % per;
    const ramal = (e: number[], wajibTerbukti: boolean) => {
      const beda = e.slice(1).map((v, i) => v - e[i]);
      const r: number[] = [];
      if (beda.length && (beda.length >= 2 || !wajibTerbukti) && tetap(beda)) r.push(e[e.length - 1] + beda[0]);
      const rasio = e.slice(1).map((v, i) => v / e[i]);
      if (rasio.length >= 2 && tetap(rasio)) r.push(e[e.length - 1] * rasio[0]);
      return r;
    };
    if (larik.every((e, g) => g === bagian || ramal(e, true).length)) hasil.push(...ramal(larik[bagian], false));
  }
  return hasil;
}

function bacaBarisan(s: Soal): number[] {
  const t = /barisan (.*?),? … adalah/.exec(s.stem.map((b) => (b.t === 'p' ? b.teks : '')).join(' '))?.[1] ?? '';
  return t.split(/,\s+/).map((u) => (u.includes('$') ? nilaiLatex(u) : Number(u.replace(/−/g, '-').replace(/\./g, '').trim())));
}

const FAMILI_DERET_POLA = ['deret-selisih-dikali', 'deret-selang-tambah-kali', 'deret-dua-larik', 'deret-tiga-larik', 'deret-rasio-berulang', 'deret-bagi-tambah', 'deret-pecahan-selang'];
if (!FILTER) {
  const contohLama = ramalanDeret([3, 4, 8, 10, 20, 23]);
  if (!contohLama.some((v) => samaKira(v, 46)) || contohLama.some((v) => samaKira(v, 27))) {
    console.log(`GAGAL  penyelesai deret keliru pada contoh telaah: ${contohLama.join(', ')}`);
    gagalTotal += 1;
  }
  for (const id of FAMILI_DERET_POLA) {
    const f = SEMUA_FAMILI.find((x) => x.id === id)!;
    let diuji = 0;
    const salah: string[] = [];
    for (const t of f.tingkat as Tingkat[]) {
      for (let i = 0; i < SAMPEL; i++) {
        const s = buatDariFamili(f, `mandiri/${id}/${t}/${i}`, t);
        if (!s) continue;
        diuji += 1;
        const r = ramalanDeret(bacaBarisan(s));
        const kunci = nilaiOpsi(teksKunci(s));
        if (!r.some((v) => samaKira(v, kunci))) salah.push(`${bacaBarisan(s).join(', ')} kunci ${kunci}, ramalan ${r.join(' / ') || 'tidak ada'}`);
      }
    }
    console.log(`${salah.length ? 'GAGAL' : 'LULUS'}  penyelesai mandiri ${id.padEnd(26)} diuji ${diuji}${salah.length ? `  salah ${salah.length}` : ''}`);
    for (const x of salah.slice(0, 3)) console.log(`        ${x}`);
    if (salah.length) gagalTotal += 1;
  }
}

if (!FILTER) {
  console.log('\nKapasitas terukur per submateri (kebutuhan 10 tryout + 5 latol × 2, sampel per famili bisa membatasi angka ini):');
  const kebutuhan = kebutuhanBatch({ profil: PROFIL_PRODUKSI, jumlahPaket: 0 });
  for (const s of BLUEPRINT.subtes) {
    for (const m of s.materi) {
      if (m.sumber === 'ai') continue;
      const subs = m.submateri.length ? m.submateri : [{ kode: '-', nama: m.nama, soal: m.soal }];
      for (const x of subs) {
        const butuh = (kebutuhan.find((q) => q.subtes === s.kode && q.materi === m.kode && (q.submateri ?? '-') === x.kode)?.soal ?? 0) * 2;
        const ada = unikPerSub.get(`${s.kode}/${m.kode}/${x.kode}`) ?? 0;
        const ok = ada >= butuh;
        console.log(`${ok ? 'LULUS' : 'KURANG'} ${`${m.nama} / ${x.nama}`.padEnd(46)} ${String(ada).padStart(5)} / ${butuh}`);
        if (!ok) gagalTotal += 1;
      }
    }
  }
}

console.log(`RINGKASAN -> verify:famili ${gagalTotal === 0 ? 'lulus' : `gagal ${gagalTotal}`} (${daftar.length} famili)`);
if (gagalTotal > 0) process.exit(1);
