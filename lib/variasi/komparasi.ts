import type { Rng } from '../rng';
import type { Soal } from '../types';
import { angkaDari, benarkah, cocok, drafAngka, famili, fmt, fpb, m, mp, nilaiLatex, p, pecahan, satuBenar, teksKunci, teksStem, type Draf, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'komparasi' };
type Nilai = Record<string, number>;

/** Angka untuk ditulis di dalam LaTeX: minus biasa, koma desimal `{,}`, pecahan bila desimalnya tidak berhenti. */
function lx(n: number): string {
  if (Math.abs(n * 1e6 - Math.round(n * 1e6)) < 1e-6) return fmt(n, 6).replace('−', '-').replace(',', '{,}');
  for (let q = 2; q <= 1000; q++) {
    const a = n * q;
    if (Math.abs(a - Math.round(a)) < 1e-7) return pecahan(Math.round(a), q);
  }
  return fmt(n, 4).replace('−', '-').replace(',', '{,}');
}

const tulisNilai = (c: Nilai) => Object.entries(c).map(([k, v]) => `${k} = ${lx(v)}`).join(', ');

/** Koefisien di depan variabel: 1 tidak ditulis. */
const kf = (n: number, v: string) => (n === 1 ? v : `${n}${v}`);

/** Mengganti variabel satu huruf pada ekspresi LaTeX dengan nilainya, lengkap dengan kurung dan tanda kali. */
function isi(e: string, c: Nilai): string {
  let hasil = '';
  let nilaiSebelum = false;
  for (let i = 0; i < e.length;) {
    const perintah = /^\\[a-zA-Z]+/.exec(e.slice(i));
    if (perintah) { hasil += perintah[0]; i += perintah[0].length; nilaiSebelum = false; continue; }
    const ch = e[i];
    if (/[a-zA-Z]/.test(ch) && ch in c) {
      const v = c[ch];
      const teks = lx(v);
      const kurung = v < 0 || (e[i + 1] === '^' && (!Number.isInteger(v) || teks.includes('frac')));
      hasil += (nilaiSebelum ? ' \\times ' : '') + (kurung ? `(${teks})` : teks);
      nilaiSebelum = true;
      i++;
      continue;
    }
    hasil += ch;
    if (ch !== ' ') nilaiSebelum = /[0-9)}]/.test(ch);
    i++;
  }
  return hasil;
}

const OP_RE = /\\le\b|\\ge\b|\\ne\b|<|>|=/;

/** Uraian satu ruas: `x^2 = (0{,}5)^2 = 0{,}25`. Null bila ruasnya sudah berupa angka atau satu variabel. */
function ruas(s: string, c: Nilai): string | null {
  if (/^[−-]?[\d{},.]+$/.test(s) || /^[a-zA-Z]$/.test(s)) return null;
  const v = lx(nilaiLatex(s, c));
  const diisi = isi(s, c);
  return diisi === v ? `${s} = ${v}` : `${s} = ${diisi} = ${v}`;
}

/** Hitungan yang menunjukkan pernyataan `e` salah pada nilai `c`: uraian kedua ruas lalu hubungan yang sebenarnya. */
function hitungSalah(e: string, c: Nilai): string {
  const op = OP_RE.exec(e)!;
  const kiri = e.slice(0, op.index).trim(), kanan = e.slice(op.index + op[0].length).trim();
  const [vk, vn] = [nilaiLatex(kiri, c), nilaiLatex(kanan, c)];
  const samaNilai = Math.abs(vk - vn) < 1e-9;
  const rel = samaNilai ? '=' : op[0] === '=' ? '\\ne' : vk < vn ? '<' : '>';
  const urai = [kiri, kanan].map((s) => ruas(s, c)).filter((x): x is string => !!x).map(m);
  return [...urai, m(`${lx(vk)} ${rel} ${lx(vn)}`)].join(', ');
}

/** Hitungan yang menunjukkan pernyataan benar pada nilai `c`, untuk baris cek. */
function hitungBenar(e: string, c: Nilai): string {
  const op = OP_RE.exec(e)!;
  const kiri = e.slice(0, op.index).trim(), kanan = e.slice(op.index + op[0].length).trim();
  const [vk, vn] = [nilaiLatex(kiri, c), nilaiLatex(kanan, c)];
  const urai = [kiri, kanan].map((s) => ruas(s, c)).filter((x): x is string => !!x).map(m);
  return [...urai, m(`${lx(vk)} ${op[0]} ${lx(vn)}`)].join(', ');
}

/** Penutup baku untuk soal "pasti benar". */
const jadiPasti = (e: string) => `Jadi, ${m(e)} pasti benar.`;

/**
 * Memilih satu pernyataan yang selalu benar dan empat yang tidak.
 * Alasan setiap pengecoh memakai contoh penyangkal sendiri (diusahakan berbeda) beserta hitungannya;
 * `khusus` menambahkan bukti bahwa pernyataan itu selalu salah.
 */
function drafPernyataan(r: Rng, a: {
  stem: string; kandidat: string[]; contoh: Nilai[]; konsep: string; langkah: (kunci: string) => string[];
  penyelesaian: (kunci: string) => string[]; urai?: (c: Nilai) => string; khusus?: Record<string, string>;
  jebakan?: string; caraCepat?: string; kunciWajib?: string;
}): Draf | null {
  const bm = (e: string) => m(e);
  const benar = a.kandidat.filter((e) => a.contoh.every((c) => benarkah(e, c)));
  const salah = a.kandidat.filter((e) => !benar.includes(e));
  if (benar.length === 0 || salah.length < 4) return null;
  const kunci = a.kunciWajib ?? r.pick(benar);
  const urai = a.urai ?? ((c: Nilai) => m(tulisNilai(c)));
  const dipakai = new Set<number>();
  const pengecoh = r.shuffle(salah).slice(0, 4).map((e) => {
    const gagal = a.contoh.map((c, i) => ({ c, i })).filter(({ c }) => !benarkah(e, c));
    const pilih = gagal.find(({ i }) => !dipakai.has(i)) ?? gagal[0];
    dipakai.add(pilih.i);
    const hitung = `${bm(e)} gagal untuk ${urai(pilih.c)}: ${hitungSalah(e, pilih.c)}`;
    const alasan = a.khusus?.[e] ? `${hitung}; secara umum ${a.khusus[e]}` : hitung;
    return { teks: bm(e), alasan };
  });
  return {
    stem: [p(a.stem)],
    kunci: bm(kunci),
    pengecoh,
    konsep: a.konsep,
    langkah: a.langkah(bm(kunci)),
    penyelesaian: a.penyelesaian(kunci),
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
    const [a1, a2, pen] = [p1 * q2, p2 * q1, q1 * q2];
    const op = X > Y ? '>' : '<';
    return {
      stem: [p(`Jika ${m(`x = \\frac{${p1}}{${q1}}`)} dan ${m(`y = \\frac{${p2}}{${q2}}`)}, maka …`)],
      kunci: m(kunci),
      pengecoh: [
        { teks: m(X > Y ? 'x < y' : 'x > y'), alasan: `${m(X > Y ? 'x < y' : 'x > y')}: ${m(`${p1} \\times ${q2} = ${a1}`)}, ${m(`${p2} \\times ${q1} = ${a2}`)}, ${m(`${a1} ${op} ${a2}`)}; arah tanda terbalik` },
        { teks: m('x = y'), alasan: `${m('x = y')}: ${m(`${p1} \\times ${q2} = ${a1}`)}, ${m(`${p2} \\times ${q1} = ${a2}`)}, ${m(`${a1} \\ne ${a2}`)}` },
        { teks: m('x + y > 2'), alasan: `${m('x + y > 2')}: ${m(`x + y = \\frac{${a1} + ${a2}}{${pen}} = \\frac{${a1 + a2}}{${pen}}`)}, ${m(`${a1 + a2} < ${2 * pen}`)}, jadi ${m('x + y < 2')}` },
        { teks: m('x - y > 1'), alasan: `${m('x - y > 1')}: ${m(`x - y = \\frac{${a1} - ${a2}}{${pen}} = ${pecahan(a1 - a2, pen)}`)}, ${m(`${a1 - a2} < ${pen}`)}, jadi ${m('x - y < 1')}` },
      ],
      konsep: 'Pecahan positif dibandingkan dengan kali silang: $\\frac{a}{b} > \\frac{c}{d} \\Leftrightarrow ad > bc$.',
      langkah: [`Kali silang: ${p1} × ${q2} = ${p1 * q2} dan ${p2} × ${q1} = ${p2 * q1}.`, `Karena ${Math.max(p1 * q2, p2 * q1)} lebih besar, maka ${m(kunci)}.`],
      penyelesaian: [
        `Diketahui: ${m(`x = \\frac{${p1}}{${q1}}`)}, ${m(`y = \\frac{${p2}}{${q2}}`)}`,
        `Samakan penyebut menjadi ${m(`${q1} \\times ${q2} = ${pen}`)}:`,
        m(`x = \\frac{${p1} \\times ${q2}}{${q1} \\times ${q2}} = \\frac{${a1}}{${pen}}`),
        m(`y = \\frac{${p2} \\times ${q1}}{${q2} \\times ${q1}} = \\frac{${a2}}{${pen}}`),
        m(`${a1} ${op} ${a2}`),
        m(`x - y = \\frac{${a1} - ${a2}}{${pen}} = ${pecahan(a1 - a2, pen)} ${op} 0`),
        m(kunci),
        `Jadi, ${m(kunci)}.`,
      ],
      caraCepat: `Kali silang: ${m(`${p1} \\times ${q2} = ${a1}`)} dan ${m(`${p2} \\times ${q1} = ${a2}`)}.`,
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

/** Selisih kedua ruas setiap pasangan pada KANDIDAT_X, dalam bentuk faktor. */
const SELISIH_X: Record<string, { bentuk: string; faktor: { teks: string; f: (x: number) => number }[]; bagi?: boolean }> = {
  'x^2|x': { bentuk: 'x^2 - x = x(x - 1)', faktor: [{ teks: 'x', f: (x) => x }, { teks: 'x - 1', f: (x) => x - 1 }] },
  'x^3|x': { bentuk: 'x^3 - x = x(x^2 - 1) = x(x - 1)(x + 1)', faktor: [{ teks: 'x', f: (x) => x }, { teks: 'x - 1', f: (x) => x - 1 }, { teks: 'x + 1', f: (x) => x + 1 }] },
  '\\frac{1}{x}|x': { bentuk: '\\frac{1}{x} - x = \\frac{1 - x^2}{x} = \\frac{(1 - x)(1 + x)}{x}', faktor: [{ teks: '1 - x', f: (x) => 1 - x }, { teks: '1 + x', f: (x) => 1 + x }, { teks: 'x', f: (x) => x }], bagi: true },
  'x^2|1': { bentuk: 'x^2 - 1 = (x - 1)(x + 1)', faktor: [{ teks: 'x - 1', f: (x) => x - 1 }, { teks: 'x + 1', f: (x) => x + 1 }] },
  'x^3|x^2': { bentuk: 'x^3 - x^2 = x^2(x - 1)', faktor: [{ teks: 'x^2', f: (x) => x * x }, { teks: 'x - 1', f: (x) => x - 1 }] },
};

/** Tanda selisih kedua ruas pernyataan pada rentang (lewat nilai wakil), beserta uraian faktornya. */
function analisisX(e: string, x0: number) {
  const op = /[<>]/.exec(e)!;
  const kiri = e.slice(0, op.index).trim(), kanan = e.slice(op.index + 1).trim();
  const s = SELISIH_X[`${kiri}|${kanan}`];
  const tanda = s.faktor.reduce((t, f) => t * Math.sign(f.f(x0)), 1);
  const negatif = s.faktor.filter((f) => f.f(x0) < 0).length;
  return { kiri, kanan, s, tanda, negatif, opBenar: tanda > 0 ? '>' : '<' };
}

const pangkatRentang = famili({
  ...dasar, submateri: 'perbandingan', id: 'komparasi-pangkat-rentang', kapasitas: 40,
  buat(r) {
    const d = r.pick(DOMAIN_X);
    const x0 = d.contoh[1];
    const khusus: Record<string, string> = {};
    for (const e of KANDIDAT_X) {
      const a = analisisX(e, x0);
      khusus[e] = `${m(`${a.s.bentuk} ${a.tanda > 0 ? '>' : '<'} 0`)} pada ${m(d.teks)}`;
    }
    return drafPernyataan(r, {
      stem: `Jika ${m(d.teks)}, maka pernyataan yang selalu benar adalah …`,
      kandidat: KANDIDAT_X,
      contoh: d.contoh.map((x) => ({ x })),
      khusus,
      konsep: 'Bandingkan dua ruas lewat tanda selisihnya: $A > B \\Leftrightarrow A - B > 0$. Faktorkan selisih itu, lalu tentukan tanda setiap faktor pada rentang yang diketahui.',
      langkah: (k) => [`Uji beberapa nilai pada rentang ${m(d.teks)}.`, `Yang berlaku pada semua nilai adalah ${k}.`],
      penyelesaian: (k) => {
        const a = analisisX(k, x0);
        return [
          `Diketahui: ${m(d.teks)}`,
          m(a.s.bentuk),
          `Tanda faktor: ${a.s.faktor.map((f) => m(`${f.teks} ${f.f(x0) > 0 ? '>' : '<'} 0`)).join(', ')}`,
          `${a.negatif} faktor negatif: ${m(`${a.kiri} - ${a.kanan} ${a.opBenar} 0`)}`,
          m(`${a.kiri} ${a.opBenar} ${a.kanan}`),
          `Cek ${m(`x = ${lx(x0)}`)}: ${hitungBenar(k, { x: x0 })}`,
          jadiPasti(k),
        ];
      },
      caraCepat: `Uji nilai pada rentang itu, misalnya ${m(`x = ${lx(x0)}`)}.`,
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
    const contoh = (negatif ? [-1, -2, -3.5, -7] : [1, 2, 3.5, 7]).map((x) => ({ [a]: -(x ** pangkat), [b]: (-x) ** pangkat, x }));
    const jenis = negatif ? 'negatif' : 'positif';
    const urai = (c: Nilai) => `${m(`x = ${lx(c.x)}`)}, ${m(`${a} = -(${lx(c.x)})^${pangkat} = ${lx(c[a])}`)}, ${m(`${b} = (${lx(-c.x)})^${pangkat} = ${lx(c[b])}`)}`;
    const khusus: Record<string, string> = pangkat === 2
      ? {
        [`${a} > ${b}`]: m(`${b} - ${a} = x^2 - (-x^2) = 2x^2 > 0`),
        [`${a} = ${b}`]: m(`${b} - ${a} = 2x^2 \\ne 0`),
        [`${a}${b} > 0`]: m(`${a}${b} = (-x^2)(x^2) = -x^4 < 0`),
        [`${a} + ${b} > 0`]: m(`${a} + ${b} = -x^2 + x^2 = 0`),
        [`${a} + ${b} < 0`]: m(`${a} + ${b} = -x^2 + x^2 = 0`),
      }
      : {
        [`${a} < ${b}`]: m(`${a} - ${b} = -x^3 - (-x^3) = 0`),
        [`${a} > ${b}`]: m(`${a} - ${b} = -x^3 - (-x^3) = 0`),
        [`${a}${b} < 0`]: m(`${a}${b} = (-x^3)(-x^3) = x^6 > 0`),
        [`${a} + ${b} < 0`]: `${m(`${a} + ${b} = -2x^3 > 0`)} karena ${m('x < 0')}`,
        [`${a} + ${b} > 0`]: `${m(`${a} + ${b} = -2x^3 < 0`)} karena ${m('x > 0')}`,
      };
    const hasil = drafPernyataan(r, {
      stem: `Diketahui ${m(`${a} = -x^${pangkat}`)} dan ${m(`${b} = (-x)^${pangkat}`)}, dengan ${m('x')} bilangan ${jenis}. Maka …`,
      kandidat, contoh, urai, khusus,
      konsep: 'Pada $-x^n$ hanya $x$ yang dipangkatkan, sedangkan pada $(-x)^n$ tanda minus ikut dipangkatkan: $(-x)^2 = x^2$ dan $(-x)^3 = -x^3$.',
      langkah: (k) => [
        `${m(`-x^${pangkat}`)} berarti ${m(`x^${pangkat}`)} dihitung dulu, baru diberi tanda minus.`,
        `${m(`(-x)^${pangkat}`)} berarti tanda minus ikut dipangkatkan, sehingga hasilnya ${pangkat === 2 ? m('x^2') : m('-x^3')}.`,
        pangkat === 2 ? `Karena ${m('x')} bukan nol, ${m(`${a} < 0 < ${b}`)}. Maka ${k}.` : `Kedua ekspresi bernilai ${m('-x^3')}, sehingga ${k}.`,
      ],
      penyelesaian: (k) => {
        const x0 = negatif ? -2 : 2;
        const cek = `Cek ${m(`x = ${x0}`)}: ${m(`${a} = -(${x0})^${pangkat} = ${lx(-(x0 ** pangkat))}`)}, ${m(`${b} = (${-x0})^${pangkat} = ${lx((-x0) ** pangkat)}`)}`;
        const diketahui = `Diketahui: ${m(`${a} = -x^${pangkat}`)}, ${m(`${b} = (-x)^${pangkat}`)}, ${m(`x ${negatif ? '<' : '>'} 0`)}`;
        if (pangkat === 2) {
          return [
            diketahui,
            m(`${a} = -x^2 = -(x \\times x)`),
            m(`${b} = (-x)^2 = (-x) \\times (-x) = x^2`),
            m('x \\ne 0 \\Rightarrow x^2 > 0'),
            `${m(`${a} = -x^2 < 0`)}, ${m(`${b} = x^2 > 0`)}`,
            ...(k === `${a} < ${b}`
              ? [m(`${b} - ${a} = x^2 - (-x^2) = 2x^2`), m(`2x^2 > 0`), m(`${a} < ${b}`)]
              : [m(`${a}${b} = (-x^2)(x^2) = -x^4`), m(`x^4 > 0`), m(`${a}${b} = -x^4 < 0`)]),
            cek,
            jadiPasti(k),
          ];
        }
        const akhir = k === `${a} = ${b}`
          ? [m(`${a} - ${b} = -x^3 - (-x^3) = 0`), m(`${a} = ${b}`)]
          : k === `${a}${b} > 0`
            ? [m(`${a}${b} = (-x^3)(-x^3) = x^6`), m('x \\ne 0 \\Rightarrow x^6 > 0'), m(`${a}${b} > 0`)]
            : [m(`${a} + ${b} = -x^3 + (-x^3) = -2x^3`), m(`x^3 ${negatif ? '<' : '>'} 0 \\Rightarrow -2x^3 ${negatif ? '>' : '<'} 0`), m(k)];
        return [
          diketahui,
          m(`${b} = (-x)^3 = (-x) \\times (-x) \\times (-x) = -x^3`),
          m(`${a} = ${b} = -x^3`),
          m(`x^3 ${negatif ? '<' : '>'} 0 \\Rightarrow -x^3 ${negatif ? '>' : '<'} 0`),
          ...akhir,
          cek,
          jadiPasti(k),
        ];
      },
      jebakan: 'Bedakan $-x^2 = -(x^2)$ dengan $(-x)^2 = x^2$.',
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
    const urai = (c: Nilai) => `${m(`${A} = ${lx(c[A])}, ${B} = ${lx(c[B])}`)}, ${m(`${P} = \\frac{${u}}{100} \\times ${lx(c[A])} = ${lx(c[P])}`)}, ${m(`${Q} = \\frac{${v}}{100} \\times ${lx(c[B])} = ${lx(c[Q])}`)}`;
    const selisih = m(`${Q} - ${P} \\ge \\frac{${v - u}${B}}{100} > 0`);
    return drafPernyataan(r, {
      stem: `Jika ${m(`0 < ${A} \\le ${B}`)}, ${m(`${P} = ${u}\\% \\text{ dari } ${A}`)}, dan ${m(`${Q} = ${v}\\% \\text{ dari } ${B}`)}, maka pernyataan yang pasti benar adalah …`,
      kandidat: [`${P} < ${Q}`, `${P} > ${Q}`, `${P} = ${Q}`, `${P}^2 > ${Q}^2`, `${B}${P} > ${A}${Q}`, `${P} + ${Q} < ${A}`],
      contoh, urai,
      khusus: {
        [`${P} > ${Q}`]: selisih,
        [`${P} = ${Q}`]: selisih,
        [`${P}^2 > ${Q}^2`]: m(`${Q}^2 - ${P}^2 = (${Q} - ${P})(${Q} + ${P}) > 0`),
        [`${B}${P} > ${A}${Q}`]: m(`${B}${P} - ${A}${Q} = \\frac{${u}${A}${B}}{100} - \\frac{${v}${A}${B}}{100} = -\\frac{${v - u}${A}${B}}{100} < 0`),
      },
      kunciWajib: `${P} < ${Q}`,
      konsep: 'Tulis persen sebagai pecahan per seratus, $u\\% \\times a = \\frac{ua}{100}$, lalu periksa tanda selisih kedua nilai.',
      langkah: () => [`Karena ${A} tidak lebih besar dari ${B}, maka ${u}% dari ${A} tidak lebih besar dari ${u}% dari ${B}.`, `Karena ${u}% lebih kecil dari ${v}%, maka ${u}% dari ${B} lebih kecil dari ${v}% dari ${B}.`, `Jadi ${m(`${P} < ${Q}`)}.`],
      penyelesaian: () => [
        `Diketahui: ${m(`0 < ${A} \\le ${B}`)}, ${m(`${P} = ${u}\\% \\times ${A}`)}, ${m(`${Q} = ${v}\\% \\times ${B}`)}`,
        m(`${P} = \\frac{${u}${A}}{100}`),
        m(`${Q} = \\frac{${v}${B}}{100}`),
        m(`${Q} - ${P} = \\frac{${v}${B} - ${u}${A}}{100}`),
        m(`${A} \\le ${B} \\Rightarrow ${u}${A} \\le ${u}${B}`),
        m(`${v}${B} - ${u}${A} \\ge ${v}${B} - ${u}${B} = ${v - u}${B}`),
        m(`${B} > 0 \\Rightarrow ${v - u}${B} > 0`),
        selisih,
        `Cek ${m(`${A} = 2, ${B} = 3`)}: ${m(`${P} = \\frac{${u} \\times 2}{100} = ${lx((u * 2) / 100)}`)}, ${m(`${Q} = \\frac{${v} \\times 3}{100} = ${lx((v * 3) / 100)}`)}, ${m(`${lx((u * 2) / 100)} < ${lx((v * 3) / 100)}`)}`,
        jadiPasti(`${P} < ${Q}`),
      ],
      jebakan: `Syarat positif penting: untuk ${m(`${A} = ${B} = -100`)} diperoleh ${m(`${P} = -${u}`)} dan ${m(`${Q} = -${v}`)}, sehingga ${m(`${P} > ${Q}`)}.`,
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
    const urai = (c: Nilai) => `${m(`a = ${lx(c.a)}, b = ${lx(c.b)}`)}, ${m(`${P} = ${k === 1 ? '' : `${k} \\times `}${lx(c.a)} \\times ${lx(c.b)} = ${lx(c[P])}`)}, ${m(`${Q} = ${lx(c.a)} + ${lx(c.b)} = ${lx(c[Q])}`)}`;
    const pk = k === 1 ? 'ab' : '2ab';
    const sisa = k === 1 ? 'a^2 + ab + b^2' : 'a^2 + b^2';
    return drafPernyataan(r, {
      stem: `Misalkan ${m('a')} dan ${m('b')} bilangan positif, ${m(`${P} = ${k === 1 ? '' : k}ab`)}, dan ${m(`${Q} = a + b`)}. Maka pernyataan yang pasti benar adalah …`,
      kandidat: [`${P} < ${Q}^2`, `${P} < ${Q}`, `${P} > ${Q}`, `${Q}^2 < ${P} + ${Q}`, `${P}^2 < ${Q}`],
      contoh, urai,
      kunciWajib: `${P} < ${Q}^2`,
      konsep: 'Jabarkan kuadrat jumlah: $(a + b)^2 = a^2 + 2ab + b^2$. Selisih yang tersusun dari suku-suku positif pasti positif.',
      langkah: () => [`${m(`${Q}^2 = a^2 + 2ab + b^2`)}.`, `Karena ${m('a')} dan ${m('b')} positif, ${m(`${Q}^2 - ${P} = a^2 + ${k === 2 ? '' : 'ab + '}b^2 > 0`)}.`, `Jadi ${m(`${P} < ${Q}^2`)}.`],
      penyelesaian: () => [
        `Diketahui: ${m(`${P} = ${pk}`)}, ${m(`${Q} = a + b`)}, ${m('a > 0, b > 0')}`,
        m(`${Q}^2 = (a + b)^2 = a^2 + 2ab + b^2`),
        m(`${Q}^2 - ${P} = a^2 + 2ab + b^2 - ${pk} = ${sisa}`),
        m(k === 1 ? 'a^2 > 0, ab > 0, b^2 > 0' : 'a^2 > 0, b^2 > 0'),
        m(`${sisa} > 0`),
        m(`${Q}^2 - ${P} > 0`),
        m(`${P} < ${Q}^2`),
        `Cek ${m('a = 1, b = 2')}: ${m(`${P} = ${k === 1 ? '' : '2 \\times '}1 \\times 2 = ${2 * k}`)}, ${m(`${Q}^2 = (1 + 2)^2 = 9`)}, ${m(`${2 * k} < 9`)}`,
        jadiPasti(`${P} < ${Q}^2`),
      ],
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
      { teks: m(M < N ? 'm > n' : 'm < n'), alasan: `${m(M < N ? 'm > n' : 'm < n')}: ${m(`m - n = ${M} - ${N} = ${lx(M - N)} ${M < N ? '<' : '>'} 0`)}; arah tanda terbalik` },
      { teks: m('m = n'), alasan: `${m('m = n')}: ${m(`m = ${M}`)}, ${m(`n = ${N}`)}, ${m(`${M} \\ne ${N}`)}; perbandingannya bukan ${m('1 : 1')}` },
      { teks: m(`m = ${N}`), alasan: `${m(`m = ${N}`)}: ${m(`m = ${pa} \\times ${bagian} = ${M}`)}; nilai ${m('m')} dan ${m('n')} tertukar` },
      { teks: m(`m = ${pa}`), alasan: `${m(`m = ${pa}`)}: ${m(`m = ${pa} \\times ${bagian} = ${M}`)}; angka perbandingan belum dikali nilai satu bagian` },
      { teks: m(`n = ${M}`), alasan: `${m(`n = ${M}`)}: ${m(`n = ${pb} \\times ${bagian} = ${N}`)}; nilai ${m('m')} dan ${m('n')} tertukar` },
    ];
    return {
      stem: [p(`Jika ${m(`m + n = ${K}`)} dan ${m(`m : n = ${pa} : ${pb}`)}, maka pernyataan yang benar adalah …`)],
      kunci: m(kunci),
      pengecoh: calon.filter((c, i) => calon.findIndex((x) => x.teks === c.teks) === i).slice(0, 4),
      konsep: 'Untuk $m : n = a : b$, tulis $m = ak$ dan $n = bk$, dengan nilai satu bagian $k = \\frac{m + n}{a + b}$.',
      langkah: [`Satu bagian: ${K} : ${pa + pb} = ${bagian}.`, `Maka ${m(`m = ${pa} \\times ${bagian} = ${M}`)} dan ${m(`n = ${pb} \\times ${bagian} = ${N}`)}.`, `Jadi ${m(kunci)}.`],
      penyelesaian: [
        `Diketahui: ${m(`m + n = ${K}`)}, ${m(`m : n = ${pa} : ${pb}`)}`,
        `Misalkan ${m(`m = ${kf(pa, 'k')}`)}, ${m(`n = ${kf(pb, 'k')}`)}:`,
        m(`${kf(pa, 'k')} + ${kf(pb, 'k')} = ${K}`),
        m(`${pa + pb}k = ${K}`),
        m(`k = \\frac{${K}}{${pa + pb}} = ${bagian}`),
        m(`m = ${pa} \\times ${bagian} = ${M}`),
        m(`n = ${pb} \\times ${bagian} = ${N}`),
        m(`m - n = ${M} - ${N} = ${lx(M - N)} ${M < N ? '<' : '>'} 0`),
        `Jadi, ${m(kunci)}.`,
      ],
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
        { teks: 'P > Q', alasan: `${m('P > Q')}: ${m(`P - Q = ${lx(nilai)} - ${lx(nilai)} = 0`)}` },
        { teks: 'P < Q', alasan: `${m('P < Q')}: ${m(`P = Q = \\frac{${a * b}}{100} = ${lx(nilai)}`)}` },
        { teks: 'P = 2Q', alasan: `${m('P = 2Q')}: ${m(`2Q = 2 \\times ${lx(nilai)} = ${lx(2 * nilai)}`)}, ${m(`P = ${lx(nilai)}`)}` },
        { teks: 'Q = 2P', alasan: `${m('Q = 2P')}: ${m(`2P = 2 \\times ${lx(nilai)} = ${lx(2 * nilai)}`)}, ${m(`Q = ${lx(nilai)}`)}` },
      ],
      konsep: 'Persen bersifat tukar: $a\\% \\times b = \\frac{a \\times b}{100} = b\\% \\times a$.',
      langkah: [`P = ${a} × ${b} : 100 = ${fmt(nilai)}.`, `Q = ${b} × ${a} : 100 = ${fmt(nilai)}.`, 'Jadi P = Q.'],
      penyelesaian: [
        `Diketahui: ${m(`P = ${a}\\% \\times ${b}`)}, ${m(`Q = ${b}\\% \\times ${a}`)}`,
        m(`P = \\frac{${a}}{100} \\times ${b} = \\frac{${a} \\times ${b}}{100} = \\frac{${a * b}}{100} = ${lx(nilai)}`),
        m(`Q = \\frac{${b}}{100} \\times ${a} = \\frac{${b} \\times ${a}}{100} = \\frac{${a * b}}{100} = ${lx(nilai)}`),
        m(`${a} \\times ${b} = ${b} \\times ${a} = ${a * b}`),
        m(`P - Q = ${lx(nilai)} - ${lx(nilai)} = 0`),
        `Jadi, ${m('P = Q')}.`,
      ],
      caraCepat: `${m(`${a}\\% \\times ${b} = ${b}\\% \\times ${a}`)}, tanpa perlu dihitung.`,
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
    const kunci = P_lebih ? 'P > Q' : 'P < Q';
    const op = P_lebih ? '>' : '<';
    const g = fpb(q, pembagi);
    const [qn, qd] = [q / g, pembagi / g];
    const Q2 = qd === 1 ? `${qn * qn}` : `\\frac{${qn * qn}}{${qd * qd}}`;
    const kuadratQ = qd === 1 ? m(`Q^2 = ${qn}^2 = ${qn * qn}`) : m(`Q^2 = (\\frac{${qn}}{${qd}})^2 = \\frac{${qn}^2}{${qd}^2} = \\frac{${qn * qn}}{${qd * qd}}`);
    const banding = qd === 1
      ? [m(`${a} ${op} ${qn * qn}`)]
      : ['Samakan penyebutnya:', m(`P^2 = ${a} = \\frac{${a} \\times ${qd * qd}}{${qd * qd}} = \\frac{${a * qd * qd}}{${qd * qd}}`), 'Bandingkan pembilangnya:', m(`${a * qd * qd} ${op} ${qn * qn}`)];
    return {
      stem: [p(`Diketahui ${m(`P = \\sqrt{${a}}`)} dan ${m(`Q = ${pecahan(q, pembagi)}`)}. Hubungan yang benar adalah …`)],
      kunci,
      pengecoh: [
        { teks: P_lebih ? 'P < Q' : 'P > Q', alasan: `${m(P_lebih ? 'P < Q' : 'P > Q')}: ${m(`P^2 = ${a}`)}, ${m(`Q^2 = ${Q2}`)}, ${m(`P^2 ${op} Q^2`)}; arah tanda terbalik` },
        { teks: 'P = Q', alasan: `${m('P = Q')}: ${m(`P^2 = ${a}`)}, ${m(`Q^2 = ${Q2 === lx(Q * Q) ? Q2 : `${Q2} = ${lx(Q * Q)}`}`)}, ${m('P^2 \\ne Q^2')}` },
        { teks: 'P = 2Q', alasan: `${m('P = 2Q')}: ${m(`(2Q)^2 = 4 \\times ${Q2} = ${lx(4 * Q * Q)}`)}, ${m(`P^2 = ${a}`)}, ${m(`${lx(4 * Q * Q)} \\ne ${a}`)}` },
        { teks: 'Q = 2P', alasan: `${m('Q = 2P')}: ${m(`(2P)^2 = 4 \\times ${a} = ${4 * a}`)}, ${m(`Q^2 = ${lx(Q * Q)}`)}, ${m(`${4 * a} \\ne ${lx(Q * Q)}`)}` },
      ],
      konsep: 'Untuk bilangan positif, $P > Q \\Leftrightarrow P^2 > Q^2$. Jadi bandingkan kuadratnya.',
      langkah: [`${m(`P^2 = ${a}`)}.`, `${m(`Q^2 = ${pecahan(q * q, pembagi * pembagi)}`)}.`, `Bandingkan kedua kuadrat, sehingga ${kunci}.`],
      penyelesaian: [
        `Diketahui: ${m(`P = \\sqrt{${a}}`)}, ${m(`Q = ${pecahan(q, pembagi)}`)}, keduanya positif`,
        m(`P^2 = (\\sqrt{${a}})^2 = ${a}`),
        kuadratQ,
        ...banding,
        m(`P^2 ${op} Q^2`),
        m(`P, Q > 0 \\Rightarrow ${kunci}`),
        `Jadi, ${m(kunci)}.`,
      ],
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
    const jenis = negatif ? 'negatif' : 'positif';
    const bukti: Record<string, string> = {
      [m(`-${X} > -${Y}`)]: `Kalikan ${m(`${X} < ${Y}`)} dengan −1 untuk membalik arah pertidaksamaan.`,
      [m(`${X}^2 ${relasiKuadrat} ${Y}^2`)]: `Gunakan ${m(`${X}^2 - ${Y}^2 = (${X} - ${Y})(${X} + ${Y})`)}. Faktor pertama negatif dan faktor kedua ${negatif ? 'negatif' : 'positif'}, sehingga selisih kuadratnya ${negatif ? 'positif' : 'negatif'}.`,
      [m(`\\frac{1}{${X}} > \\frac{1}{${Y}}`)]: `Selisih ${m(`\\frac{1}{${X}} - \\frac{1}{${Y}} = \\frac{${Y} - ${X}}{${X}${Y}}`)} positif karena pembilang dan penyebutnya positif.`,
    };
    // Pernyataan yang benar hanya karena tanda kedua bilangan tidak dipakai, sebab tidak memerlukan syarat urutan.
    const tandaSaja = negatif ? [`${X} + ${Y} < 0`] : [`${X} > 0`, `${X} + ${Y} > 0`];
    const selisihKuadrat = m(`${X}^2 - ${Y}^2 = (${X} - ${Y})(${X} + ${Y})`);
    const khusus: Record<string, string> = {
      [`${X} > ${Y}`]: `bertentangan dengan syarat ${m(`${X} < ${Y}`)}`,
      [`${X} > 0`]: m(`${X} < 0`),
      [`${X} + ${Y} > 0`]: `${m(`${X} + ${Y} < 0`)} karena keduanya negatif`,
      [`${X} + ${Y} < 0`]: `${m(`${X} + ${Y} > 0`)} karena keduanya positif`,
      [`${X}${Y} < 0`]: `${m(`${X}${Y} > 0`)} karena tandanya sama`,
      [`${X}^2 < ${Y}^2`]: m(`${X}^2 - ${Y}^2 = (${X} - ${Y})(${X} + ${Y}) > 0`),
      [`${X}^2 > ${Y}^2`]: m(`${X}^2 - ${Y}^2 = (${X} - ${Y})(${X} + ${Y}) < 0`),
      [`\\frac{1}{${X}} < \\frac{1}{${Y}}`]: m(`\\frac{1}{${X}} - \\frac{1}{${Y}} = \\frac{${Y} - ${X}}{${X}${Y}} > 0`),
    };
    return drafPernyataan(r, {
      stem: `Diketahui ${m(X)} dan ${m(Y)} bilangan ${negatif ? 'negatif' : 'positif'} dengan ${m(`${X} < ${Y}`)}. Pernyataan yang selalu benar adalah …`,
      kandidat: [`-${X} > -${Y}`, `${X} > ${Y}`, `${X} > 0`, `${X} + ${Y} > 0`, `${X}${Y} < 0`, `${X}^2 < ${Y}^2`, `${X}^2 > ${Y}^2`, `\\frac{1}{${X}} > \\frac{1}{${Y}}`, `\\frac{1}{${X}} < \\frac{1}{${Y}}`, `${X} + ${Y} < 0`].filter((e) => !tandaSaja.includes(e)),
      contoh: pasangan.map(([u, v]) => ({ [X]: u, [Y]: v })),
      khusus,
      konsep: 'Tulis selisih kedua ruas, faktorkan, lalu tentukan tanda setiap faktor: $A > B \\Leftrightarrow A - B > 0$.',
      langkah: (k) => [bukti[k], `Maka ${k} untuk semua nilai yang memenuhi syarat.`],
      penyelesaian: (k) => {
        const [u, v] = pasangan[0];
        const awal = [
          `Diketahui: ${m(`${X} ${negatif ? '<' : '>'} 0`)}, ${m(`${Y} ${negatif ? '<' : '>'} 0`)}, ${m(`${X} < ${Y}`)}`,
          `${m(`${Y} - ${X} > 0`)}, ${m(`${X} + ${Y} ${negatif ? '<' : '>'} 0`)}, ${m(`${X}${Y} > 0`)}`,
        ];
        const inti = k === `-${X} > -${Y}`
          ? [m(`(-${X}) - (-${Y}) = ${Y} - ${X} > 0`), m(`-${X} > -${Y}`)]
          : k.includes('^2')
            ? [selisihKuadrat, `${m(`${X} - ${Y} < 0`)}, ${m(`${X} + ${Y} ${negatif ? '<' : '>'} 0`)}`, m(`${X}^2 - ${Y}^2 ${negatif ? '>' : '<'} 0`), m(`${X}^2 ${relasiKuadrat} ${Y}^2`)]
            : [m(`\\frac{1}{${X}} - \\frac{1}{${Y}} = \\frac{${Y}}{${X}${Y}} - \\frac{${X}}{${X}${Y}} = \\frac{${Y} - ${X}}{${X}${Y}}`), `${m(`${Y} - ${X} > 0`)}, ${m(`${X}${Y} > 0`)}`, m(`\\frac{1}{${X}} - \\frac{1}{${Y}} > 0`), m(`\\frac{1}{${X}} > \\frac{1}{${Y}}`)];
        return [...awal, ...inti, `Cek ${m(`${X} = ${u}, ${Y} = ${v}`)}: ${hitungBenar(k, { [X]: u, [Y]: v })}`, jadiPasti(k)];
      },
      caraCepat: `Uji ${m(`${X} = ${pasangan[0][0]}, ${Y} = ${pasangan[0][1]}`)} untuk menolak opsi yang salah.`,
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
    const jenis = negatif ? 'negatif' : 'positif';
    // Pernyataan yang benar hanya karena tanda kedua bilangan tidak dipakai, sebab tidak memerlukan syarat urutan.
    const tandaSaja = negatif ? [`${X} + ${Y} < 0`] : [`-${Y} < ${X}`, `${X} + ${Y} > 0`];
    const khusus: Record<string, string> = {
      [`${X} < ${Y}`]: m(`\\frac{1}{${X}} < \\frac{1}{${Y}}, ${X}${Y} > 0 \\Rightarrow ${X} > ${Y}`),
      [`${X} = ${Y}`]: `${m(`${X} = ${Y} \\Rightarrow \\frac{1}{${X}} = \\frac{1}{${Y}}`)}, bertentangan dengan syarat`,
      [`-${X} > -${Y}`]: m(`${X} > ${Y} \\Rightarrow -${X} < -${Y}`),
      [`-${Y} < ${X}`]: m(`${X} < 0 < -${Y}`),
      [`${X} + ${Y} > 0`]: `${m(`${X} + ${Y} < 0`)} karena keduanya negatif`,
      [`${X} + ${Y} < 0`]: `${m(`${X} + ${Y} > 0`)} karena keduanya positif`,
    };
    return drafPernyataan(r, {
      stem: `Diketahui ${m(X)} dan ${m(Y)} bilangan ${negatif ? 'negatif' : 'positif'} dengan ${m(`\\frac{1}{${X}} < \\frac{1}{${Y}}`)}. Pernyataan yang selalu benar adalah …`,
      kandidat: [`${X} > ${Y}`, `-${X} < -${Y}`, `${X} < ${Y}`, `-${Y} < ${X}`, `-${X} > -${Y}`, `${X} + ${Y} > 0`, `${X} + ${Y} < 0`, `${X} = ${Y}`].filter((e) => !tandaSaja.includes(e)),
      contoh: pasangan.map(([u, v]) => ({ [X]: u, [Y]: v })),
      khusus,
      konsep: 'Untuk dua bilangan bertanda sama, kebalikan membalik urutan: $\\frac{1}{x} < \\frac{1}{y} \\Leftrightarrow x > y$ bila $xy > 0$.',
      langkah: (k) => [
        `${m(X)} dan ${m(Y)} bertanda sama, jadi ${m(`${X}${Y} > 0`)}. Kedua ruas boleh dikali ${m(`${X}${Y}`)} tanpa mengubah arah pertidaksamaan.`,
        `${m(`\\frac{1}{${X}} \\times ${X}${Y} < \\frac{1}{${Y}} \\times ${X}${Y}`)} menjadi ${m(`${Y} < ${X}`)}, atau ${m(`${X} > ${Y}`)}.`,
        k === m(`${X} > ${Y}`) ? `Jadi ${k}.` : `Kalikan kedua ruas ${m(`${X} > ${Y}`)} dengan −1 sehingga arahnya berbalik: ${k}.`,
      ],
      penyelesaian: (k) => {
        const [u, v] = pasangan[0];
        return [
          `Diketahui: ${m(`${X} ${negatif ? '<' : '>'} 0`)}, ${m(`${Y} ${negatif ? '<' : '>'} 0`)}, ${m(`\\frac{1}{${X}} < \\frac{1}{${Y}}`)}`,
          m(`${X}${Y} > 0`),
          m(`\\frac{1}{${X}} - \\frac{1}{${Y}} < 0`),
          m(`\\frac{${Y} - ${X}}{${X}${Y}} < 0`),
          `Penyebut positif, jadi:`,
          m(`${Y} - ${X} < 0`),
          m(`${X} > ${Y}`),
          ...(k === `${X} > ${Y}` ? [] : [`Kalikan ${m('-1')}, tanda berbalik:`, m(`-${X} < -${Y}`)]),
          `Cek ${m(`${X} = ${lx(u)}, ${Y} = ${lx(v)}`)}: ${m(`\\frac{1}{${X}} = ${lx(1 / u)}`)}, ${m(`\\frac{1}{${Y}} = ${lx(1 / v)}`)}, ${m(`${lx(1 / u)} < ${lx(1 / v)}`)}`,
          hitungBenar(k, { [X]: u, [Y]: v }),
          jadiPasti(k),
        ];
      },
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
    /** Hitungan x^2 + Bx untuk satu nilai x. */
    const hitung = (x: number) => {
      const xs = x < 0 ? `(${x})` : `${x}`;
      const sukuB = B === 0 ? '' : ` ${B > 0 ? '+' : '-'} ${Math.abs(B) === 1 ? '' : `${Math.abs(B)} \\times `}${xs}`;
      const bx = B * x;
      const antara = B === 0 ? '' : ` = ${x * x} ${bx < 0 ? '-' : '+'} ${Math.abs(bx)}`;
      return `${xs}^2${sukuB}${antara} = ${x * x + bx}`;
    };
    const nilaiLuar = luar * luar + B * luar;
    return {
      stem: [p(`Semua bilangan berikut memenuhi pertidaksamaan ${m(`x^2${tanda} \\le ${C}`)}, kecuali …`)],
      kunci: fmt(luar),
      pengecoh: dalam.map((x) => ({ teks: fmt(x), alasan: `${m(`${x}`)}: ${m(`${hitung(x)} \\le ${C}`)}, memenuhi; ${m(`${-a} \\le ${x} \\le ${b}`)}` })),
      konsep: 'Faktorkan: $(x - p)(x - q) \\le 0$ dengan $p < q$ berlaku tepat untuk $p \\le x \\le q$.',
      langkah: [`${m(`(x + ${a})(x - ${b}) \\le 0`)}.`, `Parabola terbuka ke atas, jadi penyelesaiannya ${m(`${-a} \\le x \\le ${b}`)}.`, `Yang berada di luar rentang itu adalah ${fmt(luar)}.`],
      penyelesaian: [
        `Diketahui: ${m(`x^2${tanda} \\le ${C}`)}`,
        m(`x^2${tanda} - ${C} \\le 0`),
        `Faktor dari ${m(`-${C}`)} yang berjumlah ${m(`${B}`)}:`,
        `${m(`${a} \\times (-${b}) = -${C}`)}, ${m(`${a} + (-${b}) = ${B}`)}`,
        m(`(x + ${a})(x - ${b}) \\le 0`),
        `Pembuat nol: ${m(`x = ${-a}`)}, ${m(`x = ${b}`)}`,
        `Uji ${m('x = 0')}:`,
        m(`(0 + ${a})(0 - ${b}) = ${-C} \\le 0`),
        m(`${-a} \\le x \\le ${b}`),
        `Uji ${m(`x = ${luar}`)}:`,
        m(hitung(luar)),
        m(`${nilaiLuar} > ${C}`),
        `Jadi, bilangan yang tidak memenuhi adalah ${fmt(luar)}.`,
      ],
      jebakan: `Soal meminta bilangan di luar ${m(`${-a} \\le x \\le ${b}`)}.`,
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
    const urai = (c: Nilai) => `${m(`y = ${lx(c.y)}`)}, ${m(`x = ${lx(c.y)} - ${k} = ${lx(c.x)}`)}`;
    const [bawah, atas] = [a - k, b - k];
    const khusus: Record<string, string> = {
      'x > y': m(`x - y = (y - ${k}) - y = -${k} < 0`),
      [`x = ${b}`]: m(`x < ${atas} < ${b}`),
      [`x < ${a - k}`]: m(`x = y - ${k} > ${a} - ${k} = ${bawah}`),
    };
    if (bawah >= 0 || atas <= 0) khusus['x = 0'] = `${m(`${bawah} < x < ${atas}`)} tidak memuat ${m('0')}`;
    if (atas <= 0) khusus['x > 0'] = m(`x < ${atas} \\le 0`);
    if (b <= 2 * k) khusus['2x > y'] = m(`2x - y = 2(y - ${k}) - y = y - ${2 * k} < ${b} - ${2 * k} \\le 0`);
    return drafPernyataan(r, {
      stem: `Jika ${m(`x = y - ${k}`)} dan ${m(`${a} < y < ${b}`)}, maka …`,
      kandidat: ['x < y', 'x > y', 'x = 0', 'x > 0', '2x > y', `x = ${b}`, `x < ${a - k}`],
      contoh, urai, khusus,
      kunciWajib: 'x < y',
      konsep: 'Selisih yang tetap menentukan urutan: $x = y - k$ dengan $k > 0$ berarti $x - y = -k < 0$.',
      langkah: () => [`Karena ${m(`x = y - ${k}`)} dan ${k} positif, ${m('x')} selalu lebih kecil dari ${m('y')}.`],
      penyelesaian: () => [
        `Diketahui: ${m(`x = y - ${k}`)}, ${m(`${a} < y < ${b}`)}`,
        m(`x - y = (y - ${k}) - y = -${k}`),
        m(`-${k} < 0`),
        m('x - y < 0'),
        m('x < y'),
        `Rentang ${m('x')}:`,
        m(`${a} - ${k} < y - ${k} < ${b} - ${k}`),
        m(`${bawah} < x < ${atas}`),
        jadiPasti('x < y'),
      ],
      caraCepat: `${m(`x - y = -${k}`)} untuk setiap ${m('y')}, jadi rentang ${m('y')} tidak diperlukan.`,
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
    const urai = (c: Nilai) => {
      const bv = lx(c.b);
      const bTeks = bv === `\\frac{${lx(c.a)}}{${k}}` ? `b = ${bv}` : `b = \\frac{${lx(c.a)}}{${k}} = ${bv}`;
      return `${m(`a = ${lx(c.a)}`)}, ${m(bTeks)}, ${m(`c = ${lx(c.c)}`)}`;
    };
    return drafPernyataan(r, {
      stem: `Tiga bilangan memenuhi ${m('a > b > c')}. Diketahui pula ${m(`a = ${k}b`)}, bilangan ${m('a')} positif, dan bilangan ${m('c')} negatif. Pernyataan yang pasti benar adalah …`,
      kandidat: ['b > 0', 'b < 0', 'b = 0', `b = ${k}c`, 'b = -c', 'b < c'],
      contoh, urai,
      khusus: {
        'b < 0': m(`b = \\frac{a}{${k}} > 0`),
        'b = 0': `${m(`b = 0 \\Rightarrow a = ${k} \\times 0 = 0`)}, padahal ${m('a > 0')}`,
        [`b = ${k}c`]: m(`${k}c < 0 < b`),
        'b < c': `bertentangan dengan syarat ${m('b > c')}`,
      },
      kunciWajib: 'b > 0',
      konsep: `Nyatakan ${m('b')} dengan ${m('a')}: ${m(`a = ${k}b \\Rightarrow b = \\frac{a}{${k}}`)}. Tanda ${m('b')} mengikuti tanda ${m('a')}.`,
      langkah: () => [`Dari ${m(`a = ${k}b`)} diperoleh ${m(`b = \\frac{a}{${k}}`)}.`, `Karena ${m('a > 0')}, maka ${m('b > 0')}.`],
      penyelesaian: () => [
        `Diketahui: ${m('a > b > c')}, ${m(`a = ${k}b`)}, ${m('a > 0')}, ${m('c < 0')}`,
        m(`b = \\frac{a}{${k}}`),
        m(`a > 0, ${k} > 0 \\Rightarrow b = \\frac{a}{${k}} > 0`),
        `Periksa ${m('a > b')}:`,
        m(`a - b = ${k}b - b = ${kf(k - 1, 'b')} > 0`),
        m('a > b > 0 > c'),
        `Cek ${m(`a = ${2 * k}`)}: ${m(`b = \\frac{${2 * k}}{${k}} = 2 > 0`)}`,
        jadiPasti('b > 0'),
      ],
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
    const urai = (c: Nilai) => `${m(`x = ${lx(c.x)}, y = ${lx(c.y)}`)} (syarat: ${m(`${u} \\times ${lx(c.x)} + ${v} \\times ${lx(c.y)} = ${lx(u * c.x + v * c.y)} > ${lx(c.x * c.y)}`)})`;
    return drafPernyataan(r, {
      stem: `Diketahui ${m('x')} dan ${m('y')} bilangan positif dengan ${m(`${u}x + ${v}y > xy`)}. Pernyataan yang pasti benar adalah …`,
      kandidat: [`\\frac{${u}}{y} + \\frac{${v}}{x} > 1`, 'x > 1', 'y > 1', 'xy > 1', '\\frac{1}{xy} > 1', 'xy < 1'],
      contoh, urai,
      kunciWajib: `\\frac{${u}}{y} + \\frac{${v}}{x} > 1`,
      konsep: 'Membagi kedua ruas dengan bilangan positif tidak mengubah tanda: $A > B, c > 0 \\Rightarrow \\frac{A}{c} > \\frac{B}{c}$.',
      langkah: () => [`Karena ${m('xy > 0')}, bagi kedua ruas dengan ${m('xy')}.`, `${m(`\\frac{${u}x}{xy} + \\frac{${v}y}{xy} > 1`)}.`, `Sederhanakan: ${m(`\\frac{${u}}{y} + \\frac{${v}}{x} > 1`)}.`],
      penyelesaian: () => [
        `Diketahui: ${m('x > 0, y > 0')}, ${m(`${u}x + ${v}y > xy`)}`,
        m('xy > 0'),
        `Bagi kedua ruas dengan ${m('xy')}:`,
        m(`\\frac{${u}x + ${v}y}{xy} > \\frac{xy}{xy}`),
        m(`\\frac{${u}x}{xy} + \\frac{${v}y}{xy} > 1`),
        m(`\\frac{${u}}{y} + \\frac{${v}}{x} > 1`),
        `Cek ${m('x = y = 1')}: ${m(`${u} + ${v} = ${u + v} > 1`)}, ${m(`\\frac{${u}}{1} + \\frac{${v}}{1} = ${u + v} > 1`)}`,
        jadiPasti(`\\frac{${u}}{y} + \\frac{${v}}{x} > 1`),
      ],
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
    // Contoh segitiga 30-60-90: sudut S1 = 90, sudut S2 = 30, sisi di depannya 2, 1, dan akar 3.
    const contoh = m(`\\angle ${S1} = 90^\\circ, \\angle ${S2} = 30^\\circ, ${dpn1} = 2`);
    return {
      stem: [p(`Pada segitiga ${A}${B}${C}, besar sudut ${S1} lebih besar dari besar sudut ${S2}. Pernyataan yang benar adalah …`)],
      kunci: m(`${dpn1} > ${dpn2}`),
      pengecoh: [
        { teks: m(`${dpn1} < ${dpn2}`), alasan: `${m(`${dpn1} < ${dpn2}`)}: untuk ${contoh}, ${m(`${dpn1} = 2 > 1 = ${dpn2}`)}; arah sisi terbalik` },
        { teks: m(`${dpn1} = ${dpn2}`), alasan: `${m(`${dpn1} = ${dpn2}`)}: untuk ${contoh}, ${m(`${dpn1} = 2 \\ne 1 = ${dpn2}`)}; sama panjang hanya bila ${m(`\\angle ${S1} = \\angle ${S2}`)}` },
        { teks: m(`${dpn1} + ${dpn2} < ${sisi3}`), alasan: `${m(`${dpn1} + ${dpn2} < ${sisi3}`)}: untuk ${contoh}, ${m(`${dpn1} + ${dpn2} = 2 + 1 = 3 > \\sqrt{3} = ${sisi3}`)}; melanggar ketaksamaan segitiga` },
        { teks: m(`${dpn2} + ${sisi3} < ${dpn1}`), alasan: `${m(`${dpn2} + ${sisi3} < ${dpn1}`)}: untuk ${contoh}, ${m(`${dpn2} + ${sisi3} = 1 + \\sqrt{3} > 2 = ${dpn1}`)}; melanggar ketaksamaan segitiga` },
      ],
      konsep: `Sudut yang lebih besar berhadapan dengan sisi yang lebih panjang: ${m(`\\angle ${S1} > \\angle ${S2} \\Leftrightarrow ${dpn1} > ${dpn2}`)}. Sisi di depan suatu sudut tidak memuat titik sudut itu.`,
      langkah: [`Sisi di depan sudut ${S1} adalah ${dpn1}.`, `Sisi di depan sudut ${S2} adalah ${dpn2}.`, `Karena sudut ${S1} lebih besar, maka ${m(`${dpn1} > ${dpn2}`)}.`],
      penyelesaian: [
        `Diketahui: ${m(`\\angle ${S1} > \\angle ${S2}`)}`,
        `Sisi di depan sudut: ${m(`\\angle ${S1} \\rightarrow ${dpn1}`)}, ${m(`\\angle ${S2} \\rightarrow ${dpn2}`)}`,
        `Sudut lebih besar, sisi lebih panjang: ${m(`\\angle ${S1} > \\angle ${S2} \\Rightarrow ${dpn1} > ${dpn2}`)}`,
        `Cek ${contoh}:`,
        m(`${dpn1} = 2 > 1 = ${dpn2}`),
        `Jadi, ${m(`${dpn1} > ${dpn2}`)}.`,
      ],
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
    // Contoh siku-siku di B: AB = 1, BC = k, AC = akar(1 + k^2), memenuhi kAB = BC < AC.
    const desimal = (n: number) => fmt(n, 1).replace(',', '{,}');
    const [dA, dC] = [desimal((Math.atan(k) * 180) / Math.PI), desimal(90 - (Math.atan(k) * 180) / Math.PI)];
    const contoh = m(`${A}${B} = 1, ${B}${C} = ${k}, ${A}${C} = \\sqrt{${1 + k * k}}`);
    return {
      stem: [p(`Pada segitiga ${A}${B}${C}, diketahui ${m(`${k}${A}${B} = ${B}${C} < ${A}${C}`)}. Pernyataan yang selalu benar adalah …`)],
      kunci: urut(C, A, B),
      pengecoh: [
        { teks: urut(A, B, C), alasan: `${urut(A, B, C)}: untuk ${contoh}, ${m(`\\angle ${C} \\approx ${dC}^\\circ < \\angle ${A} \\approx ${dA}^\\circ`)}; ${sudut(C)} di depan sisi terpendek` },
        { teks: urut(A, C, B), alasan: `${urut(A, C, B)}: untuk ${contoh}, ${m(`\\angle ${C} \\approx ${dC}^\\circ < \\angle ${A} \\approx ${dA}^\\circ`)}; ${m(`${B}${C} = ${k}${A}${B} > ${A}${B}`)}` },
        { teks: urut(B, A, C), alasan: `${urut(B, A, C)}: untuk ${contoh}, ${m(`\\angle ${B} = 90^\\circ`)} terbesar; ${sudut(B)} di depan sisi terpanjang` },
        { teks: urut(B, C, A), alasan: `${urut(B, C, A)}: untuk ${contoh}, ${m(`\\angle ${A} \\approx ${dA}^\\circ < 90^\\circ = \\angle ${B}`)}; ${m(`${B}${C} < ${A}${C}`)}` },
      ],
      konsep: 'Urutan besar sudut mengikuti urutan panjang sisi di depannya: sisi terpendek berhadapan dengan sudut terkecil.',
      langkah: [`Urutan sisi: ${m(`${A}${B} < ${B}${C} < ${A}${C}`)}.`, `Sudut di depan ${A}${B} adalah ${C}, di depan ${B}${C} adalah ${A}, di depan ${A}${C} adalah ${B}.`, `Jadi ${urut(C, A, B)}.`],
      penyelesaian: [
        `Diketahui: ${m(`${k}${A}${B} = ${B}${C} < ${A}${C}`)}`,
        m(`${B}${C} - ${A}${B} = ${k}${A}${B} - ${A}${B} = ${kf(k - 1, `${A}${B}`)} > 0`),
        m(`${A}${B} < ${B}${C} < ${A}${C}`),
        `Sudut di depan sisi: ${m(`${A}${B} \\rightarrow \\angle ${C}`)}, ${m(`${B}${C} \\rightarrow \\angle ${A}`)}, ${m(`${A}${C} \\rightarrow \\angle ${B}`)}`,
        `Urutan sudut mengikuti urutan sisi: ${urut(C, A, B)}`,
        `Cek ${contoh}:`,
        m(`\\angle ${C} \\approx ${dC}^\\circ < \\angle ${A} \\approx ${dA}^\\circ < \\angle ${B} = 90^\\circ`),
        `Jadi, ${urut(C, A, B)} selalu benar.`,
      ],
      caraCepat: `${m(`${A}${B} < ${B}${C} < ${A}${C} \\Rightarrow \\angle ${C} < \\angle ${A} < \\angle ${B}`)}.`,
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
    // Contoh: AD = 1, DC = 3, BD = 2 memberi AB = akar 5 < akar 13 = BC.
    const contoh = `${m(`${A}${D} = 1, ${D}${C} = 3, ${B}${D} = 2`)} (${m(`${A}${B} = \\sqrt{1^2 + 2^2} = \\sqrt{5}`)}, ${m(`${B}${C} = \\sqrt{3^2 + 2^2} = \\sqrt{13}`)})`;
    return {
      stem: [p(`Pada segitiga ${A}${B}${C}, titik ${D} berada pada ruas ${A}${C} dan ${B}${D} tegak lurus ${A}${C}. Jika ${m(`${A}${B} < ${B}${C}`)}, maka pernyataan yang selalu benar adalah …`)],
      kunci: m(`${A}${D} < ${D}${C}`),
      pengecoh: [
        { teks: m(`${A}${D} > ${D}${C}`), alasan: `${m(`${A}${D} > ${D}${C}`)}: untuk ${contoh}, ${m(`${A}${D} = 1 < 3 = ${D}${C}`)}; secara umum ${m(`${D}${C}^2 - ${A}${D}^2 = ${B}${C}^2 - ${A}${B}^2 > 0`)}` },
        { teks: m(`${A}${D} = ${D}${C}`), alasan: `${m(`${A}${D} = ${D}${C}`)}: untuk ${contoh}, ${m(`${A}${D} = 1 \\ne 3 = ${D}${C}`)}; secara umum ${m(`${A}${D} = ${D}${C} \\Rightarrow ${A}${B}^2 = ${A}${D}^2 + ${B}${D}^2 = ${D}${C}^2 + ${B}${D}^2 = ${B}${C}^2`)}` },
        { teks: m(`${A}${B} = ${B}${C}`), alasan: `${m(`${A}${B} = ${B}${C}`)}: untuk ${contoh}, ${m('\\sqrt{5} \\ne \\sqrt{13}')}; bertentangan dengan syarat ${m(`${A}${B} < ${B}${C}`)}` },
        { teks: m(`${A}${C} < ${B}${D}`), alasan: `${m(`${A}${C} < ${B}${D}`)}: untuk ${contoh}, ${m(`${A}${C} = 1 + 3 = 4 > 2 = ${B}${D}`)}` },
      ],
      konsep: `Garis tinggi membentuk dua segitiga siku-siku, sehingga ${m(`${B}${C}^2 - ${A}${B}^2 = ${D}${C}^2 - ${A}${D}^2`)}.`,
      langkah: [`${m(`${A}${B}^2 = ${A}${D}^2 + ${B}${D}^2`)} dan ${m(`${B}${C}^2 = ${D}${C}^2 + ${B}${D}^2`)}.`, `Karena ${m(`${A}${B} < ${B}${C}`)}, maka ${m(`${A}${D}^2 < ${D}${C}^2`)}.`, `Jadi ${m(`${A}${D} < ${D}${C}`)}.`],
      penyelesaian: [
        `Diketahui: ${m(`${B}${D} \\perp ${A}${C}`)}, ${m(`${A}${B} < ${B}${C}`)}`,
        `Pythagoras pada segitiga ${m(`${A}${B}${D}`)} dan ${m(`${C}${B}${D}`)}:`,
        m(`${A}${B}^2 = ${A}${D}^2 + ${B}${D}^2`),
        m(`${B}${C}^2 = ${D}${C}^2 + ${B}${D}^2`),
        'Kurangkan kedua persamaan:',
        m(`${B}${C}^2 - ${A}${B}^2 = ${D}${C}^2 - ${A}${D}^2`),
        m(`${A}${B} < ${B}${C} \\Rightarrow ${D}${C}^2 - ${A}${D}^2 > 0`),
        m(`(${D}${C} - ${A}${D})(${D}${C} + ${A}${D}) > 0`),
        m(`${D}${C} + ${A}${D} > 0 \\Rightarrow ${D}${C} - ${A}${D} > 0`),
        m(`${A}${D} < ${D}${C}`),
        `Cek ${contoh}:`,
        m(`${A}${D} = 1 < 3 = ${D}${C}`),
        `Jadi, ${m(`${A}${D} < ${D}${C}`)} selalu benar.`,
      ],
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
        { teks: m(`${A}${C} < ${A}${D}`), alasan: `${m(`${A}${C} < ${A}${D}`)}: untuk ${m('t = 4, s = 3, d = 1')}, ${m(`${A}${C} = \\sqrt{4^2 + 3^2} = 5 > \\sqrt{17} = \\sqrt{4^2 + 1^2} = ${A}${D}`)}; secara umum ${m(`${A}${C}^2 - ${A}${D}^2 = s^2 - d^2 > 0`)}` },
        { teks: m(`${B}${D} = ${D}${C}`), alasan: `${m(`${B}${D} = ${D}${C}`)}: untuk ${m(`${B}${C} = 6, ${B}${D} = 1`)}, ${m(`${D}${C} = 6 - 1 = 5 \\ne 1`)}; ${m(D)} belum tentu titik tengah` },
        { teks: m(`${A}${B} < ${B}${C}`), alasan: `${m(`${A}${B} < ${B}${C}`)}: untuk ${m(`t = 12, ${B}${C} = 10`)}, ${m(`${A}${B} = \\sqrt{12^2 + 5^2} = 13 > 10`)}` },
        { teks: m(`${A}${B} > ${B}${C}`), alasan: `${m(`${A}${B} > ${B}${C}`)}: untuk ${m(`t = 4, ${B}${C} = 6`)}, ${m(`${A}${B} = \\sqrt{4^2 + 3^2} = 5 < 6`)}` },
      ],
      konsep: `Sudut alas sama berarti sama kaki, ${m(`${A}${B} = ${A}${C}`)}. Pythagoras pada garis tinggi memberi ${m(`${A}${C}^2 - ${A}${D}^2 = s^2 - d^2`)}.`,
      langkah: [`Sudut ${B} sama dengan sudut ${C}, jadi ${m(`${A}${B} = ${A}${C}`)}.`, `Titik ${D} berada di antara ${B} dan ${C}, jadi jaraknya ke ${A} lebih pendek dari ${A}${C}.`],
      penyelesaian: [
        `Diketahui: ${m(`\\angle ${B} = \\angle ${C}`)}, ${m(D)} di antara ${m(B)} dan ${m(C)}`,
        m(`${A}${B} = ${A}${C}`),
        `Tinggi ${m('t')}, setengah alas ${m('s')}:`,
        `Jarak ${m(D)} ke tengah alas ${m('d')}:`,
        m('0 \\le d < s'),
        'Pythagoras:',
        m(`${A}${C}^2 = t^2 + s^2`),
        m(`${A}${D}^2 = t^2 + d^2`),
        m(`${A}${C}^2 - ${A}${D}^2 = s^2 - d^2 = (s - d)(s + d) > 0`),
        m(`${A}${C} > ${A}${D}`),
        `Cek ${m('t = 4, s = 3, d = 1')}:`,
        m(`${A}${C} = \\sqrt{4^2 + 3^2} = 5 > \\sqrt{17} = \\sqrt{4^2 + 1^2} = ${A}${D}`),
        `Jadi, ${m(`${A}${C} > ${A}${D}`)} selalu benar.`,
      ],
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
        { teks: m(`${B}${P} < ${A}${P}`), alasan: `${m(`${B}${P} < ${A}${P}`)}: untuk ${m(`${A}${P} = 2, ${P}${B} = 8`)}, ${m(`${B}${P} = 8 > 2 = ${A}${P}`)}` },
        { teks: m(`2${B}${P} < ${A}${P}`), alasan: `${m(`2${B}${P} < ${A}${P}`)}: untuk ${m(`${A}${P} = 5, ${P}${B} = 5`)}, ${m(`2${B}${P} = 2 \\times 5 = 10 > 5 = ${A}${P}`)}` },
        { teks: m(`${A}${P} = \\frac{${P}${B}}{2}`), alasan: `${m(`${A}${P} = \\frac{${P}${B}}{2}`)}: untuk ${m(`${A}${P} = 4, ${P}${B} = 6`)}, ${m(`\\frac{${P}${B}}{2} = \\frac{6}{2} = 3 \\ne 4`)}` },
        { teks: m(`${A}${B} < ${A}${P} + ${P}${B}`), alasan: `${m(`${A}${B} < ${A}${P} + ${P}${B}`)}: untuk ${m(`${A}${P} = 3, ${P}${B} = 7`)}, ${m(`${A}${P} + ${P}${B} = 3 + 7 = 10 = ${A}${B}`)}; selalu ${m(`${A}${P} + ${P}${B} = ${A}${B}`)}` },
      ],
      konsep: `Titik di antara kedua ujung membagi ruas: ${m(`${A}${P} + ${P}${B} = ${A}${B}`)}. Karena ${m(`${P}${B} > 0`)}, setiap bagian lebih pendek dari seluruh ruas.`,
      langkah: [`${m(`${A}${P} + ${P}${B} = ${A}${B}`)}.`, `Karena ${m(`${P}${B} > 0`)}, maka ${m(`${A}${P} < ${A}${B}`)}.`],
      penyelesaian: [
        `Diketahui: ${m(P)} di antara ${m(A)} dan ${m(B)}`,
        m(`${A}${P} + ${P}${B} = ${A}${B}`),
        m(`${A}${B} - ${A}${P} = ${P}${B}`),
        m(`${P}${B} > 0`),
        m(`${A}${B} - ${A}${P} > 0`),
        m(`${A}${P} < ${A}${B}`),
        `Cek ${m(`${A}${P} = 3, ${P}${B} = 7`)}: ${m(`${A}${B} = 3 + 7 = 10 > 3 = ${A}${P}`)}`,
        `Jadi, ${m(`${A}${P} < ${A}${B}`)} selalu benar.`,
      ],
      jebakan: `${m(P)} tidak berimpit dengan ${m(A)} atau ${m(B)}, jadi ${m(`${A}${P} > 0`)} dan ${m(`${P}${B} > 0`)}.`,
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
    const [besar, kecil] = [Math.max(a, b), Math.min(a, b)];
    const periksaLuar = luar >= atas
      ? [`Melanggar ${m(`c < ${atas}`)}:`, m(`${luar} \\ge ${a} + ${b} = ${atas}`)]
      : [`Melanggar ${m(`c > ${bawah}`)}, ketiga sisi segaris:`, m(`${kecil} + ${luar} = ${besar}`)];
    return {
      stem: [p(`Dua sisi sebuah segitiga panjangnya ${a === b ? `masing-masing ${a} cm` : `${a} cm dan ${b} cm`}. Bilangan berikut mungkin menjadi panjang sisi ketiga dalam cm, kecuali …`)],
      kunci: fmt(luar),
      pengecoh: pilih.map((x) => ({ teks: fmt(x), alasan: `${m(`${x}`)}: ${m(`${bawah} < ${x} < ${atas}`)}, ${m(x >= besar ? `${a} + ${b} = ${atas} > ${x}` : `${kecil} + ${x} = ${kecil + x} > ${besar}`)}; mungkin menjadi sisi ketiga` })),
      konsep: 'Ketaksamaan segitiga untuk sisi ketiga $c$: $|a - b| < c < a + b$.',
      langkah: [`Selisih: ${bawah}. Jumlah: ${atas}.`, `Sisi ketiga berada di antara ${bawah} dan ${atas}, tidak termasuk kedua batas.`, `Jadi ${fmt(luar)} tidak mungkin.`],
      penyelesaian: [
        `Diketahui: ${m(`a = ${a}, b = ${b}`)}, sisi ketiga ${m('c')}`,
        m(`c < ${a} + ${b} = ${atas}`),
        m(`${besar} < ${kecil} + c`),
        m(`c > ${besar} - ${kecil} = ${bawah}`),
        m(`${bawah} < c < ${atas}`),
        `Uji ${m(`c = ${luar}`)}:`,
        ...periksaLuar,
        `Jadi, sisi ketiga tidak mungkin ${fmt(luar)} cm.`,
      ],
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
    const balik = lebihKecil ? '>' : '<';
    /** Hitungan pada pasangan (x, y) yang membuat pertidaksamaan gagal. */
    const uji = (x: number, y: number) => {
      const kx = k * x;
      const rel = kx === y ? '=' : kx < y ? '<' : '>';
      return `untuk ${m(`x = ${x}, y = ${y}`)}, ${m(`${k}x = ${k} \\times ${x < 0 ? `(${x})` : x} = ${kx}`)}, ${m(`${kx} ${rel} ${y}`)}, jadi ${m(`${besar}^x ${rel} ${kecil}^y`)}`;
    };
    const [pPos, pNeg, pDua] = lebihKecil ? [[2, -2], [-1, -2 * k], [1, 1]] : [[-2, 1], [-1, -1], [1, 2 * k]];
    const lambang = (teks: string) => m(teks === OPSI_EKSPONEN.negPos ? 'x < 0, y > 0' : teks === OPSI_EKSPONEN.posNeg ? 'x > 0, y < 0' : teks === OPSI_EKSPONEN.atauPos ? 'x > 0 \\lor y > 0' : teks === OPSI_EKSPONEN.atauNeg ? 'x < 0 \\lor y < 0' : 'x > 0, y > 0');
    return {
      stem: [p(`Pertidaksamaan ${m(`${besar}^x ${op} ${kecil}^y`)} pasti terpenuhi jika …`)],
      kunci,
      pengecoh: [
        { teks: lain, alasan: `${lambang(lain)}: selalu ${m(`${k}x ${balik} 0 ${balik} y`)}; ${uji(lebihKecil ? 1 : -1, lebihKecil ? -1 : 1)}` },
        { teks: OPSI_EKSPONEN.atauPos, alasan: `${lambang(OPSI_EKSPONEN.atauPos)}: ${uji(pPos[0], pPos[1])}` },
        { teks: OPSI_EKSPONEN.atauNeg, alasan: `${lambang(OPSI_EKSPONEN.atauNeg)}: ${uji(pNeg[0], pNeg[1])}` },
        { teks: OPSI_EKSPONEN.duaPos, alasan: `${lambang(OPSI_EKSPONEN.duaPos)}: ${uji(pDua[0], pDua[1])}` },
      ],
      konsep: 'Samakan basis lalu bandingkan pangkat: untuk $a > 1$, $a^p < a^q \\Leftrightarrow p < q$.',
      langkah: [`${m(`${besar} = ${kecil}^${k}`)}, sehingga pertidaksamaan menjadi ${m(`${kecil}^{${k}x} ${op} ${kecil}^y`)}.`, `Karena basisnya lebih dari 1, ${m(`${k}x ${op} y`)}.`, `Syarat itu pasti terpenuhi jika ${kunci}.`],
      penyelesaian: [
        `Diketahui: ${m(`${besar}^x ${op} ${kecil}^y`)}`,
        m(`${besar} = ${kecil}^${k}`),
        m(`${besar}^x = (${kecil}^${k})^x = ${kecil}^{${k}x}`),
        m(`${kecil}^{${k}x} ${op} ${kecil}^y`),
        `Basis ${m(`${kecil} > 1`)}, jadi:`,
        m(`${k}x ${op} y`),
        `Untuk ${lambang(kunci)}:`,
        m(lebihKecil ? `${k}x < 0 < y` : `${k}x > 0 > y`),
        `Cek ${m(lebihKecil ? 'x = -1, y = 1' : 'x = 1, y = -1')}: ${m(lebihKecil ? `${besar}^{-1} = \\frac{1}{${besar}} < ${kecil} = ${kecil}^1` : `${besar}^1 = ${besar} > \\frac{1}{${kecil}} = ${kecil}^{-1}`)}`,
        `Jadi, syaratnya ${lambang(kunci)}.`,
      ],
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
    const ruasNilai = (n: number) => m(`${c} - ${k} \\times ${n < 0 ? `(${n})` : n} = ${lx(c - k * n)}`);
    /** Hitungan kedua ruas pada pasangan (x, y), dengan hubungan yang sebenarnya. */
    const uji = (x: number, y: number) => {
      const [kiri, kanan] = [c - k * x, c - k * y];
      const rel = kiri === kanan ? '=' : kiri < kanan ? '<' : '>';
      return `untuk ${m(`x = ${x}, y = ${y}`)}, ${ruasNilai(x)}, ${ruasNilai(y)}, ${m(`${lx(kiri)} ${rel} ${lx(kanan)}`)}`;
    };
    const [xPos, yPos, xNeg, yNeg] = lebihKecil ? [1, 4, -4, -1] : [4, 1, -1, -4];
    const [xLain, yLain] = lebihKecil ? [1, 3] : [3, 1];
    const [xCek, yCek] = lebihKecil ? [3, 1] : [1, 3];
    const lambang = (teks: string) => m(teks === OPSI_NEGATIF.besar ? 'x > y' : teks === OPSI_NEGATIF.kecil ? 'x < y' : teks === OPSI_NEGATIF.samaNilai ? 'x = y' : teks === OPSI_NEGATIF.duaPos ? 'x > 0, y > 0' : 'x < 0, y < 0');
    return {
      stem: [p(`Pertidaksamaan ${m(`${c} - ${k}x ${op} ${c} - ${k}y`)} pasti terpenuhi jika …`)],
      kunci,
      pengecoh: [
        { teks: lain, alasan: `${lambang(lain)}: ${uji(xLain, yLain)}; tanda tidak dibalik saat dibagi ${m(`-${k}`)}` },
        { teks: OPSI_NEGATIF.samaNilai, alasan: `${lambang(OPSI_NEGATIF.samaNilai)}: untuk ${m('x = y = 2')}, kedua ruas ${m(`${c} - ${k} \\times 2 = ${lx(c - 2 * k)}`)}, sama besar` },
        { teks: OPSI_NEGATIF.duaPos, alasan: `${lambang(OPSI_NEGATIF.duaPos)}: ${uji(xPos, yPos)}` },
        { teks: OPSI_NEGATIF.duaNeg, alasan: `${lambang(OPSI_NEGATIF.duaNeg)}: ${uji(xNeg, yNeg)}` },
      ],
      konsep: 'Membagi kedua ruas dengan bilangan negatif membalik arah: $-kx < -ky \\Leftrightarrow x > y$ untuk $k > 0$.',
      langkah: [`Kurangi kedua ruas dengan ${c}: ${m(`-${k}x ${op} -${k}y`)}.`, `Bagi kedua ruas dengan ${m(`-${k}`)}, sehingga tanda berbalik: ${m(`x ${balik} y`)}.`, `Syarat itu berarti ${kunci}.`],
      penyelesaian: [
        `Diketahui: ${m(`${c} - ${k}x ${op} ${c} - ${k}y`)}`,
        `Kurangi kedua ruas dengan ${m(`${c}`)}:`,
        m(`${c} - ${k}x - ${c} ${op} ${c} - ${k}y - ${c}`),
        m(`-${k}x ${op} -${k}y`),
        `Bagi dengan ${m(`-${k}`)}, tanda berbalik:`,
        m(`\\frac{-${k}x}{-${k}} ${balik} \\frac{-${k}y}{-${k}}`),
        m(`x ${balik} y`),
        `Cek ${m(`x = ${xCek}, y = ${yCek}`)}: ${ruasNilai(xCek)}, ${ruasNilai(yCek)}, ${m(`${lx(c - k * xCek)} ${op} ${lx(c - k * yCek)}`)}`,
        `Jadi, syaratnya ${lambang(kunci)}.`,
      ],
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
    const [besar, kecil] = [Math.max(a, b), Math.min(a, b)];
    const draf = drafAngka({
      stem: [p(`Perbandingan banyak ${x} dan ${y} di sebuah ${tempat} adalah ${a} : ${b}. Jika jumlah keduanya ${T} ${unit}, selisih banyak keduanya adalah …`)],
      nilai,
      tampil: (n) => `${fmt(n)} ${unit}`,
      salah: [
        { n: a * satuan, alasan: `${m(`${a * satuan}`)}: ${m(`${a} \\times ${satuan} = ${a * satuan}`)} adalah banyak ${x} saja, bukan selisihnya` },
        { n: b * satuan, alasan: `${m(`${b * satuan}`)}: ${m(`${b} \\times ${satuan} = ${b * satuan}`)} adalah banyak ${y} saja, bukan selisihnya` },
        { n: Math.abs(a - b), alasan: `${m(`${Math.abs(a - b)}`)}: ${m(`${besar} - ${kecil} = ${besar - kecil}`)} belum dikali nilai satu bagian ${m(`${satuan}`)}` },
        { n: satuan, alasan: `${m(`${satuan}`)}: ${m(`\\frac{${T}}{${a + b}} = ${satuan}`)} adalah nilai satu bagian, belum dikali ${m(`${besar - kecil}`)}` },
      ],
      konsep: 'Selisih sama dengan selisih bagian dikali nilai satu bagian: $(a - b) \\times k$, dengan $k = \\frac{\\text{jumlah}}{a + b}$.',
      langkah: [`Satu bagian: ${T} : ${a + b} = ${satuan}.`, `Selisih bagian: ${Math.abs(a - b)}.`, `Selisih banyak: ${Math.abs(a - b)} × ${satuan} = ${nilai} ${unit}.`],
      penyelesaian: [
        `Diketahui: ${m(`${a} : ${b}`)}, jumlah ${m(`${T}`)}`,
        `Misalkan ${m(`${a}k`)} dan ${m(`${b}k`)}:`,
        m(`${a}k + ${b}k = ${T}`),
        m(`${a + b}k = ${T}`),
        m(`k = \\frac{${T}}{${a + b}} = ${satuan}`),
        m(`${a}k = ${a} \\times ${satuan} = ${a * satuan}`),
        m(`${b}k = ${b} \\times ${satuan} = ${b * satuan}`),
        m(`${besar * satuan} - ${kecil * satuan} = ${nilai}`),
        m(`(${besar} - ${kecil}) \\times ${satuan} = ${besar - kecil} \\times ${satuan} = ${nilai}`),
        `Jadi, selisih banyak keduanya adalah ${fmt(nilai)} ${unit}.`,
      ],
      caraCepat: m(`(${besar} - ${kecil}) \\times \\frac{${T}}{${a + b}} = ${besar - kecil} \\times ${satuan} = ${nilai}`),
    });
    // Pengecoh geseran dari drafAngka beralasan umum; ganti dengan hitungan yang menunjukkan nilai sebenarnya.
    if (draf) {
      draf.pengecoh = draf.pengecoh.map((x) => (x.alasan.includes('tidak diperoleh dari langkah hitung')
        ? { ...x, alasan: `${m(`${angkaDari(x.teks)[0]}`)}: ${m(`(${besar} - ${kecil}) \\times ${satuan} = ${nilai} \\ne ${angkaDari(x.teks)[0]}`)}` }
        : x));
    }
    return draf;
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
