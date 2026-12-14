import type { Rng } from '../rng';
import type { Soal } from '../types';
import { famili, NAMA, p, teksKunci, type Famili } from './dasar';

const dasar = { subtes: 'penalaran' as const, materi: 'analitis' };

function permutasi<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutasi([...xs.slice(0, i), ...xs.slice(i + 1)]).map((y) => [x, ...y]));
}

const bukti = <T,>(s: Soal) => s.asal.bukti as T;
/** Daftar dalam kalimat: "a", "a dan b", "a, b, dan c". */
const daftar = (xs: string[]) => (xs.length < 3 ? xs.join(' dan ') : `${xs.slice(0, -1).join(', ')}, dan ${xs[xs.length - 1]}`);

// ---------- Susunan duduk ----------

type SyaratBaris =
  | { k: 'tepat-kanan'; a: string; b: string }
  | { k: 'kiri'; a: string; b: string }
  | { k: 'bukan-ujung'; a: string }
  | { k: 'ujung-kiri'; a: string }
  | { k: 'ujung-kanan'; a: string }
  | { k: 'tidak-sebelah'; a: string; b: string };

function penuhiBaris(u: string[], s: SyaratBaris): boolean {
  const pos = (x: string) => u.indexOf(x);
  if (s.k === 'tepat-kanan') return pos(s.a) === pos(s.b) + 1;
  if (s.k === 'kiri') return pos(s.a) < pos(s.b);
  if (s.k === 'bukan-ujung') return pos(s.a) !== 0 && pos(s.a) !== u.length - 1;
  if (s.k === 'ujung-kiri') return pos(s.a) === 0;
  if (s.k === 'ujung-kanan') return pos(s.a) === u.length - 1;
  return Math.abs(pos(s.a) - pos(s.b)) !== 1;
}

function tulisBaris(s: SyaratBaris): string {
  if (s.k === 'tepat-kanan') return `${s.a} duduk tepat di sebelah kanan ${s.b}.`;
  if (s.k === 'kiri') return `${s.a} duduk di suatu tempat di sebelah kiri ${s.b}.`;
  if (s.k === 'bukan-ujung') return `${s.a} tidak duduk di ujung.`;
  if (s.k === 'ujung-kiri') return `${s.a} duduk di ujung kiri.`;
  if (s.k === 'ujung-kanan') return `${s.a} duduk di ujung kanan.`;
  return `${s.a} tidak duduk bersebelahan dengan ${s.b}.`;
}

function syaratAcak(r: Rng, u: string[]): SyaratBaris {
  const i = r.int(0, u.length - 1);
  const k = r.int(0, 4);
  if (k === 0 && i < u.length - 1) return { k: 'tepat-kanan', a: u[i + 1], b: u[i] };
  if (k === 1 && i < u.length - 1) { const j = r.int(i + 1, u.length - 1); return { k: 'kiri', a: u[i], b: u[j] }; }
  if (k === 2 && i > 0 && i < u.length - 1) return { k: 'bukan-ujung', a: u[i] };
  if (k === 3) { const j = r.int(0, u.length - 1); if (Math.abs(i - j) > 1) return { k: 'tidak-sebelah', a: u[i], b: u[j] }; }
  return i === 0 ? { k: 'ujung-kiri', a: u[0] } : { k: 'ujung-kanan', a: u[u.length - 1] };
}

/** Bentuk ringkas satu ketentuan duduk. */
function ringkasBaris(s: SyaratBaris, n: number): string {
  if (s.k === 'tepat-kanan') return `${s.b} - ${s.a} berdampingan (${s.a} tepat di kanan ${s.b})`;
  if (s.k === 'kiri') return `${s.a} … ${s.b} (${s.a} di kiri ${s.b})`;
  if (s.k === 'bukan-ujung') return `${s.a} bukan di posisi 1 atau ${n}`;
  if (s.k === 'ujung-kiri') return `${s.a} di posisi 1`;
  if (s.k === 'ujung-kanan') return `${s.a} di posisi ${n}`;
  return `${s.a} dan ${s.b} tidak bersebelahan`;
}

/** Makna satu ketentuan duduk dalam kalimat. */
function maknaBaris(s: SyaratBaris, n: number): string {
  if (s.k === 'tepat-kanan') return `${s.b} dan ${s.a} harus berdampingan dengan urutan ${s.b} - ${s.a}`;
  if (s.k === 'kiri') return `${s.a} harus berada di suatu posisi sebelum ${s.b}`;
  if (s.k === 'bukan-ujung') return `${s.a} hanya mungkin di posisi 2 sampai ${n - 1}`;
  if (s.k === 'ujung-kiri') return `${s.a} pasti di posisi 1`;
  if (s.k === 'ujung-kanan') return `${s.a} pasti di posisi ${n}`;
  return `${s.a} dan ${s.b} harus dipisahkan sedikitnya satu kursi`;
}

/** Urutan pemakaian bila dua ketentuan sama kuatnya: posisi ujung lebih dulu, lalu pasangan berdampingan. */
const PRIORITAS: Record<SyaratBaris['k'], number> = { 'ujung-kiri': 0, 'ujung-kanan': 0, 'tepat-kanan': 1, 'bukan-ujung': 2, kiri: 3, 'tidak-sebelah': 4 };

/** Penyelesaian susunan duduk: ketentuan dipakai mulai dari yang paling menyempitkan, sambil mencatat susunan sementara. */
function uraiDuduk(orang: string[], syarat: SyaratBaris[], pos: number, namaPos: string): string[] | undefined {
  const n = orang.length;
  const baris: string[] = [
    `Diketahui ${n} posisi tempat duduk dari kiri ke kanan: ${Array.from({ length: n }, (_, i) => i + 1).join(' - ')}.`,
    `Ringkasan ketentuan: ${syarat.map((c, i) => `(${i + 1}) ${ringkasBaris(c, n)}`).join('; ')}.`,
  ];
  let sisa = permutasi(orang);
  const belum = syarat.map((_, i) => i);
  while (belum.length && sisa.length > 1) {
    let pilih = belum[0], hasil = sisa.filter((u) => penuhiBaris(u, syarat[belum[0]]));
    for (const i of belum.slice(1)) {
      const h = sisa.filter((u) => penuhiBaris(u, syarat[i]));
      if (h.length < hasil.length || (h.length === hasil.length && PRIORITAS[syarat[i].k] < PRIORITAS[syarat[pilih].k])) { pilih = i; hasil = h; }
    }
    belum.splice(belum.indexOf(pilih), 1);
    sisa = hasil;
    const awal = `Ketentuan ${pilih + 1}: ${maknaBaris(syarat[pilih], n)}.`;
    if (sisa.length === 1) baris.push(`${awal} Sekarang hanya tersisa satu susunan: ${sisa[0].join(' - ')}.`);
    else if (sisa.length <= 3) baris.push(`${awal} Kemungkinan yang tersisa: ${sisa.map((u) => u.join(' - ')).join(' atau ')}.`);
    else {
      const calon = Array.from({ length: n }, (_, i) => [...new Set(sisa.map((u) => u[i]))]);
      const ada = calon.some((c) => c.length <= 2);
      baris.push(ada
        ? `${awal} Susunan sementara: ${calon.map((c) => (c.length === 1 ? c[0] : c.length === 2 ? c.join('/') : '…')).join(' - ')} (masih ${sisa.length} kemungkinan).`
        : `${awal} Belum ada posisi yang pasti; masih ${sisa.length} kemungkinan susunan.`);
    }
  }
  if (sisa.length !== 1) return undefined;
  if (belum.length) baris.push(`Ketentuan ${daftar(belum.sort((a, b) => a - b).map((i) => String(i + 1)))} juga terpenuhi oleh susunan ini.`);
  const akhir = sisa[0];
  baris.push(`Susunan akhir dari kiri ke kanan: ${akhir.map((x, i) => `posisi ${i + 1}: ${x}`).join(', ')}.`);
  baris.push(`Yang duduk di ${namaPos} (posisi ${pos + 1}) adalah ${akhir[pos]}.`);
  baris.push(`Jadi, jawaban yang tepat adalah ${akhir[pos]}.`);
  return baris;
}

const susunanDuduk = famili({
  ...dasar, id: 'analitis-duduk', kapasitas: 2000,
  buat(r, t) {
    const n = t === 'mudah' ? 4 : t === 'sedang' ? 5 : 6;
    const orang = r.shuffle(['P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W']).slice(0, n).sort();
    const benar = r.shuffle(orang);
    const semua = permutasi(orang);
    const syarat: SyaratBaris[] = [];
    let sisa = semua;
    for (let i = 0; i < 40 && sisa.length > 1; i++) {
      const c = syaratAcak(r, benar);
      const baru = sisa.filter((u) => penuhiBaris(u, c));
      if (baru.length < sisa.length) { syarat.push(c); sisa = baru; }
    }
    if (sisa.length !== 1 || syarat.length > n + 1) return null;
    const pos = t === 'mudah' ? r.int(0, n - 1) : r.int(1, n - 2);
    const namaPos = pos === 0 ? 'ujung kiri' : pos === n - 1 ? 'ujung kanan' : `urutan ke-${pos + 1} dari kiri`;
    const kunci = benar[pos];
    const lain = orang.filter((x) => x !== kunci);
    const pengecoh = r.shuffle(lain).slice(0, 4).map((x) => ({ teks: x, alasan: `menurut satu-satunya susunan yang memenuhi semua ketentuan (${benar.join(' - ')}), ${x} berada di urutan ke-${benar.indexOf(x) + 1} dari kiri, sedangkan ${namaPos} ditempati ${kunci}` }));
    while (pengecoh.length < 4) {
      const x = ['Tidak dapat ditentukan', 'Tidak ada yang memenuhi'][pengecoh.length - 3];
      pengecoh.push({ teks: x, alasan: `ketentuan yang ada menghasilkan tepat satu susunan, yaitu ${benar.join(' - ')}, sehingga ${namaPos} pasti ditempati ${kunci}` });
    }
    return {
      stem: [p(`${{ 4: 'Empat', 5: 'Lima', 6: 'Enam' }[n]} pegawai, yaitu ${orang.slice(0, -1).join(', ')}, dan ${orang[n - 1]}, duduk dalam satu baris dari kiri ke kanan. Ketentuannya sebagai berikut:`), ...syarat.map((c, i) => p(`${i + 1}. ${tulisBaris(c)}`)), p(`Siapakah yang duduk di ${namaPos}?`)],
      kunci, pengecoh,
      konsep: 'Tulis setiap ketentuan dalam bentuk ringkas, lalu mulai dari ketentuan yang paling mengikat (posisi ujung atau pasangan berdampingan). Ketentuan lain dipakai untuk menyempitkan kemungkinan sampai tersisa satu susunan.',
      langkah: ['Tempatkan orang yang letaknya sudah pasti.', `Terapkan syarat lain sampai tersisa satu susunan: ${benar.join(' - ')}.`, `Yang duduk di ${namaPos} adalah ${kunci}.`],
      penyelesaian: uraiDuduk(orang, syarat, pos, namaPos),
      bukti: { orang, syarat, pos },
    };
  },
  periksa(s) {
    const { orang, syarat, pos } = bukti<{ orang: string[]; syarat: SyaratBaris[]; pos: number }>(s);
    const hasil = permutasi(orang).filter((u) => syarat.every((c) => penuhiBaris(u, c)));
    if (hasil.length !== 1) return `${hasil.length} susunan memenuhi`;
    return teksKunci(s) === hasil[0][pos] ? null : `kunci ${teksKunci(s)}, seharusnya ${hasil[0][pos]}`;
  },
});

// ---------- Masuk dan keluar ----------

type Implikasi = { jika: string; jikaMasuk: boolean; maka: string; makaMasuk: boolean };
const kataMasuk = (b: boolean) => (b ? 'dipilih' : 'tidak dipilih');
const penuhiAturan = (dipilih: Set<string>, a: Implikasi) => dipilih.has(a.jika) !== a.jikaMasuk || dipilih.has(a.maka) === a.makaMasuk;

/** Alasan pengecoh seleksi: ketentuan pertama yang dilanggar bila hanya `x` yang tidak dipilih, beserta faktanya. */
function alasanSeleksi(x: string, anggota: string[], aturan: Implikasi[]): string {
  const dipilih = new Set(anggota.filter((y) => y !== x));
  const i = aturan.findIndex((a) => !penuhiAturan(dipilih, a));
  if (i < 0) return `jika hanya ${x} yang tidak dipilih, ada ketentuan yang dilanggar`;
  const { jika, jikaMasuk, maka, makaMasuk } = aturan[i];
  const n = i + 1;
  const fakta = jikaMasuk && !makaMasuk ? `${jika} dan ${maka} sama-sama dipilih, padahal ketentuan ${n} melarangnya`
    : jikaMasuk ? `${jika} tetap dipilih, padahal ketentuan ${n} mengharuskan ${maka} ikut dipilih bila ${jika} dipilih`
      : !makaMasuk ? `${maka} tetap dipilih, padahal ketentuan ${n} melarang ${maka} dipilih bila ${jika} tidak dipilih`
        : `ketentuan ${n} dilanggar`;
  return `jika hanya ${x} yang tidak dipilih, ${fakta}`;
}

/** Penyelesaian seleksi: setiap ketentuan diterjemahkan menjadi batasan tentang satu-satunya calon yang tidak dipilih. */
function uraiSeleksi(anggota: string[], aturan: Implikasi[], keluar: string): string[] | undefined {
  const ringkas = (a: Implikasi) => `${a.jika} ${kataMasuk(a.jikaMasuk)} $\\Rightarrow$ ${a.maka} ${kataMasuk(a.makaMasuk)}`;
  const baris: string[] = [
    `Diketahui ${anggota.length} calon dan terpilih ${anggota.length - 1} orang, jadi tepat satu calon tidak dipilih dan semua calon lain dipilih.`,
    `Ringkasan ketentuan: ${aturan.map((a, i) => `(${i + 1}) ${ringkas(a)}`).join('; ')}.`,
  ];
  let calon = [...anggota];
  // Ketentuan "X dipilih maka Y tidak dipilih" paling menyempitkan, jadi dipakai lebih dulu.
  const tidakPasangan = (a: Implikasi) => Number(!(a.jikaMasuk && !a.makaMasuk));
  const urut = aturan.map((a, i) => ({ a, i })).sort((p1, p2) => tidakPasangan(p1.a) - tidakPasangan(p2.a) || p1.i - p2.i);
  for (const { a, i } of urut) {
    const sebelum = calon.length;
    const { jika: x, maka: y } = a;
    let teks: string;
    if (a.jikaMasuk && !a.makaMasuk) {
      teks = `${x} dan ${y} tidak boleh sama-sama dipilih, padahal hanya satu calon yang tidak dipilih. Jadi yang tidak dipilih pasti ${x} atau ${y}.`;
      calon = calon.filter((z) => z === x || z === y);
    } else if (a.jikaMasuk) {
      teks = `andaikan ${y} yang tidak dipilih; maka ${x} dipilih sehingga ${y} wajib dipilih, bertentangan. Jadi ${y} pasti dipilih.`;
      calon = calon.filter((z) => z !== y);
    } else if (!a.makaMasuk) {
      teks = `andaikan ${x} yang tidak dipilih; maka ${y} juga tidak dipilih, padahal hanya satu calon yang tidak dipilih. Jadi ${x} pasti dipilih.`;
      calon = calon.filter((z) => z !== x);
    } else {
      teks = `bila ${x} tidak dipilih, ${y} memang dipilih karena hanya satu calon yang keluar. Ketentuan ini selalu terpenuhi dan tidak menyempitkan pilihan.`;
    }
    const tetap = calon.length === sebelum && !(a.jikaMasuk === false && a.makaMasuk);
    baris.push(`Ketentuan ${i + 1} (${ringkas(a)}): ${teks} Calon yang mungkin tidak dipilih ${tetap ? 'tetap' : 'sekarang'}: ${daftar(calon)}.`);
  }
  if (calon.length !== 1 || calon[0] !== keluar) return undefined;
  baris.push(`Periksa: jika ${keluar} tidak dipilih dan ${daftar(anggota.filter((z) => z !== keluar))} dipilih, ${aturan.length === 2 ? 'ketentuan 1 dan 2' : `ketentuan 1 sampai ${aturan.length}`} semuanya terpenuhi.`);
  baris.push(`Jadi, jawaban yang tepat adalah ${keluar}.`);
  return baris;
}

const seleksiAnggota = famili({
  ...dasar, id: 'analitis-seleksi', tingkat: ['sedang', 'sulit'], kapasitas: 1000,
  buat(r, t) {
    const anggota = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].slice(0, t === 'sulit' ? 8 : 7);
    const keluar = r.pick(anggota);
    const dipilih = new Set(anggota.filter((x) => x !== keluar));
    const aturan: Implikasi[] = [];
    // Aturan yang menyingkirkan semua kemungkinan lain kecuali satu orang keluar.
    for (let i = 0; i < 30 && aturan.length < 6; i++) {
      const [x, y] = r.shuffle(anggota).slice(0, 2);
      const a: Implikasi = { jika: x, jikaMasuk: r.next() < 0.5, maka: y, makaMasuk: r.next() < 0.5 };
      if (penuhiAturan(dipilih, a)) aturan.push(a);
    }
    const lolos = anggota.filter((x) => {
      const d = new Set(anggota.filter((y) => y !== x));
      return aturan.every((a) => penuhiAturan(d, a));
    });
    if (lolos.length !== 1 || lolos[0] !== keluar || aturan.length < 3) return null;
    const pakai = aturan.filter((a, i) => {
      const lain = aturan.filter((_, j) => j !== i);
      return anggota.filter((x) => { const d = new Set(anggota.filter((y) => y !== x)); return lain.every((b) => penuhiAturan(d, b)); }).length > 1;
    });
    const final = pakai.length >= 2 ? pakai : aturan;
    const unik = anggota.filter((x) => { const d = new Set(anggota.filter((y) => y !== x)); return final.every((a) => penuhiAturan(d, a)); });
    if (unik.length !== 1) return null;
    const pengecoh = r.shuffle(anggota.filter((x) => x !== keluar)).slice(0, 4).map((x) => ({ teks: x, alasan: alasanSeleksi(x, anggota, final) }));
    const n = anggota.length;
    return {
      stem: [p(`Sebuah lembaga pelatihan memilih peserta dari ${n} calon, yaitu ${anggota.slice(0, -1).join(', ')}, dan ${anggota[n - 1]}, dengan ketentuan:`), ...final.map((a, i) => p(`${i + 1}. Jika ${a.jika} ${kataMasuk(a.jikaMasuk)}, maka ${a.maka} ${kataMasuk(a.makaMasuk)}.`)), p(`Jika terpilih ${n - 1} orang, siapakah yang tidak dipilih?`)],
      kunci: keluar, pengecoh,
      konsep: 'Hanya satu orang yang tidak dipilih, sehingga setiap ketentuan "jika ... maka ..." dapat diterjemahkan menjadi batasan tentang siapa yang mungkin tidak dipilih. Gabungkan batasan itu sampai tersisa satu calon.',
      langkah: ['Misalkan satu orang tidak dipilih, dan semua lainnya dipilih.', `Periksa setiap ketentuan. Hanya ketika ${keluar} tidak dipilih, semua ketentuan terpenuhi.`],
      penyelesaian: uraiSeleksi(anggota, final, keluar),
      caraCepat: 'Mulai dari ketentuan yang berakhir dengan "tidak dipilih", karena itu langsung menunjuk calon.',
      bukti: { anggota, aturan: final },
    };
  },
  periksa(s) {
    const { anggota, aturan } = bukti<{ anggota: string[]; aturan: Implikasi[] }>(s);
    const memenuhi = anggota.filter((x) => { const d = new Set(anggota.filter((y) => y !== x)); return aturan.every((a) => penuhiAturan(d, a)); });
    if (memenuhi.length !== 1) return `${memenuhi.length} calon memenuhi`;
    return teksKunci(s) === memenuhi[0] ? null : 'kunci salah';
  },
});

// ---------- Urutan ukuran ----------

const KONTEKS_URUT = [
  { benda: 'Lima gelas ukur', isi: 'gelas', lebih: 'lebih besar dari', tanya: 'paling besar', tanyaKecil: 'paling kecil' },
  { benda: 'Lima gedung', isi: 'gedung', lebih: 'lebih tinggi dari', tanya: 'paling tinggi', tanyaKecil: 'paling rendah' },
  { benda: 'Lima koper', isi: 'koper', lebih: 'lebih berat dari', tanya: 'paling berat', tanyaKecil: 'paling ringan' },
  { benda: 'Lima roti', isi: 'roti', lebih: 'lebih lama diproduksi daripada', tanya: 'paling lama diproduksi', tanyaKecil: 'paling baru diproduksi' },
  { benda: 'Lima kota', isi: 'kota', lebih: 'lebih jauh dari pelabuhan daripada', tanya: 'paling jauh dari pelabuhan', tanyaKecil: 'paling dekat dari pelabuhan' },
];

const urutanUkuran = famili({
  ...dasar, id: 'analitis-urutan', kapasitas: 2000,
  buat(r) {
    const nama = r.shuffle(['K', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T']).slice(0, 5).sort();
    const urut = r.shuffle(nama); // dari terbesar ke terkecil
    const k = r.pick(KONTEKS_URUT);
    const semua = permutasi(nama);
    const kond: [string, string][] = [];
    let sisa = semua;
    for (let i = 0; i < 40 && sisa.length > 1; i++) {
      const u = r.int(0, 3), v = r.int(u + 1, 4);
      const c: [string, string] = [urut[u], urut[v]];
      const baru = sisa.filter((x) => x.indexOf(c[0]) < x.indexOf(c[1]));
      if (baru.length < sisa.length) { kond.push(c); sisa = baru; }
    }
    if (sisa.length !== 1) return null;
    const tanyaBesar = r.next() < 0.5;
    const kunci = tanyaBesar ? urut[0] : urut[4];
    const Isi = `${k.isi[0].toUpperCase()}${k.isi.slice(1)}`;
    const tanya = tanyaBesar ? k.tanya : k.tanyaKecil;
    // Urutan tunggal berarti setiap pasangan bertetangga pada rantai disebut langsung oleh satu keterangan.
    const ket = (a: string, b: string) => kond.findIndex(([x, y]) => x === a && y === b) + 1;
    const sambung = urut.slice(0, -1).map((x, i) => ({ a: x, b: urut[i + 1], n: ket(x, urut[i + 1]) }));
    if (sambung.some((s) => s.n === 0)) return null;
    const alasan = (x: string) => {
      const i = urut.indexOf(x);
      const [a, b] = tanyaBesar ? [urut[i - 1], x] : [x, urut[i + 1]];
      const keBerapa = tanyaBesar ? i + 1 : 5 - i;
      return `${k.isi} ${a} ${k.lebih} ${k.isi} ${b} (keterangan ${ket(a, b)}), jadi ${k.isi} ${x} bukan yang ${tanya}, melainkan urutan ke-${keBerapa} dari yang ${tanya}`;
    };
    return {
      stem: [p(`${k.benda}, yaitu ${nama.slice(0, -1).join(', ')}, dan ${nama[4]}, dibandingkan dengan keterangan berikut:`), ...kond.map((c, i) => p(`${i + 1}. ${Isi} ${c[0]} ${k.lebih} ${k.isi} ${c[1]}.`)), p(`${Isi} yang ${tanya} adalah …`)],
      kunci: `${Isi} ${kunci}`,
      pengecoh: nama.filter((x) => x !== kunci).map((x) => ({ teks: `${Isi} ${x}`, alasan: alasan(x) })),
      konsep: 'Tulis setiap keterangan dalam bentuk A > B, lalu sambungkan menjadi satu rantai urutan. Keterangan yang tidak menyambung rantai hanya menegaskan urutan yang sama.',
      penyelesaian: [
        `Tulis "A > B" untuk "${k.isi} A ${k.lebih} ${k.isi} B".`,
        `Ringkasan keterangan: ${kond.map(([a, b], i) => `(${i + 1}) $${a} > ${b}$`).join('; ')}.`,
        `Mulai dari keterangan ${sambung[0].n}: $${sambung[0].a} > ${sambung[0].b}$.`,
        ...sambung.slice(1).map((s, i) => `Keterangan ${s.n} ($${s.a} > ${s.b}$) menyambung di bawah ${s.a}, rantai menjadi $${urut.slice(0, i + 3).join(' > ')}$.`),
        ...(kond.length > sambung.length
          ? [`Keterangan ${daftar(kond.map((_, i) => i + 1).filter((n) => !sambung.some((s) => s.n === n)).map(String))} tidak menambah apa-apa, karena sudah sesuai dengan rantai itu.`]
          : []),
        `Urutan lengkap dari yang ${k.tanya} ke yang ${k.tanyaKecil}: $${urut.join(' > ')}$.`,
        `${Isi} yang ${tanya} berada di ujung ${tanyaBesar ? 'kiri' : 'kanan'} rantai, yaitu ${k.isi} ${kunci}.`,
        `Jadi, jawaban yang tepat adalah ${Isi} ${kunci}.`,
      ],
      langkah: [
        `Tulis setiap keterangan sebagai A > B, artinya ${k.isi} A ${k.lebih} ${k.isi} B.`,
        `Keterangan yang menyambung rantai: ${sambung.map((s) => `${s.a} > ${s.b} (keterangan ${s.n})`).join(', ')}.`,
        `Rantai lengkapnya, dari yang ${k.tanya} ke yang ${k.tanyaKecil}: ${urut.join(' > ')}.`,
        `Jadi ${k.isi} yang ${tanya} adalah ${k.isi} ${kunci}.`,
      ],
      bukti: { nama, kond, tanyaBesar },
    };
  },
  periksa(s) {
    const { nama, kond, tanyaBesar } = bukti<{ nama: string[]; kond: [string, string][]; tanyaBesar: boolean }>(s);
    const hasil = permutasi(nama).filter((x) => kond.every(([a, b]) => x.indexOf(a) < x.indexOf(b)));
    if (hasil.length !== 1) return `${hasil.length} urutan memenuhi`;
    const jawab = tanyaBesar ? hasil[0][0] : hasil[0][4];
    return teksKunci(s).endsWith(` ${jawab}`) ? null : 'kunci salah';
  },
});

// ---------- Pengelompokan ----------

type Kelompok = { satu: string[]; dua: string[] };
type AturanK = { k: 'jika-beda'; a: string; b: string } | { k: 'jika-tidak-dua'; a: string; b: string } | { k: 'wajib-sama'; a: string; b: string } | { k: 'wajib-dua'; a: string };

function penuhiKelompok(g: Kelompok, a: AturanK): boolean {
  const di1 = (x: string) => g.satu.includes(x);
  const di2 = (x: string) => g.dua.includes(x);
  if (a.k === 'jika-beda') return !di1(a.a) || di2(a.b);
  if (a.k === 'jika-tidak-dua') return !di1(a.a) || !di2(a.b);
  if (a.k === 'wajib-sama') return (di1(a.a) && di1(a.b)) || (di2(a.a) && di2(a.b)) || (!di1(a.a) && !di2(a.a) && !di1(a.b) && !di2(a.b));
  return di2(a.a);
}
const tulisKelompok = (a: AturanK) => (a.k === 'jika-beda' ? `Jika ${a.a} di kelompok 1, ${a.b} harus di kelompok 2.`
  : a.k === 'jika-tidak-dua' ? `Jika ${a.a} di kelompok 1, ${a.b} tidak boleh di kelompok 2.`
    : a.k === 'wajib-sama' ? `${a.a} dan ${a.b} harus berada di kelompok yang sama, atau keduanya tidak ikut.` : `${a.a} harus di kelompok 2.`);
const opsiKelompok = (g: Kelompok) => `Kelompok 1: ${g.satu.join(', ')}. Kelompok 2: ${g.dua.join(', ')}.`;

/** Alasan pengecoh pengelompokan: ketentuan pertama yang dilanggar beserta letak narasumbernya pada opsi itu. */
function alasanKelompok(g: Kelompok, aturan: AturanK[]): string {
  const langgar = aturan.map((a, i) => (penuhiKelompok(g, a) ? 0 : i + 1)).filter((n) => n > 0);
  const n = langgar[0];
  const a = aturan[n - 1];
  const letak = (x: string) => (g.satu.includes(x) ? 'di kelompok 1' : g.dua.includes(x) ? 'di kelompok 2' : 'tidak ikut');
  const fakta = a.k === 'jika-beda' ? `${a.a} di kelompok 1 tetapi ${a.b} ${g.satu.includes(a.b) ? 'juga di kelompok 1' : 'tidak ikut'}, padahal ${a.b} harus di kelompok 2 (ketentuan ${n})`
    : a.k === 'jika-tidak-dua' ? `${a.a} di kelompok 1 dan ${a.b} di kelompok 2, padahal ketentuan ${n} melarangnya`
      : a.k === 'wajib-sama' ? `${a.a} ${letak(a.a)}, sedangkan ${a.b} ${letak(a.b)}, padahal keduanya harus di kelompok yang sama atau sama-sama tidak ikut (ketentuan ${n})`
        : `${a.a} ${letak(a.a)}, padahal ${a.a} harus di kelompok 2 (ketentuan ${n})`;
  const lain = langgar.slice(1);
  return lain.length ? `${fakta}; opsi ini juga melanggar ketentuan ${daftar(lain.map(String))}` : fakta;
}

function pasangAturan(r: Rng, orang: string[]): AturanK[] {
  const [a, b, c, d, e] = r.shuffle(orang);
  return [{ k: 'jika-beda', a, b }, { k: 'jika-beda', a: b, b: a }, { k: 'jika-tidak-dua', a: c, b: a }, { k: 'wajib-sama', a: d, b: e }];
}

/** Penyelesaian pengelompokan: turunkan letak pasangan wajib-sama, lalu periksa pengelompokan kunci per ketentuan. */
function uraiKelompok(orang: string[], aturan: AturanK[], g: Kelompok): string[] | undefined {
  const [r1, , r3, r4] = aturan;
  if (r1.k !== 'jika-beda' || r3.k !== 'jika-tidak-dua' || r4.k !== 'wajib-sama') return undefined;
  const { a, b } = r1, c = r3.a, { a: d, b: e } = r4;
  const f = orang.find((x) => ![a, b, c, d, e].includes(x));
  const out = orang.find((x) => !g.satu.includes(x) && !g.dua.includes(x));
  if (!f || !out || !g.satu.includes(d) || !g.satu.includes(e)) return undefined;
  const di = (x: string) => (g.satu.includes(x) ? 'di K1' : g.dua.includes(x) ? 'di K2' : 'tidak ikut');
  const cekJika = (n: number, x: string, y: string, syarat: string) => (g.satu.includes(x)
    ? `(${n}) ${x} di K1 dan ${y} ${di(y)}, jadi ${syarat}.`
    : `(${n}) ${x} ${di(x)}, bukan di K1, jadi ketentuan ini tidak membatasi.`);
  return [
    `Diketahui enam narasumber; kelompok 1 (K1) berisi 3 orang dan kelompok 2 (K2) berisi 2 orang, jadi tepat satu narasumber tidak ikut.`,
    `Ringkasan ketentuan: (1) ${a} di K1 $\\Rightarrow$ ${b} di K2; (2) ${b} di K1 $\\Rightarrow$ ${a} di K2; (3) ${c} di K1 $\\Rightarrow$ ${a} tidak di K2; (4) ${d} dan ${e} selalu bersama.`,
    `Dari (1) dan (2): ${a} dan ${b} tidak mungkin sama-sama di K1. Jika salah satunya di K1, yang lain harus di K2.`,
    `Dari (4): karena hanya satu narasumber yang tidak ikut, ${d} dan ${e} tidak mungkin sama-sama tidak ikut, jadi keduanya berada di kelompok yang sama.`,
    `Andaikan ${d} dan ${e} di K2. Maka K2 sudah penuh, dan K1 harus diisi tiga dari ${daftar([a, b, c, f])}, sehingga ${a} atau ${b} pasti masuk K1. Menurut (1) atau (2), pasangannya harus di K2, padahal K2 sudah penuh. Ini bertentangan.`,
    `Jadi ${d} dan ${e} pasti di K1, dan K1 hanya membutuhkan satu orang lagi. Setiap opsi yang tidak menempatkan ${d} dan ${e} bersama di K1 langsung gugur.`,
    `Periksa pengelompokan K1: ${daftar(g.satu)}; K2: ${daftar(g.dua)}; ${out} tidak ikut.`,
    cekJika(1, a, b, `syarat ${b} di K2 terpenuhi`),
    cekJika(2, b, a, `syarat ${a} di K2 terpenuhi`),
    cekJika(3, c, a, `syarat ${a} tidak di K2 terpenuhi`),
    `(4) ${d} dan ${e} sama-sama di K1, terpenuhi.`,
    `Jadi, jawaban yang tepat adalah ${opsiKelompok(g)}`,
  ];
}

const pengelompokan = famili({
  ...dasar, id: 'analitis-kelompok', tingkat: ['sedang', 'sulit'], kapasitas: 1000,
  buat(r) {
    const orang = r.shuffle(['A', 'B', 'C', 'D', 'E', 'F', 'G']).slice(0, 6).sort();
    const aturan = pasangAturan(r, orang);
    const semua: Kelompok[] = [];
    for (const u of permutasi(orang)) semua.push({ satu: u.slice(0, 3).sort(), dua: u.slice(3, 5).sort() });
    const kunciUnik = new Map(semua.map((g) => [opsiKelompok(g), g]));
    const sah = [...kunciUnik.values()].filter((g) => aturan.every((a) => penuhiKelompok(g, a)));
    const tidak = [...kunciUnik.values()].filter((g) => !aturan.every((a) => penuhiKelompok(g, a)));
    if (!sah.length || tidak.length < 4) return null;
    const kunci = r.pick(sah);
    const salah = r.shuffle(tidak).slice(0, 4);
    return {
      stem: [p(`Peserta seminar dibagi ke dalam kelompok 1 dan kelompok 2. Ada enam narasumber, yaitu ${orang.slice(0, -1).join(', ')}, dan ${orang[5]}. Kelompok 1 dibantu tiga narasumber, kelompok 2 dibantu dua narasumber, dan seorang narasumber tidak boleh membantu dua kelompok. Ketentuan lainnya:`), ...aturan.map((a, i) => p(`${i + 1}. ${tulisKelompok(a)}`)), p('Pengelompokan yang sesuai dengan ketentuan adalah …')],
      kunci: opsiKelompok(kunci),
      pengecoh: salah.map((g) => ({ teks: opsiKelompok(g), alasan: alasanKelompok(g, aturan) })),
      konsep: 'Turunkan dulu hal yang pasti dari ketentuan (siapa yang harus berada di kelompok mana), lalu uji opsi terhadap setiap ketentuan dan coret yang melanggar.',
      penyelesaian: uraiKelompok(orang, aturan, kunci),
      langkah: [
        'Periksa jumlah narasumber dan ketentuan satu per satu.',
        `Hanya pengelompokan dengan kelompok 1 berisi ${daftar(kunci.satu)} serta kelompok 2 berisi ${daftar(kunci.dua)} (${orang.filter((x) => !kunci.satu.includes(x) && !kunci.dua.includes(x)).join(', ')} tidak ikut) yang memenuhi semua ketentuan.`,
      ],
      bukti: { aturan, opsi: [kunci, ...salah] },
    };
  },
  periksa(s) {
    const { aturan } = bukti<{ aturan: AturanK[] }>(s);
    const baca = (t: string): Kelompok => {
      const g = /Kelompok 1: (.+)\. Kelompok 2: (.+)\./.exec(t)!;
      return { satu: g[1].split(', '), dua: g[2].split(', ') };
    };
    const benar = s.opsi.map((o) => aturan.every((a) => penuhiKelompok(baca(o.teks!), a)));
    const n = benar.filter(Boolean).length;
    return n === 1 && benar[s.kunci] ? null : `${n} pengelompokan memenuhi`;
  },
});

// ---------- Jadwal lapangan ----------

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const KEGIATAN: [string, string, string][] = [
  ['basket', 'bola basket', 'membawa bola basket'],
  ['bulu tangkis', 'raket', 'membawa raket'],
  ['judo', 'baju bela diri', 'memakai baju bela diri'],
  ['futsal', 'sepatu futsal', 'memakai sepatu futsal'],
  ['renang', 'kacamata renang', 'membawa kacamata renang'],
];

const jadwal = famili({
  ...dasar, id: 'analitis-jadwal', kapasitas: 500,
  buat(r) {
    const kegiatan = r.shuffle(KEGIATAN).slice(0, 4);
    const jad = kegiatan.map(() => r.shuffle(HARI).slice(0, r.int(2, 3)).sort((a, b) => HARI.indexOf(a) - HARI.indexOf(b)));
    const [u, v] = r.shuffle([0, 1, 2, 3]).slice(0, 2);
    const hari = HARI.filter((h) => jad[u].includes(h) && jad[v].includes(h));
    if (hari.length !== 1) return null;
    const kunci = hari[0];
    const salah = r.shuffle(HARI.filter((h) => h !== kunci)).slice(0, 4);
    return {
      stem: [p('Berikut jadwal kegiatan di gedung olahraga:'), ...kegiatan.map((k, i) => p(`${k[0][0].toUpperCase()}${k[0].slice(1)}: ${jad[i].join(', ')}.`)), p(`Pada suatu hari, terlihat ada yang ${kegiatan[u][2]} dan ada yang ${kegiatan[v][2]}. Hari itu adalah …`)],
      kunci: `Hari ${kunci}`,
      pengecoh: salah.map((h) => {
        const [x, y] = [kegiatan[u][0], kegiatan[v][0]];
        const [jx, jy] = [jad[u].join(', '), jad[v].join(', ')];
        const alasan = jad[u].includes(h) ? `hari ${h} ada di jadwal ${x} (${jx}), tetapi tidak ada di jadwal ${y} (${jy}), padahal hari itu kedua kegiatan harus ada`
          : jad[v].includes(h) ? `hari ${h} ada di jadwal ${y} (${jy}), tetapi tidak ada di jadwal ${x} (${jx}), padahal hari itu kedua kegiatan harus ada`
            : `hari ${h} tidak ada di jadwal ${x} (${jx}) maupun jadwal ${y} (${jy}), padahal hari itu kedua kegiatan harus ada`;
        return { teks: `Hari ${h}`, alasan };
      }),
      konsep: 'Terjemahkan setiap petunjuk barang menjadi kegiatannya, lalu cari hari yang termasuk dalam jadwal kedua kegiatan sekaligus.',
      penyelesaian: [
        'Ringkas jadwal setiap kegiatan:',
        ...kegiatan.map((k, i) => `${k[0][0].toUpperCase()}${k[0].slice(1)}: ${jad[i].join(', ')} (orang ${k[2]}).`),
        `Ada yang ${kegiatan[u][2]}, berarti hari itu ada ${kegiatan[u][0]}: ${jad[u].join(', ')}.`,
        `Ada yang ${kegiatan[v][2]}, berarti hari itu ada ${kegiatan[v][0]}: ${jad[v].join(', ')}.`,
        `Cocokkan setiap hari ${kegiatan[u][0]} dengan jadwal ${kegiatan[v][0]}: ${jad[u].map((h) => `${h} (${jad[v].includes(h) ? 'ada' : 'tidak ada'} ${kegiatan[v][0]})`).join(', ')}.`,
        `Hari yang muncul di kedua jadwal hanya ${kunci}.`,
        `Jadi, jawaban yang tepat adalah Hari ${kunci}.`,
      ],
      langkah: [`Jadwal ${kegiatan[u][0]}: ${jad[u].join(', ')}.`, `Jadwal ${kegiatan[v][0]}: ${jad[v].join(', ')}.`, `Hari yang sama hanya ${kunci}.`],
      bukti: { jad, u, v },
    };
  },
  periksa(s) {
    const { jad, u, v } = bukti<{ jad: string[][]; u: number; v: number }>(s);
    const hari = HARI.filter((h) => jad[u].includes(h) && jad[v].includes(h));
    return hari.length === 1 && teksKunci(s) === `Hari ${hari[0]}` ? null : 'hari salah';
  },
});

// ---------- Pilih mata kuliah ----------

const pilihMatkul = famili({
  ...dasar, id: 'analitis-matkul', tingkat: ['sedang', 'sulit'], kapasitas: 400,
  buat(r) {
    const nama = r.pick(NAMA);
    const sains = r.shuffle(['Biologi', 'Kimia', 'Fisika', 'Statistika']).slice(0, 3);
    const hum = r.shuffle(['Bahasa Inggris', 'Bahasa Prancis', 'Musik', 'Mengarang', 'Sejarah', 'Filsafat']).slice(0, 4);
    const semua = [...sains, ...hum];
    const bentrok: [string, string][] = [[hum[0], sains[1]], [hum[0], hum[2]], [sains[0], hum[1]]];
    const ambil = 4, wajib = 2;
    const sah = (daftar: string[]) => daftar.length === ambil && new Set(daftar).size === ambil
      && daftar.filter((x) => sains.includes(x)).length === wajib
      && bentrok.every(([a, b]) => !(daftar.includes(a) && daftar.includes(b)));
    const kombinasi: string[][] = [];
    for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) for (let c = b + 1; c < 7; c++) for (let d = c + 1; d < 7; d++) kombinasi.push([semua[a], semua[b], semua[c], semua[d]]);
    const pasti = hum[0];
    const benar = kombinasi.filter((k) => k.includes(pasti) && sah(k));
    const salah = kombinasi.filter((k) => k.includes(pasti) && !sah(k));
    if (benar.length !== 1 || salah.length < 4) return null;
    const tulis = (k: string[]) => k.filter((x) => x !== pasti).join(', ');
    const kunci = benar[0];
    const pasangan = (x: string, [a, b]: [string, string]) => (a === x ? b : a);
    // Semua pelanggaran disebut, supaya pengecoh dengan kesalahan berbeda tidak berbagi alasan yang sama.
    const alasan = (k: string[]) => {
      const bagian: string[] = [];
      const lawanPasti = bentrok.filter((b) => b.includes(pasti) && k.includes(pasangan(pasti, b))).map((b) => pasangan(pasti, b));
      if (lawanPasti.length) bagian.push(`jadwal ${daftar(lawanPasti)} bentrok dengan ${pasti}, yang sudah pasti diambil`);
      for (const [a, b] of bentrok) if (a !== pasti && b !== pasti && k.includes(a) && k.includes(b)) bagian.push(`jadwal ${a} bentrok dengan ${b}`);
      const sainsnya = k.filter((x) => sains.includes(x));
      if (sainsnya.length !== wajib) {
        bagian.push(sainsnya.length === 0 ? `tidak ada mata kuliah sains, padahal harus tepat ${wajib}`
          : `mata kuliah sainsnya ${sainsnya.length < wajib ? 'hanya' : 'ada'} ${sainsnya.length} (${daftar(sainsnya)}), padahal harus tepat ${wajib}`);
      }
      return `kombinasi ${pasti}, ${k.filter((x) => x !== pasti).join(', ')} melanggar ketentuan: ${bagian.join('; ')}`;
    };
    const lawan = bentrok.filter((b) => b.includes(pasti)).map((b) => pasangan(pasti, b));
    const sainsSisa = sains.filter((x) => !lawan.includes(x));
    const keempat = kunci.filter((x) => x !== pasti && !sains.includes(x));
    const coret = semua.filter((x) => !sains.includes(x) && x !== pasti && !lawan.includes(x) && !kunci.includes(x))
      .map((x) => { const b = bentrok.find((y) => y.includes(x) && kunci.includes(pasangan(x, y))); return b ? `${x} bentrok dengan ${pasangan(x, b)}` : ''; });
    const rinci = sainsSisa.length === wajib && keempat.length === 1 && coret.every(Boolean);
    return {
      stem: [p(`${nama} akan mengambil ${ambil} dari 7 mata kuliah, yaitu ${semua.join(', ')}. Mata kuliah sains adalah ${sains.join(', ')}, dan ${nama} wajib mengambil tepat ${wajib} mata kuliah sains. Jadwal yang bentrok: ${bentrok.map(([a, b]) => `${a} dengan ${b}`).join('; ')}.`), p(`Jika ${nama} mengambil ${pasti}, tiga mata kuliah lainnya adalah …`)],
      kunci: tulis(kunci),
      pengecoh: r.shuffle(salah).slice(0, 4).map((k) => ({ teks: tulis(k), alasan: alasan(k) })),
      konsep: 'Coret mata kuliah yang bentrok dengan mata kuliah yang sudah pasti diambil, lalu penuhi syarat jumlah mata kuliah sains. Sisanya dilengkapi dengan mata kuliah yang tidak bentrok.',
      penyelesaian: rinci ? [
        `Diketahui: ${nama} mengambil ${ambil} dari 7 mata kuliah, tepat ${wajib} di antaranya sains (${daftar(sains)}), dan ${pasti} sudah pasti diambil.`,
        ...bentrok.map(([a, b]) => `${a} dan ${b} tidak boleh bersama.`),
        `Karena ${pasti} diambil, ${daftar(lawan)} dicoret.`,
        `Mata kuliah sains yang tersisa: ${daftar(sainsSisa)}. Karena harus tepat ${wajib}, keduanya diambil.`,
        `Sudah ada 3 mata kuliah: ${pasti}, ${sainsSisa.join(', ')}. Tinggal satu mata kuliah non-sains.`,
        `Calon non-sains yang tersisa: ${daftar(hum.filter((x) => x !== pasti && !lawan.includes(x)))}.`,
        ...(coret.length ? [`${daftar(coret)}, jadi dicoret.`] : []),
        `Mata kuliah keempat adalah ${keempat[0]}. Periksa: ${pasti}, ${sainsSisa.join(', ')}, dan ${keempat[0]} memuat tepat ${wajib} sains dan tidak ada pasangan yang bentrok.`,
        `Jadi, jawaban yang tepat adalah ${tulis(kunci)}.`,
      ] : undefined,
      langkah: [
        `${pasti} bentrok dengan ${daftar(lawan)}, jadi ${lawan.length > 1 ? 'keduanya' : 'mata kuliah itu'} tidak bisa diambil.`,
        ...(rinci
          ? [`Mata kuliah sains yang tersisa hanya ${daftar(sainsSisa)}. Karena harus tepat ${wajib}, keduanya diambil.`, `${coret.length ? `${daftar(coret)}, jadi ` : ''}mata kuliah keempat adalah ${keempat[0]}.`]
          : ['Pilih mata kuliah sains yang tersisa, lalu lengkapi sampai empat dengan mata kuliah yang tidak bentrok.']),
        `Hasilnya ${tulis(kunci)}.`,
      ],
      bukti: { sains, bentrok, pasti },
    };
  },
  periksa(s) {
    const { sains, bentrok, pasti } = bukti<{ sains: string[]; bentrok: [string, string][]; pasti: string }>(s);
    const benar = s.opsi.map((o) => {
      const k = [...o.teks!.split(', '), pasti];
      return k.length === 4 && k.filter((x) => sains.includes(x)).length === 2 && bentrok.every(([a, b]) => !(k.includes(a) && k.includes(b)));
    });
    const n = benar.filter(Boolean).length;
    return n === 1 && benar[s.kunci] ? null : `${n} kombinasi memenuhi`;
  },
});

// ---------- Kota sejajar ----------

const kotaBerjajar = famili({
  ...dasar, id: 'analitis-kota', tingkat: ['sedang', 'sulit'], kapasitas: 400,
  buat(r) {
    const kota = r.shuffle(['V', 'W', 'X', 'Y', 'Z', 'K', 'L']).slice(0, 5);
    const [a, b, c, d, e] = kota;
    const stem = [
      p(`Lima kota, yaitu ${[...kota].sort().slice(0, -1).join(', ')}, dan ${[...kota].sort()[4]}, berjajar mengikuti garis pantai.`),
      p(`1. Di antara kota ${b} dan ${e} terdapat kota ${c} dan ${d}.`),
      p(`2. Perjalanan dari kota ${c} ke kota ${a} pasti melewati kota ${b}.`),
      p(`3. Perjalanan dari kota ${a} ke kota ${e} pasti melewati kota ${d}.`),
      p('Pasangan kota yang jaraknya paling jauh adalah …'),
    ];
    return {
      stem,
      kunci: `Kota ${a} dan ${e}`,
      pengecoh: [
        { teks: `Kota ${a} dan ${b}`, alasan: `kota ${a} dan ${b} bersebelahan di satu ujung susunan (keterangan 2), sedangkan ${e} di ujung lain masih lebih jauh dari ${a}` },
        { teks: `Kota ${b} dan ${e}`, alasan: `kota ${a} masih berada di luar ${b} (keterangan 2), jadi ${a} dan ${e} lebih jauh` },
        { teks: `Kota ${c} dan ${d}`, alasan: `kota ${c} dan ${d} sama-sama berada di antara ${b} dan ${e} (keterangan 1), jadi jaraknya lebih pendek daripada ${a} dan ${e}` },
        { teks: `Kota ${a} dan ${d}`, alasan: `kota ${e} masih berada di luar ${d} (keterangan 1 dan 3), jadi ${a} dan ${e} lebih jauh` },
      ],
      konsep: 'Letakkan kota pada satu garis mengikuti keterangan. "Perjalanan dari X ke Y pasti melewati Z" berarti Z berada di antara X dan Y.',
      penyelesaian: [
        'Diketahui lima kota berjajar pada satu garis. Ringkasan keterangan ("Z di antara X dan Y" berarti X … Z … Y atau sebaliknya):',
        `(1) ${c} dan ${d} di antara ${b} dan ${e}.`,
        `(2) ${b} di antara ${c} dan ${a}.`,
        `(3) ${d} di antara ${a} dan ${e}.`,
        `Dari (1), susunan sementara: ${b} - ${c}/${d} - ${d}/${c} - ${e}.`,
        `Dari (2), ${a} dan ${c} berada di sisi ${b} yang berlawanan. Karena ${c} berada di sisi ${b} yang menghadap ${e}, ${a} berada di sisi luar ${b}: ${a} - ${b} - ${c}/${d} - ${d}/${c} - ${e}.`,
        `Periksa (3): pada susunan ini ${d} memang berada di antara ${a} dan ${e}, jadi terpenuhi.`,
        `Kemungkinan susunan: ${a} - ${b} - ${c} - ${d} - ${e} atau ${a} - ${b} - ${d} - ${c} - ${e} (boleh juga dibaca dari arah sebaliknya).`,
        `Pada kedua kemungkinan, kota paling ujung adalah ${a} dan ${e}, sehingga jarak keduanya paling jauh.`,
        `Jadi, jawaban yang tepat adalah Kota ${a} dan ${e}.`,
      ],
      langkah: [
        `Dari keterangan 1, ${c} dan ${d} berada di antara ${b} dan ${e}.`,
        `Dari keterangan 2, perjalanan dari ${c} ke ${a} melewati ${b}, jadi ${a} dan ${c} berada di sisi ${b} yang berlawanan. Karena ${c} berada di sisi ${b} yang menghadap ${e} (keterangan 1), ${a} berada di sisi ${b} yang lain, yaitu di luar ruas ${b} sampai ${e}.`,
        `Urutannya ${a}, ${b}, lalu ${c} dan ${d} (urutan keduanya tidak memengaruhi jawaban), lalu ${e}. Maka kedua ujung adalah ${a} dan ${e}.`,
      ],
      bukti: { kota },
    };
  },
  periksa(s) {
    const { kota } = bukti<{ kota: string[] }>(s);
    const [a, b, c, d, e] = kota;
    const hasil = permutasi(kota).filter((u) => {
      const i = (x: string) => u.indexOf(x);
      const antara = (x: string, l: string, r2: string) => (i(l) < i(x) && i(x) < i(r2)) || (i(r2) < i(x) && i(x) < i(l));
      return antara(c, b, e) && antara(d, b, e) && antara(b, c, a) && antara(d, a, e);
    });
    if (!hasil.length) return 'tidak ada susunan';
    const pasangan = new Set(hasil.map((u) => [u[0], u[4]].sort().join('')));
    if (pasangan.size !== 1) return 'pasangan ujung tidak tunggal';
    const g = /Kota (\w) dan (\w)/.exec(teksKunci(s))!;
    return [g[1], g[2]].sort().join('') === [...pasangan][0] ? null : 'kunci salah';
  },
});

export const FAMILI_ANALITIS: Famili[] = [susunanDuduk, seleksiAnggota, urutanUkuran, pengelompokan, jadwal, pilihMatkul, kotaBerjajar];
