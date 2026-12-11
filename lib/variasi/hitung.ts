import type { Soal, Tingkat } from '../types';
import { angkaDari, cocok, drafAngka, famili, fmt, fpb, m, mp, mpDari, nilaiLatex, nilaiOpsi, NAMA, p, pecahan, sama, satuBenar, teksKunci, teksStem, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'hitung' };
const besar = (t: Tingkat, a: number, b: number, c: number) => (t === 'mudah' ? a : t === 'sedang' ? b : c);

/** Ekspresi LaTeX pertama di stem. */
const rumusStem = (s: Soal) => /\$([^$]+)\$/.exec(teksStem(s))?.[1] ?? '';

// ---------- Berhitung ----------

const AKAR = [2, 3, 5, 6, 7];

const akarGabung = famili({
  ...dasar, submateri: 'berhitung', id: 'hitung-akar-gabung', kapasitas: 400,
  buat(r, t) {
    const [x, y] = r.shuffle(AKAR).slice(0, 2);
    const [a, b, c] = [r.int(2, besar(t, 4, 6, 9)), r.int(2, besar(t, 4, 7, 9)), r.int(2, besar(t, 4, 6, 9))];
    const [u, v, w] = [r.int(2, 5), r.int(2, 7), r.int(2, 6)];
    const koefX = a * u;
    const koefY = b * v - c * w;
    if (koefY <= 0) return null;
    // Susunan ini sejak versi awal ditolak karena opsinya kembar. Tetap ditolak agar seed yang sama memberi soal yang sama.
    if (a + u === koefX || v === w || b === c || Math.abs(b * w - c * v) === b * v + c * w) return null;
    const ekspr = `${a}\\sqrt{${u * u * x}} - ${b}\\sqrt{${v * v * y}} + ${c}\\sqrt{${w * w * y}}`;
    const bentuk = (kx: number, ky: number, tanda: '+' | '-') => m(`${kx}\\sqrt{${x}} ${tanda} ${ky}\\sqrt{${y}}`);
    const kunci = bentuk(koefX, koefY, '-');
    // Hasil QC 2: setiap pengecoh berasal dari satu salah langkah yang angkanya bisa dilacak.
    const tukar = b * w - c * v;
    const pengecoh = [
      { teks: bentuk(koefX, koefY, '+'), alasan: `tanda suku ${m(`\\sqrt{${y}}`)} seharusnya negatif` },
      { teks: bentuk(koefX, b * v + c * w, '-'), alasan: 'suku ketiga dijumlahkan ke suku kedua, padahal tandanya berbeda' },
      { teks: bentuk(a + u, koefY, '-'), alasan: `koefisien ${a} dan hasil akar ${u} dijumlahkan, seharusnya dikalikan` },
      ...(tukar === 0 ? [] : [{
        teks: bentuk(koefX, Math.abs(tukar), tukar > 0 ? '-' : '+'),
        alasan: `hasil akar suku kedua dan ketiga tertukar, sehingga suku ${m(`\\sqrt{${y}}`)} dihitung ${m(`-${b} \\times ${w} + ${c} \\times ${v} = ${-tukar}`)}`,
      }]),
      { teks: bentuk(a * u * u, koefY, '-'), alasan: `faktor ${u * u} pada suku pertama dikeluarkan tanpa diakarkan, padahal ${m(`\\sqrt{${u * u}} = ${u}`)}` },
    ].filter((o, i, xs) => o.teks !== kunci && xs.findIndex((z) => z.teks === o.teks) === i).slice(0, 4);
    return {
      stem: [p(`Bentuk sederhana dari ${m(ekspr)} adalah …`)],
      kunci, pengecoh,
      konsep: 'Akar disederhanakan dengan mengeluarkan faktor kuadrat sempurna, lalu suku sejenis digabung.',
      langkah: [
        `${m(`${a}\\sqrt{${u * u * x}} = ${a} \\times ${u}\\sqrt{${x}} = ${koefX}\\sqrt{${x}}`)}.`,
        `${m(`${b}\\sqrt{${v * v * y}} = ${b * v}\\sqrt{${y}}`)} dan ${m(`${c}\\sqrt{${w * w * y}} = ${c * w}\\sqrt{${y}}`)}.`,
        `Gabungkan suku ${m(`\\sqrt{${y}}`)}: ${m(`-${b * v} + ${c * w} = -${koefY}`)}.`,
      ],
      jebakan: 'Akar yang berbeda tidak bisa digabung.',
    };
  },
  periksa(s) {
    const dapat = nilaiLatex(rumusStem(s));
    return sama(nilaiOpsi(teksKunci(s)), dapat) ? null : 'nilai kunci berbeda dari nilai ekspresi';
  },
});

const akarRasional = famili({
  ...dasar, submateri: 'berhitung', id: 'hitung-akar-rasional', tingkat: ['sedang', 'sulit'], kapasitas: 60,
  buat(r, t) {
    const a = r.int(1, t === 'sulit' ? 6 : 3);
    const b = r.pick([2, 3, 5, 6, 7, 10, 11]);
    if (a * a === b) return null;
    const nilai = (2 * (a * a + b)) / (a * a - b);
    const tampil = mpDari;
    const ekspr = `\\frac{${a} - \\sqrt{${b}}}{${a} + \\sqrt{${b}}} + \\frac{${a} + \\sqrt{${b}}}{${a} - \\sqrt{${b}}}`;
    return drafAngka({
      stem: [p(`Nilai dari ${m(ekspr)} adalah …`)],
      nilai, tampil,
      salah: [
        { n: -nilai, alasan: 'tanda penyebut terbalik, padahal penyebutnya $' + `${a * a} - ${b}` + '$' },
        { n: (a * a + b) / (a * a - b), alasan: 'faktor 2 pada pembilang terlewat' },
        { n: (2 * (a * a - b)) / (a * a - b), alasan: 'pembilang dihitung sebagai selisih kuadrat, seharusnya jumlah kuadrat' },
        { n: 2 * (a * a + b), alasan: `pembilang ${m(`2(${a * a} + ${b}) = ${2 * (a * a + b)}`)} belum dibagi penyebut ${m(`${a * a} - ${b}`)}` },
        { n: 1, alasan: 'pembilang dijumlahkan dengan pembilang dan penyebut dengan penyebut, padahal penyebutnya harus disamakan dulu' },
        { n: (2 * a * a) / (a * a - b), alasan: `saat mengkuadratkan, suku ${m(`(\\sqrt{${b}})^2 = ${b}`)} terlewat sehingga pembilangnya hanya ${m(`2 \\times ${a * a} = ${2 * a * a}`)}` },
      ],
      konsep: 'Dua pecahan yang penyebutnya sekawan dijumlahkan dengan menyamakan penyebut.',
      langkah: [
        `Penyebut bersama: ${m(`(${a} + \\sqrt{${b}})(${a} - \\sqrt{${b}}) = ${a * a} - ${b} = ${a * a - b}`)}.`,
        `Pembilang: ${m(`(${a} - \\sqrt{${b}})^2 + (${a} + \\sqrt{${b}})^2 = 2(${a * a} + ${b}) = ${2 * (a * a + b)}`)}.`,
        a * a - b === 1 ? `Penyebutnya 1, jadi hasilnya ${tampil(nilai)}.` : `Hasilnya ${m(`\\frac{${2 * (a * a + b)}}{${a * a - b}}`)} = ${tampil(nilai)}.`,
      ],
      caraCepat: `Untuk bentuk ${m('\\frac{a - \\sqrt{b}}{a + \\sqrt{b}} + \\frac{a + \\sqrt{b}}{a - \\sqrt{b}}')}, hasilnya langsung ${m('\\frac{2(a^2 + b)}{a^2 - b}')}.`,
    });
  },
  periksa(s) {
    return sama(nilaiOpsi(teksKunci(s)), nilaiLatex(rumusStem(s))) ? null : 'nilai kunci berbeda dari nilai ekspresi';
  },
});

const pecahanSilang = famili({
  ...dasar, submateri: 'berhitung', id: 'hitung-pecahan-silang', kapasitas: 300,
  buat(r, t) {
    const ambil = () => r.int(2, besar(t, 7, 9, 12));
    const [a, b, c, d, e, f] = [ambil(), ambil(), ambil(), ambil(), ambil(), ambil()];
    // Telaah TO1: pecahan pada stem tidak boleh bernilai bulat, misalnya 5/5 atau 12/3.
    if ([[a, b], [c, d], [e, f], [a, c], [f, b], [e, d]].some(([x, y]) => x % y === 0)) return null;
    // Pembilang dan penyebut dibuat dari bilangan yang sama dengan susunan berbeda.
    const atas = (a * c * e) / (b * d * f);
    const bawah = (a * f) / (b * c) * (e / d);
    const g = fpb(c * c, f * f);
    const [P, Q] = [(c * c) / g, (f * f) / g];
    if (P === Q) return null;
    void atas; void bawah;
    const tampil = (n: number, q = 1) => mp(n, q);
    const ekspr = `\\frac{\\frac{${a}}{${b}} \\times \\frac{${c}}{${d}} \\times \\frac{${e}}{${f}}}{\\frac{${a}}{${c}} \\times \\frac{${f}}{${b}} \\times \\frac{${e}}{${d}}}`;
    const nilai = pecahan(P, Q);
    const nilaiBalik = pecahan(Q, P);
    const pengecoh = [
      { teks: m(nilaiBalik), alasan: 'pembilang dan penyebut hasil akhir terbalik' },
      { teks: tampil(c, f), alasan: `hasil belum dikuadratkan; ${c} dan ${f} masing-masing muncul dua kali` },
      { teks: m('1'), alasan: `bilangan ${c} dan ${f} tidak saling habis karena letaknya berbeda` },
      { teks: m(pecahan(a * a * e * e, b * b * d * d)), alasan: 'pecahan atas dan pecahan bawah dikalikan, padahal seharusnya dibagi' },
      { teks: tampil(a * c * e, b * d * f), alasan: `yang dihitung hanya pecahan atas ${m(`\\frac{${a} \\times ${c} \\times ${e}}{${b} \\times ${d} \\times ${f}}`)}, pembagian oleh pecahan bawah terlewat` },
      { teks: tampil(a * f * e, c * b * d), alasan: `yang dihitung hanya pecahan bawah ${m(`\\frac{${a} \\times ${f} \\times ${e}}{${c} \\times ${b} \\times ${d}}`)}, pecahan atas belum dibagi olehnya` },
      // Cadangan terakhir bila semua salah langkah di atas kebetulan bernilai sama.
      { teks: tampil(P + Q, Q), alasan: `nilai ${tampil(P + Q, Q)} tidak diperoleh dari langkah hitung yang benar` },
    ].filter((x, i, xs) => x.teks !== m(nilai) && xs.findIndex((y) => y.teks === x.teks) === i).slice(0, 4);
    return {
      stem: [p(`Nilai dari ${m(ekspr)} adalah …`)],
      kunci: m(nilai), pengecoh,
      konsep: 'Pembagian pecahan bertingkat diubah menjadi perkalian, lalu faktor yang sama dicoret.',
      langkah: [
        'Bagi berarti kalikan dengan kebalikan penyebut besar.',
        `Faktor ${a}, ${b}, ${d}, dan ${e} habis saling dicoret; yang tersisa ${m(`\\frac{${c} \\times ${c}}{${f} \\times ${f}}`)}.`,
        `Hasilnya ${m(nilai)}.`,
      ],
      caraCepat: 'Cari dulu bilangan yang muncul di posisi sama pada atas dan bawah, lalu coret.',
    };
  },
  periksa(s) {
    return sama(nilaiOpsi(teksKunci(s)), nilaiLatex(rumusStem(s))) ? null : 'nilai kunci berbeda dari nilai ekspresi';
  },
});

const selisihPersen = famili({
  ...dasar, submateri: 'berhitung', id: 'hitung-selisih-persen', kapasitas: 40,
  buat(r) {
    const skala = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 16, 18, 24, 25, 35, 45]);
    const besarP = skala;
    const kecilP = skala / r.pick([10, 100]);
    const hasil = besarP - kecilP;
    // Hasil QC 2: opsi tanpa persen bernilai 100 kali lipat, jadi tidak boleh sama nilainya dengan opsi lain yang berpersen.
    // Koma pada kecilP digeser ke arah yang tidak membuatnya sama dengan besarP.
    const geserKanan = !sama(kecilP * 10, besarP);
    const kecilGeser = geserKanan ? kecilP * 10 : kecilP / 10;
    return {
      stem: [p(`${fmt(kecilP)}% = ${fmt(besarP)}% − …`)],
      kunci: `${fmt(hasil)}%`,
      pengecoh: [
        { teks: `${fmt(besarP + kecilP)}%`, alasan: `kedua persen dijumlahkan, padahal bilangan yang dicari adalah selisih ${fmt(besarP)}% dan ${fmt(kecilP)}%` },
        { teks: `${fmt(besarP - kecilGeser)}%`, alasan: `koma pada ${fmt(kecilP)}% bergeser satu tempat ke ${geserKanan ? 'kanan' : 'kiri'} sehingga terbaca ${fmt(kecilGeser)}%` },
        { teks: fmt(hasil), alasan: `tanda persen hilang, padahal ${fmt(hasil)} tanpa persen bernilai 100 kali ${fmt(hasil)}%` },
        { teks: `${fmt(hasil / 10)}%`, alasan: `koma pada hasil ${fmt(hasil)} bergeser satu tempat ke kiri` },
      ],
      konsep: 'Persen bisa dikurangkan langsung selama satuannya sama-sama persen.',
      langkah: [`Bilangan yang dicari sama dengan ${fmt(besarP)}% − ${fmt(kecilP)}%.`, `Hasilnya ${fmt(hasil)}%.`],
      jebakan: 'Opsi tanpa tanda persen nilainya 100 kali lebih besar.',
    };
  },
  periksa(s) {
    const [kiri, kanan] = angkaDari(teksStem(s));
    return sama(angkaDari(teksKunci(s))[0], kanan - kiri) && teksKunci(s).includes('%') ? null : 'selisih persen salah';
  },
});

const desimalBerulang = famili({
  ...dasar, submateri: 'berhitung', id: 'hitung-desimal-berulang', kapasitas: 60,
  buat(r) {
    const b = r.int(1, 8);
    const a = r.int(b + 1, 9);
    const ulang = (d: number) => `0,${String(d).repeat(6)}…`;
    const nilai = a / b;
    return drafAngka({
      stem: [p(`${ulang(a)} : ${ulang(b)} = …`)],
      nilai,
      tampil: mpDari,
      salah: [
        { n: b / a, alasan: 'pembagian terbalik' },
        { n: (a * b) / 81, alasan: `kedua bilangan dikalikan, ${m(`\\frac{${a}}{9} \\times \\frac{${b}}{9} = \\frac{${a * b}}{81}`)}, padahal soal meminta pembagian` },
        { n: (a + b) / 9, alasan: `kedua bilangan dijumlahkan, ${m(`\\frac{${a}}{9} + \\frac{${b}}{9}`)}, padahal soal meminta pembagian` },
        { n: (a - b) / 9, alasan: `kedua bilangan dikurangkan, ${m(`\\frac{${a}}{9} - \\frac{${b}}{9}`)}, padahal soal meminta pembagian` },
        // Hanya satu bilangan diperlakukan sebagai desimal berulang; yang lain dibaca sebagai desimal satu angka.
        { n: (9 * a) / (10 * b), alasan: `${m(`0{,}${a}${a}${a}\\ldots`)} dibaca ${m(`\\frac{${a}}{10}`)}, padahal desimal berulang ini bernilai ${m(`\\frac{${a}}{9}`)}` },
        { n: (10 * a) / (9 * b), alasan: `${m(`0{,}${b}${b}${b}\\ldots`)} dibaca ${m(`\\frac{${b}}{10}`)}, padahal desimal berulang ini bernilai ${m(`\\frac{${b}}{9}`)}` },
      ],
      konsep: 'Desimal berulang satu angka $0,\\overline{d}$ sama dengan $\\frac{d}{9}$.',
      langkah: [`Ubah kedua bilangan menjadi pecahan: ${m(`\\frac{${a}}{9}`)} dan ${m(`\\frac{${b}}{9}`)}.`, `Penyebut 9 saling habis, sehingga hasilnya ${mp(a, b)}.`],
      caraCepat: 'Cukup bagi kedua angka yang berulang.',
    });
  },
  periksa(s) {
    const a = [...teksStem(s).matchAll(/0,(\d)\1{5}/g)].map((x) => Number(x[1]));
    return a.length === 2 ? cocok(s, a[0] / a[1]) : 'stem tidak terbaca';
  },
});

const duaAngkaTerakhir = famili({
  ...dasar, submateri: 'berhitung', id: 'hitung-dua-angka-terakhir', kapasitas: 500,
  buat(r, t) {
    const n = besar(t, 4, 5, 7);
    const suku = Array.from({ length: n }, (_, i) => r.int(10 ** (i + 1), 10 ** (i + 2) - 1));
    const total = suku.reduce((x, y) => x + y, 0) % 100;
    const dua = (x: number) => String(((x % 100) + 100) % 100).padStart(2, '0');
    const satuan = suku.reduce((x, y) => x + (y % 10), 0) % 10;
    // Hasil QC 2: setiap pengecoh berasal dari satu salah langkah pada kolom satuan, kolom puluhan, atau simpanannya.
    const U = suku.reduce((x, y) => x + (y % 10), 0);
    const T = suku.reduce((x, y) => x + (Math.floor(y / 10) % 10), 0);
    const simpan = Math.floor(U / 10);
    const pengecoh = [
      ...(simpan % 10 ? [{ teks: dua(10 * T + (U % 10)), alasan: `simpanan ${simpan} dari jumlah angka satuan ${U} tidak ditambahkan ke jumlah angka puluhan ${T}` }] : []),
      {
        teks: dua(total + 10),
        alasan: simpan ? `simpanan dari jumlah angka satuan ${U} dihitung ${simpan + 1}, padahal ${simpan}` : `jumlah angka satuan ${U} kurang dari 10, tetapi tetap diberi simpanan 1 ke puluhan`,
      },
      ...(simpan >= 2 ? [{ teks: dua(total - 10), alasan: `simpanan dari jumlah angka satuan ${U} dihitung ${simpan - 1}, padahal ${simpan}` }] : []),
      { teks: dua(total + 1), alasan: `jumlah angka satuan keliru dihitung ${U + 1}, padahal ${U}` },
      ...(U >= 1 ? [{ teks: dua(total - 1), alasan: `jumlah angka satuan keliru dihitung ${U - 1}, padahal ${U}` }] : []),
      { teks: dua(total - 10), alasan: `jumlah angka puluhan keliru dihitung ${T - 1}, padahal ${T}` },
      { teks: dua(total + 20), alasan: `nilai ${dua(total + 20)} tidak diperoleh dari langkah hitung yang benar` },
    ].filter((x, i, xs) => x.teks !== dua(total) && xs.findIndex((y) => y.teks === x.teks) === i).slice(0, 4);
    return {
      stem: [p(`Dua angka terakhir dari hasil penjumlahan ${suku.map((x) => fmt(x)).join(' + ')} adalah …`)],
      kunci: dua(total),
      pengecoh,
      konsep: 'Dua angka terakhir sebuah jumlah hanya ditentukan oleh dua angka terakhir setiap suku.',
      langkah: [`Ambil dua angka terakhir tiap suku: ${suku.map((x) => dua(x)).join(', ')}.`, `Jumlahkan dan ambil dua angka terakhirnya: ${dua(total)}.`],
      caraCepat: `Angka satuan jumlahnya pasti ${satuan}, jadi opsi yang angka satuannya berbeda bisa langsung dibuang.`,
    };
  },
  periksa(s) {
    const a = angkaDari(teksStem(s));
    return a.length >= 2 && teksKunci(s) === String(a.reduce((x, y) => x + y, 0) % 100).padStart(2, '0') ? null : 'dua angka terakhir salah';
  },
});

const persenBerantai = famili({
  ...dasar, submateri: 'berhitung', id: 'hitung-persen-berantai', kapasitas: 150,
  buat(r) {
    const a = r.pick([10, 20, 25, 40, 50, 60, 80]);
    const b = r.pick([5, 10, 20, 25, 30, 40, 50, 75]);
    const [X, Y, Z] = r.pick([['A', 'B', 'C'], ['P', 'Q', 'R'], ['K', 'L', 'M']]);
    const nilai = (a * b) / 100;
    return drafAngka({
      stem: [p(`${X} adalah ${a}% dari ${Y}, dan ${Y} adalah ${b}% dari ${Z}. Maka ${X} adalah …% dari ${Z}.`)],
      nilai,
      salah: [
        { n: a + b, alasan: `persentase dijumlahkan, ${a} + ${b}, padahal persen dari persen dihitung dengan perkalian` },
        { n: a === b ? NaN : Math.abs(a - b), alasan: `persentase dikurangkan, ${Math.max(a, b)} − ${Math.min(a, b)}, padahal persen dari persen dihitung dengan perkalian` },
        { n: a * b, alasan: `hasil kali ${a} × ${b} = ${fmt(a * b)} belum dibagi 100` },
        { n: nilai / 10, alasan: `koma pada hasil ${fmt(nilai)} bergeser satu tempat ke kiri` },
        { n: nilai * 10, alasan: `koma pada hasil ${fmt(nilai)} bergeser satu tempat ke kanan` },
        { n: (100 * a) / b, alasan: `persentase dibagi, ${a} : ${b} × 100, padahal persen dari persen dihitung dengan perkalian` },
      ],
      konsep: 'Persen dari persen dihitung dengan perkalian.',
      langkah: [`${X} = ${a / 100 === 1 ? '' : fmt(a / 100)}${Y} dan ${Y} = ${fmt(b / 100)}${Z}.`, `${X} = ${fmt(a / 100)} × ${fmt(b / 100)} ${Z} = ${fmt(nilai / 100)}${Z}.`, `Dalam persen: ${fmt(nilai)}%.`],
    });
  },
  periksa(s) {
    const [a, b] = angkaDari(teksStem(s));
    return cocok(s, (a * b) / 100);
  },
});

// ---------- Analitis ----------

const HURUF_TIGA = [['p', 'q', 'r'], ['a', 'b', 'c'], ['k', 'l', 'm'], ['x', 'y', 'z']];

const berurutan = famili({
  ...dasar, submateri: 'analitis', id: 'hitung-berurutan', kapasitas: 60,
  buat(r) {
    const [x, y, z] = r.pick(HURUF_TIGA);
    const [nama, beda] = r.pick([['genap berurutan', 2], ['ganjil berurutan', 2], ['kelipatan 3 berurutan', 3], ['kelipatan 5 berurutan', 5]] as const);
    const bentuk = r.int(0, 2);
    const kunci = [m(`${x} + ${z} = 2${y}`), m(`${z} - ${x} = ${2 * beda}`), m(`${y} - ${x} = ${z} - ${y}`)][bentuk];
    const salah = [
      { teks: m(`${x} + ${y} = ${z}`), alasan: 'hanya benar untuk nilai tertentu' },
      { teks: m(`${x} - ${y} = ${beda}`), alasan: `${x} lebih kecil, jadi selisihnya negatif` },
      { teks: m(`${x} + ${y} + ${z} = ${3 * beda + 3}`), alasan: 'jumlahnya bergantung pada bilangan yang dipilih' },
      { teks: m(`${y} = \\frac{${x} - ${z}}{2}`), alasan: 'seharusnya penjumlahan di pembilang, bukan pengurangan' },
    ];
    return {
      stem: [p(`Jika ${x}, ${y}, dan ${z} adalah bilangan ${nama} dengan ${m(`${x} < ${y} < ${z}`)}, maka pernyataan yang pasti benar adalah …`)],
      kunci, pengecoh: salah,
      konsep: `Bilangan ${nama} berselisih tetap ${beda}.`,
      langkah: [`Tulis ${y} = ${x} + ${beda} dan ${z} = ${x} + ${2 * beda}.`, `Substitusikan ke setiap opsi; yang berlaku untuk semua nilai ${x} adalah ${kunci}.`],
      caraCepat: 'Uji dengan satu contoh tiga bilangan, lalu uji lagi dengan contoh lain.',
      bukti: { beda },
    };
  },
  periksa(s) {
    const t = teksStem(s);
    const beda = /kelipatan 3/.test(t) ? 3 : /kelipatan 5/.test(t) ? 5 : 2;
    const [x, y, z] = /bilangan .*?\$(\w) < (\w) < (\w)\$/.exec(t)!.slice(1);
    const awal = /ganjil/.test(t) ? [1, 3, 7, 11, -5] : /kelipatan 3/.test(t) ? [3, 9, 12, -6] : /kelipatan 5/.test(t) ? [5, 20, 35, -10] : [2, 4, 8, 12, -6];
    const contoh = awal.map((a) => ({ [x]: a, [y]: a + beda, [z]: a + 2 * beda }));
    return satuBenar(s, contoh);
  },
});

const banyakDuaAngka = famili({
  ...dasar, submateri: 'analitis', id: 'hitung-banyak-dua-angka', kapasitas: 40,
  buat(r, t) {
    const jenis = t === 'sulit' ? r.pick(['tiga', 'dua-genap']) : 'dua';
    const S = r.int(4, jenis === 'tiga' ? 20 : 16);
    const nilai = hitungDigit(jenis, S);
    if (nilai < 2) return null;
    const benda = jenis === 'tiga' ? 'tiga angka' : jenis === 'dua-genap' ? 'dua angka genap' : 'dua angka';
    return drafAngka({
      stem: [p(`Banyak bilangan ${benda} yang jumlah angkanya ${S} adalah …`)],
      nilai,
      salah: [
        { n: nilai + 1, alasan: 'ada bilangan yang dihitung dua kali atau angka puluhan nol ikut terhitung' },
        { n: nilai - 1, alasan: 'ada pasangan angka yang terlewat' },
        { n: nilai + 2, alasan: 'bilangan yang tidak memenuhi syarat ikut terhitung' },
        { n: S, alasan: 'jumlah angka disamakan dengan banyak bilangan' },
      ],
      konsep: 'Daftarkan kemungkinan angka secara teratur, dimulai dari angka depan terkecil.',
      langkah: [`Angka depan tidak boleh 0 dan setiap angka paling besar 9.`, `Hitung semua susunan yang jumlah angkanya ${S}; diperoleh ${nilai} bilangan.`],
      jebakan: 'Angka paling depan tidak boleh nol.',
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const S = angkaDari(t.replace(/tiga angka|dua angka/g, ''))[0];
    const jenis = /tiga angka/.test(t) ? 'tiga' : /genap/.test(t) ? 'dua-genap' : 'dua';
    let n = 0;
    for (let x = jenis === 'tiga' ? 100 : 10; x < (jenis === 'tiga' ? 1000 : 100); x++) {
      if (String(x).split('').reduce((a, c) => a + Number(c), 0) === S && (jenis !== 'dua-genap' || x % 2 === 0)) n++;
    }
    return cocok(s, n);
  },
});

function hitungDigit(jenis: string, S: number) {
  let n = 0;
  if (jenis === 'tiga') {
    for (let a = 1; a <= 9; a++) for (let b = 0; b <= 9; b++) { const c = S - a - b; if (c >= 0 && c <= 9) n++; }
    return n;
  }
  for (let a = 1; a <= 9; a++) { const b = S - a; if (b >= 0 && b <= 9 && (jenis !== 'dua-genap' || b % 2 === 0)) n++; }
  return n;
}

function permutasi<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutasi([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p2) => [x, ...p2]));
}

const substitusiTanda = famili({
  ...dasar, submateri: 'analitis', id: 'hitung-substitusi-tanda', tingkat: ['sedang', 'sulit'], kapasitas: 120,
  buat(r, t) {
    const himpunan = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4).sort((a, b) => a - b);
    const tanya = r.pick(['negatif', 'positif']);
    const hitung = (arah: string) => permutasi(himpunan).filter(([a, b, c, d]) => (arah === 'negatif' ? a - b + c - d < 0 : a - b + c - d > 0)).length;
    const nilai = hitung(tanya);
    if (nilai === 0) return null;
    void t;
    return drafAngka({
      stem: [p(`Huruf-huruf dalam ekspresi ${m('a - b + c - d')} diganti dengan bilangan ${himpunan.join(', ')} tanpa pengulangan. Banyak cara sehingga diperoleh hasil ${tanya} adalah …`)],
      nilai,
      salah: [
        { n: 24 - nilai, alasan: 'yang dihitung justru hasil yang tidak diminta' },
        { n: nilai / 2, alasan: 'pertukaran antarhuruf pada pasangan yang sama hanya dihitung separuh' },
        { n: nilai / 4, alasan: 'hanya pasangan yang dihitung, tanpa susunan di dalam pasangan' },
        { n: 24, alasan: 'semua susunan dianggap memenuhi' },
      ],
      konsep: `Ekspresi sama dengan ${m('(a + c) - (b + d)')}, jadi cukup bandingkan jumlah dua pasangan.`,
      langkah: [`Total keempat bilangan adalah ${himpunan.reduce((a, b) => a + b, 0)}.`, `Pilih pasangan ${m('(a, c)')} yang membuat hasil ${tanya}.`, `Setiap pasangan memberi 2 × 2 = 4 susunan; totalnya ${nilai} cara.`],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const set = /bilangan ([\d, ]+) tanpa/.exec(t)![1].split(',').map(Number);
    const neg = /hasil negatif/.test(t);
    const n = permutasi(set).filter(([a, b, c, d]) => (neg ? a + c < b + d : a + c > b + d)).length;
    return cocok(s, n);
  },
});

const berbanding = famili({
  ...dasar, submateri: 'analitis', id: 'hitung-berbanding', kapasitas: 200,
  buat(r) {
    const balik = r.next() < 0.6;
    const x1 = r.int(2, 15), y1 = r.int(2, 12), x2 = r.int(2, 20);
    if (x1 === x2) return null;
    const nilai = balik ? (x1 * y1) / x2 : (y1 * x2) / x1;
    const tampil = mpDari;
    const jenis = balik ? 'berbanding terbalik' : 'berbanding lurus';
    return drafAngka({
      stem: [p(`Nilai ${m('x')} ${jenis} dengan ${m('y')}, dan ${m(`x = ${x1}`)} jika ${m(`y = ${y1}`)}. Jika ${m(`x = ${x2}`)}, maka ${m('y')} = …`)],
      nilai, tampil,
      // Hasil QC 2: setiap pengecoh berasal dari satu salah langkah; nilai yang tidak positif tidak dipakai.
      salah: balik
        ? [
          { n: (y1 * x2) / x1, alasan: `rumus berbanding lurus yang dipakai, ${m(`y = \\frac{${y1} \\times ${x2}}{${x1}}`)}, padahal hubungannya berbanding terbalik` },
          { n: x1 * y1, alasan: `hasil kali tetap ${m(`${x1} \\times ${y1} = ${x1 * y1}`)} belum dibagi ${x2}` },
          { n: y1 + x1 - x2 > 0 ? y1 + x1 - x2 : NaN, alasan: `jumlah ${m('x + y')} dianggap tetap sehingga ${m(`y = ${x1} + ${y1} - ${x2}`)}, padahal yang tetap hasil kali ${m('xy')}` },
          { n: x2 / (x1 * y1), alasan: `pembagian terbalik, yang dihitung ${m(`\\frac{${x2}}{${x1 * y1}}`)}, padahal ${m(`y = \\frac{${x1 * y1}}{${x2}}`)}` },
          { n: y1 / x2, alasan: `${y1} langsung dibagi ${x2} tanpa dikalikan ${x1} lebih dulu, padahal ${m(`y = \\frac{${x1} \\times ${y1}}{${x2}}`)}` },
          { n: (x1 * x2) / y1, alasan: `perbandingan disusun ${m(`\\frac{${y1}}{${x1}} = \\frac{${x2}}{y}`)}, padahal pada hubungan terbalik ${m(`${x1} \\times ${y1} = ${x2} \\times y`)}` },
        ]
        : [
          { n: (x1 * y1) / x2, alasan: `rumus berbanding terbalik yang dipakai, ${m(`y = \\frac{${x1} \\times ${y1}}{${x2}}`)}, padahal hubungannya berbanding lurus` },
          { n: (x1 * x2) / y1, alasan: `perbandingan disusun terbalik menjadi ${m(`\\frac{y}{${x2}} = \\frac{${x1}}{${y1}}`)}` },
          { n: y1 * x2, alasan: `hasil kali ${m(`${y1} \\times ${x2} = ${y1 * x2}`)} belum dibagi ${x1}` },
          { n: y1 + x2 - x1 > 0 ? y1 + x2 - x1 : NaN, alasan: `selisih ${m('y - x')} dianggap tetap sehingga ${m(`y = ${y1} + ${x2} - ${x1}`)}, padahal yang tetap hasil bagi ${m('\\frac{y}{x}')}` },
          { n: y1 / x1, alasan: `yang dihitung baru konstanta ${m(`\\frac{y}{x} = \\frac{${y1}}{${x1}}`)}, belum dikalikan ${x2}` },
          { n: x2 / x1, alasan: `yang dihitung hanya ${m(`\\frac{${x2}}{${x1}}`)}, belum dikalikan ${y1}` },
        ],
      konsep: balik ? 'Pada hubungan berbanding terbalik, hasil kali x dan y tetap.' : 'Pada hubungan berbanding lurus, hasil bagi y dan x tetap.',
      langkah: balik
        ? [`Konstanta: ${m(`k = ${x1} \\times ${y1} = ${x1 * y1}`)}.`, `Maka ${m(`y = \\frac{${x1 * y1}}{${x2}}`)}${fpb(x1 * y1, x2) === 1 ? '' : ` = ${tampil(nilai)}`}.`]
        : [`Perbandingan: ${m(`\\frac{y}{${x2}} = \\frac{${y1}}{${x1}}`)}.`, `Maka ${m('y')} = ${tampil(nilai)}.`],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const [x1, y1, x2] = [...t.matchAll(/\$[xy] = (\d+)\$/g)].map((x) => Number(x[1]));
    return cocok(s, /terbalik/.test(t) ? (x1 * y1) / x2 : (y1 * x2) / x1);
  },
});

/** Jenis tiap suku pada ekspresi paritas, dengan x ganjil dan y genap. */
const SUKU_PARITAS: Record<string, [string, 'ganjil' | 'genap', string?][]> = {
  'x^2 + y': [['x^2', 'ganjil'], ['y', 'genap']],
  '3x + 2y': [['3x', 'ganjil'], ['2y', 'genap']],
  'x + 4y': [['x', 'ganjil'], ['4y', 'genap']],
  'x^3 + 2y': [['x^3', 'ganjil'], ['2y', 'genap']],
  '5x + y': [['5x', 'ganjil'], ['y', 'genap']],
  '7x + 6y': [['7x', 'ganjil'], ['6y', 'genap']],
  '2x + 4y': [['2x', 'genap'], ['4y', 'genap']],
  '6x + y': [['6x', 'genap'], ['y', 'genap']],
  '4x + 2y': [['4x', 'genap'], ['2y', 'genap']],
  'x + 3 + y': [['x + 3', 'genap', 'ganjil ditambah ganjil'], ['y', 'genap']],
  'x^2 + 1 + y': [['x^2 + 1', 'genap', 'ganjil ditambah ganjil'], ['y', 'genap']],
  '8x + y': [['8x', 'genap'], ['y', 'genap']],
};

const paritas = famili({
  ...dasar, submateri: 'analitis', id: 'hitung-paritas', kapasitas: 80,
  buat(r) {
    const tanya = r.pick(['ganjil', 'genap']);
    const ganjilSelalu = [`x^2 + y`, `3x + 2y`, `x + 4y`, `x^3 + 2y`, `5x + y`, `7x + 6y`];
    const genapSelalu = [`2x + 4y`, `6x + y`, `4x + 2y`, `x + 3 + y`, `x^2 + 1 + y`, `8x + y`];
    const [benar, salah] = tanya === 'ganjil' ? [ganjilSelalu, genapSelalu] : [genapSelalu, ganjilSelalu];
    const pilih = r.shuffle(salah).slice(0, 4);
    const kunci = r.pick(benar);
    // Hasil QC 2: alasan dan langkah menyebut jenis tiap suku pada ekspresi itu sendiri.
    const uraian = (e: string) => {
      const [[s1, j1, c1], [s2, j2]] = SUKU_PARITAS[e];
      return `${m(s1)} ${j1}${c1 ? ` (${c1})` : ''} dan ${m(s2)} ${j2}, sehingga ${m(e)} selalu ${j1 === j2 ? 'genap' : 'ganjil'}`;
    };
    return {
      stem: [p(`Jika ${m('x')} adalah bilangan bulat ganjil dan ${m('y')} adalah bilangan bulat genap, ekspresi yang selalu menghasilkan bilangan ${tanya} adalah …`)],
      kunci: m(kunci),
      pengecoh: pilih.map((e) => ({ teks: m(e), alasan: uraian(e) })),
      konsep: 'Ganjil + genap = ganjil, ganjil + ganjil = genap, dan kelipatan bilangan genap selalu genap.',
      langkah: [
        `${uraian(kunci)}.`,
        `Keempat ekspresi lain selalu ${tanya === 'ganjil' ? 'genap' : 'ganjil'}, jadi hanya ${m(kunci)} yang selalu ${tanya}.`,
      ],
      caraCepat: `Uji ${m('x = 1')} dan ${m('y = 2')}, lalu uji lagi dengan ${m('x = 3')} dan ${m('y = 4')}.`,
    };
  },
  periksa(s) {
    const tanyaGanjil = /bilangan ganjil adalah/.test(teksStem(s));
    const uji = [[1, 2], [3, 4], [5, 0], [7, 6]];
    const benar = s.opsi.map((o) => uji.every(([x, y]) => {
      const v = nilaiLatex(o.teks!, { x, y });
      return Math.abs(v % 2) === (tanyaGanjil ? 1 : 0);
    }));
    const n = benar.filter(Boolean).length;
    return n === 1 && benar[s.kunci] ? null : `${n} opsi memenuhi`;
  },
});

const maksGenap = famili({
  ...dasar, submateri: 'analitis', id: 'hitung-maks-genap', kapasitas: 60,
  buat(r) {
    const K = r.int(15, 60);
    const syarat = r.pick(['genap', 'ganjil']);
    const nilai = cariMaks(K, syarat);
    return drafAngka({
      stem: [p(`Diketahui ${m('m')} dan ${m('n')} bilangan bulat positif dengan ${m(`m + n < ${K}`)}. Nilai terbesar yang mungkin untuk ${m('m')} agar ${m('mn')} ${syarat} adalah …`)],
      nilai,
      salah: [
        { n: nilai + 1, alasan: 'syarat hasil kali atau batas jumlah tidak terpenuhi' },
        { n: nilai - 1, alasan: 'ada nilai yang lebih besar dan masih memenuhi' },
        { n: nilai + 2, alasan: 'jumlah m dan n melewati batas' },
        { n: nilai - 2, alasan: 'ada nilai yang lebih besar dan masih memenuhi' },
      ],
      konsep: 'Agar m sebesar mungkin, n dipilih sekecil mungkin yang masih memenuhi syarat.',
      langkah: [`Karena ${m(`m + n < ${K}`)}, jumlahnya paling besar ${K - 1}.`, `Coba ${m('n = 1')}, lalu sesuaikan dengan syarat ${m('mn')} ${syarat}.`, `Nilai terbesar ${m('m')} adalah ${nilai}.`],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const K = Number(/m \+ n < (\d+)/.exec(t)![1]);
    const genap = /\$mn\$ genap/.test(t);
    let terbaik = 0;
    for (let a = 1; a < K; a++) for (let b = 1; a + b < K; b++) if ((a * b) % 2 === (genap ? 0 : 1)) terbaik = Math.max(terbaik, a);
    return cocok(s, terbaik);
  },
});

function cariMaks(K: number, syarat: string) {
  for (let a = K - 2; a >= 1; a--) for (let b = 1; a + b < K; b++) if ((a * b) % 2 === (syarat === 'genap' ? 0 : 1)) return a;
  return 1;
}

// ---------- Aljabar ----------

const selisihKuadrat = famili({
  ...dasar, submateri: 'aljabar', id: 'hitung-selisih-kuadrat', kapasitas: 200,
  buat(r) {
    const k = r.pick([1, 2, 3, 4]);
    // a harus lebih besar dari b agar kedua pangkat bernilai positif dan soalnya punya penyelesaian real.
    const a = r.int(6, 20), b = r.int(2, a - 1);
    const pkt = k === 1 ? '' : `^${k}`;
    const [X, Y] = r.pick([['x', 'y'], ['a', 'b'], ['p', 'q']]);
    return drafAngka({
      stem: [p(`Jika ${m(`${X}${pkt} + ${Y}${pkt} = ${a}`)} dan ${m(`${X}${pkt} - ${Y}${pkt} = ${b}`)}, maka ${m(`${X}^{${2 * k}} - ${Y}^{${2 * k}}`)} = …`)],
      nilai: a * b,
      salah: [
        { n: a + b, alasan: `kedua nilai yang diketahui dijumlahkan, ${a} + ${b}, padahal keduanya harus dikalikan` },
        { n: a * a - b * b, alasan: `yang dihitung ${m(`${a}^2 - ${b}^2`)}, padahal ${a} dan ${b} sudah merupakan faktor ${m('(A + B)')} dan ${m('(A - B)')}` },
        { n: a * a + b * b, alasan: `kedua nilai yang diketahui dikuadratkan lalu dijumlahkan, ${m(`${a}^2 + ${b}^2`)}` },
        { n: b * b, alasan: `${m(`${X}^{${2 * k}} - ${Y}^{${2 * k}}`)} disamakan dengan ${m(`(${X}${pkt} - ${Y}${pkt})^2`)}, sehingga yang dihitung ${m(`${b}^2`)}` },
        { n: a * a, alasan: `${m(`${X}^{${2 * k}} - ${Y}^{${2 * k}}`)} disamakan dengan ${m(`(${X}${pkt} + ${Y}${pkt})^2`)}, sehingga yang dihitung ${m(`${a}^2`)}` },
      ],
      konsep: `Selisih kuadrat: ${m('A^2 - B^2 = (A + B)(A - B)')}.`,
      langkah: [`Misalkan ${m(`A = ${X}${pkt}`)} dan ${m(`B = ${Y}${pkt}`)}.`, `${m(`${X}^{${2 * k}} - ${Y}^{${2 * k}} = (A + B)(A - B) = ${a} \\times ${b} = ${a * b}`)}.`],
      caraCepat: 'Langsung kalikan kedua nilai yang diketahui.',
    });
  },
  periksa(s) {
    const n = [...teksStem(s).matchAll(/= (\d+)\$/g)].map((x) => Number(x[1]));
    return cocok(s, n[0] * n[1]);
  },
});

const ubahSubjek = famili({
  ...dasar, submateri: 'aljabar', id: 'hitung-ubah-subjek', tingkat: ['sedang', 'sulit'], kapasitas: 24,
  buat(r) {
    const [a, b, c] = r.pick([['a', 'b', 'c'], ['p', 'q', 'r'], ['x', 'y', 'z'], ['k', 'l', 'm']]);
    const tambah = r.next() < 0.5;
    const ruas = tambah ? `\\frac{1}{${a}} + \\frac{1}{${b}} = \\frac{1}{${c}}` : `\\frac{1}{${a}} - \\frac{1}{${b}} = \\frac{1}{${c}}`;
    const kunci = tambah ? `\\frac{${a}${c}}{${a} - ${c}}` : `\\frac{${a}${c}}{${c} - ${a}}`;
    const lain = tambah ? `\\frac{${a}${c}}{${c} - ${a}}` : `\\frac{${a}${c}}{${a} - ${c}}`;
    return {
      stem: [p(`Diketahui bahwa ${m(ruas)}. Maka ${m(b)} = …`)],
      kunci: m(kunci),
      pengecoh: [
        { teks: m(lain), alasan: 'tanda penyebut terbalik' },
        { teks: m(`\\frac{${a}${c}}{${a} + ${c}}`), alasan: 'penyebut dijumlahkan, seharusnya dikurangkan' },
        { teks: m(tambah ? `\\frac{${a} - ${c}}{${a}${c}}` : `\\frac{${c} - ${a}}{${a}${c}}`), alasan: `yang ditulis masih nilai ${m(`\\frac{1}{${b}}`)}; pecahannya belum dibalik` },
        { teks: m(tambah ? `\\frac{${a} + ${c}}{${a} - ${c}}` : `\\frac{${a} + ${c}}{${c} - ${a}}`), alasan: `pembilang ditulis ${m(`${a} + ${c}`)}, padahal pembilangnya hasil kali ${m(`${a}${c}`)}` },
      ],
      konsep: 'Pindahkan suku yang tidak memuat variabel yang dicari, lalu samakan penyebut.',
      langkah: [
        `${m(`\\frac{1}{${b}} = ${tambah ? `\\frac{1}{${c}} - \\frac{1}{${a}}` : `\\frac{1}{${a}} - \\frac{1}{${c}}`}`)}.`,
        `Samakan penyebut: ${m(`\\frac{1}{${b}} = ${tambah ? `\\frac{${a} - ${c}}{${a}${c}}` : `\\frac{${c} - ${a}}{${a}${c}}`}`)}.`,
        `Balikkan kedua ruas: ${m(`${b} = ${kunci}`)}.`,
      ],
      jebakan: 'Setelah mendapat 1/b, jangan lupa membalik pecahannya.',
    };
  },
  periksa(s) {
    const t = teksStem(s);
    const m1 = /\\frac\{1\}\{(\w)\} ([+-]) \\frac\{1\}\{(\w)\} = \\frac\{1\}\{(\w)\}/.exec(t)!;
    const [a, tanda, b, c] = [m1[1], m1[2], m1[3], m1[4]];
    // Pilih nilai a dan c, hitung b dari persamaan asli, lalu uji opsi.
    const uji = tanda === '+' ? { [a]: 6, [c]: 2 } : { [a]: 2, [c]: 6 };
    const vb = tanda === '+' ? 1 / (1 / uji[c] - 1 / uji[a]) : 1 / (1 / uji[a] - 1 / uji[c]);
    const benar = s.opsi.map((o) => Math.abs(nilaiLatex(o.teks!, uji) - vb) < 1e-9);
    void b;
    return benar.filter(Boolean).length === 1 && benar[s.kunci] ? null : 'kunci tidak memenuhi persamaan';
  },
});

const hitungCampur = famili({
  ...dasar, submateri: 'aljabar', id: 'hitung-campur', kapasitas: 150,
  buat(r) {
    const pr = r.pick([20, 25, 40, 50, 75]);
    const [a, b] = r.pick([[4, 5], [2, 5], [3, 4], [8, 5], [6, 5]]);
    const [c, d] = r.pick([[3, 5], [2, 5], [4, 5], [1, 2], [3, 4]]);
    const [e, f] = r.pick([[3, 2], [1, 2], [5, 4], [2, 5], [3, 4]]);
    const v1 = (pr / 100) * (a / b);
    const v2 = (c / d) / (e / f);
    const nilai = v1 + v2;
    if (Math.abs(nilai * 100 - Math.round(nilai * 100)) > 1e-9) return null;
    const desimal = fmt(c / d);
    return drafAngka({
      stem: [p(`Hasil dari ${m(`${pr}\\% \\times \\frac{${a}}{${b}} + ${desimal.replace(',', '{,}')} \\div \\frac{${e}}{${f}}`)} adalah …`)],
      nilai,
      salah: [
        { n: v1 + (c / d) * (e / f), alasan: 'pembagian pecahan tidak diubah menjadi perkalian dengan kebalikannya' },
        { n: ((pr / 100) * (a / b) + c / d) / (e / f), alasan: 'penjumlahan dikerjakan sebelum pembagian' },
        { n: v1 * v2, alasan: 'kedua bagian dikalikan, seharusnya dijumlahkan' },
        { n: Math.abs(v2 - v1), alasan: 'kedua bagian dikurangkan, seharusnya dijumlahkan' },
      ],
      konsep: 'Kerjakan perkalian dan pembagian lebih dulu, lalu penjumlahan.',
      langkah: [`${pr}% × ${mp(a, b)} = ${fmt(v1)}.`, `${desimal} ÷ ${m(`\\frac{${e}}{${f}}`)} = ${desimal} × ${mp(f, e)} = ${fmt(v2)}.`, `Jumlahnya ${fmt(nilai)}.`],
    });
  },
  periksa(s) {
    const e = rumusStem(s).replace(/(\d+)\\%/, (_, x) => `(${x}/100)`).replace(/\\div/g, '/');
    return cocok(s, nilaiLatex(e));
  },
});

const pecahanLinear = famili({
  ...dasar, submateri: 'aljabar', id: 'hitung-pecahan-linear', kapasitas: 150,
  buat(r) {
    const a = r.pick([2, 3, 4, 5, 6]);
    let b = r.pick([2, 3, 4, 5, 6, 8]);
    if (a === b) b += 1;
    const x = r.int(1, 12);
    const pemb = x * (a + b);
    const peny = a * b;
    return drafAngka({
      stem: [p(`Jika ${m(`\\frac{x}{${a}} + \\frac{x}{${b}} = ${pecahan(pemb, peny)}`)}, maka ${m('x')} = …`)],
      nilai: x,
      // Kunci selalu bulat dan tetap tampil sebagai angka biasa; pengecoh pecahan tampil sebagai pecahan.
      tampil: (n) => (Math.abs(n - Math.round(n)) < 1e-9 ? fmt(Math.round(n)) : mpDari(n)),
      // Hasil QC 2: setiap pengecoh berasal dari satu salah langkah saat menyelesaikan persamaannya.
      salah: [
        { n: pemb, alasan: `kedua ruas sudah dikalikan ${a * b} menjadi ${m(`${a + b}x = ${pemb}`)}, tetapi belum dibagi ${a + b}` },
        { n: pemb / b, alasan: `suku ${m(`\\frac{x}{${b}}`)} terlewat, sehingga yang diselesaikan ${m(`\\frac{x}{${a}} = ${pecahan(pemb, peny)}`)}` },
        { n: pemb / a, alasan: `suku ${m(`\\frac{x}{${a}}`)} terlewat, sehingga yang diselesaikan ${m(`\\frac{x}{${b}} = ${pecahan(pemb, peny)}`)}` },
        { n: (pemb * (a + b)) / (2 * peny), alasan: `pembilang dijumlahkan dengan pembilang dan penyebut dengan penyebut, sehingga ruas kiri dianggap ${m(`\\frac{2x}{${a + b}}`)}` },
        { n: pemb / 2, alasan: `penyebut disamakan menjadi ${a * b} tetapi pembilangnya tidak ikut dikalikan, sehingga ruas kiri dianggap ${m(`\\frac{2x}{${a * b}}`)}` },
      ],
      konsep: 'Samakan penyebut ruas kiri dengan KPK, lalu selesaikan persamaan linear.',
      langkah: [`Ruas kiri menjadi ${m(`\\frac{${a + b}x}{${a * b}}`)}.`, `Selesaikan persamaannya, sehingga ${m(`x = ${x}`)}.`],
    });
  },
  periksa(s) {
    const pz = /\\frac\{x\}\{(\d+)\} \+ \\frac\{x\}\{(\d+)\} = ([^$]+)\$/.exec(teksStem(s))!;
    return cocok(s, nilaiLatex(pz[3]) / (1 / Number(pz[1]) + 1 / Number(pz[2])));
  },
});

const jumlahKuadrat = famili({
  ...dasar, submateri: 'aljabar', id: 'hitung-jumlah-kuadrat', tingkat: ['sedang', 'sulit'], kapasitas: 150,
  buat(r, t) {
    const [X, Y] = r.pick([['x', 'y'], ['a', 'b'], ['p', 'q'], ['m', 'n']]);
    const u = r.int(1, 12), v = r.int(1, 12);
    if (u === v) return null;
    const j = u + v, k = u * v;
    const selisih = t === 'sulit';
    const nilai = selisih ? j * j - 4 * k : j * j - 2 * k;
    const tanya = selisih ? `(${X} - ${Y})^2` : `${X}^2 + ${Y}^2`;
    return drafAngka({
      stem: [p(`Jika ${m(`${X} + ${Y} = ${j}`)} dan ${m(`${X}${Y} = ${k}`)}, maka ${m(tanya)} = …`)],
      nilai,
      salah: [
        { n: j * j, alasan: `kuadrat jumlah dipakai langsung, padahal bagian ${m(`${X}${Y}`)} harus dikurangkan` },
        { n: selisih ? j * j - 2 * k : j * j + 2 * k, alasan: selisih ? `yang dihitung ${m(`${X}^2 + ${Y}^2`)}, bukan kuadrat selisihnya` : `${m(`2${X}${Y}`)} ditambahkan, seharusnya dikurangkan` },
        { n: selisih ? j * j + 4 * k : j * j - k, alasan: selisih ? `${m(`4${X}${Y}`)} ditambahkan, seharusnya dikurangkan` : `koefisien ${m(`${X}${Y}`)} seharusnya 2, bukan 1` },
        selisih
          ? { n: Math.abs(u - v), alasan: `yang dihitung selisih ${m(X)} dan ${m(Y)}, yaitu ${Math.abs(u - v)}, padahal yang diminta kuadrat selisihnya` }
          : { n: j + k, alasan: `kedua nilai yang diketahui langsung dijumlahkan, ${j} + ${k}, tanpa memakai bentuk kuadrat` },
        selisih
          ? { n: j * j - k, alasan: `yang dikurangkan hanya ${m(`${X}${Y}`)}, padahal ${m(`4${X}${Y}`)}` }
          : { n: j * j - 4 * k, alasan: `yang dikurangkan ${m(`4${X}${Y}`)}, padahal ${m(`2${X}${Y}`)}; ${m(`(${X} + ${Y})^2 - 4${X}${Y}`)} adalah rumus ${m(`(${X} - ${Y})^2`)}` },
      ],
      konsep: selisih ? `Kuadrat selisih dapat dinyatakan lewat jumlah dan hasil kali: ${m('(A - B)^2 = (A + B)^2 - 4AB')}.` : `Jumlah kuadrat dapat dinyatakan lewat jumlah dan hasil kali: ${m('A^2 + B^2 = (A + B)^2 - 2AB')}.`,
      langkah: selisih
        ? [`${m(`(${X} - ${Y})^2 = (${X} + ${Y})^2 - 4${X}${Y}`)}.`, `Masukkan nilainya: ${m(`${j}^2 - 4 \\times ${k} = ${j * j} - ${4 * k} = ${nilai}`)}.`]
        : [`${m(`${X}^2 + ${Y}^2 = (${X} + ${Y})^2 - 2${X}${Y}`)}.`, `Masukkan nilainya: ${m(`${j}^2 - 2 \\times ${k} = ${j * j} - ${2 * k} = ${nilai}`)}.`],
      caraCepat: `Nilai ${m(X)} dan ${m(Y)} tidak perlu dicari satu per satu.`,
    });
  },
  periksa(s) {
    const g = /\$\w \+ \w = (\d+)\$ dan \$\w\w = (\d+)\$, maka \$([^$]+)\$/.exec(teksStem(s));
    if (!g) return 'stem tidak terbaca';
    const [j, k] = [Number(g[1]), Number(g[2])];
    // Nilai kedua variabel dicari sebagai akar persamaan kuadrat, lalu rumus pada stem dihitung langsung.
    const akar = Math.sqrt(j * j - 4 * k);
    const [x, y] = [(j + akar) / 2, (j - akar) / 2];
    const huruf = g[3].replace(/[^a-z]/g, '');
    return cocok(s, nilaiLatex(g[3], { [huruf[0]]: x, [huruf[1]]: y }));
  },
});

const kebalikanKuadrat = famili({
  ...dasar, submateri: 'aljabar', id: 'hitung-kebalikan-kuadrat', tingkat: ['sedang', 'sulit'], kapasitas: 80,
  buat(r, t) {
    const X = r.pick(['x', 'y', 'a', 'p']);
    const tambah = r.next() < 0.5;
    const a = tambah ? r.int(3, t === 'sulit' ? 9 : 15) : r.int(2, t === 'sulit' ? 9 : 15);
    const tanda = tambah ? '+' : '-';
    const kuadrat = tambah ? a * a - 2 : a * a + 2;
    const empat = t === 'sulit';
    const nilai = empat ? kuadrat * kuadrat - 2 : kuadrat;
    const pangkat = empat ? 4 : 2;
    return drafAngka({
      stem: [p(`Jika ${m(`${X} ${tanda} \\frac{1}{${X}} = ${a}`)}, maka ${m(`${X}^${pangkat} + \\frac{1}{${X}^${pangkat}}`)} = …`)],
      nilai,
      salah: empat
        ? [
            { n: kuadrat * kuadrat, alasan: 'hasil kuadrat dipakai tanpa dikurangi 2' },
            { n: kuadrat * kuadrat + 2, alasan: 'angka 2 ditambahkan, seharusnya dikurangkan' },
            { n: a ** 4, alasan: 'nilai yang diketahui langsung dipangkatkan 4' },
            { n: a ** 4 - 2, alasan: 'suku tengah pada kuadrat pertama diabaikan' },
          ]
        : [
            { n: a * a, alasan: 'suku tengah hasil pengkuadratan diabaikan' },
            { n: tambah ? a * a + 2 : a * a - 2, alasan: 'tanda suku tengah terbalik' },
            { n: tambah ? a * a - 1 : a * a + 1, alasan: 'suku tengah seharusnya 2, bukan 1' },
            { n: 2 * a, alasan: 'pangkat 2 diperlakukan sebagai kali 2' },
          ],
      konsep: `Kuadratkan kedua ruas. Hasil kali ${m(X)} dengan kebalikannya selalu 1, sehingga suku tengahnya menjadi bilangan.`,
      langkah: [
        `Kuadratkan: ${m(`(${X} ${tanda} \\frac{1}{${X}})^2 = ${X}^2 + \\frac{1}{${X}^2} ${tambah ? '+' : '-'} 2 = ${a * a}`)}.`,
        `Maka ${m(`${X}^2 + \\frac{1}{${X}^2} = ${kuadrat}`)}.`,
        ...(empat ? [`Kuadratkan sekali lagi: ${m(`${X}^4 + \\frac{1}{${X}^4} + 2 = ${kuadrat * kuadrat}`)}, sehingga hasilnya ${nilai}.`] : []),
      ],
      jebakan: 'Pangkat tidak bisa langsung dikenakan pada nilai yang diketahui, karena ada suku tengah.',
    });
  },
  periksa(s) {
    const g = /\$(\w) ([+-]) \\frac\{1\}\{\w\} = (\d+)\$, maka \$\w\^(\d)/.exec(teksStem(s));
    if (!g) return 'stem tidak terbaca';
    const [tanda, a, n] = [g[2], Number(g[3]), Number(g[4])];
    // Nilai variabel dicari sebagai akar positif, lalu ekspresinya dihitung langsung tanpa rumus.
    const x = tanda === '+' ? (a + Math.sqrt(a * a - 4)) / 2 : (a + Math.sqrt(a * a + 4)) / 2;
    return cocok(s, x ** n + 1 / x ** n);
  },
});

// ---------- Persamaan ----------

const spldv = famili({
  ...dasar, submateri: 'persamaan', id: 'hitung-spldv', kapasitas: 200,
  buat(r, t) {
    const x = r.int(2, t === 'mudah' ? 5 : 7), y = r.int(1, t === 'mudah' ? 3 : 5);
    const a = r.int(2, 4), b = r.int(1, 3);
    const [X, Y] = r.pick([['m', 'n'], ['p', 'q'], ['a', 'b'], ['s', 't']]);
    const tanya = r.pick(['kali', 'kuadrat', 'pangkat']);
    const nilai = tanya === 'kali' ? x * y : tanya === 'kuadrat' ? x * x + y * y : x ** y;
    if (nilai > 1000) return null;
    const label = tanya === 'kali' ? `${X}${Y}` : tanya === 'kuadrat' ? `${X}^2 + ${Y}^2` : `${X}^${Y}`;
    const hitung = (u: number, v: number) => (tanya === 'kali' ? u * v : tanya === 'kuadrat' ? u * u + v * v : u ** v);
    // Hasil QC 1: alasan pengecoh harus sesuai dengan hitungannya. Pada pq dan p² + q², menukar variabel tidak mengubah hasil.
    const salahBentuk = tanya === 'kali'
      ? [{ n: x + y, alasan: `yang dihitung ${m(`${X} + ${Y} = ${x + y}`)}, padahal soal meminta hasil kali ${m(label)}` }]
      : tanya === 'kuadrat'
        ? [
          { n: (x + y) ** 2, alasan: `yang dihitung ${m(`(${X} + ${Y})^2`)}, padahal ${m(`${X}^2 + ${Y}^2 = (${X} + ${Y})^2 - 2${X}${Y}`)}` },
          { n: x * y, alasan: `yang dihitung ${m(`${X}${Y} = ${x * y}`)}, padahal soal meminta ${m(label)}` },
        ]
        : [
          { n: y ** x, alasan: `basis dan eksponen tertukar sehingga yang dihitung ${m(`${Y}^${X} = ${y}^${x}`)}` },
          { n: x * y, alasan: `yang dihitung ${m(`${X}${Y} = ${x * y}`)}, padahal soal meminta ${m(label)}` },
        ];
    return drafAngka({
      stem: [p(`Jika ${m(`${a}${X} + ${b === 1 ? '' : b}${Y} = ${a * x + b * y}`)} dan ${m(`${X} - ${Y} = ${x - y}`)}, maka ${m(label)} = …`)],
      nilai,
      salah: [
        ...salahBentuk,
        { n: hitung(x + 1, y), alasan: `nilai ${m(X)} keliru dihitung ${x + 1}, padahal ${m(`${X} = ${x}`)}` },
        { n: hitung(x, y + 1), alasan: `nilai ${m(Y)} keliru dihitung ${y + 1}, padahal ${m(`${Y} = ${y}`)}` },
        { n: hitung(x - 1, y), alasan: `nilai ${m(X)} keliru dihitung ${x - 1}, padahal ${m(`${X} = ${x}`)}` },
      ],
      konsep: 'Selesaikan sistem dua persamaan dengan eliminasi atau substitusi.',
      langkah: [`Dari persamaan kedua, ${m(`${X} = ${Y} ${x - y >= 0 ? '+' : '-'} ${Math.abs(x - y)}`)}.`, `Substitusikan ke persamaan pertama, sehingga ${m(`${X} = ${x}`)} dan ${m(`${Y} = ${y}`)}.`, `Maka ${m(label)} = ${nilai}.`],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /\$(\d)(\w) \+ (\d?)(\w) = (-?\d+)\$ dan \$\w - \w = (-?\d+)\$, maka \$([^$]+)\$/.exec(t)!;
    const [a, X, b, Y, c, d, label] = [Number(g[1]), g[2], Number(g[3] || 1), g[4], Number(g[5]), Number(g[6]), g[7]];
    const y = (c - a * d) / (a + b);
    const x = y + d;
    return cocok(s, nilaiLatex(label.replace(new RegExp(X + Y), `(${x})(${y})`), { [X]: x, [Y]: y }));
  },
});

const jarakAkar = famili({
  ...dasar, submateri: 'persamaan', id: 'hitung-jarak-akar', tingkat: ['sedang', 'sulit'], kapasitas: 100,
  buat(r, t) {
    // (Ax - p)(x - q) = Ax^2 - (p + Aq)x + pq, sehingga akarnya p/A dan q.
    const A = t === 'sulit' ? r.pick([2, 3, 4]) : 1;
    const pp = r.int(-3, 9) * (A === 1 ? 1 : 1), q = r.int(-3, 7);
    const akar1 = pp / A, akar2 = q;
    if (akar1 === akar2 || pp === 0) return null;
    const B = -(pp + A * q), C = pp * q;
    const nilai = Math.abs(akar1 - akar2);
    const tanda = (n: number) => (n === 0 ? '' : n > 0 ? ` + ${n}` : ` - ${-n}`);
    const koefB = B === 0 ? '' : B === 1 ? ' + x' : B === -1 ? ' - x' : `${tanda(B)}x`;
    const pers = `${A === 1 ? '' : A}x^2${koefB}${tanda(C)} = 0`;
    const tampil = mpDari;
    const D = B * B - 4 * A * C;
    const rumus = m('\\frac{\\sqrt{D}}{|a|}');
    // Hasil QC 2: setiap alasan pengecoh harus menjelaskan dari mana angkanya, misalnya D yang dipakai tanpa diakarkan.
    return drafAngka({
      stem: [p(`Jarak antara akar-akar persamaan ${m(pers)} adalah …`)],
      nilai, tampil,
      salah: [
        { n: Math.abs(akar1 + akar2), alasan: `yang dihitung jumlah akar ${m('-\\frac{b}{a}')}, bukan selisihnya` },
        { n: Math.abs(akar1 * akar2), alasan: `yang dihitung hasil kali akar ${m('\\frac{c}{a}')}, bukan selisihnya` },
        {
          n: D / A,
          alasan: A === 1
            ? `pilihan ini memakai nilai ${m(`D = ${D}`)} secara langsung, padahal jarak kedua akar adalah ${rumus} = ${tampil(nilai)}`
            : `${m(`D = ${D}`)} tidak diakarkan sehingga yang dihitung ${m('\\frac{D}{|a|}')}, padahal jarak kedua akar adalah ${rumus} = ${tampil(nilai)}`,
        },
        { n: nilai / 2, alasan: `penyebut ${m('2a')} dipakai, padahal jarak kedua akar memakai ${m('|a|')}` },
        ...(A === 1 ? [] : [{ n: nilai * A, alasan: `${m(`\\sqrt{D} = ${tampil(nilai * A).replace(/\$/g, '')}`)} belum dibagi ${m(`|a| = ${A}`)}` }]),
        { n: Math.max(Math.abs(akar1), Math.abs(akar2)), alasan: `yang dihitung salah satu akar saja, bukan jarak kedua akar` },
        { n: Math.abs(akar1 + akar2) / 2, alasan: `yang dihitung titik tengah kedua akar ${m('-\\frac{b}{2a}')}, bukan jaraknya` },
      ],
      konsep: `Jarak akar ${m('|x_1 - x_2| = \\frac{\\sqrt{D}}{|a|}')}.`,
      langkah: [`Diskriminan: ${m(`D = b^2 - 4ac = ${D}`)}.`, `Jarak akar = ${m(`\\frac{\\sqrt{${D}}}{${A}}`)} = ${tampil(nilai)}.`],
    });
  },
  periksa(s) {
    const e = /\$([^$]*)= 0\$/.exec(teksStem(s))![1].replace(/\s+/g, '');
    const g = /^(\d*)x\^2(?:([+-]\d*)x)?([+-]\d+)?$/.exec(e)!;
    const a = Number(g[1] || 1);
    const b = g[2] === undefined ? 0 : g[2] === '+' ? 1 : g[2] === '-' ? -1 : Number(g[2]);
    const c = Number(g[3] || 0);
    return cocok(s, Math.sqrt(b * b - 4 * a * c) / a);
  },
});

// ---------- Geometri ----------

const SEGITIGA = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [20, 21, 29], [12, 16, 20]];

const sudutSegitiga = famili({
  ...dasar, submateri: 'geometri', id: 'hitung-sudut-luar', kapasitas: 200,
  buat(r) {
    const x = r.int(4, 18);
    const a = 2 * x, b = 3 * x;
    if (a + b >= 170) return null;
    const luar = a + b;
    const [A, B, C] = r.pick([['A', 'B', 'C'], ['P', 'Q', 'R'], ['K', 'L', 'M']]);
    return drafAngka({
      stem: [p(`Pada segitiga ${A}${B}${C}, besar sudut ${A} = ${a}° dan sudut ${B} = ${b}°. Sisi ${B}${C} diperpanjang melewati ${C}. Besar sudut luar di titik ${C} adalah …`)],
      nilai: luar,
      tampil: (n) => `${fmt(n)}°`,
      salah: [
        { n: 180 - luar, alasan: `yang dihitung sudut dalam di ${C}, yaitu 180° − ${luar}°, bukan sudut luarnya` },
        { n: 180 - a, alasan: `yang dihitung sudut luar di ${A}, yaitu 180° − ${a}°, bukan di ${C}` },
        { n: 180 - b, alasan: `yang dihitung sudut luar di ${B}, yaitu 180° − ${b}°, bukan di ${C}` },
        { n: b - a, alasan: `yang dihitung selisih kedua sudut, ${b}° − ${a}°, padahal sudut luar adalah jumlahnya` },
        { n: b, alasan: `yang dipakai hanya sudut ${B}, padahal sudut luar di ${C} sama dengan jumlah sudut ${A} dan ${B}` },
      ],
      konsep: 'Sudut luar segitiga sama dengan jumlah dua sudut dalam yang tidak bersisian dengannya.',
      langkah: [`Sudut luar di ${C} = ${a}° + ${b}° = ${luar}°.`],
      caraCepat: `Tidak perlu menghitung sudut dalam di ${C}.`,
    });
  },
  periksa(s) {
    const [a, b] = angkaDari(teksStem(s));
    return cocok(s, a + b);
  },
});

const pythagorasLuas = famili({
  ...dasar, submateri: 'geometri', id: 'hitung-pythagoras', kapasitas: 60,
  buat(r, t) {
    const [a, b, c] = r.pick(SEGITIGA);
    const k = r.int(1, t === 'mudah' ? 2 : 3);
    const [A, B, H] = [a * k, b * k, c * k];
    const tanya = r.pick(['luas', 'keliling']);
    const nilai = tanya === 'luas' ? (A * B) / 2 : A + B + H;
    return drafAngka({
      stem: [p(`Sebuah segitiga siku-siku memiliki sisi miring ${H} cm dan salah satu sisi siku-sikunya ${A} cm. ${tanya === 'luas' ? 'Luas' : 'Keliling'} segitiga tersebut adalah …`)],
      nilai,
      tampil: (n) => `${fmt(n)} ${tanya === 'luas' ? 'cm²' : 'cm'}`,
      // Hasil QC 2: pengecoh luas dan keliling berasal dari salah langkah yang berbeda.
      salah: tanya === 'luas'
        ? [
          { n: (A * H) / 2, alasan: `sisi miring ${H} cm dipakai sebagai tinggi, padahal alas dan tinggi adalah kedua sisi siku-siku` },
          { n: A * B, alasan: `hasil kali ${A} × ${B} belum dibagi 2` },
          { n: (A * (H - A)) / 2, alasan: `sisi siku-siku yang lain dianggap ${H} − ${A} = ${H - A} cm, padahal ${m(`\\sqrt{${H}^2 - ${A}^2} = ${B}`)}` },
          { n: A + B + H, alasan: 'yang dihitung keliling, bukan luas' },
          { n: (B * H) / 2, alasan: `sisi ${B} cm dan sisi miring ${H} cm dipakai sebagai alas dan tinggi, padahal alas dan tinggi adalah kedua sisi siku-siku` },
        ]
        : [
          { n: A + H, alasan: `sisi siku-siku yang lain, ${B} cm, tidak ikut dijumlahkan` },
          { n: 2 * H, alasan: `sisi siku-siku yang lain dianggap ${H} − ${A} = ${H - A} cm, padahal ${m(`\\sqrt{${H}^2 - ${A}^2} = ${B}`)}` },
          { n: A + B, alasan: `sisi miring ${H} cm tidak ikut dijumlahkan` },
          { n: (A * B) / 2, alasan: 'yang dihitung luas, bukan keliling' },
          { n: B + H, alasan: `sisi ${A} cm yang sudah diketahui tidak ikut dijumlahkan` },
        ],
      konsep: 'Sisi siku-siku yang belum diketahui dicari dengan teorema Pythagoras.',
      langkah: [`Sisi lainnya ${m(`\\sqrt{${H}^2 - ${A}^2} = ${B}`)} cm.`, tanya === 'luas' ? `Luas = ${m(`\\frac{1}{2} \\times ${A} \\times ${B} = ${nilai}`)} cm².` : `Keliling = ${A} + ${B} + ${H} = ${nilai} cm.`],
      caraCepat: `Kenali tripel Pythagoras ${a}, ${b}, ${c}.`,
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const [H, A] = angkaDari(t);
    const B = Math.sqrt(H * H - A * A);
    return cocok(s, /Luas/.test(t) ? (A * B) / 2 : A + B + H);
  },
});

// ---------- Fungsi ----------

const komposisiNilai = famili({
  ...dasar, submateri: 'fungsi', id: 'hitung-komposisi', kapasitas: 300,
  buat(r) {
    const a = r.int(2, 6), b = r.int(-5, 7) || 3, c = r.int(-4, 6) || 2, k = r.int(1, 5);
    const f = (x: number) => a * x + b;
    const g = (x: number) => x * x + c;
    const tanda = (n: number) => (n >= 0 ? `+ ${n}` : `- ${-n}`);
    return drafAngka({
      stem: [p(`Diketahui ${m(`f(x) = ${a}x ${tanda(b)}`)} dan ${m(`g(x) = x^2 ${tanda(c)}`)}. Nilai ${m(`f(g(${k}))`)} adalah …`)],
      nilai: f(g(k)),
      salah: [
        { n: g(f(k)), alasan: 'urutan fungsi tertukar menjadi g(f(k))' },
        { n: f(k) + g(k), alasan: 'kedua fungsi dijumlahkan, bukan disusun' },
        { n: f(k) * g(k), alasan: 'kedua fungsi dikalikan, bukan disusun' },
        { n: f(k), alasan: 'fungsi g belum diterapkan' },
      ],
      konsep: 'Fungsi komposisi dikerjakan dari yang paling dalam.',
      langkah: [`${m(`g(${k}) = ${k * k} ${tanda(c)} = ${g(k)}`)}.`, `${m(`f(${g(k)}) = ${a} \\times ${g(k)} ${tanda(b)} = ${f(g(k))}`)}.`],
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /f\(x\) = (\d+)x ([+-]) (\d+)\$ dan \$g\(x\) = x\^2 ([+-]) (\d+)\$.*f\(g\((\d+)\)\)/.exec(t)!;
    const [a, b, c, k] = [Number(g[1]), Number(g[2] + g[3]), Number(g[4] + g[5]), Number(g[6])];
    return cocok(s, a * (k * k + c) + b);
  },
});

const komposisiSimbol = famili({
  ...dasar, submateri: 'fungsi', id: 'hitung-komposisi-simbol', tingkat: ['sedang', 'sulit'], kapasitas: 30,
  buat(r) {
    const a = r.int(2, 5), b = r.int(1, 6), k = r.int(2, 3);
    const hasilA = a ** k;
    const hasilB = k === 2 ? b * (a + 1) : b * (a * a + a + 1);
    const nama = k === 2 ? 'f(f(x))' : 'f(f(f(x)))';
    const kunci = m(`${hasilA}x + ${hasilB}`);
    // Hasil QC 2: setiap pengecoh berasal dari satu salah langkah saat menyusun fungsi.
    // Pada a = 2 dan k = 2 opsinya kembar sehingga soal ditolak, sama seperti versi sebelumnya.
    const pengecoh = [
      { teks: m(`${hasilA}x + ${b}`), alasan: `hanya koefisien ${m('x')} yang disusun; konstanta ${b} di dalam kurung terlewat sehingga konstantanya tetap ${b}` },
      { teks: m(`${a * k}x + ${b * k}`), alasan: `${m(nama)} dianggap sama dengan ${k} kali ${m('f(x)')}` },
      { teks: m(`${a * k}x + ${hasilB}`), alasan: `koefisien ${m('x')} dikalikan ${k}, padahal seharusnya dipangkatkan ${k}` },
      { teks: m(`${hasilA}x + ${hasilB - b}`), alasan: `konstanta ${b} pada langkah terakhir belum ditambahkan` },
      { teks: m(`${hasilA}x + ${k * b}`), alasan: `konstanta ${b} di dalam kurung tidak ikut dikalikan ${a}` },
    ].filter((o, i, xs) => o.teks !== kunci && xs.findIndex((z) => z.teks === o.teks) === i).slice(0, 4);
    return {
      stem: [p(`Misalkan ${m(`f(x) = ${a}x + ${b}`)}. Maka ${m(nama)} = …`)],
      kunci, pengecoh,
      konsep: 'Substitusikan fungsi ke dalam dirinya sendiri, lalu sederhanakan.',
      langkah: [`${m(`f(f(x)) = ${a}(${a}x + ${b}) + ${b} = ${a * a}x + ${b * (a + 1)}`)}.`, ...(k === 3 ? [`${m(`f(f(f(x))) = ${a}(${a * a}x + ${b * (a + 1)}) + ${b} = ${hasilA}x + ${hasilB}`)}.`] : [])],
    };
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /f\(x\) = (\d+)x \+ (\d+)/.exec(t)!;
    const [a, b] = [Number(g[1]), Number(g[2])];
    const f = (x: number) => a * x + b;
    const uji = [0, 1, 2, 5];
    const komposisi = (x: number) => (/f\(f\(f\(x\)\)\)/.test(t) ? f(f(f(x))) : f(f(x)));
    const benar = s.opsi.map((o) => uji.every((x) => Math.abs(nilaiLatex(o.teks!, { x }) - komposisi(x)) < 1e-9));
    return benar.filter(Boolean).length === 1 && benar[s.kunci] ? null : 'kunci tidak sama dengan komposisi';
  },
});

// ---------- Operasi biner ----------

const jumlahAngka = (n: number) => String(Math.abs(n)).split('').reduce((a, c) => a + Number(c), 0);

const operasiBiner = famili({
  ...dasar, submateri: 'operasi-biner', id: 'hitung-operasi-biner', kapasitas: 400,
  buat(r) {
    const a = r.int(3, 9), b = r.int(2, 9), c = r.int(2, 6);
    const jenis = r.pick(['digit', 'kali-tambah', 'kuadrat-kurang']);
    const lambang = r.pick(['\\oplus', '\\otimes', '\\odot']);
    const op = jenis === 'digit' ? (x: number, y: number) => jumlahAngka(x * y)
      : jenis === 'kali-tambah' ? (x: number, y: number) => x * y + x - y
        : (x: number, y: number) => x * x - 2 * y;
    const [u, v] = r.pick([[3, 7], [6, 8], [9, 4], [5, 7], [8, 3]]);
    const definisi = jenis === 'digit' ? `${m(`x ${lambang} y`)} adalah jumlah angka-angka pada hasil kali ${m('x')} dan ${m('y')}. Misalnya, ${m(`${u} ${lambang} ${v} = ${jumlahAngka(u * v)}`)} karena ${m(`${u} \\times ${v} = ${u * v}`)}.`
      : jenis === 'kali-tambah' ? `${m(`x ${lambang} y = xy + x - y`)}.` : `${m(`x ${lambang} y = x^2 - 2y`)}.`;
    const dalam = op(a, b);
    const nilai = op(dalam, c);
    return drafAngka({
      stem: [p(`Misalkan ${definisi} Maka ${m(`(${a} ${lambang} ${b}) ${lambang} ${c}`)} = …`)],
      nilai,
      salah: [
        { n: dalam, alasan: `yang dihitung baru ${m(`${a} ${lambang} ${b} = ${dalam}`)}; operasi kedua dengan ${c} belum dikerjakan` },
        { n: op(a, op(b, c)), alasan: 'tanda kurung diabaikan, operasi dikerjakan dari kanan' },
        { n: op(c, dalam), alasan: `urutan bilangan pada operasi kedua tertukar menjadi ${m(`${c} ${lambang} ${dalam}`)}` },
        { n: op(op(b, a), c), alasan: `urutan bilangan pada operasi pertama tertukar menjadi ${m(`${b} ${lambang} ${a}`)}` },
        ...(jenis === 'digit'
          ? [
            { n: dalam * c, alasan: `hasil kali ${m(`${dalam} \\times ${c} = ${dalam * c}`)} belum dijumlahkan angka-angkanya` },
            { n: jumlahAngka(a * b * c), alasan: `hasil kali pertama ${a * b} langsung dikalikan ${c} tanpa dijumlahkan angka-angkanya dulu` },
            { n: a * b * c, alasan: `angka-angka hasil kali tidak dijumlahkan sama sekali, sehingga yang dihitung ${m(`${a} \\times ${b} \\times ${c}`)}` },
            { n: jumlahAngka(nilai), alasan: `angka-angka ${nilai} dijumlahkan sekali lagi, padahal operasi kedua hanya meminta satu kali penjumlahan angka` },
            { n: a + b + c, alasan: `yang dijumlahkan bilangannya sendiri, ${a} + ${b} + ${c}, bukan angka-angka hasil kalinya` },
            { n: dalam + c, alasan: `operasi kedua dikerjakan sebagai penjumlahan biasa, ${dalam} + ${c}, padahal ${dalam} dan ${c} harus dikalikan dulu` },
          ]
          : jenis === 'kali-tambah'
            ? [
              { n: dalam * c, alasan: `pada operasi kedua hanya ${m(`xy = ${dalam} \\times ${c}`)} yang dihitung; suku ${m('x - y')} terlewat` },
              { n: dalam * c - dalam + c, alasan: `pada operasi kedua suku ${m('x - y')} dihitung sebagai ${m(`${c} - ${dalam}`)}` },
            ]
            : [
              { n: 2 * dalam - 2 * c, alasan: `pada operasi kedua ${m(`${dalam}^2`)} dihitung sebagai ${m(`2 \\times ${dalam}`)}` },
              { n: dalam * dalam - c, alasan: `faktor 2 pada suku ${m('2y')} terlewat di operasi kedua, sehingga yang dikurangkan ${c}, bukan ${2 * c}` },
              { n: (a * a - b) ** 2 - 2 * c, alasan: `faktor 2 pada suku ${m('2y')} terlewat di operasi pertama, sehingga ${m(`${a} ${lambang} ${b}`)} dihitung ${a * a - b}` },
            ]),
        { n: nilai + 1, alasan: 'hasil hitung akhir kurang teliti' },
      ],
      konsep: 'Ikuti definisi operasi dan kerjakan dari dalam kurung.',
      langkah: [`${m(`${a} ${lambang} ${b} = ${dalam}`)}.`, `${m(`${dalam} ${lambang} ${c} = ${nilai}`)}.`],
      bukti: { jenis },
    });
  },
  periksa(s) {
    const t = teksStem(s);
    const g = /\((\d+) \\\w+ (\d+)\) \\\w+ (\d+)/.exec(t)!;
    const [a, b, c] = [Number(g[1]), Number(g[2]), Number(g[3])];
    const op = /jumlah angka-angka/.test(t) ? (x: number, y: number) => String(Math.abs(x * y)).split('').map(Number).reduce((u, v) => u + v, 0)
      : /xy \+ x - y/.test(t) ? (x: number, y: number) => x * y + x - y : (x: number, y: number) => x ** 2 - 2 * y;
    return cocok(s, op(op(a, b), c));
  },
});

// ---------- JKW dan VDW ----------

const jkwWaktu = famili({
  ...dasar, submateri: 'jkw', id: 'hitung-jkw-susul', kapasitas: 300,
  buat(r) {
    const v1 = r.pick([40, 45, 50, 60]), selisih = r.pick([10, 15, 20, 30]), v2 = v1 + selisih;
    const jeda = r.pick([1, 2, 3]);
    const [A, B] = r.shuffle(NAMA).slice(0, 2);
    const nilai = (v1 * jeda) / selisih;
    if (!Number.isInteger(nilai * 2)) return null;
    return drafAngka({
      stem: [p(`${A} berangkat dengan kecepatan ${v1} km/jam. Setelah ${jeda} jam, ${B} berangkat dari tempat yang sama dengan kecepatan ${v2} km/jam. ${B} menyusul ${A} setelah berkendara selama …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} jam`,
      salah: [
        { n: nilai + jeda, alasan: 'waktu tunggu ikut dijumlahkan, padahal yang ditanya lama berkendara kedua' },
        { n: (v2 * jeda) / selisih, alasan: 'jarak awal dihitung dari kecepatan yang menyusul' },
        { n: (v1 * jeda) / v2, alasan: 'jarak awal dibagi kecepatan, seharusnya dibagi selisih kecepatan' },
        { n: (v1 * jeda) / (v1 + v2), alasan: 'kecepatan dijumlahkan seperti gerak berlawanan arah' },
        // Pengecoh kedua selalu sama dengan yang pertama, sehingga satu salah langkah lagi disiapkan.
        { n: jeda, alasan: `jarak awal ${v1 * jeda} km dibagi kecepatan ${A} ${v1} km/jam, padahal seharusnya dibagi selisih kecepatan ${selisih} km/jam` },
      ],
      konsep: 'Pada gerak searah, waktu menyusul sama dengan jarak awal dibagi selisih kecepatan.',
      langkah: [`Jarak awal: ${v1} × ${jeda} = ${v1 * jeda} km.`, `Selisih kecepatan: ${v2} − ${v1} = ${selisih} km/jam.`, `Waktu: ${v1 * jeda} : ${selisih} = ${fmt(nilai)} jam.`],
    });
  },
  periksa(s) {
    const [v1, jeda, v2] = angkaDari(teksStem(s));
    return cocok(s, (v1 * jeda) / (v2 - v1));
  },
});

const jkwRata = famili({
  ...dasar, submateri: 'jkw', id: 'hitung-jkw-rata', tingkat: ['sedang', 'sulit'], kapasitas: 40,
  buat(r) {
    const [v1, v2] = r.pick([[40, 60], [30, 60], [60, 90], [20, 30], [45, 90], [48, 80], [36, 45], [50, 75], [24, 40], [70, 105], [30, 45], [60, 120]]);
    const nilai = (2 * v1 * v2) / (v1 + v2);
    const [dari, ke] = r.pick([['Bandung', 'Cirebon'], ['Solo', 'Semarang'], ['Medan', 'Binjai'], ['Malang', 'Kediri'], ['Bogor', 'Sukabumi']]);
    return drafAngka({
      stem: [p(`Sebuah mobil melaju dari ${dari} ke ${ke} dengan kecepatan ${v1} km/jam, lalu kembali melalui jalan yang sama dengan kecepatan ${v2} km/jam. Kecepatan rata-rata mobil untuk seluruh perjalanan adalah …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} km/jam`,
      salah: [
        { n: (v1 + v2) / 2, alasan: 'kecepatan dirata-ratakan langsung, padahal waktu tempuhnya berbeda' },
        { n: v1 + v2, alasan: 'kedua kecepatan dijumlahkan' },
        { n: Math.abs(v2 - v1), alasan: 'kedua kecepatan dikurangkan' },
        { n: (v1 * v2) / (v1 + v2), alasan: 'jarak pulang-pergi hanya dihitung satu kali' },
      ],
      konsep: 'Kecepatan rata-rata adalah total jarak dibagi total waktu.',
      langkah: [`Misalkan jarak satu arah ${m('s')}. Total jarak ${m('2s')}.`, `Total waktu ${m(`\\frac{s}{${v1}} + \\frac{s}{${v2}}`)}.`, `Kecepatan rata-rata = ${m(`\\frac{2 \\times ${v1} \\times ${v2}}{${v1} + ${v2}}`)} = ${fmt(nilai, 2)} km/jam.`],
      jebakan: 'Rata-rata biasa hanya benar jika waktu tempuhnya sama.',
    });
  },
  periksa(s) {
    const [v1, v2] = angkaDari(teksStem(s));
    return cocok(s, (2 * v1 * v2) / (v1 + v2));
  },
});

const vdwPompa = famili({
  ...dasar, submateri: 'vdw', id: 'hitung-vdw-pompa', kapasitas: 200,
  buat(r) {
    const V = r.pick([60, 80, 100, 120, 150, 180, 200, 240]);
    const keluar = r.pick([4, 5, 6, 8, 10]);
    const masuk = r.int(1, keluar - 1);
    const nilai = V / (keluar - masuk);
    if (!Number.isInteger(nilai)) return null;
    return drafAngka({
      stem: [p(`Sebuah bak berisi ${V} liter air. Air dipompa keluar dengan laju ${keluar} liter per menit, sementara keran pengisi tetap mengalirkan air ke dalam bak dengan laju ${masuk} liter per menit. Bak kosong setelah …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} menit`,
      salah: [
        { n: V / keluar, alasan: 'aliran masuk dari keran tidak diperhitungkan' },
        { n: V / (keluar + masuk), alasan: 'kedua laju dijumlahkan, seharusnya dikurangkan' },
        { n: V / masuk, alasan: 'yang dipakai hanya laju aliran masuk' },
        { n: V * (keluar - masuk), alasan: `volume dikalikan laju bersih, ${V} × ${keluar - masuk}, padahal waktu = volume : laju bersih` },
        { n: V / keluar + V / masuk, alasan: `waktu masing-masing dihitung terpisah lalu dijumlahkan, ${V} : ${keluar} + ${V} : ${masuk}, padahal yang digabung seharusnya lajunya` },
        { n: V / masuk - V / keluar, alasan: `waktu masing-masing dihitung terpisah lalu dikurangkan, ${V} : ${masuk} − ${V} : ${keluar}, padahal yang dikurangkan seharusnya lajunya` },
      ],
      konsep: 'Laju bersih adalah laju keluar dikurangi laju masuk.',
      langkah: [`Laju bersih: ${keluar} − ${masuk} = ${keluar - masuk} liter per menit.`, `Waktu: ${V} : ${keluar - masuk} = ${fmt(nilai)} menit.`],
      jebakan: 'Keran tetap mengalir, jadi air tidak berkurang sebesar laju pompa.',
    });
  },
  periksa(s) {
    const [V, kel, mas] = angkaDari(teksStem(s));
    return cocok(s, V / (kel - mas));
  },
});

const vdwDuaPipa = famili({
  ...dasar, submateri: 'vdw', id: 'hitung-vdw-dua-pipa', kapasitas: 80,
  buat(r) {
    const [a, b] = r.pick([[6, 12], [10, 15], [12, 20], [15, 30], [20, 30], [12, 24], [6, 3], [18, 9], [8, 24], [30, 60]]);
    const nilai = (a * b) / (a + b);
    return drafAngka({
      stem: [p(`Pipa A dapat mengisi sebuah tangki kosong dalam ${a} menit, sedangkan pipa B dalam ${b} menit. Jika kedua pipa dibuka bersamaan, tangki penuh dalam …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} menit`,
      salah: [
        { n: (a + b) / 2, alasan: 'waktu kedua pipa dirata-ratakan' },
        { n: a + b, alasan: 'waktu kedua pipa dijumlahkan' },
        { n: Math.abs(a - b), alasan: 'waktu kedua pipa dikurangkan' },
        { n: Math.min(a, b) / 2, alasan: 'pipa yang lebih cepat dianggap bekerja dua kali lipat' },
      ],
      konsep: 'Laju pengisian dijumlahkan: bagian tangki per menit.',
      langkah: [`Laju gabungan: ${mp(1, a)} + ${mp(1, b)} = ${mp(a + b, a * b)} tangki per menit.`, `Waktu: kebalikannya, yaitu ${fmt(nilai, 2)} menit.`],
    });
  },
  periksa(s) {
    const [a, b] = angkaDari(teksStem(s));
    return cocok(s, (a * b) / (a + b));
  },
});

export const FAMILI_HITUNG: Famili[] = [
  akarGabung, akarRasional, pecahanSilang, selisihPersen, desimalBerulang, duaAngkaTerakhir, persenBerantai,
  berurutan, banyakDuaAngka, substitusiTanda, berbanding, paritas, maksGenap,
  selisihKuadrat, ubahSubjek, hitungCampur, pecahanLinear, jumlahKuadrat, kebalikanKuadrat,
  spldv, jarakAkar,
  sudutSegitiga, pythagorasLuas,
  komposisiNilai, komposisiSimbol,
  operasiBiner,
  jkwWaktu, jkwRata,
  vdwPompa, vdwDuaPipa,
];
