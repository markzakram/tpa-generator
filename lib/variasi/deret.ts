import type { Blok, Soal } from '../types';
import { angkaDari, cocok, drafAngka, famili, fmt, m, mpDari, nilaiLatex, p, sama, teksKunci, teksStem, type Draf, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'deret' };
const baris = (xs: number[]) => xs.map((x) => fmt(x)).join(', ');
const stemDeret = (xs: number[]) => `Bilangan berikutnya pada barisan ${baris(xs)}, … adalah …`;
const angkaBarisan = (s: Soal) => {
  const t = /barisan ([^…]*)…/.exec(teksStem(s))?.[1] ?? '';
  return t.split(',').map((x) => x.trim()).filter(Boolean).map((x) => Number(x.replace(/−/g, '-').replace(/\./g, '')));
};

/** Angka di dalam LaTeX: minus ASCII dan koma desimal `{,}`. */
const L = (n: number) => fmt(n).replace(/−/g, '-').replace(',', '{,}');
/** Seperti L, tetapi bilangan negatif diberi kurung karena berada di belakang operator. */
const Lk = (n: number) => (n < 0 ? `(${L(n)})` : L(n));
/** `a + d` atau `a - |d|` sesuai tanda d. */
const tambahL = (a: number, d: number) => (d < 0 ? `${L(a)} - ${L(-d)}` : `${L(a)} + ${L(d)}`);
/** Satu baris selisih untuk setiap dua suku berurutan. */
const selisihBaris = (xs: number[]) => xs.slice(1).map((x, i) => m(`${L(x)} - ${Lk(xs[i])} = ${L(x - xs[i])}`));
/** Selisih bertanda dalam LaTeX, misalnya `+2` atau `-3`. */
const tandaL = (d: number) => (d >= 0 ? `+${L(d)}` : L(d));
/** Barisan pola selisih, misalnya `$+2, +3, +2, +3$`. */
const polaL = (ds: number[]) => m(ds.map(tandaL).join(', '));
const selisihDari = (xs: number[]) => xs.slice(1).map((x, i) => x - xs[i]);
/** Baris pembuka penyelesaian: suku-suku yang diketahui dalam LaTeX. */
const dik = (xs: string[]) => `Diketahui: ${m(xs.join(', ') + ', \\ldots')}`;
const dikL = (xs: number[]) => dik(xs.map(L));
const SELISIH_SUKU = `Selisih tiap suku (${m('U_{n+1} - U_n')}):`;
const jadi = (apa: string, nilaiLatex: string) => `Jadi, ${apa} adalah ${m(nilaiLatex)}.`;
/** Alasan opsi lain: nilai opsi, hitungan kesalahannya dalam LaTeX, lalu satu klausa singkat. */
const al = (n: number, hitung: string, klausa: string) => `${m(L(n))}: ${m(hitung)}, ${klausa}`;
/** Teks opsi angka sebagai LaTeX tanpa tanda dolar. */
const keL = (teks: string) => (teks.startsWith('$') ? teks.slice(1, -1) : teks.replace(/−/g, '-').replace(',', '{,}'));
/** Alasan cadangan dari pengecohAngka diganti hitungan yang menunjukkan nilainya tidak sesuai pola. */
const CADANGAN = /tidak diperoleh dari langkah hitung yang benar/;
function cadangan(d: Draf | null, hitung: string): Draf | null {
  if (d) d.pengecoh = d.pengecoh.map((x) => (CADANGAN.test(x.alasan)
    ? { ...x, alasan: `${m(keL(x.teks))}: ${m(`${hitung} = ${keL(d.kunci)} \\ne ${keL(x.teks)}`)}, tidak sesuai pola barisan` }
    : x));
  return d;
}

// Pengecoh disusun dari kesalahan nyata lebih dulu. Geseran ±1 hanya cadangan terakhir.
const kurangTeliti = (nilai: number, hitung: string) =>
  [-1, 1].map((g) => ({ n: nilai + g, alasan: al(nilai + g, `${hitung} = ${L(nilai)} \\ne ${L(nilai + g)}`, 'salah hitung pada langkah terakhir') }));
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
    const dif = selisihDari(xs);
    return cadangan(drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[4] + akhir, alasan: al(xs[4] + akhir, `${L(xs[4])} + ${L(akhir)} = ${L(xs[4] + akhir)}`, `selisih terakhir dipakai ulang tanpa dikali ${k}`) },
        { n: xs[4] * k, alasan: al(xs[4] * k, `${L(xs[4])} \\times ${k} = ${L(xs[4] * k)}`, 'yang dikali sukunya, bukan selisihnya') },
        { n: xs[4] + 2 * akhir - sebelumnya, alasan: al(xs[4] + 2 * akhir - sebelumnya, `${L(xs[4])} + (${L(akhir)} + ${L(akhir - sebelumnya)}) = ${L(xs[4] + 2 * akhir - sebelumnya)}`, 'selisih dianggap bertambah tetap') },
        { n: nilai + beda * k, alasan: al(nilai + beda * k, `${L(nilai)} + ${L(beda * k)} = ${L(nilai + beda * k)}`, 'ini suku sesudah bilangan yang ditanyakan') },
        ...kurangTeliti(nilai, `${L(xs[4])} + ${L(beda)}`),
      ],
      konsep: `Bila selisih antarsuku tidak tetap, periksa pola selisihnya. Di sini ${m(`\\text{selisih berikutnya} = \\text{selisih sebelumnya} \\times ${k}`)}.`,
      langkah: [`Selisihnya ${d}, ${d * k}, ${d * k * k}, ${d * k * k * k}.`, `Selisih berikutnya ${beda}, sehingga suku berikutnya ${xs[4]} + ${beda} = ${nilai}.`],
      penyelesaian: [
        dikL(xs),
        SELISIH_SUKU,
        ...selisihBaris(xs),
        `Pola selisih: ${polaL(dif)}`,
        `Tiap selisih dikali ${m(String(k))}:`,
        ...dif.slice(1).map((v, i) => m(`${L(dif[i])} \\times ${k} = ${L(v)}`)),
        `Selisih berikutnya: ${m(`${L(akhir)} \\times ${k} = ${L(beda)}`)}`,
        m(`U_6 = ${L(xs[4])} + ${L(beda)} = ${L(nilai)}`),
        jadi('bilangan berikutnya', L(nilai)),
      ],
      bukti: { k },
    }), `${L(xs[4])} + ${L(beda)}`);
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
    return cadangan(drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[5] + tambah, alasan: al(xs[5] + tambah, `${L(xs[5])} + ${tambah} = ${L(xs[5] + tambah)}`, `giliran kali ${k} terlewat`) },
        { n: xs[5] + tambahTerakhir, alasan: al(xs[5] + tambahTerakhir, `${L(xs[5])} + ${tambahTerakhir} = ${L(xs[5] + tambahTerakhir)}`, 'penambah terakhir diulang') },
        { n: xs[5] * (k + 1), alasan: al(xs[5] * (k + 1), `${L(xs[5])} \\times ${k + 1} = ${L(xs[5] * (k + 1))}`, `pengali dianggap naik, padahal tetap ${k}`) },
        { n: nilai + tambah, alasan: al(nilai + tambah, `${L(nilai)} + ${tambah} = ${L(nilai + tambah)}`, 'ini suku sesudah bilangan yang ditanyakan') },
        { n: nilai + 1, alasan: al(nilai + 1, `${L(xs[5])} \\times ${k} = ${L(nilai)} \\ne ${L(nilai + 1)}`, 'salah hitung pada langkah terakhir') },
      ],
      konsep: 'Tambah dan kali berjalan bergantian. Pengalinya tetap, sedangkan penambahnya naik tetap setiap kali muncul.',
      langkah: [`Pola: tambah ${mulai}, kali ${k}, tambah ${mulai + lompat}, kali ${k}, tambah ${tambahTerakhir}.`, `Setelah tambah, gilirannya kali ${k}: ${fmt(xs[5])} × ${k} = ${fmt(nilai)}.`],
      penyelesaian: [
        dikL(xs),
        'Hubungan tiap dua suku:',
        ...xs.slice(1).map((x, i) => (i % 2 === 0 ? m(`${L(x)} - ${L(xs[i])} = ${L(x - xs[i])}`) : m(`${L(x)} : ${L(xs[i])} = ${k}`))),
        `Pola: ${m(`+${mulai}, \\times ${k}, +${mulai + lompat}, \\times ${k}, +${tambahTerakhir}`)}`,
        `Giliran berikutnya ${m(`\\times ${k}`)}:`,
        m(`U_7 = ${L(xs[5])} \\times ${k} = ${L(nilai)}`),
        jadi('bilangan berikutnya', L(nilai)),
      ],
    }), `${L(xs[5])} \\times ${k}`);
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
    const op = kali ? `\\times ${pb}` : `+ ${pb}`;
    const n10 = kali ? nilai * pb : nilai + pb;
    return cadangan(drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[6] + pa, alasan: al(xs[6] + pa, `U_9 = ${L(xs[6])} + ${pa} = ${L(xs[6] + pa)}`, 'ini suku ke-9 dari larik ganjil') },
        kali
          ? { n: xs[5] + (xs[5] - xs[3]), alasan: al(2 * xs[5] - xs[3], `${L(xs[5])} + ${L(xs[5] - xs[3])} = ${L(2 * xs[5] - xs[3])}`, `larik genap dianggap bertambah tetap, padahal dikali ${pb}`) }
          : { n: xs[5] * pb, alasan: al(xs[5] * pb, `${L(xs[5])} \\times ${pb} = ${L(xs[5] * pb)}`, 'penambah dipakai sebagai pengali') },
        kali
          ? { n: xs[5] + pb, alasan: al(xs[5] + pb, `${L(xs[5])} + ${pb} = ${L(xs[5] + pb)}`, 'pengali dipakai sebagai penambah') }
          : { n: xs[5] + pa, alasan: al(xs[5] + pa, `${L(xs[5])} + ${pa} = ${L(xs[5] + pa)}`, 'larik genap memakai penambah larik ganjil') },
        { n: n10, alasan: al(n10, `U_{10} = ${L(nilai)} ${op} = ${L(n10)}`, 'larik genap diteruskan dua kali') },
        kali
          ? { n: xs[5] + pa, alasan: al(xs[5] + pa, `${L(xs[5])} + ${pa} = ${L(xs[5] + pa)}`, 'larik genap memakai penambah larik ganjil') }
          : { n: xs[6] + pb, alasan: al(xs[6] + pb, `${L(xs[6])} + ${pb} = ${L(xs[6] + pb)}`, 'suku terakhir itu milik larik ganjil') },
        ...(kali ? [{ n: xs[6] * pb, alasan: al(xs[6] * pb, `${L(xs[6])} \\times ${pb} = ${L(xs[6] * pb)}`, 'suku terakhir itu milik larik ganjil') }] : []),
        ...kurangTeliti(nilai, `${L(xs[5])} ${op}`),
      ],
      konsep: `Suku ganjil (${m('U_1, U_3, U_5, \\ldots')}) dan suku genap (${m('U_2, U_4, U_6, \\ldots')}) membentuk dua larik. Tiap larik punya pola sendiri.`,
      langkah: [`Larik pertama: ${xs[0]}, ${xs[2]}, ${xs[4]}, ${xs[6]} (tambah ${pa}).`, `Larik kedua: ${xs[1]}, ${xs[3]}, ${xs[5]}, lalu ${fmt(nilai)} (${kali ? `kali ${pb}` : `tambah ${pb}`}).`],
      penyelesaian: [
        dikL(xs),
        `Larik ganjil: ${m(`${L(xs[0])}, ${L(xs[2])}, ${L(xs[4])}, ${L(xs[6])}`)}`,
        ...selisihBaris([xs[0], xs[2], xs[4], xs[6]]),
        `Larik genap: ${m(`${L(xs[1])}, ${L(xs[3])}, ${L(xs[5])}`)}`,
        ...(kali
          ? [m(`${L(xs[3])} : ${L(xs[1])} = ${pb}`), m(`${L(xs[5])} : ${L(xs[3])} = ${pb}`)]
          : selisihBaris([xs[1], xs[3], xs[5]])),
        `Pola: larik ganjil ${m(`+${pa}`)}, larik genap ${m(op)}`,
        m(`U_8 = ${L(xs[5])} ${op} = ${L(nilai)}`),
        jadi('bilangan berikutnya', L(nilai)),
      ],
      caraCepat: 'Jika barisan naik-turun, coba pisahkan menjadi dua atau tiga larik.',
      bukti: { kali, pb },
    }), `${L(xs[5])} ${op}`);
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
    return cadangan(drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: a + 3 * d, alasan: al(a + 3 * d, `${a + 2 * d} + ${d} = ${a + 3 * d}`, 'ini lanjutan larik pertama, bukan larik ketiga') },
        { n: b + 3 * e, alasan: al(b + 3 * e, `${b + 2 * e} + ${e} = ${b + 3 * e}`, 'ini lanjutan larik kedua, bukan larik ketiga') },
        ...(f > 0
          ? [
              { n: c - f, alasan: al(c - f, `U_6 = ${c - f}`, `suku ke-6 diulang tanpa dikurangi ${f}`) },
              { n: c, alasan: al(c, `${c - f} + ${f} = ${c}`, `larik ketiga dianggap naik, padahal turun ${f}`) },
              { n: c - 3 * f, alasan: al(c - 3 * f, `${c - f} - 2 \\times ${f} = ${c - 3 * f}`, `dikurangi ${f} dua kali`) },
              { n: c - f - e, alasan: al(c - f - e, `${c - f} - ${e} = ${c - f - e}`, 'memakai selisih larik kedua') },
            ]
          : [
              { n: c + e, alasan: al(c + e, `${c} + ${e} = ${c + e}`, 'memakai selisih larik kedua, padahal larik ketiga tetap') },
              { n: c + d, alasan: al(c + d, `${c} + ${d} = ${c + d}`, 'memakai selisih larik pertama, padahal larik ketiga tetap') },
            ]),
        ...kurangTeliti(nilai, `${c - f} - ${f}`),
      ],
      konsep: `Suku dikelompokkan dengan lompatan tiga: ${m('U_1, U_4, U_7')}; ${m('U_2, U_5, U_8')}; ${m('U_3, U_6, U_9')}. Tiap larik berselisih tetap.`,
      langkah: [`Larik pertama: ${a}, ${a + d}, ${a + 2 * d}.`, `Larik kedua: ${b}, ${b + e}, ${b + 2 * e}.`, `Larik ketiga: ${c}, ${c - f}, lalu ${nilai}.`],
      penyelesaian: [
        dikL(xs),
        `Larik pertama: ${m(`${a}, ${a + d}, ${a + 2 * d}`)}`,
        ...selisihBaris([a, a + d, a + 2 * d]),
        `Larik kedua: ${m(`${b}, ${b + e}, ${b + 2 * e}`)}`,
        ...selisihBaris([b, b + e, b + 2 * e]),
        `Larik ketiga: ${m(`${c}, ${c - f}`)}`,
        ...selisihBaris([c, c - f]),
        m(`U_9 = ${c - f} - ${f} = ${nilai}`),
        jadi('bilangan berikutnya', L(nilai)),
      ],
      bukti: { larik: 3 },
    }), `${c - f} - ${f}`);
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
    return cadangan(drafAngka({
      stem: [p(stemDeret(xs))],
      nilai,
      salah: [
        { n: xs[4] * k1, alasan: al(xs[4] * k1, `${L(xs[4])} \\times ${k1} = ${L(xs[4] * k1)}`, `kali diulang, padahal giliran bagi ${k2}`) },
        { n: xs[4] / k1, alasan: al(xs[4] / k1, `${L(xs[4])} : ${k1} = ${L(xs[4] / k1)}`, `pembagi tertukar, seharusnya ${k2}`) },
        { n: xs[4] - k2, alasan: al(xs[4] - k2, `${L(xs[4])} - ${k2} = ${L(xs[4] - k2)}`, 'dikurangi, bukan dibagi') },
        { n: xs[4] + k1, alasan: al(xs[4] + k1, `${L(xs[4])} + ${k1} = ${L(xs[4] + k1)}`, 'ditambah, bukan dibagi') },
        { n: nilai * k1, alasan: al(nilai * k1, `${L(nilai)} \\times ${k1} = ${L(nilai * k1)}`, 'ini suku sesudah bilangan yang ditanyakan') },
      ],
      konsep: `Suku turun dan naik bergantian karena dua operasi tetap bergantian: ${m(`: ${k2}`)} lalu ${m(`\\times ${k1}`)}.`,
      langkah: [`Polanya bagi ${k2}, kali ${k1}, bagi ${k2}, kali ${k1}.`, `Berikutnya bagi ${k2}: ${fmt(xs[4])} : ${k2} = ${fmt(nilai)}.`],
      penyelesaian: [
        dikL(xs),
        'Hubungan tiap dua suku:',
        ...xs.slice(1).map((x, i) => (i % 2 === 0 ? m(`${L(xs[i])} : ${k2} = ${L(x)}`) : m(`${L(xs[i])} \\times ${k1} = ${L(x)}`))),
        `Pola: ${m(`: ${k2}, \\times ${k1}, : ${k2}, \\times ${k1}`)}`,
        m(`U_6 = ${L(xs[4])} : ${k2} = ${L(nilai)}`),
        jadi('bilangan berikutnya', L(nilai)),
      ],
    }), `${L(xs[4])} : ${k2}`);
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
    return cadangan(drafAngka({
      stem: [p(stemDeret(xs))],
      nilai: akhir,
      salah: [
        { n: c5 + t, alasan: al(c5 + t, `${L(c5)} + ${t} = ${L(c5 + t)}`, `tambah diulang, padahal giliran bagi ${k}`) },
        { n: c5 - k, alasan: al(c5 - k, `${L(c5)} - ${k} = ${L(c5 - k)}`, 'dikurangi, bukan dibagi') },
        { n: c5 * k, alasan: al(c5 * k, `${L(c5)} \\times ${k} = ${L(c5 * k)}`, 'dikali, bukan dibagi') },
        { n: akhir + t, alasan: al(akhir + t, `${L(akhir)} + ${t} = ${L(akhir + t)}`, 'ini suku sesudah bilangan yang ditanyakan') },
        { n: Number.isInteger(c5 / t) ? c5 / t : NaN, alasan: al(c5 / t, `${L(c5)} : ${t} = ${L(c5 / t)}`, `pembagi tertukar dengan penambah, seharusnya ${k}`) },
      ],
      konsep: `Operasi bagi dan tambah muncul bergantian dengan bilangan tetap: ${m(`: ${k}`)} lalu ${m(`+${t}`)}.`,
      langkah: [`Polanya bagi ${k}, tambah ${t}, bagi ${k}, tambah ${t}.`, `Berikutnya bagi ${k}: ${c5} : ${k} = ${akhir}.`],
      penyelesaian: [
        dikL(xs),
        'Hubungan tiap dua suku:',
        m(`${L(c1)} : ${k} = ${L(c2)}`),
        m(`${L(c2)} + ${t} = ${L(c3)}`),
        m(`${L(c3)} : ${k} = ${L(c4)}`),
        m(`${L(c4)} + ${t} = ${L(c5)}`),
        `Pola: ${m(`: ${k}, +${t}, : ${k}, +${t}`)}`,
        m(`U_6 = ${L(c5)} : ${k} = ${L(akhir)}`),
        jadi('bilangan berikutnya', L(akhir)),
      ],
    }), `${L(c5)} : ${k}`);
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
    /** Alasan pasangan: nilai opsi, dua hitungannya, lalu satu klausa. */
    const alPasang = (x0: number, dx: number, dy: number, klausa: string) =>
      `${m(`${L(x0 + dx)}, ${L(x0 + dx + dy)}`)}: ${m(`${L(x0)} + ${dx} = ${L(x0 + dx)}`)} dan ${m(`${L(x0 + dx)} + ${dy} = ${L(x0 + dx + dy)}`)}, ${klausa}`;
    return {
      stem: [p(`Dua bilangan berikutnya pada barisan ${baris(xs)}, … adalah …`)],
      kunci: pasang(c, d),
      pengecoh: empatPengecoh(pasang(c, d), [
        { teks: pasang(xs[5] + u, xs[5] + u + v), alasan: alPasang(xs[5], u, v, `urutan selisih tertukar, padahal selisih terakhir sudah ${m(`+${u}`)}`) },
        { teks: pasang(xs[5] + v, xs[5] + 2 * v), alasan: alPasang(xs[5], v, v, `selisih ${m(`+${v}`)} dipakai dua kali`) },
        { teks: pasang(xs[5] + u, xs[5] + 2 * u), alasan: alPasang(xs[5], u, u, `selisih ${m(`+${u}`)} dipakai dua kali`) },
        { teks: pasang(d, d + v), alasan: alPasang(c, u, v, `suku ketujuh ${m(L(c))} terlewat`) },
      ]),
      konsep: 'Selisih antarsuku bergantian antara dua nilai. Selisih terakhir menentukan selisih yang mendapat giliran berikutnya.',
      langkah: [`Selisihnya +${u}, +${v}, +${u}, +${v}, +${u}.`, `Berikutnya +${v} dan +${u}: ${c} dan ${d}.`],
      penyelesaian: [
        dikL(xs),
        SELISIH_SUKU,
        ...selisihBaris(xs),
        `Pola selisih: ${polaL(selisihDari(xs))}`,
        m(`U_7 = ${L(xs[5])} + ${v} = ${L(c)}`),
        m(`U_8 = ${L(c)} + ${u} = ${L(d)}`),
        `Jadi, dua bilangan berikutnya adalah ${m(L(c))} dan ${m(L(d))}.`,
      ],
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
    // Baris lanjutan: setiap suku sesudah suku keempat, dengan selisih yang dikali k.
    const lanjut = xs.slice(4).map((x, j) => {
      const i = j + 4, dl = x - xs[i - 1], dlLalu = xs[i - 1] - xs[i - 2];
      return m(`U_${i + 1} = ${L(xs[i - 1])} + ${L(dlLalu)} \\times ${k} = ${L(xs[i - 1])} + ${L(dl)} = ${L(x)}`);
    });
    return cadangan(drafAngka({
      stem: [p(`Suku pertama pada barisan ${baris(tampak)}, … yang lebih besar dari ${batas} adalah …`)],
      nilai,
      salah: [
        { n: sebelum, alasan: al(sebelum, `${L(sebelum)} \\le ${batas}`, 'belum melewati batas') },
        { n: nilai + beda, alasan: al(nilai + beda, `${L(nilai)} + ${L(beda)} = ${L(nilai + beda)}`, `suku sesudah ${m(L(nilai))}, yang sudah melewati batas`) },
        { n: tetap, alasan: al(tetap, `${L(tetap - s3)} + ${s3} = ${L(tetap)}`, `selisih dianggap tetap ${m(String(s3))}`) },
        { n: naik, alasan: al(naik, `${L(naik - bedaNaik)} + ${bedaNaik} = ${L(naik)}`, `selisih dianggap bertambah tetap ${m(String(s3 - s2))}`) },
        { n: kaliSuku, alasan: al(kaliSuku, `${L(kaliSuku / k)} \\times ${k} = ${L(kaliSuku)}`, 'yang dikali sukunya, bukan selisihnya') },
        ...kurangTeliti(nilai, `${L(sebelum)} + ${L(nilai - sebelum)}`),
      ],
      konsep: `Tentukan pola selisih dari suku yang tampak, di sini ${m(`\\text{selisih berikutnya} = \\text{selisih sebelumnya} \\times ${k}`)}. Teruskan barisan sampai pertama kali melewati batas.`,
      langkah: [`Barisan lengkapnya ${baris(xs)}.`, `Suku pertama yang melewati ${batas} adalah ${nilai}.`],
      penyelesaian: [
        `Diketahui: ${m(tampak.map(L).join(', ') + ', \\ldots')}, batas ${m(String(batas))}`,
        SELISIH_SUKU,
        ...selisihBaris(tampak),
        `Pola selisih: ${polaL(selisihDari(tampak))}, tiap selisih ${m(`\\times ${k}`)}`,
        'Lanjutan barisan:',
        ...lanjut,
        m(`${L(sebelum)} \\le ${batas} < ${L(nilai)}`),
        jadi(`suku pertama yang melewati ${m(String(batas))}`, L(nilai)),
      ],
    }), `${L(sebelum)} + ${L(nilai - sebelum)}`);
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
    const pasangan = n / 2;
    const s = (i: number) => (i + 1) * langkah;
    return cadangan(drafAngka({
      stem: [p(`Jumlah ${n} suku pertama barisan ${[0, 1, 2, 3, 4].map((i) => fmt(suku(i))).join(', ')}, … adalah …`)],
      nilai,
      salah: [
        { n: -nilai, alasan: al(-nilai, `${pasangan} \\times ${langkah} = ${L(-nilai)}`, `nilai pasangan dianggap ${m(`+${langkah}`)}, padahal ${m(`-${langkah}`)}`) },
        { n: nilai - langkah, alasan: al(nilai - langkah, `${pasangan + 1} \\times (-${langkah}) = ${L(nilai - langkah)}`, `banyak pasangan dihitung ${m(String(pasangan + 1))}, bukan ${m(String(pasangan))}`) },
        { n: nilai + langkah, alasan: al(nilai + langkah, `${pasangan - 1} \\times (-${langkah}) = ${L(nilai + langkah)}`, `banyak pasangan dihitung ${m(String(pasangan - 1))}, bukan ${m(String(pasangan))}`) },
        { n: -nilai + langkah, alasan: al(-nilai + langkah, `${pasangan + 1} \\times ${langkah} = ${L(-nilai + langkah)}`, 'tanda dan banyak pasangan sama-sama salah') },
      ],
      konsep: `Kelompokkan suku berpasangan dari depan; setiap pasangan bernilai sama. ${m('S_n = \\text{banyak pasangan} \\times \\text{nilai pasangan}')}.`,
      langkah: [`Setiap dua suku berurutan berjumlah −${langkah}.`, `Ada ${n / 2} pasangan, sehingga jumlahnya ${n / 2} × (−${langkah}) = ${fmt(nilai)}.`],
      penyelesaian: [
        `Diketahui: ${m([0, 1, 2, 3, 4].map((i) => L(suku(i))).join(', ') + ', \\ldots')}, ${m(`n = ${n}`)}`,
        'Kelompokkan tiap dua suku:',
        m(`(${s(0)} - ${s(1)}) + (${s(2)} - ${s(3)}) + \\ldots + (${s(n - 2)} - ${s(n - 1)})`),
        m(`${s(0)} - ${s(1)} = -${langkah}`),
        m(`${s(2)} - ${s(3)} = -${langkah}`),
        m(`${s(n - 2)} - ${s(n - 1)} = -${langkah}`),
        `Banyak pasangan: ${m(`${n} : 2 = ${pasangan}`)}`,
        m(`S_{${n}} = ${pasangan} \\times (-${langkah}) = ${L(nilai)}`),
        jadi(`jumlah ${m(String(n))} suku pertama`, L(nilai)),
      ],
    }), `${pasangan} \\times (-${langkah})`);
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

/** Pecahan sebagai LaTeX tanpa tanda dolar. */
const fr = (n: number) => {
  const s = mpDari(n);
  return s.startsWith('$') ? s.slice(1, -1) : L(n);
};

const pecahanSelang = famili({
  ...dasar, submateri: 'deret-angka', id: 'deret-pecahan-selang', tingkat: ['sedang', 'sulit'], kapasitas: 100,
  buat(r) {
    const a = r.pick([2, 3, 4, 5, 6, 8]), b = r.pick([2, 3, 4, 5]);
    const u = r.pick([2, 3]), v = r.pick([2, 3, 4]);
    const nilai = (v * v * v) / b;
    const xs = [1 / a, 1 / b, u / a, v / b, (u * u) / a, (v * v) / b, (u * u * u) / a];
    const tampil = xs.map(mpDari).join(', ');
    const tengah = `\\frac{${v * v * v}}{${b}}`;
    /** Alasan opsi pecahan: nilai opsi sebagai pecahan, lalu hitungannya. */
    const alF = (n: number, hitung: string, klausa: string) => `${m(fr(n))}: ${m(`${hitung} = ${fr(n)}`)}, ${klausa}`;
    return cadangan(drafAngka({
      stem: [p(`Bilangan berikutnya pada barisan ${tampil}, … adalah …`)],
      nilai,
      tampil: mpDari,
      salah: [
        { n: xs[6] * u, alasan: alF(xs[6] * u, `${fr(xs[6])} \\times ${u}`, 'ini lanjutan larik ganjil, bukan larik genap') },
        { n: (v * v * u) / b, alasan: alF((v * v * u) / b, `${fr(xs[5])} \\times ${u}`, 'memakai pengali larik ganjil') },
        { n: (2 * v * v - v) / b, alasan: alF((2 * v * v - v) / b, `${fr(xs[5])} + ${fr((v * v - v) / b)}`, `larik genap dianggap bertambah tetap, padahal dikali ${v}`) },
        { n: v / b, alasan: alF(v / b, `${fr(xs[5])} : ${v}`, 'dibagi, bukan dikali') },
        { n: xs[6] * v, alasan: alF(xs[6] * v, `${fr(xs[6])} \\times ${v}`, 'suku terakhir itu milik larik ganjil') },
        { n: nilai * v, alasan: alF(nilai * v, `${fr(nilai)} \\times ${v}`, 'larik genap dikali dua kali') },
      ],
      konsep: `Suku ganjil (${m('U_1, U_3, U_5, \\ldots')}) dan suku genap (${m('U_2, U_4, U_6, \\ldots')}) membentuk dua larik. Tiap larik dikali bilangan tetap yang berbeda.`,
      langkah: [`Suku urutan ganjil dikali ${u}.`, `Suku urutan genap dikali ${v}, sehingga suku berikutnya ${mpDari((v * v) / b)} × ${v} = ${mpDari(nilai)}.`],
      penyelesaian: [
        dik(xs.map(fr)),
        `Larik ganjil: ${m([0, 2, 4, 6].map((i) => fr(xs[i])).join(', '))}`,
        ...[0, 2, 4].map((i) => m(`${fr(xs[i])} \\times ${u} = ${fr(xs[i + 2])}`)),
        `Larik genap: ${m([1, 3, 5].map((i) => fr(xs[i])).join(', '))}`,
        ...[1, 3].map((i) => m(`${fr(xs[i])} \\times ${v} = ${fr(xs[i + 2])}`)),
        `Pola: larik ganjil ${m(`\\times ${u}`)}, larik genap ${m(`\\times ${v}`)}`,
        m(`U_8 = ${fr(xs[5])} \\times ${v} = ${tengah === fr(nilai) ? tengah : `${tengah} = ${fr(nilai)}`}`),
        `Jadi, bilangan berikutnya adalah ${mpDari(nilai)}.`,
      ],
    }), `${fr(xs[5])} \\times ${v}`);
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
const bacaMendatar = (g: number[][]) => ({
  // Baris dengan dua bilangan sama tidak punya selisih untuk diteruskan.
  n: g[3][1] === g[3][0] ? NaN : 2 * g[3][1] - g[3][0],
  alasan: al(2 * g[3][1] - g[3][0], `${L(g[3][1])} + (${L(g[3][1])} - ${Lk(g[3][0])}) = ${L(2 * g[3][1] - g[3][0])}`, 'baris terakhir dibaca mendatar, padahal pola berlaku per kolom'),
});
const ubah = (x: number) => (x > 0 ? 'bertambah ' : 'berkurang ') + Math.abs(x);
/** Label kolom ke-j untuk baris penyelesaian matriks. */
const KOLOM = ['Kolom pertama', 'Kolom kedua', 'Kolom ketiga'];
const JADI_MATRIKS = 'isi sel kosong';
/** Rantai selisih satu kolom dari atas ke bawah, misalnya `$8 - 5 = 11 - 8 = 3$`. */
const rantaiSelisih = (kolom: number[]) => m(kolom.slice(1).map((x, i) => `${L(x)} - ${L(kolom[i])}`).join(' = ') + ` = ${L(kolom[1] - kolom[0])}`);
const rantaiRasio = (kolom: number[]) => m(kolom.slice(1).map((x, i) => `${L(x)} : ${L(kolom[i])}`).join(' = ') + ` = ${L(kolom[1] / kolom[0])}`);
/** Baris yang kolom ketiganya bukan jumlah dua kolom lain, sebagai contoh penyangkal. */
const bukanJumlah = (g: number[][]) => {
  const i = [0, 1, 2].find((j) => g[j][0] + g[j][1] !== g[j][2]) ?? 0;
  return `padahal baris ke-${i + 1}: ${m(`${L(g[i][0])} + ${L(g[i][1])} = ${L(g[i][0] + g[i][1])} \\ne ${L(g[i][2])}`)}`;
};
/** Salah baca: kolom ketiga dianggap jumlah dua kolom sebelumnya. */
const dianggapJumlah = (g: number[][]) => ({
  n: g[3][0] + g[3][1],
  alasan: al(g[3][0] + g[3][1], `${L(g[3][0])} + ${L(g[3][1])} = ${L(g[3][0] + g[3][1])}`, `kolom ketiga dianggap jumlah, ${bukanJumlah(g)}`),
});

const matriksTambah = famili({
  ...dasar, submateri: 'matriks-deret', id: 'matriks-tambah', kapasitas: 400,
  buat(r) {
    const d1 = r.int(2, 4), turun = r.next() < 0.3;
    const a = r.int(3, 9), b = r.int(9, 18), c = r.int(19, 32);
    const beda = [d1, d1 * 2, d1 * 4].map((x) => (turun ? -x : x));
    const mula = turun ? [a + 12, b + 24, c + 48] : [a, b, c];
    const g = [0, 1, 2, 3].map((i) => mula.map((x, j) => x + i * beda[j]));
    const nilai = g[3][2];
    const kolom = (j: number, n: number) => g.slice(0, n).map((b2) => b2[j]);
    return cadangan(drafAngka({
      stem: [p(STEM_MATRIKS), tabel(g.map((b2, i) => (i === 3 ? [b2[0], b2[1], '?'] : b2)))],
      nilai,
      salah: [
        { n: g[2][2] + beda[1], alasan: al(g[2][2] + beda[1], `${tambahL(g[2][2], beda[1])} = ${L(g[2][2] + beda[1])}`, 'memakai selisih kolom kedua') },
        { n: g[2][2] + beda[0], alasan: al(g[2][2] + beda[0], `${tambahL(g[2][2], beda[0])} = ${L(g[2][2] + beda[0])}`, 'memakai selisih kolom pertama') },
        dianggapJumlah(g),
        bacaMendatar(g),
        { n: g[2][2] - beda[2], alasan: al(g[2][2] - beda[2], `${tambahL(g[2][2], -beda[2])} = ${L(g[2][2] - beda[2])}`, 'arah selisih kolom ketiga terbalik') },
        { n: nilai + 1, alasan: al(nilai + 1, `${tambahL(g[2][2], beda[2])} = ${L(nilai)} \\ne ${L(nilai + 1)}`, 'salah hitung pada langkah terakhir') },
      ],
      konsep: `Tiap kolom dibaca dari atas ke bawah dengan selisih tetap: ${m('U_{n+1} = U_n + b')}. Nilai ${m('b')} tiap kolom bisa berbeda.`,
      langkah: [`Kolom pertama ${ubah(beda[0])}, kolom kedua ${ubah(beda[1])}, kolom ketiga ${ubah(beda[2])}.`, `Sel kosong: ${g[2][2]} ${beda[2] > 0 ? '+' : '−'} ${Math.abs(beda[2])} = ${nilai}.`],
      penyelesaian: [
        `Selisih tiap kolom (${m('U_{n+1} - U_n')}):`,
        `${KOLOM[0]}: ${rantaiSelisih(kolom(0, 4))}`,
        `${KOLOM[1]}: ${rantaiSelisih(kolom(1, 4))}`,
        `${KOLOM[2]}: ${rantaiSelisih(kolom(2, 3))}`,
        `Sel kosong: ${m(`${tambahL(g[2][2], beda[2])} = ${L(nilai)}`)}`,
        jadi(JADI_MATRIKS, L(nilai)),
      ],
    }), tambahL(g[2][2], beda[2]));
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
    const kolom = (j: number, n: number) => g.slice(0, n).map((b2) => b2[j]);
    return cadangan(drafAngka({
      stem: [p(STEM_MATRIKS), tabel(g.map((b2, i) => (i === 3 ? [b2[0], b2[1], '?'] : b2)))],
      nilai,
      salah: [
        { n: g[2][2] + (g[2][2] - g[1][2]), alasan: al(2 * g[2][2] - g[1][2], `${L(g[2][2])} + ${L(g[2][2] - g[1][2])} = ${L(2 * g[2][2] - g[1][2])}`, `kolom dianggap berselisih tetap, padahal dikali ${k}`) },
        dianggapJumlah(g),
        { n: g[2][2] * (k + 1), alasan: al(g[2][2] * (k + 1), `${L(g[2][2])} \\times ${k + 1} = ${L(g[2][2] * (k + 1))}`, `pengali dianggap ${k + 1}, padahal ${k}`) },
        bacaMendatar(g),
        { n: g[2][2] + k, alasan: al(g[2][2] + k, `${L(g[2][2])} + ${k} = ${L(g[2][2] + k)}`, 'pengali dipakai sebagai penambah') },
        ...kurangTeliti(nilai, `${L(g[2][2])} \\times ${k}`),
      ],
      konsep: `Tiap kolom dibaca dari atas ke bawah. Selisihnya tidak tetap, tetapi rasionya tetap: ${m(`U_{n+1} = U_n \\times ${k}`)}.`,
      langkah: [`Kolom ketiga: ${g[0][2]}, ${g[1][2]}, ${g[2][2]}.`, `Sel kosong: ${g[2][2]} × ${k} = ${nilai}.`],
      penyelesaian: [
        `Rasio tiap kolom (${m('U_{n+1} : U_n')}):`,
        `${KOLOM[0]}: ${rantaiRasio(kolom(0, 4))}`,
        `${KOLOM[1]}: ${rantaiRasio(kolom(1, 4))}`,
        `${KOLOM[2]}: ${rantaiRasio(kolom(2, 3))}`,
        `Sel kosong: ${m(`${L(g[2][2])} \\times ${k} = ${L(nilai)}`)}`,
        jadi(JADI_MATRIKS, L(nilai)),
      ],
    }), `${L(g[2][2])} \\times ${k}`);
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
    const contoh = `padahal baris pertama ${m(`${L(g[0][0])} + ${L(g[0][1])} = ${L(g[0][2])}`)}`;
    const besar = Math.max(g[3][0], g[3][1]), kecil = Math.min(g[3][0], g[3][1]);
    return cadangan(drafAngka({
      stem: [p(STEM_MATRIKS), tabel(g.map((b2, i) => (i === 3 ? [b2[0], b2[1], '?'] : b2)))],
      nilai,
      salah: [
        { n: g[3][0] * g[3][1], alasan: al(g[3][0] * g[3][1], `${L(g[3][0])} \\times ${L(g[3][1])} = ${L(g[3][0] * g[3][1])}`, contoh) },
        { n: Math.abs(g[3][0] - g[3][1]), alasan: al(besar - kecil, `${L(besar)} - ${L(kecil)} = ${L(besar - kecil)}`, contoh) },
        bacaMendatar(g),
        { n: g[3][0] + g[2][1], alasan: al(g[3][0] + g[2][1], `${L(g[3][0])} + ${L(g[2][1])} = ${L(g[3][0] + g[2][1])}`, `kolom kedua diambil dari baris ketiga, bukan ${m(L(g[3][1]))}`) },
        { n: g[2][0] + g[3][1], alasan: al(g[2][0] + g[3][1], `${L(g[2][0])} + ${L(g[3][1])} = ${L(g[2][0] + g[3][1])}`, `kolom pertama diambil dari baris ketiga, bukan ${m(L(g[3][0]))}`) },
        ...kurangTeliti(nilai, `${L(g[3][0])} + ${L(g[3][1])}`),
      ],
      konsep: `Tiap baris memenuhi hubungan yang sama antarkolom. Di sini ${m('\\text{kolom 3} = \\text{kolom 1} + \\text{kolom 2}')}.`,
      langkah: ['Pada setiap baris, kolom ketiga sama dengan jumlah dua kolom sebelumnya.', `Sel kosong: ${g[3][0]} + ${g[3][1]} = ${nilai}.`],
      penyelesaian: [
        'Hubungan kolom tiap baris:',
        ...[0, 1, 2].map((i) => m(`${L(g[i][0])} + ${L(g[i][1])} = ${L(g[i][2])}`)),
        `Baris keempat: ${m(`${L(g[3][0])} + ${L(g[3][1])} = ${L(nilai)}`)}`,
        `Periksa lewat kolom: ${m(`${L(g[2][2])} + (${d1} + ${d2}) = ${L(nilai)}`)}, sesuai`,
        jadi(JADI_MATRIKS, L(nilai)),
      ],
    }), `${L(g[3][0])} + ${L(g[3][1])}`);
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
    const no = (i: number) => mulai + i * langkah + 1;
    const hr = (i: number) => HURUF[mulai + i * langkah];
    const angka = (i: number) => a * k ** i;
    const arah = langkah > 0 ? 'maju' : 'mundur';
    // Dua pasang suku berurutan yang keduanya tampak.
    const pasangan = [0, 1, 2, 3].filter((i) => i !== posisi && i + 1 !== posisi);
    return {
      stem: [p(`Suku yang tepat untuk mengisi bagian kosong pada barisan ${tampil} adalah …`)],
      kunci,
      pengecoh: empatPengecoh(kunci, [
        { teks: `${hr(posisi + 1)}${angka(posisi)}`, alasan: `${hr(posisi + 1)}${angka(posisi)}: ${m(`${tambahL(no(posisi), langkah)} = ${no(posisi + 1)} = \\text{${hr(posisi + 1)}}`)}, huruf suku sesudah bagian kosong` },
        { teks: `${huruf}${angka(posisi + 1)}`, alasan: `${huruf}${angka(posisi + 1)}: ${m(`${angka(posisi)} \\times ${k} = ${angka(posisi + 1)}`)}, angka suku sesudah bagian kosong` },
        { teks: `${hr(posisi - 1)}${angka(posisi)}`, alasan: `${hr(posisi - 1)}${angka(posisi)}: ${m(`\\text{${hr(posisi - 1)}} = ${no(posisi - 1)} \\ne ${no(posisi)}`)}, huruf belum digeser ${Math.abs(langkah)} langkah ${arah}` },
        { teks: `${huruf}${angkaLalu + k}`, alasan: `${huruf}${angkaLalu + k}: ${m(`${angkaLalu} + ${k} = ${angkaLalu + k}`)}, angka ditambah, bukan dikali` },
        { teks: `${huruf}${angkaLalu}`, alasan: `${huruf}${angkaLalu}: ${m(`${angkaLalu} \\ne ${angkaLalu} \\times ${k}`)}, angka belum dikali ${k}` },
      ]),
      konsep: `Huruf dan angka pada tiap suku dibaca sebagai dua pola terpisah. Huruf diubah ke nomor urut: ${m('\\text{A} = 1, \\text{B} = 2, \\ldots')}.`,
      langkah: [`Huruf bergerak ${Math.abs(langkah)} langkah ${arah}.`, `Angka dikali ${k}.`, `Bagian kosong adalah ${kunci}.`],
      penyelesaian: [
        `Diketahui: ${m(`\\text{${tampil.replace('__', '?')}}`)}`,
        `Nomor huruf: ${m([0, 1, 2, 3, 4].map((i) => (i === posisi ? '?' : `\\text{${hr(i)}} = ${no(i)}`)).join(', '))}`,
        ...pasangan.map((i) => m(`${no(i + 1)} - ${no(i)} = ${langkah}`)),
        `Huruf kosong: ${m(`${tambahL(no(posisi - 1), langkah)} = ${no(posisi)} = \\text{${huruf}}`)}`,
        `Angka: ${m([0, 1, 2, 3, 4].map((i) => (i === posisi ? '?' : String(angka(i)))).join(', '))}`,
        ...pasangan.map((i) => m(`${angka(i + 1)} : ${angka(i)} = ${k}`)),
        `Angka kosong: ${m(`${angkaLalu} \\times ${k} = ${angka(posisi)}`)}`,
        `Periksa: ${m(`${tambahL(no(posisi), langkah)} = ${no(posisi + 1)}`)} dan ${m(`${angka(posisi)} \\times ${k} = ${angka(posisi + 1)}`)}, sesuai`,
        jadi('suku bagian kosong', `\\text{${kunci}}`),
      ],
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
    const x = xs[posisi];
    // Salah tulis nyata: pasangan pengurang (IV, IX, XL, XC) ditulis terbalik. Hanya dipakai bila hasilnya tetap angka Romawi baku.
    const terbalik = [...kunci.matchAll(/IV|IX|XL|XC/g)].map((y) => {
      const balik = y[0][1] + y[0][0];
      const teks = kunci.slice(0, y.index) + balik + kunci.slice(y.index + 2);
      return { teks, alasan: `${teks}: ${m(`\\text{${teks}} = ${dariRomawi(teks)} \\ne ${x}`)}, pasangan ${y[0]} ditulis terbalik menjadi ${balik}` };
    }).filter((y) => romawi(dariRomawi(y.teks)) === y.teks);
    const puluh = x - (x % 10), satu = x % 10;
    const uraian = puluh && satu
      ? `${x} = ${puluh} + ${satu} = \\text{${romawi(puluh)}} + \\text{${romawi(satu)}} = \\text{${kunci}}`
      : `${x} = \\text{${kunci}}`;
    // Pasangan suku berurutan yang keduanya tampak.
    const pasangan = [0, 1, 2, 3, 4].filter((i) => i !== posisi && i + 1 !== posisi);
    const sbl = xs[posisi - 1];
    return {
      stem: [p(`Bilangan yang tepat untuk mengisi bagian kosong pada barisan ${tampil} adalah …`)],
      kunci,
      pengecoh: empatPengecoh(kunci, [
        { teks: romawi(x + d), alasan: `${romawi(x + d)}: ${m(`${x} + ${d} = ${x + d}`)}, ini suku sesudah bagian kosong` },
        { teks: romawi(x - d), alasan: `${romawi(x - d)}: ${m(`${x} - ${d} = ${x - d}`)}, ini suku sebelum bagian kosong` },
        ...terbalik,
        { teks: romawi(x + 1), alasan: `${romawi(x + 1)}: ${m(`${sbl} + ${d + 1} = ${x + 1}`)}, selisih dihitung ${d + 1}, bukan ${d}` },
        { teks: romawi(x - 1), alasan: `${romawi(x - 1)}: ${m(`${sbl} + ${d - 1} = ${x - 1}`)}, selisih dihitung ${d - 1}, bukan ${d}` },
      ]),
      konsep: 'Ubah angka Romawi ke angka biasa, cari selisihnya, lalu ubah hasilnya kembali ke angka Romawi.',
      langkah: [`Dalam angka biasa: ${xs.map((y, i) => (i === posisi ? '__' : y)).join(', ')}.`, `Selisihnya ${d}, sehingga bagian kosong ${x} = ${romawi(x)}.`],
      penyelesaian: [
        `Diketahui: ${m(xs.map((y, i) => (i === posisi ? '?' : `\\text{${romawi(y)}}`)).join(', '))}`,
        `Dalam angka biasa: ${m(xs.map((y, i) => (i === posisi ? '?' : String(y))).join(', '))}`,
        ...pasangan.map((i) => m(`${xs[i + 1]} - ${xs[i]} = ${d}`)),
        `Bagian kosong: ${m(`${sbl} + ${d} = ${x}`)}`,
        `Periksa: ${m(`${x} + ${d} = ${xs[posisi + 1]}`)}, sesuai`,
        `Ubah ke Romawi: ${m(uraian)}`,
        jadi('bilangan bagian kosong', `\\text{${kunci}}`),
      ],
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
