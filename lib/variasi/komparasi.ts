import type { Rng } from '../rng';
import type { Soal } from '../types';
import { angkaDari, benarkah, cocok, drafAngka, famili, fmt, fpb, m, mp, nilaiLatex, p, pecahan, satuBenar, teksKunci, teksStem, type Draf, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'komparasi' };
type Nilai = Record<string, number>;

const tulisNilai = (c: Nilai) => Object.entries(c).map(([k, v]) => `${k} = ${fmt(v)}`).join(', ');

/** Memilih satu pernyataan yang selalu benar dan empat yang tidak; alasan memakai contoh penyangkal. */
function drafPernyataan(r: Rng, a: { stem: string; kandidat: string[]; contoh: Nilai[]; konsep: string; langkah: (kunci: string) => string[]; jebakan?: string; caraCepat?: string; kunciWajib?: string }): Draf | null {
  const bm = (e: string) => m(e);
  const benar = a.kandidat.filter((e) => a.contoh.every((c) => benarkah(e, c)));
  const salah = a.kandidat.filter((e) => !benar.includes(e));
  if (benar.length === 0 || salah.length < 4) return null;
  const kunci = a.kunciWajib ?? r.pick(benar);
  return {
    stem: [p(a.stem)],
    kunci: bm(kunci),
    pengecoh: r.shuffle(salah).slice(0, 4).map((e) => {
      const lawan = a.contoh.find((c) => !benarkah(e, c))!;
      return { teks: bm(e), alasan: `pernyataan ini gagal, misalnya pada ${m(tulisNilai(lawan))}` };
    }),
    konsep: a.konsep,
    langkah: a.langkah(bm(kunci)),
    jebakan: a.jebakan,
    caraCepat: a.caraCepat,
  };
}

// ---------- Perbandingan kuantitatif ----------

const bandingPecahan = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-banding-pecahan', kapasitas: 300,
  buat(r, t) {
    const batas = t === 'mudah' ? 12 : t === 'sedang' ? 24 : 40;
    const q1 = r.int(5, batas), q2 = r.int(5, batas);
    const p1 = r.int(1, q1 - 1), p2 = r.int(1, q2 - 1);
    if (p1 * q2 === p2 * q1) return null;
    const [X, Y] = [p1 / q1, p2 / q2];
    const kunci = X > Y ? 'x > y' : 'x < y';
    return {
      stem: [p(`Jika ${m(`x = \\frac{${p1}}{${q1}}`)} dan ${m(`y = \\frac{${p2}}{${q2}}`)}, maka …`)],
      kunci: m(kunci),
      pengecoh: [
        { teks: m(X > Y ? 'x < y' : 'x > y'), alasan: 'arah perbandingan terbalik' },
        { teks: m('x = y'), alasan: 'kedua pecahan tidak bernilai sama' },
        { teks: m('x + y > 2'), alasan: 'dua pecahan yang masing-masing kurang dari 1 berjumlah kurang dari 2' },
        { teks: m('x - y > 1'), alasan: 'selisih dua pecahan positif yang kurang dari 1 selalu kurang dari 1' },
      ],
      konsep: 'Dua pecahan dibandingkan dengan menyamakan penyebut atau kali silang.',
      langkah: [`Kali silang: ${p1} × ${q2} = ${p1 * q2} dan ${p2} × ${q1} = ${p2 * q1}.`, `Karena ${Math.max(p1 * q2, p2 * q1)} lebih besar, maka ${m(kunci)}.`],
      caraCepat: 'Kali silang lebih cepat daripada mencari KPK.',
    };
  },
  periksa(s) {
    const g = /x = \\frac\{(\d+)\}\{(\d+)\}\$ dan \$y = \\frac\{(\d+)\}\{(\d+)\}/.exec(teksStem(s))!;
    return satuBenar(s, [{ x: Number(g[1]) / Number(g[2]), y: Number(g[3]) / Number(g[4]) }]);
  },
});

const DOMAIN_X: { teks: string; contoh: number[] }[] = [
  { teks: '0 < x < 1', contoh: [0.1, 0.25, 0.5, 0.75, 0.9] },
  { teks: 'x > 1', contoh: [1.5, 2, 3, 7, 12] },
  { teks: '-1 < x < 0', contoh: [-0.9, -0.5, -0.25, -0.1] },
  { teks: 'x < -1', contoh: [-1.5, -2, -3, -8] },
];
const KANDIDAT_X = ['x^2 < x', 'x^2 > x', 'x^3 < x', 'x^3 > x', '\\frac{1}{x} < x', '\\frac{1}{x} > x', 'x^2 < 1', 'x^2 > 1', 'x^3 > x^2', 'x^3 < x^2'];

const pangkatRentang = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-pangkat-rentang', kapasitas: 40,
  buat(r) {
    const d = r.pick(DOMAIN_X);
    return drafPernyataan(r, {
      stem: `Jika ${m(d.teks)}, maka pernyataan yang selalu benar adalah …`,
      kandidat: KANDIDAT_X,
      contoh: d.contoh.map((x) => ({ x })),
      konsep: 'Perpangkatan dan kebalikan mengubah urutan bilangan, tergantung letak bilangan pada garis bilangan.',
      langkah: (k) => [`Uji beberapa nilai pada rentang ${m(d.teks)}.`, `Yang berlaku pada semua nilai adalah ${k}.`],
      caraCepat: `Uji satu nilai mudah pada rentang itu, misalnya ${m(`x = ${fmt(d.contoh[1])}`)}.`,
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const d = DOMAIN_X.find((x) => t.includes(`$${x.teks}$`))!;
    // Contoh sendiri, bukan contoh pembuat soal.
    const uji = d.teks === '0 < x < 1' ? [0.2, 0.33, 0.6, 0.95] : d.teks === 'x > 1' ? [1.1, 2.5, 4, 20] : d.teks === '-1 < x < 0' ? [-0.95, -0.6, -0.33, -0.2] : [-1.1, -2.5, -4, -20];
    return satuBenar(s, uji.map((x) => ({ x })));
  },
});

const kuadratTanda = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-tanda-pangkat', kapasitas: 12,
  buat(r) {
    const pangkat = r.pick([2, 3]);
    const negatif = r.next() < 0.6;
    const [a, b] = r.pick([['p', 'q'], ['r', 's'], ['u', 'v']]);
    const kandidat = [`${a} < ${b}`, `${a} > ${b}`, `${a} = ${b}`, `${a}${b} > 0`, `${a} + ${b} > 0`, `${a}${b} < 0`, `${a} + ${b} < 0`];
    const contoh = (negatif ? [-1, -2, -3.5, -7] : [1, 2, 3.5, 7]).map((x) => ({ [a]: -(x ** pangkat), [b]: (-x) ** pangkat }));
    const jenis = negatif ? 'negatif' : 'positif';
    const hasil = drafPernyataan(r, {
      stem: `Diketahui ${m(`${a} = -x^${pangkat}`)} dan ${m(`${b} = (-x)^${pangkat}`)}, dengan ${m('x')} bilangan ${jenis}. Maka …`,
      kandidat, contoh,
      konsep: 'Letak tanda minus menentukan apakah tanda ikut dipangkatkan.',
      langkah: (k) => [
        `${m(`-x^${pangkat}`)} berarti ${m(`x^${pangkat}`)} dihitung dulu, baru diberi tanda minus.`,
        `${m(`(-x)^${pangkat}`)} berarti tanda minus ikut dipangkatkan, sehingga hasilnya ${pangkat === 2 ? m('x^2') : m('-x^3')}.`,
        pangkat === 2 ? `Karena ${m('x')} bukan nol, ${m(`${a} < 0 < ${b}`)}. Maka ${k}.` : `Kedua ekspresi bernilai ${m('-x^3')}, sehingga ${k}.`,
      ],
      jebakan: 'Periksa apakah tanda minus ikut dipangkatkan.',
    });
    return hasil;
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /\$(\w) = -x\^(\d)\$ dan \$(\w) = \(-x\)\^\d\$, dengan \$x\$ bilangan (\w+)/.exec(t)!;
    const tanda = g[4] === 'negatif' ? -1 : 1;
    const pkt = Number(g[2]);
    return satuBenar(s, [1.5, 2, 4, 6].map((v) => ({ [g[1]]: -((tanda * v) ** pkt), [g[3]]: (-(tanda * v)) ** pkt })));
  },
});

const persenBanding = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-persen-banding', kapasitas: 60,
  buat(r) {
    const [u, v] = r.pick([[20, 40], [30, 50], [25, 60], [10, 30], [15, 45], [35, 70], [40, 80], [50, 75]]);
    const [A, B, P, Q] = r.pick([['a', 'b', 'p', 'q'], ['m', 'n', 'x', 'y'], ['c', 'd', 'r', 's']]);
    const contoh = [[1, 1], [1, 2], [5, 5], [3, 40], [10, 11], [2, 3]].map(([x, y]) => ({ [A]: x, [B]: y, [P]: (u / 100) * x, [Q]: (v / 100) * y }));
    return drafPernyataan(r, {
      stem: `Jika ${m(`0 < ${A} \\le ${B}`)}, ${m(`${P} = ${u}\\% \\text{ dari } ${A}`)}, dan ${m(`${Q} = ${v}\\% \\text{ dari } ${B}`)}, maka pernyataan yang pasti benar adalah …`,
      kandidat: [`${P} < ${Q}`, `${P} > ${Q}`, `${P} = ${Q}`, `${P}^2 > ${Q}^2`, `${B}${P} > ${A}${Q}`, `${P} + ${Q} < ${A}`],
      contoh,
      kunciWajib: `${P} < ${Q}`,
      konsep: 'Persentase yang lebih kecil dari bilangan yang tidak lebih besar menghasilkan nilai yang lebih kecil.',
      langkah: () => [`Karena ${A} tidak lebih besar dari ${B}, maka ${u}% dari ${A} tidak lebih besar dari ${u}% dari ${B}.`, `Karena ${u}% lebih kecil dari ${v}%, maka ${u}% dari ${B} lebih kecil dari ${v}% dari ${B}.`, `Jadi ${m(`${P} < ${Q}`)}.`],
      jebakan: 'Syarat positif penting. Tanpa syarat itu, kesimpulan ini tidak selalu berlaku.',
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /0 < (\w) \\le (\w)\$, \$(\w) = (\d+)\\% .*?\$, dan \$(\w) = (\d+)\\%/.exec(t)!;
    const [A, B, P, u, Q, v] = [g[1], g[2], g[3], Number(g[4]), g[5], Number(g[6])];
    return satuBenar(s, [[2, 2], [2, 9], [0.5, 30], [7, 8]].map(([x, y]) => ({ [A]: x, [B]: y, [P]: (x * u) / 100, [Q]: (y * v) / 100 })));
  },
});

const rumusPQ = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-rumus-pq', tingkat: ['sedang', 'sulit'], kapasitas: 12,
  sekaliPerPaket: true,
  buat(r) {
    const k = r.pick([1, 2]);
    const [P, Q] = r.pick([['p', 'q'], ['r', 's'], ['u', 'v']]);
    const contoh = [[0.5, 0.5], [1, 1], [3, 3], [10, 2], [0.2, 9], [5, 7]].map(([a, b]) => ({ a, b, [P]: k * a * b, [Q]: a + b }));
    return drafPernyataan(r, {
      stem: `Misalkan ${m('a')} dan ${m('b')} bilangan positif, ${m(`${P} = ${k === 1 ? '' : k}ab`)}, dan ${m(`${Q} = a + b`)}. Maka pernyataan yang pasti benar adalah …`,
      kandidat: [`${P} < ${Q}^2`, `${P} < ${Q}`, `${P} > ${Q}`, `${Q}^2 < ${P} + ${Q}`, `${P}^2 < ${Q}`],
      contoh,
      kunciWajib: `${P} < ${Q}^2`,
      konsep: 'Bandingkan dengan menjabarkan kuadrat jumlah.',
      langkah: () => [`${m(`${Q}^2 = a^2 + 2ab + b^2`)}.`, `Karena ${m('a')} dan ${m('b')} positif, ${m(`${Q}^2 - ${P} = a^2 + ${k === 2 ? '' : 'ab + '}b^2 > 0`)}.`, `Jadi ${m(`${P} < ${Q}^2`)}.`],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /\$(\w) = (\d?)ab\$, dan \$(\w) = a \+ b/.exec(t)!;
    const k = Number(g[2] || 1);
    return satuBenar(s, [[0.3, 0.3], [2, 2], [4, 4], [20, 1], [0.1, 15]].map(([a, b]) => ({ a, b, [g[1]]: k * a * b, [g[3]]: a + b })));
  },
});

const rasioBanding = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-rasio-banding', kapasitas: 100,
  buat(r) {
    const a = r.int(1, 7), b = r.int(1, 7);
    if (a === b) return null;
    const satuan = r.int(2, 10);
    const K = (a + b) * satuan;
    const M = a * satuan, N = b * satuan;
    // Perbandingan ditulis dalam bentuk paling sederhana; jumlah, nilai m, dan nilai n tetap.
    const g = fpb(a, b);
    const [pa, pb] = [a / g, b / g];
    const bagian = g * satuan;
    const kunci = M < N ? 'm < n' : 'm > n';
    const calon = [
      { teks: m(M < N ? 'm > n' : 'm < n'), alasan: 'arah perbandingan terbalik' },
      { teks: m('m = n'), alasan: 'perbandingannya bukan 1 : 1' },
      { teks: m(`m = ${N}`), alasan: `perbandingan dibaca terbalik sehingga nilai ${m('m')} dan ${m('n')} tertukar, padahal ${m(`m = ${pa} \\times ${bagian} = ${M}`)}` },
      { teks: m(`m = ${pa}`), alasan: `angka perbandingan ${pa} dianggap sebagai nilai ${m('m')}, padahal harus dikali nilai satu bagian, yaitu ${bagian}, sehingga ${m(`m = ${M}`)}` },
      { teks: m(`n = ${M}`), alasan: `perbandingan dibaca terbalik sehingga nilai ${m('m')} dan ${m('n')} tertukar, padahal ${m(`n = ${pb} \\times ${bagian} = ${N}`)}` },
    ];
    return {
      stem: [p(`Jika ${m(`m + n = ${K}`)} dan ${m(`m : n = ${pa} : ${pb}`)}, maka pernyataan yang benar adalah …`)],
      kunci: m(kunci),
      pengecoh: calon.filter((c, i) => calon.findIndex((x) => x.teks === c.teks) === i).slice(0, 4),
      konsep: 'Bagi jumlah sesuai perbandingan untuk memperoleh setiap nilai.',
      langkah: [`Satu bagian: ${K} : ${pa + pb} = ${bagian}.`, `Maka ${m(`m = ${pa} \\times ${bagian} = ${M}`)} dan ${m(`n = ${pb} \\times ${bagian} = ${N}`)}.`, `Jadi ${m(kunci)}.`],
    };
  },
  periksa(s) {
    const g = /m \+ n = (\d+)\$ dan \$m : n = (\d+) : (\d+)\$/.exec(teksStem(s))!;
    const [K, a, b] = [Number(g[1]), Number(g[2]), Number(g[3])];
    return satuBenar(s, [{ m: (K * a) / (a + b), n: (K * b) / (a + b) }]);
  },
});

const persenTukar = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-persen-tukar', kapasitas: 120,
  buat(r) {
    const a = r.pick([8, 12, 15, 16, 18, 24, 25, 30, 35, 40]);
    const b = r.pick([20, 28, 32, 36, 45, 48, 50, 60, 64, 75]);
    if (a === b) return null;
    const nilai = (a * b) / 100;
    return {
      stem: [p(`Diketahui P = ${a}% dari ${b} dan Q = ${b}% dari ${a}. Hubungan yang benar adalah …`)],
      kunci: 'P = Q',
      pengecoh: [
        { teks: 'P > Q', alasan: 'keduanya bernilai sama' },
        { teks: 'P < Q', alasan: 'keduanya bernilai sama' },
        { teks: 'P = 2Q', alasan: 'P tidak dua kali Q' },
        { teks: 'Q = 2P', alasan: 'Q tidak dua kali P' },
      ],
      konsep: 'a% dari b sama dengan b% dari a, karena keduanya bernilai a × b : 100.',
      langkah: [`P = ${a} × ${b} : 100 = ${fmt(nilai)}.`, `Q = ${b} × ${a} : 100 = ${fmt(nilai)}.`, 'Jadi P = Q.'],
      caraCepat: 'Perkalian bersifat komutatif, jadi tidak perlu dihitung.',
    };
  },
  periksa(s) {
    const [a, b, c, d] = angkaDari(teksStem(s));
    return (a * b) / 100 === (c * d) / 100 && teksKunci(s) === 'P = Q' ? null : 'P dan Q tidak sama';
  },
});

const akarBanding = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-akar-banding', kapasitas: 300,
  buat(r) {
    const a = r.int(11, 200);
    const akar = Math.sqrt(a);
    if (Number.isInteger(akar)) return null;
    const pembagi = r.pick([2, 3, 4, 5]);
    const q = (Math.round(akar * pembagi) + r.int(-1, 1)) ;
    const Q = q / pembagi;
    if (Math.abs(akar - Q) < 1e-9) return null;
    const P_lebih = akar > Q;
    return {
      stem: [p(`Diketahui ${m(`P = \\sqrt{${a}}`)} dan ${m(`Q = ${pecahan(q, pembagi)}`)}. Hubungan yang benar adalah …`)],
      kunci: P_lebih ? 'P > Q' : 'P < Q',
      pengecoh: [
        { teks: P_lebih ? 'P < Q' : 'P > Q', alasan: 'arah perbandingan terbalik' },
        { teks: 'P = Q', alasan: 'keduanya tidak sama' },
        { teks: 'P = 2Q', alasan: 'P tidak dua kali Q' },
        { teks: 'Q = 2P', alasan: 'Q tidak dua kali P' },
      ],
      konsep: 'Bilangan positif dibandingkan lewat kuadratnya.',
      langkah: [`${m(`P^2 = ${a}`)}.`, `${m(`Q^2 = ${pecahan(q * q, pembagi * pembagi)}`)}.`, `Bandingkan kedua kuadrat, sehingga ${P_lebih ? 'P > Q' : 'P < Q'}.`],
    };
  },
  periksa(s) {
    const g = /P = \\sqrt\{(\d+)\}\$ dan \$Q = ([^$]+)\$/.exec(teksStem(s))!;
    const [P, Q] = [Math.sqrt(Number(g[1])), nilaiLatex(g[2])];
    const benar = teksKunci(s) === (P > Q ? 'P > Q' : 'P < Q');
    return benar ? null : 'arah perbandingan salah';
  },
});

// ---------- Pertidaksamaan ----------

const urutTanda = famili({
  ...dasar, submateri: 'pertidaksamaan', id: 'komparasi-urut-tanda', kapasitas: 40,
  buat(r) {
    const negatif = r.next() < 0.65;
    const [X, Y] = r.pick([['x', 'y'], ['a', 'b'], ['m', 'n']]);
    const pasangan = negatif ? [[-5, -2], [-9, -1], [-3, -2], [-20, -7]] : [[2, 5], [1, 9], [2, 3], [7, 20]];
    const relasiKuadrat = negatif ? '>' : '<';
    const bukti: Record<string, string> = {
      [m(`-${X} > -${Y}`)]: `Kalikan ${m(`${X} < ${Y}`)} dengan −1 untuk membalik arah pertidaksamaan.`,
      [m(`${X}^2 ${relasiKuadrat} ${Y}^2`)]: `Gunakan ${m(`${X}^2 - ${Y}^2 = (${X} - ${Y})(${X} + ${Y})`)}. Faktor pertama negatif dan faktor kedua ${negatif ? 'negatif' : 'positif'}, sehingga selisih kuadratnya ${negatif ? 'positif' : 'negatif'}.`,
      [m(`\\frac{1}{${X}} > \\frac{1}{${Y}}`)]: `Selisih ${m(`\\frac{1}{${X}} - \\frac{1}{${Y}} = \\frac{${Y} - ${X}}{${X}${Y}}`)} positif karena pembilang dan penyebutnya positif.`,
    };
    // Pernyataan yang benar hanya karena tanda kedua bilangan tidak dipakai, sebab tidak memerlukan syarat urutan.
    const tandaSaja = negatif ? [`${X} + ${Y} < 0`] : [`${X} > 0`, `${X} + ${Y} > 0`];
    return drafPernyataan(r, {
      stem: `Diketahui ${m(X)} dan ${m(Y)} bilangan ${negatif ? 'negatif' : 'positif'} dengan ${m(`${X} < ${Y}`)}. Pernyataan yang selalu benar adalah …`,
      kandidat: [`-${X} > -${Y}`, `${X} > ${Y}`, `${X} > 0`, `${X} + ${Y} > 0`, `${X}${Y} < 0`, `${X}^2 < ${Y}^2`, `${X}^2 > ${Y}^2`, `\\frac{1}{${X}} > \\frac{1}{${Y}}`, `\\frac{1}{${X}} < \\frac{1}{${Y}}`, `${X} + ${Y} < 0`].filter((e) => !tandaSaja.includes(e)),
      contoh: pasangan.map(([u, v]) => ({ [X]: u, [Y]: v })),
      konsep: 'Gunakan tanda dan urutan kedua bilangan untuk menentukan hubungan yang selalu berlaku.',
      langkah: (k) => [bukti[k], `Maka ${k} untuk semua nilai yang memenuhi syarat.`],
      caraCepat: 'Satu contoh yang memenuhi syarat cukup untuk menolak opsi yang salah pada contoh itu.',
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /dengan \$(\w) < (\w)\$/.exec(t)!;
    const neg = /negatif/.test(t);
    return satuBenar(s, (neg ? [[-6, -4], [-30, -3], [-1.5, -0.5]] : [[4, 6], [3, 30], [0.5, 1.5]]).map(([u, v]) => ({ [g[1]]: u, [g[2]]: v })));
  },
});

const kebalikanTanda = famili({
  ...dasar, submateri: 'pertidaksamaan', id: 'komparasi-kebalikan', tingkat: ['sedang', 'sulit'], kapasitas: 30,
  buat(r) {
    const negatif = r.next() < 0.65;
    const [X, Y] = r.pick([['x', 'y'], ['p', 'q'], ['a', 'b']]);
    const pasangan = negatif ? [[-2, -5], [-1, -9], [-3, -4], [-0.5, -8]] : [[5, 2], [9, 1], [4, 3], [8, 0.5]];
    // Pernyataan yang benar hanya karena tanda kedua bilangan tidak dipakai, sebab tidak memerlukan syarat urutan.
    const tandaSaja = negatif ? [`${X} + ${Y} < 0`] : [`-${Y} < ${X}`, `${X} + ${Y} > 0`];
    return drafPernyataan(r, {
      stem: `Diketahui ${m(X)} dan ${m(Y)} bilangan ${negatif ? 'negatif' : 'positif'} dengan ${m(`\\frac{1}{${X}} < \\frac{1}{${Y}}`)}. Pernyataan yang selalu benar adalah …`,
      kandidat: [`${X} > ${Y}`, `-${X} < -${Y}`, `${X} < ${Y}`, `-${Y} < ${X}`, `-${X} > -${Y}`, `${X} + ${Y} > 0`, `${X} + ${Y} < 0`, `${X} = ${Y}`].filter((e) => !tandaSaja.includes(e)),
      contoh: pasangan.map(([u, v]) => ({ [X]: u, [Y]: v })),
      konsep: 'Untuk dua bilangan bertanda sama, kebalikannya membalik urutan.',
      langkah: (k) => [
        `${m(X)} dan ${m(Y)} bertanda sama, jadi ${m(`${X}${Y} > 0`)}. Kedua ruas boleh dikali ${m(`${X}${Y}`)} tanpa mengubah arah pertidaksamaan.`,
        `${m(`\\frac{1}{${X}} \\times ${X}${Y} < \\frac{1}{${Y}} \\times ${X}${Y}`)} menjadi ${m(`${Y} < ${X}`)}, atau ${m(`${X} > ${Y}`)}.`,
        k === m(`${X} > ${Y}`) ? `Jadi ${k}.` : `Kalikan kedua ruas ${m(`${X} > ${Y}`)} dengan −1 sehingga arahnya berbalik: ${k}.`,
      ],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /\\frac\{1\}\{(\w)\} < \\frac\{1\}\{(\w)\}/.exec(t)!;
    const neg = /negatif/.test(t);
    return satuBenar(s, (neg ? [[-4, -6], [-0.2, -3], [-7, -30]] : [[6, 4], [3, 0.2], [30, 7]]).map(([u, v]) => ({ [g[1]]: u, [g[2]]: v })));
  },
});

const kuadratKecuali = famili({
  ...dasar, submateri: 'pertidaksamaan', id: 'komparasi-kuadrat-kecuali', kapasitas: 150,
  buat(r) {
    const a = r.int(2, 9), b = r.int(1, 7);
    if (a === b) return null;
    const B = a - b, C = a * b;
    const dalam = r.shuffle(Array.from({ length: a + b + 1 }, (_, i) => i - a)).slice(0, 4);
    if (dalam.length < 4) return null;
    const luar = r.pick([b + r.int(1, 3), -a - r.int(1, 3)]);
    const tanda = B === 0 ? '' : B > 0 ? ` + ${B === 1 ? '' : B}x` : ` - ${B === -1 ? '' : -B}x`;
    return {
      stem: [p(`Semua bilangan berikut memenuhi pertidaksamaan ${m(`x^2${tanda} \\le ${C}`)}, kecuali …`)],
      kunci: fmt(luar),
      pengecoh: dalam.map((x) => ({ teks: fmt(x), alasan: `${fmt(x)} berada pada rentang ${m(`${-a} \\le x \\le ${b}`)}, jadi memenuhi` })),
      konsep: 'Pindahkan semua suku ke satu ruas, faktorkan, lalu tentukan daerah penyelesaian.',
      langkah: [`${m(`(x + ${a})(x - ${b}) \\le 0`)}.`, `Parabola terbuka ke atas, jadi penyelesaiannya ${m(`${-a} \\le x \\le ${b}`)}.`, `Yang berada di luar rentang itu adalah ${fmt(luar)}.`],
      jebakan: 'Soal meminta bilangan yang tidak memenuhi.',
    };
  },
  periksa(s) {
    const g = /x\^2(?: ([+-]) (\d*)x)? \\le (\d+)/.exec(teksStem(s))!;
    const B = g[1] ? (g[1] === '-' ? -1 : 1) * Number(g[2] || 1) : 0;
    const C = Number(g[3]);
    const tidak = s.opsi.map((o) => {
      const x = angkaDari(o.teks!)[0];
      return x * x + B * x > C;
    });
    return tidak.filter(Boolean).length === 1 && tidak[s.kunci] ? null : 'opsi yang tidak memenuhi bukan tepat satu';
  },
});

const linearRentang = famili({
  ...dasar, submateri: 'pertidaksamaan', id: 'komparasi-linear-rentang', kapasitas: 60,
  buat(r) {
    const k = r.int(2, 6), a = r.int(1, 4), b = a + r.int(2, 5);
    const contoh = [a + 0.1, (a + b) / 2, b - 0.1, a + 0.5].map((y) => ({ y, x: y - k }));
    return drafPernyataan(r, {
      stem: `Jika ${m(`x = y - ${k}`)} dan ${m(`${a} < y < ${b}`)}, maka …`,
      kandidat: ['x < y', 'x > y', 'x = 0', 'x > 0', '2x > y', `x = ${b}`, `x < ${a - k}`],
      contoh,
      kunciWajib: 'x < y',
      konsep: 'Selisih dua bilangan yang tetap menentukan urutannya.',
      langkah: () => [`Karena ${m(`x = y - ${k}`)} dan ${k} positif, ${m('x')} selalu lebih kecil dari ${m('y')}.`],
      caraCepat: 'Rentang y tidak perlu dipakai untuk menjawab.',
    });
  },
  periksa(s) {
    const g = /x = y - (\d+)\$ dan \$(\d+) < y < (\d+)/.exec(teksStem(s))!;
    const [k, a, b] = [Number(g[1]), Number(g[2]), Number(g[3])];
    return satuBenar(s, [a + 0.2, a + 0.7, b - 0.3].map((y) => ({ y, x: y - k })));
  },
});

const rantaiABC = famili({
  ...dasar, submateri: 'pertidaksamaan', id: 'komparasi-rantai', tingkat: ['sedang', 'sulit'], kapasitas: 30,
  buat(r) {
    const k = r.pick([2, 3, 4, 5]);
    const contoh = [[4, -1], [8, -20], [20, -5], [1, -0.1]].map(([a, c]) => ({ a, b: a / k, c }));
    return drafPernyataan(r, {
      stem: `Tiga bilangan memenuhi ${m('a > b > c')}. Diketahui pula ${m(`a = ${k}b`)}, bilangan ${m('a')} positif, dan bilangan ${m('c')} negatif. Pernyataan yang pasti benar adalah …`,
      kandidat: ['b > 0', 'b < 0', 'b = 0', `b = ${k}c`, 'b = -c', 'b < c'],
      contoh,
      kunciWajib: 'b > 0',
      konsep: 'Pakai persamaan untuk menyatakan satu variabel dengan variabel lain.',
      langkah: () => [`Dari ${m(`a = ${k}b`)} diperoleh ${m(`b = \\frac{a}{${k}}`)}.`, `Karena ${m('a > 0')}, maka ${m('b > 0')}.`],
    });
  },
  periksa(s) {
    const k = Number(/a = (\d+)b/.exec(teksStem(s))![1]);
    return satuBenar(s, [[6, -2], [10, -50], [3, -0.5]].map(([a, c]) => ({ a, b: a / k, c })));
  },
});

const bagiPositif = famili({
  ...dasar, submateri: 'pertidaksamaan', id: 'komparasi-bagi-positif', tingkat: ['sedang', 'sulit'], kapasitas: 30,
  sekaliPerPaket: true,
  buat(r) {
    const u = r.int(2, 5), v = r.int(2, 5);
    const contoh = [[1, 1], [0.5, 2], [2, 0.5], [3, 1], [1, 3], [0.2, 0.2], [2, 2]].filter(([x, y]) => u * x + v * y > x * y).map(([x, y]) => ({ x, y }));
    return drafPernyataan(r, {
      stem: `Diketahui ${m('x')} dan ${m('y')} bilangan positif dengan ${m(`${u}x + ${v}y > xy`)}. Pernyataan yang pasti benar adalah …`,
      kandidat: [`\\frac{${u}}{y} + \\frac{${v}}{x} > 1`, 'x > 1', 'y > 1', 'xy > 1', '\\frac{1}{xy} > 1', 'xy < 1'],
      contoh,
      kunciWajib: `\\frac{${u}}{y} + \\frac{${v}}{x} > 1`,
      konsep: 'Membagi kedua ruas dengan bilangan positif tidak mengubah tanda.',
      langkah: () => [`Karena ${m('xy > 0')}, bagi kedua ruas dengan ${m('xy')}.`, `${m(`\\frac{${u}x}{xy} + \\frac{${v}y}{xy} > 1`)}.`, `Sederhanakan: ${m(`\\frac{${u}}{y} + \\frac{${v}}{x} > 1`)}.`],
    });
  },
  periksa(s) {
    const g = /(\d+)x \+ (\d+)y > xy/.exec(teksStem(s))!;
    const [u, v] = [Number(g[1]), Number(g[2])];
    const contoh = [[0.7, 1.3], [1.5, 0.4], [2, 3], [0.3, 0.1], [4, 1]].filter(([x, y]) => u * x + v * y > x * y).map(([x, y]) => ({ x, y }));
    return satuBenar(s, contoh);
  },
});

// ---------- Geometri ----------

/** Mengganti nama sisi seperti AB dan sudut seperti \angle C dengan nilainya. */
function ujiGeo(teks: string, nilai: Nilai): boolean {
  let t = teks.replace(/\$/g, '');
  for (const k of Object.keys(nilai).sort((a, b) => b.length - a.length)) t = t.split(k).join(`(${nilai[k]})`);
  return benarkah(t, {});
}

function satuBenarGeo(s: Soal, contoh: Nilai[]): string | null {
  const benar = s.opsi.map((o) => contoh.every((c) => ujiGeo(o.teks ?? '', c)));
  const n = benar.filter(Boolean).length;
  if (n !== 1) return `${n} opsi selalu benar`;
  return benar[s.kunci] ? null : 'kunci bukan opsi yang selalu benar';
}

// Huruf H, N, W, dan X dipakai untuk titik tambahan, jadi tidak boleh menjadi nama titik sudut segitiga.
const SEGITIGA = [['A', 'B', 'C'], ['P', 'Q', 'R'], ['K', 'L', 'M'], ['D', 'E', 'F'], ['S', 'T', 'U'], ['R', 'S', 'T'], ['E', 'F', 'G'], ['J', 'K', 'L'], ['B', 'C', 'D'], ['L', 'M', 'P']];

/** Panjang sisi dari besar sudut, dengan sinus. */
function sisiDariSudut(A: string, B: string, C: string, sudut: [number, number, number]): Nilai {
  const rad = sudut.map((x) => (x * Math.PI) / 180);
  return { [B + C]: Math.sin(rad[0]), [A + C]: Math.sin(rad[1]), [A + B]: Math.sin(rad[2]) };
}

const sudutSisi = famili({
  ...dasar, submateri: 'geometri-komparasi', id: 'komparasi-sudut-sisi', tingkat: ['mudah', 'sedang'], kapasitas: 60,
  buat(r) {
    const [A, B, C] = r.pick(SEGITIGA);
    const [S1, S2] = r.shuffle([A, B, C]).slice(0, 2);
    const lain = [A, B, C].find((x) => x !== S1 && x !== S2)!;
    // Sudut S1 lebih besar dari sudut S2, jadi sisi di depan S1 lebih panjang.
    const dpn1 = `${[S2, lain].sort().join('')}`;
    const dpn2 = `${[S1, lain].sort().join('')}`;
    const sisi3 = `${[S1, S2].sort().join('')}`;
    return {
      stem: [p(`Pada segitiga ${A}${B}${C}, besar sudut ${S1} lebih besar dari besar sudut ${S2}. Pernyataan yang benar adalah …`)],
      kunci: m(`${dpn1} > ${dpn2}`),
      pengecoh: [
        { teks: m(`${dpn1} < ${dpn2}`), alasan: 'arah perbandingan sisi terbalik' },
        { teks: m(`${dpn1} = ${dpn2}`), alasan: 'sisi hanya sama panjang bila sudut di depannya sama besar' },
        { teks: m(`${dpn1} + ${dpn2} < ${sisi3}`), alasan: 'jumlah dua sisi segitiga selalu lebih besar dari sisi ketiga' },
        { teks: m(`${dpn2} + ${sisi3} < ${dpn1}`), alasan: 'jumlah dua sisi segitiga selalu lebih besar dari sisi ketiga' },
      ],
      konsep: 'Sisi di depan sudut yang lebih besar selalu lebih panjang.',
      langkah: [`Sisi di depan sudut ${S1} adalah ${dpn1}.`, `Sisi di depan sudut ${S2} adalah ${dpn2}.`, `Karena sudut ${S1} lebih besar, maka ${m(`${dpn1} > ${dpn2}`)}.`],
    };
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /segitiga (\w)(\w)(\w), besar sudut (\w) lebih besar dari besar sudut (\w)/.exec(t)!;
    const [A, B, C, S1, S2] = g.slice(1);
    const ketiga = [A, B, C].find((x) => x !== S1 && x !== S2)!;
    const besar = [[80, 40], [100, 30], [70, 60], [50, 45]];
    const contoh = besar.map(([u, v]) => {
      const sudut: Record<string, number> = { [S1]: u, [S2]: v, [ketiga]: 180 - u - v };
      const ss = sisiDariSudut(A, B, C, [sudut[A], sudut[B], sudut[C]]);
      const hasil: Nilai = {};
      for (const k of Object.keys(ss)) hasil[k.split('').sort().join('')] = ss[k];
      return hasil;
    });
    return satuBenarGeo(s, contoh);
  },
});

const sisiSudut = famili({
  ...dasar, submateri: 'geometri-komparasi', id: 'komparasi-sisi-sudut', tingkat: ['sedang', 'sulit'], kapasitas: 30,
  buat(r) {
    const [A, B, C] = r.pick(SEGITIGA);
    const k = r.pick([2, 3, 4]);
    const sudut = (a: string) => m(`\\angle ${a}`);
    const urut = (x: string, y: string, z: string) => m(`\\angle ${x} < \\angle ${y} < \\angle ${z}`);
    return {
      stem: [p(`Pada segitiga ${A}${B}${C}, diketahui ${m(`${k}${A}${B} = ${B}${C} < ${A}${C}`)}. Pernyataan yang selalu benar adalah …`)],
      kunci: urut(C, A, B),
      pengecoh: [
        { teks: urut(A, B, C), alasan: `sudut terkecil berada di depan sisi terpendek ${A}${B}` },
        { teks: urut(A, C, B), alasan: `sudut ${C} berada di depan sisi terpendek, jadi paling kecil` },
        { teks: urut(B, A, C), alasan: 'urutan sudut terbalik' },
        { teks: urut(B, C, A), alasan: `sudut ${B} berada di depan sisi terpanjang, jadi paling besar` },
      ],
      konsep: 'Urutan besar sudut mengikuti urutan panjang sisi di depannya.',
      langkah: [`Urutan sisi: ${m(`${A}${B} < ${B}${C} < ${A}${C}`)}.`, `Sudut di depan ${A}${B} adalah ${C}, di depan ${B}${C} adalah ${A}, di depan ${A}${C} adalah ${B}.`, `Jadi ${urut(C, A, B)}.`],
      caraCepat: `Tulis sudut di depan setiap sisi: ${sudut(C)}, ${sudut(A)}, ${sudut(B)}.`,
    };
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /segitiga (\w)(\w)(\w), diketahui \$(\d)\w\w = \w\w < \w\w/.exec(t)!;
    const [A, B, C, k] = [g[1], g[2], g[3], Number(g[4])];
    const ab = 1, bc = k;
    // AC di antara BC dan AB + BC menurut syarat soal dan ketaksamaan segitiga.
    const contoh = [bc + 0.1, bc + 0.5, bc + 0.9].map((ac) => {
      const sudutDi = (depan: number, u: number, v: number) => (Math.acos((u * u + v * v - depan * depan) / (2 * u * v)) * 180) / Math.PI;
      return { [`\\angle ${A}`]: sudutDi(bc, ab, ac), [`\\angle ${B}`]: sudutDi(ac, ab, bc), [`\\angle ${C}`]: sudutDi(ab, bc, ac) };
    });
    return satuBenarGeo(s, contoh);
  },
});

const garisTinggi = famili({
  ...dasar, submateri: 'geometri-komparasi', id: 'komparasi-garis-tinggi', tingkat: ['sedang', 'sulit'], kapasitas: 30,
  buat(r) {
    const [A, B, C] = r.pick(SEGITIGA);
    const D = r.pick(['H', 'N', 'W', 'X']);
    return {
      stem: [p(`Pada segitiga ${A}${B}${C}, titik ${D} berada pada ruas ${A}${C} dan ${B}${D} tegak lurus ${A}${C}. Jika ${m(`${A}${B} < ${B}${C}`)}, maka pernyataan yang selalu benar adalah …`)],
      kunci: m(`${A}${D} < ${D}${C}`),
      pengecoh: [
        { teks: m(`${A}${D} > ${D}${C}`), alasan: 'arah perbandingan terbalik' },
        { teks: m(`${A}${D} = ${D}${C}`), alasan: `kedua bagian hanya sama bila ${A}${B} sama dengan ${B}${C}` },
        { teks: m(`${A}${B} = ${B}${C}`), alasan: `soal menyatakan ${A}${B} lebih pendek dari ${B}${C}` },
        { teks: m(`${A}${C} < ${B}${D}`), alasan: 'tidak selalu benar; bergantung pada tinggi segitiga' },
      ],
      konsep: 'Garis tinggi membagi segitiga menjadi dua segitiga siku-siku, sehingga teorema Pythagoras berlaku.',
      langkah: [`${m(`${A}${B}^2 = ${A}${D}^2 + ${B}${D}^2`)} dan ${m(`${B}${C}^2 = ${D}${C}^2 + ${B}${D}^2`)}.`, `Karena ${m(`${A}${B} < ${B}${C}`)}, maka ${m(`${A}${D}^2 < ${D}${C}^2`)}.`, `Jadi ${m(`${A}${D} < ${D}${C}`)}.`],
    };
  },
  periksa(s) {
    const g = /segitiga (\w)(\w)(\w), titik (\w) berada/.exec(teksStem(s))!;
    const [A, B, C, D] = g.slice(1);
    const contoh = [[1, 3, 2], [2, 5, 0.5], [1, 2, 9], [3, 4, 1]].map(([ad, dc, h]) => ({
      [A + D]: ad, [D + C]: dc, [B + D]: h, [A + C]: ad + dc, [A + B]: Math.hypot(ad, h), [B + C]: Math.hypot(dc, h),
    }));
    return satuBenarGeo(s, contoh);
  },
});

const samaKakiTitik = famili({
  ...dasar, submateri: 'geometri-komparasi', id: 'komparasi-sama-kaki', tingkat: ['sedang', 'sulit'], kapasitas: 30,
  buat(r) {
    const [A, B, C] = r.pick(SEGITIGA);
    const D = r.pick(['H', 'N', 'W', 'X']);
    return {
      stem: [p(`Pada segitiga ${A}${B}${C}, besar sudut ${B} sama dengan besar sudut ${C}, dan ${D} adalah sembarang titik di antara ${B} dan ${C}. Pernyataan yang selalu benar adalah …`)],
      kunci: m(`${A}${C} > ${A}${D}`),
      pengecoh: [
        { teks: m(`${A}${C} < ${A}${D}`), alasan: 'arah perbandingan terbalik' },
        { teks: m(`${B}${D} = ${D}${C}`), alasan: `${D} sembarang, belum tentu titik tengah` },
        { teks: m(`${A}${B} < ${B}${C}`), alasan: 'bergantung pada besar sudut puncak' },
        { teks: m(`${A}${B} > ${B}${C}`), alasan: 'bergantung pada besar sudut puncak' },
      ],
      konsep: 'Segitiga dengan dua sudut alas sama adalah segitiga sama kaki; ruas dari puncak ke alas lebih pendek dari kakinya.',
      langkah: [`Sudut ${B} sama dengan sudut ${C}, jadi ${m(`${A}${B} = ${A}${C}`)}.`, `Titik ${D} berada di antara ${B} dan ${C}, jadi jaraknya ke ${A} lebih pendek dari ${A}${C}.`],
    };
  },
  periksa(s) {
    const g = /segitiga (\w)(\w)(\w), .* dan (\w) adalah sembarang/.exec(teksStem(s))!;
    const [A, B, C, D] = g.slice(1);
    // Puncak di (0, h), alas dari (-w, 0) sampai (w, 0), D di (d, 0).
    const contoh = [[3, 1, 0.5], [3, 1, -0.2], [1, 3, 0.1], [1, 3, 2.5], [2, 2, 1]].map(([h, w, d]) => ({
      [A + B]: Math.hypot(h, w), [A + C]: Math.hypot(h, w), [B + C]: 2 * w, [A + D]: Math.hypot(h, d), [B + D]: d + w, [D + C]: w - d,
    }));
    return satuBenarGeo(s, contoh);
  },
});

const titikRuas = famili({
  ...dasar, submateri: 'geometri-komparasi', id: 'komparasi-titik-ruas', tingkat: ['mudah', 'sedang'], kapasitas: 20,
  buat(r) {
    const [A, B] = r.pick([['A', 'B'], ['K', 'L'], ['M', 'N'], ['R', 'S'], ['C', 'D'], ['E', 'F'], ['G', 'H'], ['U', 'V']]);
    const P = r.pick(['P', 'T', 'X', 'Q', 'Z']);
    return {
      stem: [p(`Titik ${P} berada di antara titik ${A} dan ${B} pada ruas garis ${A}${B}. Pernyataan yang selalu benar adalah …`)],
      kunci: m(`${A}${P} < ${A}${B}`),
      pengecoh: [
        { teks: m(`${B}${P} < ${A}${P}`), alasan: `${P} bisa lebih dekat ke ${A}` },
        { teks: m(`2${B}${P} < ${A}${P}`), alasan: `letak ${P} tidak ditentukan` },
        { teks: m(`${A}${P} = \\frac{${P}${B}}{2}`), alasan: `letak ${P} tidak ditentukan` },
        { teks: m(`${A}${B} < ${A}${P} + ${P}${B}`), alasan: `${A}${P} dan ${P}${B} tepat membentuk ${A}${B}, jadi keduanya sama` },
      ],
      konsep: 'Titik di antara dua ujung membagi ruas menjadi dua bagian yang jumlahnya sama dengan seluruh ruas.',
      langkah: [`${m(`${A}${P} + ${P}${B} = ${A}${B}`)}.`, `Karena ${m(`${P}${B} > 0`)}, maka ${m(`${A}${P} < ${A}${B}`)}.`],
      jebakan: `Soal menegaskan ${P} di antara kedua ujung, jadi ${P} tidak berimpit dengan ${A} atau ${B}.`,
    };
  },
  periksa(s) {
    const g = /Titik (\w) berada di antara titik (\w) dan (\w)/.exec(teksStem(s))!;
    const [P, A, B] = g.slice(1);
    const contoh = [[1, 9], [5, 5], [9, 1], [3, 7]].map(([u, v]) => ({ [A + P]: u, [P + B]: v, [B + P]: v, [A + B]: u + v }));
    return satuBenarGeo(s, contoh);
  },
});

const sisiKetiga = famili({
  ...dasar, submateri: 'geometri-komparasi', id: 'komparasi-sisi-ketiga', kapasitas: 150,
  buat(r) {
    const a = r.int(4, 15), b = r.int(4, 15);
    const bawah = Math.abs(a - b), atas = a + b;
    const mungkin = Array.from({ length: atas - bawah - 1 }, (_, i) => bawah + 1 + i);
    if (mungkin.length < 4) return null;
    const pilih = r.shuffle(mungkin).slice(0, 4);
    const luar = r.pick([atas, atas + r.int(1, 4), ...(bawah > 0 ? [bawah] : [])]);
    return {
      stem: [p(`Dua sisi sebuah segitiga panjangnya ${a === b ? `masing-masing ${a} cm` : `${a} cm dan ${b} cm`}. Bilangan berikut mungkin menjadi panjang sisi ketiga dalam cm, kecuali …`)],
      kunci: fmt(luar),
      pengecoh: pilih.map((x) => ({ teks: fmt(x), alasan: `${x} berada di antara ${bawah} dan ${atas}, jadi mungkin` })),
      konsep: 'Sisi ketiga harus lebih besar dari selisih dan lebih kecil dari jumlah dua sisi lainnya.',
      langkah: [`Selisih: ${bawah}. Jumlah: ${atas}.`, `Sisi ketiga berada di antara ${bawah} dan ${atas}, tidak termasuk kedua batas.`, `Jadi ${fmt(luar)} tidak mungkin.`],
      jebakan: 'Nilai yang tepat sama dengan jumlah dua sisi juga tidak mungkin.',
    };
  },
  periksa(s) {
    const t = teksStem(s);
    const angka = angkaDari(t);
    const [a, b] = /masing-masing/.test(t) ? [angka[0], angka[0]] : angka;
    const tidak = s.opsi.map((o) => {
      const x = angkaDari(o.teks!)[0];
      return !(x > Math.abs(a - b) && x < a + b);
    });
    return tidak.filter(Boolean).length === 1 && tidak[s.kunci] ? null : 'opsi yang tidak mungkin bukan tepat satu';
  },
});

// ---------- Analitis perbandingan ----------

const BASIS: [number, number, number][] = [[100, 10, 2], [8, 2, 3], [27, 3, 3], [25, 5, 2], [16, 2, 4], [32, 2, 5], [81, 3, 4], [49, 7, 2], [125, 5, 3]];

const OPSI_EKSPONEN = {
  negPos: 'x bilangan negatif dan y bilangan positif',
  posNeg: 'x bilangan positif dan y bilangan negatif',
  atauPos: 'x atau y bilangan positif',
  atauNeg: 'x atau y bilangan negatif',
  minimal: 'nilai x minimal 3',
  duaPos: 'x dan y bilangan positif',
};

const eksponen = famili({
  ...dasar, submateri: 'analitis-perbandingan', id: 'komparasi-eksponen', tingkat: ['sedang', 'sulit'], kapasitas: 16,
  buat(r) {
    const [besar, kecil, k] = r.pick(BASIS);
    const lebihKecil = r.next() < 0.5;
    const kunci = lebihKecil ? OPSI_EKSPONEN.negPos : OPSI_EKSPONEN.posNeg;
    const lain = lebihKecil ? OPSI_EKSPONEN.posNeg : OPSI_EKSPONEN.negPos;
    const op = lebihKecil ? '<' : '>';
    return {
      stem: [p(`Pertidaksamaan ${m(`${besar}^x ${op} ${kecil}^y`)} pasti terpenuhi jika …`)],
      kunci,
      pengecoh: [
        { teks: lain, alasan: 'pada keadaan itu arah pertidaksamaannya justru berbalik' },
        { teks: OPSI_EKSPONEN.atauPos, alasan: 'tidak cukup, karena hanya satu bilangan yang diketahui tandanya' },
        { teks: OPSI_EKSPONEN.atauNeg, alasan: 'tidak cukup, karena hanya satu bilangan yang diketahui tandanya' },
        { teks: OPSI_EKSPONEN.duaPos, alasan: `hasilnya masih bergantung pada ukuran ${m(`${k}x`)} dan ${m('y')}` },
      ],
      konsep: 'Samakan basis, lalu bandingkan pangkatnya.',
      langkah: [`${m(`${besar} = ${kecil}^${k}`)}, sehingga pertidaksamaan menjadi ${m(`${kecil}^{${k}x} ${op} ${kecil}^y`)}.`, `Karena basisnya lebih dari 1, ${m(`${k}x ${op} y`)}.`, `Syarat itu pasti terpenuhi jika ${kunci}.`],
    };
  },
  periksa(s) {
    const g = /(\d+)\^x ([<>]) (\d+)\^y/.exec(teksStem(s))!;
    const [B, op, K] = [Number(g[1]), g[2], Number(g[3])];
    const uji = (x: number, y: number) => (op === '<' ? B ** x < K ** y : B ** x > K ** y);
    const sampel: Record<string, [number, number][]> = {
      [OPSI_EKSPONEN.negPos]: [[-1, 1], [-3, 0.5], [-0.1, 4]],
      [OPSI_EKSPONEN.posNeg]: [[1, -1], [3, -0.5], [0.1, -4]],
      [OPSI_EKSPONEN.atauPos]: [[1, -1], [-1, 1], [2, 1]],
      [OPSI_EKSPONEN.atauNeg]: [[1, -1], [-1, 1], [-2, -1]],
      [OPSI_EKSPONEN.duaPos]: [[1, 1], [0.1, 5], [5, 0.1]],
    };
    const benar = s.opsi.map((o) => (sampel[o.teks!] ?? []).every(([x, y]) => uji(x, y)));
    return benar.filter(Boolean).length === 1 && benar[s.kunci] ? null : 'syarat cukup bukan tepat satu';
  },
});

const OPSI_NEGATIF = {
  besar: 'x lebih besar daripada y',
  kecil: 'x lebih kecil daripada y',
  samaNilai: 'x sama dengan y',
  duaPos: 'x dan y bilangan positif',
  duaNeg: 'x dan y bilangan negatif',
};

const syaratNegatif = famili({
  ...dasar, submateri: 'analitis-perbandingan', id: 'komparasi-syarat-negatif', tingkat: ['sedang', 'sulit'], kapasitas: 120,
  buat(r) {
    const k = r.int(2, 15), c = r.int(1, 20);
    const lebihKecil = r.next() < 0.5;
    const op = lebihKecil ? '<' : '>';
    const balik = lebihKecil ? '>' : '<';
    const kunci = lebihKecil ? OPSI_NEGATIF.besar : OPSI_NEGATIF.kecil;
    const lain = lebihKecil ? OPSI_NEGATIF.kecil : OPSI_NEGATIF.besar;
    return {
      stem: [p(`Pertidaksamaan ${m(`${c} - ${k}x ${op} ${c} - ${k}y`)} pasti terpenuhi jika …`)],
      kunci,
      pengecoh: [
        { teks: lain, alasan: 'arah pertidaksamaan tidak dibalik saat dibagi bilangan negatif' },
        { teks: OPSI_NEGATIF.samaNilai, alasan: 'kedua ruas menjadi sama, padahal yang diminta pertidaksamaan' },
        { teks: OPSI_NEGATIF.duaPos, alasan: 'tanda bilangan saja tidak menentukan mana yang lebih besar' },
        { teks: OPSI_NEGATIF.duaNeg, alasan: 'tanda bilangan saja tidak menentukan mana yang lebih besar' },
      ],
      konsep: 'Membagi kedua ruas dengan bilangan negatif membalik arah pertidaksamaan.',
      langkah: [`Kurangi kedua ruas dengan ${c}: ${m(`-${k}x ${op} -${k}y`)}.`, `Bagi kedua ruas dengan ${m(`-${k}`)}, sehingga tanda berbalik: ${m(`x ${balik} y`)}.`, `Syarat itu berarti ${kunci}.`],
    };
  },
  periksa(s) {
    const g = /(\d+) - (\d+)x ([<>]) \d+ - \d+y/.exec(teksStem(s));
    if (!g) return 'stem tidak terbaca';
    const [c, k, op] = [Number(g[1]), Number(g[2]), g[3]];
    const uji = (x: number, y: number) => (op === '<' ? c - k * x < c - k * y : c - k * x > c - k * y);
    const sampel: Record<string, [number, number][]> = {
      [OPSI_NEGATIF.besar]: [[3, 1], [-1, -4], [2, -2]],
      [OPSI_NEGATIF.kecil]: [[1, 3], [-4, -1], [-2, 2]],
      [OPSI_NEGATIF.samaNilai]: [[2, 2], [-3, -3]],
      [OPSI_NEGATIF.duaPos]: [[1, 3], [3, 1]],
      [OPSI_NEGATIF.duaNeg]: [[-1, -3], [-3, -1]],
    };
    const benar = s.opsi.map((o) => (sampel[o.teks!] ?? []).every(([x, y]) => uji(x, y)));
    return benar.filter(Boolean).length === 1 && benar[s.kunci] ? null : 'syarat cukup bukan tepat satu';
  },
});

// ---------- Rasio ----------

const BENDA =[['kambing', 'sapi', 'peternakan', 'ekor'], ['buku tulis', 'buku gambar', 'lemari', 'buah'], ['siswa putra', 'siswa putri', 'kelas', 'orang'], ['kelereng merah', 'kelereng biru', 'kotak', 'butir']];

const rasioBagi = famili({
  ...dasar, submateri: 'rasio', id: 'komparasi-rasio-bagi', kapasitas: 200,
  buat(r, t) {
    const a = r.int(2, 7), b = r.int(2, 9);
    if (a === b) return null;
    const satuan = r.int(3, t === 'mudah' ? 8 : 15);
    const T = (a + b) * satuan;
    const [x, y, tempat, unit] = r.pick(BENDA);
    const nilai = Math.abs(a - b) * satuan;
    return drafAngka({
      stem: [p(`Perbandingan banyak ${x} dan ${y} di sebuah ${tempat} adalah ${a} : ${b}. Jika jumlah keduanya ${T} ${unit}, selisih banyak keduanya adalah …`)],
      nilai,
      tampil: (n) => `${fmt(n)} ${unit}`,
      salah: [
        { n: a * satuan, alasan: `yang dihitung banyak ${x}` },
        { n: b * satuan, alasan: `yang dihitung banyak ${y}` },
        { n: Math.abs(a - b), alasan: 'selisih perbandingan belum dikali nilai satu bagian' },
        { n: satuan, alasan: 'yang dihitung nilai satu bagian' },
      ],
      konsep: 'Selisih dihitung dari selisih bagian dikali nilai satu bagian.',
      langkah: [`Satu bagian: ${T} : ${a + b} = ${satuan}.`, `Selisih bagian: ${Math.abs(a - b)}.`, `Selisih banyak: ${Math.abs(a - b)} × ${satuan} = ${nilai} ${unit}.`],
    });
  },
  periksa(s) {
    const [a, b, T] = angkaDari(teksStem(s));
    return cocok(s, (Math.abs(a - b) * T) / (a + b));
  },
});

export const FAMILI_KOMPARASI: Famili[] = [
  bandingPecahan, pangkatRentang, kuadratTanda, persenBanding, rumusPQ, rasioBanding, persenTukar, akarBanding,
  urutTanda, kebalikanTanda, kuadratKecuali, linearRentang, rantaiABC, bagiPositif,
  sudutSisi, sisiSudut, garisTinggi, samaKakiTitik, titikRuas, sisiKetiga,
  eksponen, syaratNegatif,
  rasioBagi,
];
export { mp };
