import type { Blok, Soal } from '../types';
import { angkaDari, cocok, drafAngka, famili, fmt, m, mpDari, nilaiLatex, p, sama, teksKunci, teksStem, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'deret' };
const baris = (xs: number[]) => xs.map((x) => fmt(x)).join(', ');
const stemDeret = (xs: number[]) => `Bilangan berikutnya pada barisan ${baris(xs)}, … adalah …`;
const angkaBarisan = (s: Soal) => {
  const t = /barisan ([^…]*)…/.exec(teksStem(s))?.[1] ?? '';
  return t.split(',').map((x) => x.trim()).filter(Boolean).map((x) => Number(x.replace(/−/g, '-').replace(/\./g, '')));
};
// Pengecoh disusun dari kesalahan nyata lebih dulu. Geseran ±1 hanya cadangan terakhir.
const kurangTeliti = (nilai: number) => [
  { n: nilai - 1, alasan: 'hasil hitung akhir kurang teliti' },
  { n: nilai + 1, alasan: 'hasil hitung akhir kurang teliti' },
];
/** Pengecoh teks: kembar dan teks kunci dibuang, lalu diambil empat pertama. */
const empatPengecoh = (kunci: string, calon: { teks: string; alasan: string }[]) => {
  const pakai = new Set([kunci]);
  return calon.filter((c) => !pakai.has(c.teks) && !!pakai.add(c.teks)).slice(0, 4);
};

// ---------- Deret angka ----------

const selisihDikali = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-selisih-dikali', kapasitas: 200,
  buat(r) {
    const a = r.int(2, 12), d = r.int(1, 6), k = r.pick([2, 2, 3]);
    const xs = [a];
    let beda = d;
    for (let i = 0; i < 4; i++) { xs.push(xs[i] + beda); beda *= k; }
    const nilai = xs[4] + beda;
    const akhir = beda / k, sebelumnya = akhir / k;
    return drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[4] + akhir, alasan: `selisih terakhir ${fmt(akhir)} dipakai lagi, padahal selisihnya selalu dikali ${k}` },
        { n: xs[4] * k, alasan: `suku terakhir yang dikali ${k}, padahal yang dikali ${k} adalah selisihnya` },
        { n: xs[4] + 2 * akhir - sebelumnya, alasan: `selisih dianggap selalu bertambah ${fmt(akhir - sebelumnya)}, padahal selisihnya dikali ${k}` },
        { n: nilai + beda * k, alasan: `selisih ${fmt(beda)} dan ${fmt(beda * k)} sama-sama ditambahkan, sehingga yang didapat suku sesudah bilangan yang ditanyakan` },
        ...kurangTeliti(nilai),
      ],
      konsep: `Selisih antarsuku berubah dengan pola dikali ${k}.`,
      langkah: [`Selisihnya ${d}, ${d * k}, ${d * k * k}, ${d * k * k * k}.`, `Selisih berikutnya ${beda}, sehingga suku berikutnya ${xs[4]} + ${beda} = ${nilai}.`],
      bukti: { k },
    });
  },
  periksa(s) {
    const x = angkaBarisan(s);
    const b = x.slice(1).map((v, i) => v - x[i]);
    const k = b[1] / b[0];
    return b.every((v, i) => i === 0 || sama(v, b[i - 1] * k)) ? cocok(s, x[x.length - 1] + b[b.length - 1] * k) : 'pola selisih tidak konsisten';
  },
});

const selangTambahKali = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-selang-tambah-kali', kapasitas: 150,
  buat(r) {
    const a = r.int(2, 9), k = r.pick([2, 3]), mulai = r.pick([1, 2, 3]), lompat = r.pick([1, 2]);
    const xs = [a];
    let tambah = mulai;
    for (let i = 0; i < 5; i++) {
      if (i % 2 === 0) { xs.push(xs[i] + tambah); tambah += lompat; } else xs.push(xs[i] * k);
    }
    // Enam suku memuat lima langkah: tambah, kali, tambah, kali, tambah. Langkah keenam adalah kali.
    const nilai = xs[5] * k;
    const tambahTerakhir = tambah - lompat;
    return drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[5] + tambah, alasan: `penjumlahan diteruskan dengan penambah berikutnya ${tambah}, padahal setelah tambah gilirannya kali ${k}` },
        { n: xs[5] + tambahTerakhir, alasan: `penambah terakhir ${tambahTerakhir} diulang, padahal gilirannya kali ${k}` },
        { n: xs[5] * (k + 1), alasan: `pengali dianggap ikut naik menjadi ${k + 1}, padahal pengalinya tetap ${k}` },
        { n: nilai + tambah, alasan: `kali ${k} dan tambah ${tambah} dikerjakan sekaligus, sehingga yang didapat suku sesudah bilangan yang ditanyakan` },
        { n: nilai + 1, alasan: 'hasil hitung akhir kurang teliti' },
      ],
      konsep: 'Dua operasi berjalan bergantian, dan penambahnya ikut berubah.',
      langkah: [`Pola: tambah ${mulai}, kali ${k}, tambah ${mulai + lompat}, kali ${k}, tambah ${tambahTerakhir}.`, `Setelah tambah, gilirannya kali ${k}: ${fmt(xs[5])} × ${k} = ${fmt(nilai)}.`],
    });
  },
  periksa(s) {
    const x = angkaBarisan(s);
    const k = x[2] / x[1];
    const t1 = x[1] - x[0], t2 = x[3] - x[2], t3 = x[5] - x[4];
    if (!sama(t2 - t1, t3 - t2) || !sama(x[4] / x[3], k)) return 'pola bergantian tidak konsisten';
    return cocok(s, x[5] * k);
  },
});

const duaLarik = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-dua-larik', kapasitas: 300,
  buat(r, t) {
    const a = r.int(2, 9), b = r.int(a + 2, 20);
    const pa = t === 'mudah' ? r.int(2, 5) : r.int(2, 4);
    const kali = t !== 'mudah';
    const pb = kali ? r.pick([2, 3]) : r.int(2, 6);
    const xs: number[] = [];
    let u = a, v = b;
    // Setiap larik tampil minimal tiga suku, supaya polanya tunggal.
    for (let i = 0; i < 4; i++) {
      xs.push(u, v);
      u += pa;
      v = kali ? v * pb : v + pb;
    }
    xs.pop();
    const nilai = kali ? xs[5] * pb : xs[5] + pb;
    return drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[6] + pa, alasan: 'larik pertama yang diteruskan, padahal gilirannya larik kedua' },
        kali
          ? { n: xs[5] + (xs[5] - xs[3]), alasan: `larik kedua dianggap bertambah tetap ${xs[5] - xs[3]}, padahal dikali ${pb}` }
          : { n: xs[5] * pb, alasan: `penambah larik kedua ${pb} dipakai sebagai pengali` },
        kali
          ? { n: xs[5] + pb, alasan: `pengali larik kedua ${pb} dipakai sebagai penambah` }
          : { n: xs[5] + pa, alasan: `larik kedua ditambah ${pa} seperti larik pertama, padahal larik kedua bertambah ${pb}` },
        { n: kali ? nilai * pb : nilai + pb, alasan: 'itu suku larik kedua sesudah bilangan yang ditanyakan' },
        kali
          ? { n: xs[5] + pa, alasan: `larik kedua ditambah ${pa} seperti larik pertama, padahal larik kedua dikali ${pb}` }
          : { n: xs[6] + pb, alasan: `suku terakhir barisan ditambah ${pb}, padahal suku itu milik larik pertama` },
        ...(kali ? [{ n: xs[6] * pb, alasan: `suku terakhir barisan dikali ${pb}, padahal suku itu milik larik pertama` }] : []),
        ...kurangTeliti(nilai),
      ],
      konsep: 'Suku urutan ganjil (suku ke-1, 3, 5, …) dan suku urutan genap (suku ke-2, 4, 6, …) membentuk dua larik yang berdiri sendiri.',
      langkah: [`Larik pertama: ${xs[0]}, ${xs[2]}, ${xs[4]}, ${xs[6]} (tambah ${pa}).`, `Larik kedua: ${xs[1]}, ${xs[3]}, ${xs[5]}, lalu ${fmt(nilai)} (${kali ? `kali ${pb}` : `tambah ${pb}`}).`],
      caraCepat: 'Jika barisan naik-turun, coba pisahkan menjadi dua atau tiga larik.',
      bukti: { kali, pb },
    });
  },
  periksa(s) {
    const x = angkaBarisan(s);
    const d1 = x[3] - x[1], d2 = x[5] - x[3];
    // Polanya ditentukan dari tiga suku larik kedua.
    const harus = sama(d1, d2) ? x[5] + d2 : x[5] * (x[3] / x[1]);
    return cocok(s, harus);
  },
});

const tigaLarik = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-tiga-larik', tingkat: ['sedang', 'sulit'], kapasitas: 300,
  buat(r) {
    const a = r.int(2, 9), b = r.int(a + 1, 15), c = r.int(16, 30);
    const d = r.int(2, 7), e = r.int(2, 7), f = r.int(0, 3);
    const xs: number[] = [];
    for (let i = 0; i < 3; i++) xs.push(a + i * d, b + i * e, c - i * f);
    xs.pop();
    const nilai = c - 2 * f;
    return drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: a + 3 * d, alasan: 'larik pertama yang diteruskan, padahal gilirannya larik ketiga' },
        { n: b + 3 * e, alasan: 'larik kedua yang diteruskan, padahal gilirannya larik ketiga' },
        ...(f > 0
          ? [
              { n: c - f, alasan: `suku terakhir larik ketiga ${c - f} diulang, padahal larik ketiga turun ${f}` },
              { n: c, alasan: `selisih ${f} ditambahkan pada ${c - f}, padahal larik ketiga turun ${f}` },
              { n: c - 3 * f, alasan: `larik ketiga diturunkan ${f} dua kali dari ${c - f}, sehingga yang didapat suku sesudah bilangan yang ditanyakan` },
              { n: c - f - e, alasan: `larik ketiga diturunkan ${e} memakai selisih larik kedua, padahal larik ketiga turun ${f}` },
            ]
          : [
              { n: c + e, alasan: `larik ketiga dianggap naik ${e} seperti larik kedua, padahal larik ketiga tetap ${c}` },
              { n: c + d, alasan: `larik ketiga dianggap naik ${d} seperti larik pertama, padahal larik ketiga tetap ${c}` },
            ]),
        ...kurangTeliti(nilai),
      ],
      konsep: 'Barisan terdiri dari tiga larik yang muncul bergiliran.',
      langkah: [`Larik pertama: ${a}, ${a + d}, ${a + 2 * d}.`, `Larik kedua: ${b}, ${b + e}, ${b + 2 * e}.`, `Larik ketiga: ${c}, ${c - f}, lalu ${nilai}.`],
      bukti: { larik: 3 },
    });
  },
  periksa(s) {
    const x = angkaBarisan(s);
    return cocok(s, x[5] + (x[5] - x[2]));
  },
});

const rasioBerulang = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-rasio-berulang', kapasitas: 150,
  buat(r) {
    const k1 = r.pick([2, 3, 4]), k2 = r.pick([5, 10, 2]);
    const a = r.int(1, 9) * k2 * k2 * k2 * 10;
    const xs = [a];
    for (let i = 0; i < 4; i++) xs.push(i % 2 === 0 ? xs[i] / k2 : xs[i] * k1);
    const nilai = xs[4] / k2;
    if (xs.some((x) => !Number.isInteger(x)) || !Number.isInteger(nilai * 10)) return null;
    return drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[4] * k1, alasan: `kali ${k1} diulang, padahal setelah kali gilirannya bagi ${k2}` },
        { n: xs[4] / k1, alasan: `yang dipakai bagi ${k1}, padahal pembaginya ${k2}` },
        { n: xs[4] - k2, alasan: `suku terakhir dikurangi ${k2}, padahal seharusnya dibagi ${k2}` },
        { n: xs[4] + k1, alasan: `yang dipakai tambah ${k1}, padahal gilirannya bagi ${k2}` },
        { n: nilai * k1, alasan: `bagi ${k2} dan kali ${k1} dikerjakan sekaligus, sehingga yang didapat suku sesudah bilangan yang ditanyakan` },
      ],
      konsep: 'Operasi bagi dan kali muncul bergantian dengan bilangan tetap.',
      langkah: [`Polanya bagi ${k2}, kali ${k1}, bagi ${k2}, kali ${k1}.`, `Berikutnya bagi ${k2}: ${fmt(xs[4])} : ${k2} = ${fmt(nilai)}.`],
    });
  },
  periksa(s) {
    const x = angkaBarisan(s);
    return cocok(s, x[4] * (x[1] / x[0]));
  },
});

const bagiTambah = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-bagi-tambah', kapasitas: 80,
  buat(r) {
    const k = r.pick([2, 3, 4, 5]), t = r.pick([3, 4, 6, 8, 10, 12]);
    const akhir = r.int(2, 20);
    // Disusun mundur agar semua suku bilangan bulat.
    const c5 = akhir * k;
    const c4 = c5 - t;
    const c3 = c4 * k;
    const c2 = c3 - t;
    const c1 = c2 * k;
    if (c4 <= 0 || c2 <= 0) return null;
    const xs = [c1, c2, c3, c4, c5];
    return drafAngka({
      stem: [p(stemDeret(xs))],
      nilai: akhir,
      salah: [
        { n: c5 + t, alasan: `tambah ${t} diulang, padahal setelah tambah gilirannya bagi ${k}` },
        { n: c5 - k, alasan: `suku terakhir dikurangi ${k}, padahal seharusnya dibagi ${k}` },
        { n: c5 * k, alasan: `suku terakhir dikali ${k}, padahal seharusnya dibagi ${k}` },
        { n: akhir + t, alasan: `bagi ${k} dan tambah ${t} dikerjakan sekaligus, sehingga yang didapat suku sesudah bilangan yang ditanyakan` },
        { n: Number.isInteger(c5 / t) ? c5 / t : NaN, alasan: `suku terakhir dibagi ${t}, padahal pembaginya ${k}` },
      ],
      konsep: 'Operasi bagi dan tambah muncul bergantian.',
      langkah: [`Polanya bagi ${k}, tambah ${t}, bagi ${k}, tambah ${t}.`, `Berikutnya bagi ${k}: ${c5} : ${k} = ${akhir}.`],
    });
  },
  periksa(s) {
    const x = angkaBarisan(s);
    return cocok(s, x[4] / (x[0] / x[1]));
  },
});

const duaBerikutnya = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-dua-berikutnya', kapasitas: 200,
  buat(r) {
    const a = r.int(5, 60), u = r.int(1, 6), v = r.int(2, 9);
    if (u === v) return null;
    // Pengecoh lama selalu kembar saat v = u + 1 sehingga kombinasi ini tertolak. Penolakan dipertahankan
    // agar seed yang sama tetap menghasilkan soal yang sama dengan paket yang sudah ditelaah.
    if (v === u + 1) return null;
    const xs = [a, a + u, a + u + v, a + 2 * u + v, a + 2 * u + 2 * v, a + 3 * u + 2 * v];
    const [c, d] = [xs[5] + v, xs[5] + v + u];
    const pasang = (x: number, y: number) => `${fmt(x)}, ${fmt(y)}`;
    return {
      stem: [p(`Dua bilangan berikutnya pada barisan ${baris(xs)}, … adalah …`)],
      kunci: pasang(c, d),
      pengecoh: empatPengecoh(pasang(c, d), [
        { teks: pasang(xs[5] + u, xs[5] + u + v), alasan: `urutan selisih tertukar menjadi +${u} lalu +${v}, padahal selisih terakhir sudah +${u} sehingga gilirannya +${v} lalu +${u}` },
        { teks: pasang(xs[5] + v, xs[5] + 2 * v), alasan: `selisih +${v} dipakai dua kali, padahal selisihnya bergantian +${v} dan +${u}` },
        { teks: pasang(xs[5] + u, xs[5] + 2 * u), alasan: `selisih terakhir +${u} dipakai dua kali, padahal selisihnya bergantian +${v} dan +${u}` },
        { teks: pasang(d, d + v), alasan: `suku ketujuh ${fmt(c)} terlewat, sehingga yang ditulis suku kedelapan dan kesembilan` },
      ]),
      konsep: 'Selisih antarsuku bergantian antara dua nilai.',
      langkah: [`Selisihnya +${u}, +${v}, +${u}, +${v}, +${u}.`, `Berikutnya +${v} dan +${u}: ${c} dan ${d}.`],
    };
  },
  periksa(s) {
    const x = [...(/barisan ([^…]*)…/.exec(teksStem(s))?.[1] ?? '').matchAll(/\d+/g)].map((v) => Number(v[0]));
    const [u, v] = [x[1] - x[0], x[2] - x[1]];
    const k = angkaDari(teksKunci(s));
    return sama(k[0], x[5] + v) && sama(k[1], x[5] + v + u) ? null : 'dua suku berikutnya salah';
  },
});

const unsurPertama = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-unsur-pertama', tingkat: ['sedang', 'sulit'], kapasitas: 150,
  buat(r) {
    const a = r.int(1, 8), d = r.int(1, 4), k = r.pick([2, 3]);
    const batas = r.pick([100, 150, 200, 300, 500]);
    const xs = [a];
    let beda = d;
    while (xs[xs.length - 1] <= batas) { xs.push(xs[xs.length - 1] + beda); beda *= k; }
    const nilai = xs[xs.length - 1];
    const tampak = xs.slice(0, 4);
    if (xs.length < 6) return null;
    const sebelum = xs[xs.length - 2];
    // Dua salah baca pola selisih pada empat suku yang tampak, masing-masing diteruskan sampai melewati batas.
    const s3 = tampak[3] - tampak[2], s2 = tampak[2] - tampak[1];
    let tetap = tampak[3];
    while (tetap <= batas) tetap += s3;
    let naik = tampak[3], bedaNaik = s3;
    while (naik <= batas) { bedaNaik += s3 - s2; naik += bedaNaik; }
    let kaliSuku = tampak[3];
    while (kaliSuku <= batas) kaliSuku *= k;
    return drafAngka({
      stem: [p(`Suku pertama pada barisan ${baris(tampak)}, … yang lebih besar dari ${batas} adalah …`)],
      nilai,
      salah: [
        { n: sebelum, alasan: `bilangan itu belum melewati ${batas}` },
        { n: nilai + beda, alasan: `itu suku sesudah ${fmt(nilai)}, padahal ${fmt(nilai)} sudah lebih besar dari ${batas}` },
        { n: tetap, alasan: `selisih terakhir ${s3} dianggap tetap, padahal selisihnya dikali ${k}` },
        { n: naik, alasan: `selisih dianggap selalu bertambah ${s3 - s2}, padahal selisihnya dikali ${k}` },
        { n: kaliSuku, alasan: `sukunya yang dikali ${k} mulai dari ${tampak[3]}, padahal yang dikali ${k} adalah selisihnya` },
        ...kurangTeliti(nilai),
      ],
      konsep: `Selisih antarsuku dikali ${k}, lalu barisan diteruskan sampai melewati batas.`,
      langkah: [`Barisan lengkapnya ${baris(xs)}.`, `Suku pertama yang melewati ${batas} adalah ${nilai}.`],
    });
  },
  periksa(s) {
    const t = /barisan ([^…]*)…/.exec(teksStem(s))![1].split(',').map((x) => Number(x.trim())).filter((x) => !Number.isNaN(x) && x > 0);
    const batas = Number(/lebih besar dari (\d+)/.exec(teksStem(s))![1]);
    const k = (t[3] - t[2]) / (t[2] - t[1]);
    let u = t[3], b = t[3] - t[2];
    while (u <= batas) { b *= k; u += b; }
    return cocok(s, u);
  },
});

const jumlahBertanda = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-jumlah-bertanda', kapasitas: 80,
  buat(r, t) {
    const langkah = r.pick([1, 2, 3]);
    const n = r.pick(t === 'mudah' ? [10, 20] : [20, 30, 40, 50, 60]);
    const suku = (i: number) => (i % 2 === 0 ? 1 : -1) * (i + 1) * langkah;
    const nilai = (-n / 2) * langkah;
    return drafAngka({
      stem: [p(`Jumlah ${n} suku pertama barisan ${[0, 1, 2, 3, 4].map((i) => fmt(suku(i))).join(', ')}, … adalah …`)],
      nilai,
      salah: [
        { n: -nilai, alasan: 'tanda hasil terbalik' },
        { n: nilai - langkah, alasan: 'banyak pasangan terhitung satu lebih banyak' },
        { n: nilai + langkah, alasan: 'banyak pasangan terhitung satu lebih sedikit' },
        { n: -nilai + langkah, alasan: 'tanda hasil terbalik dan banyak pasangan terhitung satu lebih banyak' },
      ],
      konsep: 'Kelompokkan suku berpasangan; setiap pasangan bernilai sama.',
      langkah: [`Setiap dua suku berurutan berjumlah −${langkah}.`, `Ada ${n / 2} pasangan, sehingga jumlahnya ${n / 2} × (−${langkah}) = ${fmt(nilai)}.`],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const n = Number(/Jumlah (\d+) suku/.exec(t)![1]);
    const langkah = Number(/barisan (\d+)/.exec(t)![1]);
    let total = 0;
    for (let i = 1; i <= n; i++) total += (i % 2 === 1 ? 1 : -1) * i * langkah;
    return cocok(s, total);
  },
});

const pecahanSelang = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-pecahan-selang', tingkat: ['sedang', 'sulit'], kapasitas: 100,
  buat(r) {
    const a = r.pick([2, 3, 4, 5, 6, 8]), b = r.pick([2, 3, 4, 5]);
    const u = r.pick([2, 3]), v = r.pick([2, 3, 4]);
    const nilai = (v * v * v) / b;
    const xs = [1 / a, 1 / b, u / a, v / b, (u * u) / a, (v * v) / b, (u * u * u) / a];
    const tampil = xs.map(mpDari).join(', ');
    return drafAngka({
      stem: [p(`Bilangan berikutnya pada barisan ${tampil}, … adalah …`)],
      nilai,
      tampil: mpDari,
      salah: [
        { n: xs[6] * u, alasan: `larik suku urutan ganjil yang diteruskan dengan kali ${u}, padahal gilirannya larik suku urutan genap` },
        { n: (v * v * u) / b, alasan: `pengali larik suku urutan ganjil, yaitu ${u}, dipakai untuk larik suku urutan genap` },
        { n: (2 * v * v - v) / b, alasan: `larik suku urutan genap dianggap bertambah tetap ${mpDari((v * v - v) / b)}, padahal dikali ${v}` },
        { n: v / b, alasan: `suku urutan genap terakhir dibagi ${v}, padahal seharusnya dikali ${v}` },
        { n: xs[6] * v, alasan: `suku terakhir barisan dikali ${v}, padahal suku itu milik larik suku urutan ganjil` },
        { n: nilai * v, alasan: `larik suku urutan genap dikali ${v} dua kali, sehingga yang didapat suku urutan genap sesudah bilangan yang ditanyakan` },
      ],
      konsep: 'Suku urutan ganjil (suku ke-1, 3, 5, …) dan suku urutan genap (suku ke-2, 4, 6, …) masing-masing dikali bilangan tetap.',
      langkah: [`Suku urutan ganjil dikali ${u}.`, `Suku urutan genap dikali ${v}, sehingga suku berikutnya ${mpDari((v * v) / b)} × ${v} = ${mpDari(nilai)}.`],
    });
  },
  periksa(s) {
    const r = /barisan (.*), … adalah/.exec(teksStem(s))![1];
    const x = [...r.matchAll(/\$([^$]+)\$/g)].map((v) => nilaiLatex(v[1]));
    return cocok(s, x[5] * (x[5] / x[3]));
  },
});

// ---------- Matriks deret ----------

function tabel(baris2: (number | string)[][]): Blok {
  return { t: 'tabel', kepala: false, baris: baris2.map((b) => b.map((x) => (typeof x === 'number' ? fmt(x) : x))) };
}
const STEM_MATRIKS = 'Manakah bilangan yang dapat melengkapi bagian yang kosong pada susunan berikut?';
const selMatriks = (s: Soal) => {
  const t = s.stem.find((b) => b.t === 'tabel');
  return t && t.t === 'tabel' ? t.baris.map((b) => b.map((x) => (x === '?' ? NaN : Number(x.replace(/\./g, '').replace('−', '-'))))) : [];
};

/** Salah baca matriks: baris terakhir diteruskan mendatar dengan selisih tetap. */
const bacaMendatar = (g: number[][], padahal: string) => ({
  // Baris dengan dua bilangan sama tidak punya selisih untuk diteruskan.
  n: g[3][1] === g[3][0] ? NaN : 2 * g[3][1] - g[3][0],
  alasan: `baris terakhir dibaca mendatar: selisih dari ${fmt(g[3][0])} ke ${fmt(g[3][1])} diteruskan ke kolom ketiga, padahal ${padahal}`,
});
const ubah = (x: number) => (x > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(x);

const matriksTambah = famili({
  ...dasar, submateri: 'matriks-deret', id: 'matriks-tambah', kapasitas: 400,
  buat(r) {
    const d1 = r.int(2, 4), turun = r.next() < 0.3;
    const a = r.int(3, 9), b = r.int(9, 18), c = r.int(19, 32);
    const beda = [d1, d1 * 2, d1 * 4].map((x) => (turun ? -x : x));
    const mula = turun ? [a + 12, b + 24, c + 48] : [a, b, c];
    const g = [0, 1, 2, 3].map((i) => mula.map((x, j) => x + i * beda[j]));
    const nilai = g[3][2];
    return drafAngka({
      stem: [p(STEM_MATRIKS), tabel(g.map((b2, i) => (i === 3 ? [b2[0], b2[1], '?'] : b2)))],
      nilai,
      salah: [
        { n: g[2][2] + beda[1], alasan: 'kolom ketiga memakai selisih kolom kedua' },
        { n: g[2][2] + beda[0], alasan: 'kolom ketiga memakai selisih kolom pertama' },
        { n: g[3][0] + g[3][1], alasan: 'kolom ketiga dianggap jumlah dua kolom sebelumnya' },
        bacaMendatar(g, 'pola berlaku pada tiap kolom dari atas ke bawah'),
        { n: g[2][2] - beda[2], alasan: `selisih kolom ketiga dibalik arahnya, padahal kolom ketiga ${ubah(beda[2])}` },
        { n: nilai + 1, alasan: 'hasil hitung akhir kurang teliti' },
      ],
      konsep: 'Setiap kolom dibaca dari atas ke bawah dengan selisih tetap.',
      langkah: [`Kolom pertama ${ubah(beda[0])}, kolom kedua ${ubah(beda[1])}, kolom ketiga ${ubah(beda[2])}.`, `Sel kosong: ${g[2][2]} ${beda[2] > 0 ? '+' : '−'} ${Math.abs(beda[2])} = ${nilai}.`],
    });
  },
  periksa(s) {
    const g = selMatriks(s);
    return cocok(s, g[2][2] + (g[2][2] - g[1][2]));
  },
});

const matriksKali = famili({
  ...dasar, submateri: 'matriks-deret', id: 'matriks-kali', kapasitas: 200,
  buat(r) {
    const k = r.pick([2, 3]);
    const a = r.int(5, 15), b = r.int(2, 9), c = r.int(2, 9);
    if (b === c || a === b || a === c) return null;
    const g = [0, 1, 2, 3].map((i) => [a, b, c].map((x) => x * k ** i));
    const nilai = g[3][2];
    return drafAngka({
      stem: [p(STEM_MATRIKS), tabel(g.map((b2, i) => (i === 3 ? [b2[0], b2[1], '?'] : b2)))],
      nilai,
      salah: [
        { n: g[2][2] + (g[2][2] - g[1][2]), alasan: `kolom ketiga dibaca dengan selisih tetap ${fmt(g[2][2] - g[1][2])}, padahal polanya dikali ${k}` },
        { n: g[3][0] + g[3][1], alasan: 'kolom ketiga dianggap jumlah dua kolom sebelumnya' },
        { n: g[2][2] * (k + 1), alasan: `pengali dianggap ${k + 1}, padahal setiap kolom dikali ${k}` },
        bacaMendatar(g, `pola berlaku pada tiap kolom dari atas ke bawah, yaitu dikali ${k}`),
        { n: g[2][2] + k, alasan: `pengali ${k} dipakai sebagai penambah` },
        ...kurangTeliti(nilai),
      ],
      konsep: `Setiap kolom dari atas ke bawah dikali ${k}.`,
      langkah: [`Kolom ketiga: ${g[0][2]}, ${g[1][2]}, ${g[2][2]}.`, `Sel kosong: ${g[2][2]} × ${k} = ${nilai}.`],
    });
  },
  periksa(s) {
    const g = selMatriks(s);
    return cocok(s, g[2][2] * (g[1][0] / g[0][0]));
  },
});

const matriksJumlah = famili({
  ...dasar, submateri: 'matriks-deret', id: 'matriks-jumlah', kapasitas: 400,
  buat(r) {
    const a = r.int(1, 9), b = r.int(1, 7), d1 = r.int(2, 5), d2 = r.int(1, 4);
    if (d1 === d2) return null;
    const g = [0, 1, 2, 3].map((i) => {
      const u = a + i * d1, v = b + i * d2;
      return [u, v, u + v];
    });
    const nilai = g[3][2];
    return drafAngka({
      stem: [p(STEM_MATRIKS), tabel(g.map((b2, i) => (i === 3 ? [b2[0], b2[1], '?'] : b2)))],
      nilai,
      salah: [
        { n: g[3][0] * g[3][1], alasan: 'kolom pertama dan kedua dikalikan, seharusnya dijumlahkan' },
        { n: Math.abs(g[3][0] - g[3][1]), alasan: 'kolom pertama dan kedua dikurangkan' },
        bacaMendatar(g, 'kolom ketiga adalah jumlah dua kolom sebelumnya'),
        { n: g[3][0] + g[2][1], alasan: `bilangan kolom kedua diambil dari baris ketiga, yaitu ${g[2][1]}, bukan ${g[3][1]}` },
        { n: g[2][0] + g[3][1], alasan: `bilangan kolom pertama diambil dari baris ketiga, yaitu ${g[2][0]}, bukan ${g[3][0]}` },
        ...kurangTeliti(nilai),
      ],
      konsep: 'Setiap baris memenuhi hubungan yang sama.',
      langkah: ['Pada setiap baris, kolom ketiga sama dengan jumlah dua kolom sebelumnya.', `Sel kosong: ${g[3][0]} + ${g[3][1]} = ${nilai}.`],
    });
  },
  periksa(s) {
    const g = selMatriks(s);
    return cocok(s, g[3][0] + g[3][1]);
  },
});

// ---------- Deret non-angka ----------

const HURUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const hurufAngka = famili({
  ...dasar, submateri: 'deret-non-angka', id: 'deret-huruf-angka', kapasitas: 200,
  buat(r) {
    const langkah = r.pick([-2, -1, 1, 2]);
    const mulai = langkah > 0 ? r.int(0, 12) : r.int(10, 25);
    const a = r.int(1, 5), k = r.pick([2, 3]);
    const suku = (i: number) => `${HURUF[mulai + i * langkah]}${a * k ** i}`;
    const posisi = r.int(1, 3);
    // Pengecoh lama selalu kembar pada kombinasi ini sehingga tertolak. Penolakan dipertahankan
    // agar seed yang sama tetap menghasilkan soal yang sama dengan paket yang sudah ditelaah.
    if (a === 1 && k === 2 && posisi === 1) return null;
    const xs = [0, 1, 2, 3, 4].map(suku);
    const kunci = xs[posisi];
    const tampil = xs.map((x, i) => (i === posisi ? '__' : x)).join(', ');
    const huruf = HURUF[mulai + posisi * langkah], angkaLalu = a * k ** (posisi - 1);
    return {
      stem: [p(`Suku yang tepat untuk mengisi bagian kosong pada barisan ${tampil} adalah …`)],
      kunci,
      pengecoh: empatPengecoh(kunci, [
        { teks: `${HURUF[mulai + (posisi + 1) * langkah]}${a * k ** posisi}`, alasan: 'hurufnya bergeser satu langkah terlalu jauh' },
        { teks: `${huruf}${a * k ** (posisi + 1)}`, alasan: 'angkanya sudah dikali satu kali lebih banyak' },
        { teks: `${HURUF[mulai + (posisi - 1) * langkah]}${a * k ** posisi}`, alasan: 'hurufnya kurang satu langkah' },
        { teks: `${huruf}${angkaLalu + k}`, alasan: `angka suku sebelumnya, ${angkaLalu}, ditambah ${k}, padahal seharusnya dikali ${k}` },
        { teks: `${huruf}${angkaLalu}`, alasan: `angkanya belum dikali ${k}, masih sama dengan angka suku sebelumnya` },
      ]),
      konsep: 'Huruf dan angka dibaca sebagai dua pola terpisah.',
      langkah: [`Huruf bergerak ${Math.abs(langkah)} langkah ${langkah > 0 ? 'maju' : 'mundur'}.`, `Angka dikali ${k}.`, `Bagian kosong adalah ${kunci}.`],
      bukti: { mulai, langkah, a, k, posisi },
    };
  },
  periksa(s) {
    const r = /barisan (.*) adalah/.exec(teksStem(s))![1].split(', ');
    const i = r.indexOf('__');
    const data = r.map((x) => (x === '__' ? null : { h: HURUF.indexOf(x[0]), n: Number(x.slice(1)) }));
    const ada = data.map((x, j) => (x ? j : -1)).filter((j) => j >= 0);
    const [u, v] = [ada[0], ada[1]];
    const langkah = (data[v]!.h - data[u]!.h) / (v - u);
    const kali = (data[v]!.n / data[u]!.n) ** (1 / (v - u));
    const benar = `${HURUF[data[u]!.h + (i - u) * langkah]}${Math.round(data[u]!.n * kali ** (i - u))}`;
    return teksKunci(s) === benar ? null : `kunci ${teksKunci(s)}, hitung ulang ${benar}`;
  },
});

function romawi(n: number) {
  const peta: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, l] of peta) while (n >= v) { s += l; n -= v; }
  return s;
}
function dariRomawi(s: string) {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  let t = 0;
  for (let i = 0; i < s.length; i++) t += v[s[i]] < (v[s[i + 1]] ?? 0) ? -v[s[i]] : v[s[i]];
  return t;
}

const deretRomawi = famili({
  ...dasar, submateri: 'deret-non-angka', id: 'deret-romawi', kapasitas: 150,
  buat(r, t) {
    const a = r.int(2, t === 'mudah' ? 12 : 30), d = r.int(2, t === 'mudah' ? 4 : 9);
    const xs = [0, 1, 2, 3, 4, 5].map((i) => a + i * d);
    const posisi = r.int(2, 4);
    const tampil = xs.map((x, i) => (i === posisi ? '__' : romawi(x))).join(', ');
    const kunci = romawi(xs[posisi]);
    // Salah tulis nyata: pasangan pengurang (IV, IX, XL, XC) ditulis terbalik. Hanya dipakai bila hasilnya tetap angka Romawi baku.
    const terbalik = [...kunci.matchAll(/IV|IX|XL|XC/g)].map((x) => {
      const balik = x[0][1] + x[0][0];
      const teks = kunci.slice(0, x.index) + balik + kunci.slice(x.index + 2);
      return { teks, alasan: `pasangan ${x[0]} (${dariRomawi(x[0])}) pada ${xs[posisi]} ditulis terbalik menjadi ${balik} (${dariRomawi(balik)}), sehingga yang tertulis ${teks}, yaitu ${dariRomawi(teks)}` };
    }).filter((x) => romawi(dariRomawi(x.teks)) === x.teks);
    return {
      stem: [p(`Bilangan yang tepat untuk mengisi bagian kosong pada barisan ${tampil} adalah …`)],
      kunci,
      pengecoh: empatPengecoh(kunci, [
        { teks: romawi(xs[posisi] + d), alasan: 'itu suku sesudah bagian kosong' },
        { teks: romawi(xs[posisi] - d), alasan: 'itu suku sebelum bagian kosong' },
        ...terbalik,
        { teks: romawi(xs[posisi] + 1), alasan: `selisih dihitung ${d + 1}, padahal selisihnya ${d}, sehingga ${xs[posisi - 1]} + ${d + 1} = ${xs[posisi] + 1}` },
        { teks: romawi(xs[posisi] - 1), alasan: `selisih dihitung ${d - 1}, padahal selisihnya ${d}, sehingga ${xs[posisi - 1]} + ${d - 1} = ${xs[posisi] - 1}` },
      ]),
      konsep: 'Ubah angka Romawi ke angka biasa, cari pola, lalu ubah kembali.',
      langkah: [`Dalam angka biasa: ${xs.map((x, i) => (i === posisi ? '__' : x)).join(', ')}.`, `Selisihnya ${d}, sehingga bagian kosong ${xs[posisi]} = ${romawi(xs[posisi])}.`],
    };
  },
  periksa(s) {
    const r = /barisan (.*) adalah/.exec(teksStem(s))![1].split(', ');
    const i = r.indexOf('__');
    const data = r.map((x) => (x === '__' ? NaN : dariRomawi(x)));
    const d = i >= 2 ? data[1] - data[0] : data[3] - data[2];
    return dariRomawi(teksKunci(s)) === data[0] + i * d ? null : 'angka Romawi salah';
  },
});

export const FAMILI_DERET: Famili[] = [
  selisihDikali, selangTambahKali, duaLarik, tigaLarik, rasioBerulang, bagiTambah, duaBerikutnya, unsurPertama, jumlahBertanda, pecahanSelang,
  matriksTambah, matriksKali, matriksJumlah,
  hurufAngka, deretRomawi,
];
export { m };
