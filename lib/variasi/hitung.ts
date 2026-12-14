import type { Soal, Tingkat } from '../types';
import { angkaDari, cocok, drafAngka, famili, fmt, fpb, m as mTeks, mp, mpDari, nilaiLatex, nilaiOpsi, NAMA, p, pecahan, sama, satuBenar, teksKunci, teksStem, type Draf, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'hitung' };
/** LaTeX sebaris; bilangan boleh langsung dimasukkan. */
const m = (x: string | number) => mTeks(String(x));
const besar = (t: Tingkat, a: number, b: number, c: number) => (t === 'mudah' ? a : t === 'sedang' ? b : c);

/** Ekspresi LaTeX pertama di stem. */
const rumusStem = (s: Soal) => /\$([^$]+)\$/.exec(teksStem(s))?.[1] ?? '';

// Pembantu penulisan penyelesaian gaya FR.
/** Angka di dalam LaTeX: gaya Indonesia, koma desimal ditulis {,}. */
const lx = (n: number, d = 4) => fmt(n, d).replace(/−/g, '-').replace(',', '{,}');
/** Suku bertanda dengan spasi untuk ditulis setelah suku lain; nol tidak ditulis. */
const ts = (n: number) => (n === 0 ? '' : n > 0 ? ` + ${n}` : ` - ${-n}`);
/** Bilangan negatif diberi kurung, misalnya saat dikalikan atau dikuadratkan. */
const kr = (n: number) => (n < 0 ? `(${n})` : String(n));
/** Tanda "=" bila lx(n, d) tepat, "\approx" bila dibulatkan. */
const eqx = (n: number, d = 4) => (Math.abs(Math.round(n * 10 ** d) - n * 10 ** d) < 1e-6 ? '=' : '\\approx');
/** Pecahan LaTeX tanpa tanda dolar, dari nilai rasional. */
const fr = (n: number) => mpDari(n).replace(/\$/g, '');

const CADANGAN = /^nilai .+ tidak diperoleh dari langkah hitung yang benar$/;
/** Mengganti alasan pengecoh cadangan dari dasar.ts dengan alasan khusus famili. Teks dan urutan opsi tidak berubah. */
function gantiCadangan(d: Draf | null, alasan: (teks: string, n: number) => string): Draf | null {
  if (d) d.pengecoh = d.pengecoh.map((x) => (CADANGAN.test(x.alasan) ? { ...x, alasan: alasan(x.teks, nilaiOpsi(x.teks)) } : x));
  return d;
}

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
      { teks: bentuk(koefX, koefY, '+'), alasan: `${m(`-${b * v}\\sqrt{${y}} + ${c * w}\\sqrt{${y}} = -${koefY}\\sqrt{${y}}`)}, tanda negatifnya hilang` },
      { teks: bentuk(koefX, b * v + c * w, '-'), alasan: `${m(`-${b * v} - ${c * w} = -${b * v + c * w}`)}, suku ketiga yang positif ikut dikurangkan` },
      { teks: bentuk(a + u, koefY, '-'), alasan: `${m(`${a} + ${u} = ${a + u}`)}, padahal ${m(`${a} \\times ${u} = ${koefX}`)}` },
      ...(tukar === 0 ? [] : [{
        teks: bentuk(koefX, Math.abs(tukar), tukar > 0 ? '-' : '+'),
        alasan: `${m(`-${b} \\times ${w} + ${c} \\times ${v} = ${-tukar}`)}, hasil akar suku kedua dan ketiga tertukar`,
      }]),
      { teks: bentuk(a * u * u, koefY, '-'), alasan: `${m(`${a} \\times ${u * u} = ${a * u * u}`)}, padahal ${m(`\\sqrt{${u * u}} = ${u}`)}` },
    ].filter((o, i, xs) => o.teks !== kunci && xs.findIndex((z) => z.teks === o.teks) === i).slice(0, 4);
    return {
      stem: [p(`Bentuk sederhana dari ${m(ekspr)} adalah …`)],
      kunci, pengecoh,
      konsep: 'Keluarkan faktor kuadrat sempurna: $\\sqrt{k^2 n} = k\\sqrt{n}$. Hanya suku berakar sama yang boleh digabung.',
      penyelesaian: [
        `Diketahui: ${m(ekspr)}`,
        m(`\\sqrt{${u * u * x}} = \\sqrt{${u * u} \\times ${x}} = ${u}\\sqrt{${x}}`),
        m(`${a}\\sqrt{${u * u * x}} = ${a} \\times ${u}\\sqrt{${x}} = ${koefX}\\sqrt{${x}}`),
        m(`\\sqrt{${v * v * y}} = \\sqrt{${v * v} \\times ${y}} = ${v}\\sqrt{${y}}`),
        m(`${b}\\sqrt{${v * v * y}} = ${b} \\times ${v}\\sqrt{${y}} = ${b * v}\\sqrt{${y}}`),
        m(`\\sqrt{${w * w * y}} = \\sqrt{${w * w} \\times ${y}} = ${w}\\sqrt{${y}}`),
        m(`${c}\\sqrt{${w * w * y}} = ${c} \\times ${w}\\sqrt{${y}} = ${c * w}\\sqrt{${y}}`),
        m(`${ekspr} = ${koefX}\\sqrt{${x}} - ${b * v}\\sqrt{${y}} + ${c * w}\\sqrt{${y}}`),
        `Gabungkan suku ${m(`\\sqrt{${y}}`)}:`,
        m(`-${b * v}\\sqrt{${y}} + ${c * w}\\sqrt{${y}} = (-${b * v} + ${c * w})\\sqrt{${y}} = -${koefY}\\sqrt{${y}}`),
        m(`${ekspr} = ${koefX}\\sqrt{${x}} - ${koefY}\\sqrt{${y}}`),
        `Jadi, bentuk sederhananya adalah ${kunci}.`,
      ],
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
    return gantiCadangan(drafAngka({
      stem: [p(`Nilai dari ${m(ekspr)} adalah …`)],
      nilai, tampil,
      salah: [
        { n: -nilai, alasan: `${m(`\\frac{${2 * (a * a + b)}}{${b} - ${a * a}} = ${fr(-nilai)}`)}, penyebutnya terbalik; seharusnya ${m(`${a * a} - ${b} = ${a * a - b}`)}` },
        { n: (a * a + b) / (a * a - b), alasan: `${m(`\\frac{${a * a} + ${b}}{${a * a - b}} = ${fr((a * a + b) / (a * a - b))}`)}, pembilang baru dihitung sekali, seharusnya ${m(`2(${a * a} + ${b})`)}` },
        { n: (2 * (a * a - b)) / (a * a - b), alasan: `${m(`\\frac{2(${a * a} - ${b})}{${a * a - b}} = 2`)}, padahal ${m(`(\\sqrt{${b}})^2 = ${b}`)} bertanda tambah` },
        { n: 2 * (a * a + b), alasan: `${m(`2(${a * a} + ${b}) = ${2 * (a * a + b)}`)}, belum dibagi ${m(kr(a * a - b))}` },
        { n: 1, alasan: `${m(`\\frac{(${a} - \\sqrt{${b}}) + (${a} + \\sqrt{${b}})}{(${a} + \\sqrt{${b}}) + (${a} - \\sqrt{${b}})} = \\frac{${2 * a}}{${2 * a}} = 1`)}, pembilang dan penyebut dijumlahkan langsung` },
        { n: (2 * a * a) / (a * a - b), alasan: `${m(`\\frac{2 \\times ${a * a}}{${a * a - b}} = ${fr((2 * a * a) / (a * a - b))}`)}, suku ${m(`(\\sqrt{${b}})^2 = ${b}`)} terlewat` },
      ],
      konsep: 'Samakan penyebut dengan bentuk sekawan: $(a + \\sqrt{b})(a - \\sqrt{b}) = a^2 - b$.',
      penyelesaian: [
        `Diketahui: ${m(ekspr)}`,
        `Penyebut bersama: ${m(`(${a} + \\sqrt{${b}})(${a} - \\sqrt{${b}}) = ${a}^2 - (\\sqrt{${b}})^2 = ${a * a} - ${b} = ${a * a - b}`)}`,
        'Pembilang bersama:',
        m(`(${a} - \\sqrt{${b}})^2 = ${a * a} - ${2 * a}\\sqrt{${b}} + ${b} = ${a * a + b} - ${2 * a}\\sqrt{${b}}`),
        m(`(${a} + \\sqrt{${b}})^2 = ${a * a} + ${2 * a}\\sqrt{${b}} + ${b} = ${a * a + b} + ${2 * a}\\sqrt{${b}}`),
        m(`(${a * a + b} - ${2 * a}\\sqrt{${b}}) + (${a * a + b} + ${2 * a}\\sqrt{${b}}) = ${2 * (a * a + b)}`),
        m(`${ekspr} = \\frac{${2 * (a * a + b)}}{${a * a - b}}${a * a - b === 1 || a * a - b < 0 || fpb(2 * (a * a + b), a * a - b) > 1 ? ` = ${pecahan(2 * (a * a + b), a * a - b)}` : ''}`),
        `Jadi, nilainya adalah ${tampil(nilai)}.`,
      ],
      langkah: [
        `Penyebut bersama: ${m(`(${a} + \\sqrt{${b}})(${a} - \\sqrt{${b}}) = ${a * a} - ${b} = ${a * a - b}`)}.`,
        `Pembilang: ${m(`(${a} - \\sqrt{${b}})^2 + (${a} + \\sqrt{${b}})^2 = 2(${a * a} + ${b}) = ${2 * (a * a + b)}`)}.`,
        a * a - b === 1 ? `Penyebutnya 1, jadi hasilnya ${tampil(nilai)}.` : `Hasilnya ${m(`\\frac{${2 * (a * a + b)}}{${a * a - b}}`)} = ${tampil(nilai)}.`,
      ],
      caraCepat: `Untuk bentuk ${m('\\frac{a - \\sqrt{b}}{a + \\sqrt{b}} + \\frac{a + \\sqrt{b}}{a - \\sqrt{b}}')}, hasilnya langsung ${m('\\frac{2(a^2 + b)}{a^2 - b}')}.`,
    }), (t) => `${m(`\\frac{${2 * (a * a + b)}}{${a * a - b}} = ${fr(nilai)}`)}, bukan ${t}`);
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
      { teks: m(nilaiBalik), alasan: `${m(`\\frac{${f} \\times ${f}}{${c} \\times ${c}} = ${nilaiBalik}`)}, pembilang dan penyebut hasil akhir terbalik` },
      { teks: tampil(c, f), alasan: `${m(`\\frac{${c}}{${f}}${fpb(c, f) > 1 ? ` = ${pecahan(c, f)}` : ''}`)} belum dikuadratkan, padahal ${m(c)} dan ${m(f)} masing-masing muncul dua kali` },
      { teks: m('1'), alasan: `${m(`\\frac{${c} \\times ${f}}{${c} \\times ${f}} = 1`)}, padahal ${m(c)} dan ${m(f)} tidak saling coret` },
      { teks: m(pecahan(a * a * e * e, b * b * d * d)), alasan: `${m(`\\frac{${a} \\times ${c} \\times ${e}}{${b} \\times ${d} \\times ${f}} \\times \\frac{${a} \\times ${f} \\times ${e}}{${c} \\times ${b} \\times ${d}} = ${pecahan(a * a * e * e, b * b * d * d)}`)}, pecahan atas dan bawah dikalikan, seharusnya dibagi` },
      { teks: tampil(a * c * e, b * d * f), alasan: `${m(`\\frac{${a} \\times ${c} \\times ${e}}{${b} \\times ${d} \\times ${f}} = ${pecahan(a * c * e, b * d * f)}`)}, baru pecahan atas; pembagian oleh pecahan bawah terlewat` },
      { teks: tampil(a * f * e, c * b * d), alasan: `${m(`\\frac{${a} \\times ${f} \\times ${e}}{${c} \\times ${b} \\times ${d}} = ${pecahan(a * f * e, c * b * d)}`)}, baru pecahan bawah; pecahan atas terlewat` },
      // Cadangan terakhir bila semua salah langkah di atas kebetulan bernilai sama.
      { teks: tampil(P + Q, Q), alasan: `${m(`${nilai} + 1 = ${pecahan(P + Q, Q)}`)}, hasil yang benar keliru ditambah 1` },
    ].filter((x, i, xs) => x.teks !== m(nilai) && xs.findIndex((y) => y.teks === x.teks) === i).slice(0, 4);
    return {
      stem: [p(`Nilai dari ${m(ekspr)} adalah …`)],
      kunci: m(nilai), pengecoh,
      konsep: 'Membagi dengan pecahan sama dengan mengalikan kebalikannya: $\\frac{p}{q} \\div \\frac{r}{s} = \\frac{p}{q} \\times \\frac{s}{r}$. Faktor yang sama di atas dan bawah dicoret.',
      penyelesaian: [
        `Diketahui: ${m(ekspr)}`,
        'Kalikan dengan kebalikan pecahan bawah:',
        m(`\\frac{${a} \\times ${c} \\times ${e}}{${b} \\times ${d} \\times ${f}} \\times \\frac{${c} \\times ${b} \\times ${d}}{${a} \\times ${f} \\times ${e}}`),
        m(`= \\frac{${a} \\times ${b} \\times ${c} \\times ${c} \\times ${d} \\times ${e}}{${a} \\times ${b} \\times ${d} \\times ${e} \\times ${f} \\times ${f}}`),
        `Coret ${m(`${a}, ${b}, ${d}, ${e}`)}:`,
        m(`= \\frac{${c} \\times ${c}}{${f} \\times ${f}} = \\frac{${c * c}}{${f * f}}${g > 1 ? ` = ${nilai}` : ''}`),
        `Jadi, nilainya adalah ${m(nilai)}.`,
      ],
      langkah: [
        'Bagi berarti kalikan dengan kebalikan penyebut besar.',
        `Faktor ${a}, ${b}, ${d}, dan ${e} habis saling dicoret; yang tersisa ${m(`\\frac{${c} \\times ${c}}{${f} \\times ${f}}`)}.`,
        `Hasilnya ${m(nilai)}.`,
      ],
      caraCepat: `Hanya ${m(c)} dan ${m(f)} yang tidak tercoret: ${m(`\\left(\\frac{${c}}{${f}}\\right)^2 = ${nilai}`)}.`,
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
        { teks: `${fmt(besarP + kecilP)}%`, alasan: `${m(`${lx(besarP)}\\% + ${lx(kecilP)}\\% = ${lx(besarP + kecilP)}\\%`)}, seharusnya dikurangkan` },
        { teks: `${fmt(besarP - kecilGeser)}%`, alasan: `${m(`${lx(besarP)}\\% - ${lx(kecilGeser)}\\% = ${lx(besarP - kecilGeser)}\\%`)}, koma ${m(`${lx(kecilP)}\\%`)} bergeser ke ${geserKanan ? 'kanan' : 'kiri'}` },
        { teks: fmt(hasil), alasan: `${m(`${lx(hasil)} = ${lx(hasil * 100)}\\%`)}, tanda persennya hilang` },
        { teks: `${fmt(hasil / 10)}%`, alasan: `${m(`${lx(hasil)}\\% \\div 10 = ${lx(hasil / 10)}\\%`)}, koma hasil bergeser ke kiri` },
      ],
      konsep: 'Pindahkan suku ke ruas lain: $a = b - n \\Rightarrow n = b - a$. Persen dikurangkan langsung karena satuannya sama.',
      penyelesaian: [
        `Diketahui: ${m(`${lx(kecilP)}\\% = ${lx(besarP)}\\% - n`)}`,
        m(`n = ${lx(besarP)}\\% - ${lx(kecilP)}\\%`),
        m(`n = (${lx(besarP)} - ${lx(kecilP)})\\%`),
        m(`n = ${lx(hasil)}\\%`),
        `Periksa: ${m(`${lx(besarP)}\\% - ${lx(hasil)}\\% = ${lx(kecilP)}\\%`)} (sesuai)`,
        `Jadi, bilangan yang dicari adalah ${m(`${lx(hasil)}\\%`)}.`,
      ],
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
    return gantiCadangan(drafAngka({
      stem: [p(`${ulang(a)} : ${ulang(b)} = …`)],
      nilai,
      tampil: mpDari,
      salah: [
        { n: b / a, alasan: `${m(`\\frac{${b}}{9} \\div \\frac{${a}}{9} = ${pecahan(b, a)}`)}, pembagiannya terbalik` },
        { n: (a * b) / 81, alasan: `${m(`\\frac{${a}}{9} \\times \\frac{${b}}{9} = \\frac{${a * b}}{81}${fpb(a * b, 81) > 1 ? ` = ${pecahan(a * b, 81)}` : ''}`)}, dikalikan, padahal soal meminta pembagian` },
        { n: (a + b) / 9, alasan: `${m(`\\frac{${a}}{9} + \\frac{${b}}{9} = ${pecahan(a + b, 9)}`)}, dijumlahkan, padahal soal meminta pembagian` },
        { n: (a - b) / 9, alasan: `${m(`\\frac{${a}}{9} - \\frac{${b}}{9} = ${pecahan(a - b, 9)}`)}, dikurangkan, padahal soal meminta pembagian` },
        // Hanya satu bilangan diperlakukan sebagai desimal berulang; yang lain dibaca sebagai desimal satu angka.
        { n: (9 * a) / (10 * b), alasan: `${m(`\\frac{${a}}{10} \\div \\frac{${b}}{9} = ${pecahan(9 * a, 10 * b)}`)}, ${m(`0{,}${a}${a}${a}\\ldots`)} keliru dibaca ${m(`\\frac{${a}}{10}`)}` },
        { n: (10 * a) / (9 * b), alasan: `${m(`\\frac{${a}}{9} \\div \\frac{${b}}{10} = ${pecahan(10 * a, 9 * b)}`)}, ${m(`0{,}${b}${b}${b}\\ldots`)} keliru dibaca ${m(`\\frac{${b}}{10}`)}` },
      ],
      konsep: 'Desimal berulang satu angka: $0{,}ddd\\ldots = \\frac{d}{9}$. Pembagian pecahan dikerjakan sebagai perkalian dengan kebalikan.',
      penyelesaian: [
        `Diketahui: ${m(`0{,}${a}${a}${a}\\ldots \\div 0{,}${b}${b}${b}\\ldots`)}`,
        `Misalkan ${m(`x = 0{,}${a}${a}${a}\\ldots`)}:`,
        m(`10x = ${a}{,}${a}${a}${a}\\ldots`),
        m(`10x - x = ${a}{,}${a}${a}${a}\\ldots - 0{,}${a}${a}${a}\\ldots`),
        m(`9x = ${a}`),
        m(`x = \\frac{${a}}{9}`),
        `Dengan cara sama: ${m(`0{,}${b}${b}${b}\\ldots = \\frac{${b}}{9}`)}`,
        m(`\\frac{${a}}{9} \\div \\frac{${b}}{9} = \\frac{${a}}{9} \\times \\frac{9}{${b}}`),
        m(`= \\frac{${9 * a}}{${9 * b}} = ${pecahan(a, b)}`),
        `Jadi, hasilnya adalah ${mp(a, b)}.`,
      ],
      langkah: [`Ubah kedua bilangan menjadi pecahan: ${m(`\\frac{${a}}{9}`)} dan ${m(`\\frac{${b}}{9}`)}.`, `Penyebut 9 saling habis, sehingga hasilnya ${mp(a, b)}.`],
      caraCepat: `Bagi langsung angka berulangnya: ${m(`${a} \\div ${b} = ${pecahan(a, b)}`)}.`,
    }), (t) => `${m(`\\frac{${a}}{9} \\div \\frac{${b}}{9} = ${pecahan(a, b)}`)}, bukan ${t}`);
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
    const S2 = suku.reduce((x, y) => x + (y % 100), 0);
    const pengecoh = [
      ...(simpan % 10 ? [{ teks: dua(10 * T + (U % 10)), alasan: `${m(`${S2} - ${10 * simpan} = ${S2 - 10 * simpan}`)}, simpanan ${m(simpan)} tidak ditambahkan ke puluhan` }] : []),
      {
        teks: dua(total + 10),
        alasan: simpan ? `${m(`${S2} + 10 = ${S2 + 10}`)}, simpanan dihitung ${m(simpan + 1)}, padahal ${m(simpan)}` : `${m(`${S2} + 10 = ${S2 + 10}`)}, diberi simpanan 1 padahal ${m(`${U} < 10`)}`,
      },
      ...(simpan >= 2 ? [{ teks: dua(total - 10), alasan: `${m(`${S2} - 10 = ${S2 - 10}`)}, simpanan dihitung ${m(simpan - 1)}, padahal ${m(simpan)}` }] : []),
      { teks: dua(total + 1), alasan: `${m(`${S2} + 1 = ${S2 + 1}`)}, jumlah satuan dihitung ${m(U + 1)}, padahal ${m(U)}` },
      ...(U >= 1 ? [{ teks: dua(total - 1), alasan: `${m(`${S2} - 1 = ${S2 - 1}`)}, jumlah satuan dihitung ${m(U - 1)}, padahal ${m(U)}` }] : []),
      { teks: dua(total - 10), alasan: `${m(`${S2} - 10 = ${S2 - 10}`)}, jumlah puluhan dihitung ${m(T - 1)}, padahal ${m(T)}` },
      { teks: dua(total + 20), alasan: `${m(`${S2} + 20 = ${S2 + 20}`)}, jumlah puluhan dihitung ${m(T + 2)}, padahal ${m(T)}` },
    ].filter((x, i, xs) => x.teks !== dua(total) && xs.findIndex((y) => y.teks === x.teks) === i).slice(0, 4);
    return {
      stem: [p(`Dua angka terakhir dari hasil penjumlahan ${suku.map((x) => fmt(x)).join(' + ')} adalah …`)],
      kunci: dua(total),
      pengecoh,
      konsep: 'Dua angka terakhir jumlah hanya bergantung pada dua angka terakhir tiap suku.',
      penyelesaian: [
        `Diketahui: ${m(suku.map((x) => lx(x)).join(' + '))}`,
        `Kolom satuan: ${m(`${suku.map((x) => x % 10).join(' + ')} = ${U}`)}`,
        `Satuan ${m(U % 10)}, simpanan ${m(simpan)}`,
        `Kolom puluhan: ${m(`${suku.map((x) => Math.floor(x / 10) % 10).join(' + ')} + ${simpan} = ${T + simpan}`)}`,
        `Puluhan ${m((T + simpan) % 10)}`,
        `Periksa: ${m(`${suku.map((x) => x % 100).join(' + ')} = ${S2}`)}`,
        `Jadi, dua angka terakhirnya adalah ${m(dua(total))}.`,
      ],
      langkah: [`Ambil dua angka terakhir tiap suku: ${suku.map((x) => dua(x)).join(', ')}.`, `Jumlahkan dan ambil dua angka terakhirnya: ${dua(total)}.`],
      caraCepat: `Angka satuan jumlahnya pasti ${m(satuan)}; buang opsi yang angka satuannya lain.`,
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
    return gantiCadangan(drafAngka({
      stem: [p(`${X} adalah ${a}% dari ${Y}, dan ${Y} adalah ${b}% dari ${Z}. Maka ${X} adalah …% dari ${Z}.`)],
      nilai,
      salah: [
        { n: a + b, alasan: `${m(`${a} + ${b} = ${a + b}`)}, persen dijumlahkan, seharusnya dikalikan` },
        { n: a === b ? NaN : Math.abs(a - b), alasan: `${m(`${Math.max(a, b)} - ${Math.min(a, b)} = ${Math.abs(a - b)}`)}, persen dikurangkan, seharusnya dikalikan` },
        { n: a * b, alasan: `${m(`${a} \\times ${b} = ${lx(a * b)}`)}, belum dibagi 100` },
        { n: nilai / 10, alasan: `${m(`\\frac{${a} \\times ${b}}{1.000} = ${lx(nilai / 10)}`)}, pembaginya 100, bukan 1.000` },
        { n: nilai * 10, alasan: `${m(`\\frac{${a} \\times ${b}}{10} = ${lx(nilai * 10)}`)}, pembaginya 100, bukan 10` },
        { n: (100 * a) / b, alasan: `${m(`\\frac{${a}}{${b}} \\times 100 ${eqx((100 * a) / b)} ${lx((100 * a) / b)}`)}, persen dibagi, seharusnya dikalikan` },
      ],
      konsep: 'Persen dari persen dikalikan: $a\\% \\times b\\% = \\frac{a \\times b}{100}\\%$.',
      penyelesaian: [
        `Diketahui: ${m(`${X} = \\frac{${a}}{100} \\times ${Y}`)}, ${m(`${Y} = \\frac{${b}}{100} \\times ${Z}`)}`,
        `Substitusi ${m(Y)}:`,
        m(`${X} = \\frac{${a}}{100} \\times \\frac{${b}}{100} \\times ${Z}`),
        m(`${X} = \\frac{${lx(a * b)}}{10.000} \\times ${Z}`),
        m(`\\frac{${lx(a * b)}}{10.000} = \\frac{${lx((a * b) / 100)}}{100} = ${lx(nilai)}\\%`),
        `Jadi, ${m(X)} adalah ${m(`${lx(nilai)}\\%`)} dari ${m(Z)}.`,
      ],
      langkah: [`${X} = ${a / 100 === 1 ? '' : fmt(a / 100)}${Y} dan ${Y} = ${fmt(b / 100)}${Z}.`, `${X} = ${fmt(a / 100)} × ${fmt(b / 100)} ${Z} = ${fmt(nilai / 100)}${Z}.`, `Dalam persen: ${fmt(nilai)}%.`],
    }), (_t, n) => `${m(`\\frac{${a} \\times ${b}}{100} = ${lx(nilai)}`)}, bukan ${m(lx(n))}`);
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
    // Contoh penyangkal: bilangan pertama yang tidak sama dengan beda dan tidak sama dengan 1.
    const v0 = beda === 2 ? (nama.startsWith('ganjil') ? 3 : 4) : 2 * beda;
    const [v1, v2] = [v0 + beda, v0 + 2 * beda];
    const contoh = `${m(`${x} = ${v0}`)}, ${m(`${y} = ${v1}`)}, ${m(`${z} = ${v2}`)}`;
    const salah = [
      { teks: m(`${x} + ${y} = ${z}`), alasan: `${m(`${v0} + ${v1} = ${v0 + v1} \\ne ${v2}`)} untuk ${contoh}` },
      { teks: m(`${x} - ${y} = ${beda}`), alasan: `${m(`${v0} - ${v1} = -${beda} \\ne ${beda}`)}; selalu ${m(`${x} - ${y} = -${beda}`)}` },
      { teks: m(`${x} + ${y} + ${z} = ${3 * beda + 3}`), alasan: `${m(`${v0} + ${v1} + ${v2} = ${3 * v0 + 3 * beda} \\ne ${3 * beda + 3}`)} untuk ${contoh}` },
      { teks: m(`${y} = \\frac{${x} - ${z}}{2}`), alasan: `${m(`\\frac{${v0} - ${v2}}{2} = -${beda} \\ne ${v1}`)} untuk ${contoh}; ruas kanan selalu negatif` },
    ];
    const periksaKunci = [
      [`Uji ${kunci}:`, m(`${x} + ${z} = ${x} + (${x} + ${2 * beda}) = 2${x} + ${2 * beda}`), m(`2${y} = 2(${x} + ${beda}) = 2${x} + ${2 * beda}`), `Sama untuk setiap ${m(x)}.`],
      [`Uji ${kunci}:`, m(`${z} - ${x} = (${x} + ${2 * beda}) - ${x} = ${2 * beda}`), `Tetap ${m(2 * beda)} untuk setiap ${m(x)}.`],
      [`Uji ${kunci}:`, m(`${y} - ${x} = (${x} + ${beda}) - ${x} = ${beda}`), m(`${z} - ${y} = (${x} + ${2 * beda}) - (${x} + ${beda}) = ${beda}`), `Sama untuk setiap ${m(x)}.`],
    ][bentuk];
    return {
      stem: [p(`Jika ${x}, ${y}, dan ${z} adalah bilangan ${nama} dengan ${m(`${x} < ${y} < ${z}`)}, maka pernyataan yang pasti benar adalah …`)],
      kunci, pengecoh: salah,
      konsep: `Bilangan ${nama} berselisih tetap: ${m(`${y} = ${x} + ${beda}`)}, ${m(`${z} = ${x} + ${2 * beda}`)}. Pernyataan yang pasti benar harus berlaku untuk setiap nilai.`,
      penyelesaian: [
        `Diketahui: ${m(`${y} = ${x} + ${beda}`)}, ${m(`${z} = ${y} + ${beda} = ${x} + ${2 * beda}`)}`,
        ...periksaKunci,
        `Penyangkal, ${contoh}:`,
        m(`${v0} + ${v1} = ${v0 + v1} \\ne ${v2}`),
        m(`${v0} - ${v1} = -${beda} \\ne ${beda}`),
        m(`${v0} + ${v1} + ${v2} = ${3 * v0 + 3 * beda} \\ne ${3 * beda + 3}`),
        m(`\\frac{${v0} - ${v2}}{2} = -${beda} \\ne ${v1}`),
        `Jadi, pernyataan yang pasti benar adalah ${kunci}.`,
      ],
      langkah: [`Tulis ${y} = ${x} + ${beda} dan ${z} = ${x} + ${2 * beda}.`, `Substitusikan ke setiap opsi; yang berlaku untuk semua nilai ${x} adalah ${kunci}.`],
      caraCepat: `Uji dua contoh, misalnya ${m(`${v0}, ${v1}, ${v2}`)} dan ${m(`${v1}, ${v2}, ${v2 + beda}`)}.`,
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
    // Daftar lengkap untuk penyelesaian; tidak memakai RNG.
    const daftar: number[] = [];
    for (let v = jenis === 'tiga' ? 100 : 10; v < (jenis === 'tiga' ? 1000 : 100); v++) {
      if (String(v).split('').reduce((u, c) => u + Number(c), 0) === S && (jenis !== 'dua-genap' || v % 2 === 0)) daftar.push(v);
    }
    const [lo, hi] = [Math.max(1, S - (jenis === 'tiga' ? 18 : 9)), Math.min(9, S)];
    const pasangan = (s: number) => (s < 0 || s > 18 ? 0 : s <= 9 ? s + 1 : 19 - s);
    const perRatusan = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((d) => ({ d, n: pasangan(S - d) }));
    const calon = Array.from({ length: hi - lo + 1 }, (_, i) => 10 * (lo + i) + S - lo - i);
    const penyelesaian = jenis === 'tiga'
      ? [
        `Diketahui: ${m(`a + b + c = ${S}`)}, ${m('1 \\le a \\le 9')}, ${m('0 \\le b, c \\le 9')}`,
        `Banyak pasangan ${m('(b, c)')} dengan ${m('b + c = s')}:`,
        m('n(s) = s + 1, \; s \\le 9'),
        m('n(s) = 19 - s, \; 10 \\le s \\le 18'),
        `Tiap ${m('a')}: ${perRatusan.map(({ d, n }) => m(`a = ${d} \\Rightarrow n(${S - d}) = ${n}`)).join(', ')}`,
        `Jumlah: ${m(`${perRatusan.map((x) => x.n).join(' + ')} = ${nilai}`)}`,
        `Jadi, banyaknya ${m(nilai)} bilangan.`,
      ]
      : [
        `Diketahui: ${m(`a + b = ${S}`)}, ${m('1 \\le a \\le 9')}, ${m('0 \\le b \\le 9')}`,
        m(`b = ${S} - a \\le 9 \\Rightarrow a \\ge ${S - 9}`),
        m(`b = ${S} - a \\ge 0 \\Rightarrow a \\le ${S}`),
        m(`${lo} \\le a \\le ${hi}`),
        ...(jenis === 'dua'
          ? [`Banyak nilai ${m('a')}: ${m(`${hi} - ${lo} + 1 = ${hi - lo + 1}`)}`, `Daftar: ${m(daftar.join(', '))}`]
          : [`Calon: ${m(calon.join(', '))}`, `Satuan genap: ${m(daftar.join(', '))}`]),
        `Jadi, banyaknya ${m(nilai)} bilangan.`,
      ];
    const ujung = daftar[daftar.length - 1];
    const rumusBanyak = jenis === 'tiga' ? `${perRatusan.map((x) => x.n).join(' + ')} = ${nilai}` : jenis === 'dua' ? `${hi} - ${lo} + 1 = ${nilai}` : `n = ${nilai}`;
    return gantiCadangan(drafAngka({
      stem: [p(`Banyak bilangan ${benda} yang jumlah angkanya ${S} adalah …`)],
      nilai,
      salah: [
        { n: nilai + 1, alasan: `${m(`${nilai} + 1 = ${nilai + 1}`)}, satu bilangan dihitung berlebih; ${m(rumusBanyak)}` },
        { n: nilai - 1, alasan: `${m(`${nilai} - 1 = ${nilai - 1}`)}, bilangan ${m(ujung)} terlewat` },
        { n: nilai + 2, alasan: `${m(`${nilai} + 2 = ${nilai + 2}`)}, susunan berangka depan 0 atau angka di atas 9 ikut dihitung` },
        { n: S, alasan: `${m(S)} adalah jumlah angkanya, bukan banyak bilangannya; ${m(rumusBanyak)}` },
      ],
      konsep: 'Setiap angka bernilai 0 sampai 9 dan angka depan minimal 1. Daftarkan secara teratur dari angka depan terkecil.',
      penyelesaian,
      langkah: [`Angka depan tidak boleh 0 dan setiap angka paling besar 9.`, `Hitung semua susunan yang jumlah angkanya ${S}; diperoleh ${nilai} bilangan.`],
      jebakan: 'Angka paling depan tidak boleh nol.',
    }), (_t, n) => `${m(rumusBanyak)}, bukan ${m(n)}`);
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
    const total = himpunan.reduce((u, v) => u + v, 0);
    const pasang: [number, number][] = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pasang.push([himpunan[i], himpunan[j]]);
    const cocokPasang = pasang.filter(([u, v]) => (tanya === 'negatif' ? 2 * (u + v) < total : 2 * (u + v) > total));
    const k = cocokPasang.length;
    const lambangBanding = tanya === 'negatif' ? '<' : '>';
    return gantiCadangan(drafAngka({
      stem: [p(`Huruf-huruf dalam ekspresi ${m('a - b + c - d')} diganti dengan bilangan ${himpunan.join(', ')} tanpa pengulangan. Banyak cara sehingga diperoleh hasil ${tanya} adalah …`)],
      nilai,
      salah: [
        { n: 24 - nilai, alasan: `${m(`24 - ${nilai} = ${24 - nilai}`)}, yang dihitung susunan yang hasilnya tidak ${tanya}` },
        { n: nilai / 2, alasan: `${m(`${k} \\times 2 = ${2 * k}`)}, pasangan ${m('(b, d)')} tidak ikut ditukar` },
        { n: nilai / 4, alasan: `${m(`k = ${k}`)} pasangan, belum dikalikan ${m('2 \\times 2 = 4')} susunan` },
        { n: 24, alasan: `${m('4 \\times 3 \\times 2 \\times 1 = 24')}, semua susunan dianggap memenuhi` },
      ],
      konsep: `Kelompokkan: ${m('a - b + c - d = (a + c) - (b + d)')}. Tiap pasangan ${m('(a, c)')} yang memenuhi memberi ${m('2 \\times 2 = 4')} susunan.`,
      penyelesaian: [
        `Diketahui: bilangan ${m(himpunan.join(', '))}`,
        m('a - b + c - d = (a + c) - (b + d)'),
        m(`a + b + c + d = ${himpunan.join(' + ')} = ${total}`),
        `Syarat hasil ${tanya}:`,
        m(`a + c ${lambangBanding} b + d`),
        m(`a + c ${lambangBanding} \\frac{${total}}{2}${total % 2 === 0 ? ` = ${total / 2}` : ''}`),
        `Semua pasangan: ${pasang.map(([u, v]) => m(`${u} + ${v} = ${u + v}`)).join(', ')}`,
        `Memenuhi: ${cocokPasang.map(([u, v]) => m(`${u} + ${v}`)).join(', ')}, ${m(`k = ${k}`)}`,
        `Tiap pasangan ${m('(a, c)')} dan ${m('(b, d)')} boleh ditukar:`,
        m(`${k} \\times 2 \\times 2 = ${nilai}`),
        `Jadi, banyak caranya adalah ${m(nilai)}.`,
      ],
      langkah: [`Total keempat bilangan adalah ${himpunan.reduce((a, b) => a + b, 0)}.`, `Pilih pasangan ${m('(a, c)')} yang membuat hasil ${tanya}.`, `Setiap pasangan memberi 2 × 2 = 4 susunan; totalnya ${nilai} cara.`],
    }), (_t, n) => (n % 4 !== 0 ? `${m(n)} bukan kelipatan 4, padahal ${m(`${k} \\times 4 = ${nilai}`)}` : `${m(`${n} = ${n / 4} \\times 4`)} berarti ${m(n / 4)} pasangan, padahal ${m(`k = ${k}`)}`));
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
    return gantiCadangan(drafAngka({
      stem: [p(`Nilai ${m('x')} ${jenis} dengan ${m('y')}, dan ${m(`x = ${x1}`)} jika ${m(`y = ${y1}`)}. Jika ${m(`x = ${x2}`)}, maka ${m('y')} = …`)],
      nilai, tampil,
      // Hasil QC 2: setiap pengecoh berasal dari satu salah langkah; nilai yang tidak positif tidak dipakai.
      salah: balik
        ? [
          { n: (y1 * x2) / x1, alasan: `${m(`y = \\frac{${y1} \\times ${x2}}{${x1}} = ${fr((y1 * x2) / x1)}`)}, rumus berbanding lurus yang dipakai` },
          { n: x1 * y1, alasan: `${m(`${x1} \\times ${y1} = ${x1 * y1}`)}, belum dibagi ${m(x2)}` },
          { n: y1 + x1 - x2 > 0 ? y1 + x1 - x2 : NaN, alasan: `${m(`y = ${x1} + ${y1} - ${x2} = ${y1 + x1 - x2}`)}, jumlah ${m('x + y')} dianggap tetap` },
          { n: x2 / (x1 * y1), alasan: `${m(`y = \\frac{${x2}}{${x1 * y1}}${fpb(x2, x1 * y1) > 1 ? ` = ${fr(x2 / (x1 * y1))}` : ''}`)}, pembagiannya terbalik` },
          { n: y1 / x2, alasan: `${m(`y = \\frac{${y1}}{${x2}}${fpb(y1, x2) > 1 ? ` = ${fr(y1 / x2)}` : ''}`)}, faktor ${m(x1)} terlewat` },
          { n: (x1 * x2) / y1, alasan: `${m(`y = \\frac{${x1} \\times ${x2}}{${y1}} = ${fr((x1 * x2) / y1)}`)}, perbandingan disusun ${m(`\\frac{${y1}}{${x1}} = \\frac{${x2}}{y}`)}` },
        ]
        : [
          { n: (x1 * y1) / x2, alasan: `${m(`y = \\frac{${x1} \\times ${y1}}{${x2}} = ${fr((x1 * y1) / x2)}`)}, rumus berbanding terbalik yang dipakai` },
          { n: (x1 * x2) / y1, alasan: `${m(`y = \\frac{${x1} \\times ${x2}}{${y1}} = ${fr((x1 * x2) / y1)}`)}, perbandingan disusun ${m(`\\frac{y}{${x2}} = \\frac{${x1}}{${y1}}`)}` },
          { n: y1 * x2, alasan: `${m(`${y1} \\times ${x2} = ${y1 * x2}`)}, belum dibagi ${m(x1)}` },
          { n: y1 + x2 - x1 > 0 ? y1 + x2 - x1 : NaN, alasan: `${m(`y = ${y1} + ${x2} - ${x1} = ${y1 + x2 - x1}`)}, selisih ${m('y - x')} dianggap tetap` },
          { n: y1 / x1, alasan: `${m(`k = \\frac{${y1}}{${x1}}${fpb(y1, x1) > 1 ? ` = ${fr(y1 / x1)}` : ''}`)}, belum dikalikan ${m(x2)}` },
          { n: x2 / x1, alasan: `${m(`\\frac{${x2}}{${x1}}${fpb(x2, x1) > 1 ? ` = ${fr(x2 / x1)}` : ''}`)}, belum dikalikan ${m(y1)}` },
        ],
      konsep: balik
        ? 'Berbanding terbalik: hasil kali tetap, $x_1 \\times y_1 = x_2 \\times y_2$.'
        : 'Berbanding lurus: hasil bagi tetap, $\\frac{y_1}{x_1} = \\frac{y_2}{x_2}$.',
      penyelesaian: balik
        ? [
          `Diketahui: ${m(`x_1 = ${x1}`)}, ${m(`y_1 = ${y1}`)}, ${m(`x_2 = ${x2}`)}`,
          `Berbanding terbalik: ${m('x \\times y = k')}`,
          m(`k = ${x1} \\times ${y1} = ${x1 * y1}`),
          m(`${x2} \\times y = ${x1 * y1}`),
          m(`y = \\frac{${x1 * y1}}{${x2}}${fpb(x1 * y1, x2) === 1 ? '' : ` = ${pecahan(x1 * y1, x2)}`}`),
          `Periksa: ${m(`${x2} \\times ${pecahan(x1 * y1, x2)} = ${x1 * y1}`)} (sesuai)`,
          `Jadi, nilai ${m('y')} adalah ${tampil(nilai)}.`,
        ]
        : [
          `Diketahui: ${m(`x_1 = ${x1}`)}, ${m(`y_1 = ${y1}`)}, ${m(`x_2 = ${x2}`)}`,
          `Berbanding lurus: ${m('\\frac{y}{x} = k')}`,
          m(`k = \\frac{${y1}}{${x1}}${fpb(y1, x1) === 1 ? '' : ` = ${pecahan(y1, x1)}`}`),
          m(`\\frac{y}{${x2}} = \\frac{${y1}}{${x1}}`),
          m(`y = \\frac{${y1} \\times ${x2}}{${x1}}`),
          m(`y = \\frac{${y1 * x2}}{${x1}}${fpb(y1 * x2, x1) === 1 ? '' : ` = ${pecahan(y1 * x2, x1)}`}`),
          `Jadi, nilai ${m('y')} adalah ${tampil(nilai)}.`,
        ],
      langkah: balik
        ? [`Konstanta: ${m(`k = ${x1} \\times ${y1} = ${x1 * y1}`)}.`, `Maka ${m(`y = \\frac{${x1 * y1}}{${x2}}`)}${fpb(x1 * y1, x2) === 1 ? '' : ` = ${tampil(nilai)}`}.`]
        : [`Perbandingan: ${m(`\\frac{y}{${x2}} = \\frac{${y1}}{${x1}}`)}.`, `Maka ${m('y')} = ${tampil(nilai)}.`],
    }), (t, n) => (balik ? `${m(`${x2} \\times ${fr(n)} = ${fr(x2 * n)}`)}, tidak sama dengan ${m(`k = ${x1 * y1}`)}` : `${m(`${fr(n)} \\div ${x2} = ${fr(n / x2)}`)}, tidak sama dengan ${m(`k = ${pecahan(y1, x1)}`)}`));
  },
  periksa(s) {
    const t = teksStem(s);
    const [x1, y1, x2] = [...t.matchAll(/\$[xy] = (\d+)\$/g)].map((x) => Number(x[1]));
    return cocok(s, /terbalik/.test(t) ? (x1 * y1) / x2 : (y1 * x2) / x1);
  },
});

/** Jenis tiap suku pada ekspresi paritas, dengan x ganjil dan y genap. */
/** Uraian aljabar tiap ekspresi paritas dengan x = 2k + 1 dan y = 2n. */
const URAI_PARITAS: Record<string, string[]> = {
  'x^2 + y': ['(2k + 1)^2 + 2n', '4k^2 + 4k + 1 + 2n', '2(2k^2 + 2k + n) + 1'],
  '3x + 2y': ['3(2k + 1) + 2(2n)', '6k + 3 + 4n', '2(3k + 2n + 1) + 1'],
  'x + 4y': ['(2k + 1) + 4(2n)', '2k + 1 + 8n', '2(k + 4n) + 1'],
  'x^3 + 2y': ['(2k + 1)^3 + 2(2n)', '8k^3 + 12k^2 + 6k + 1 + 4n', '2(4k^3 + 6k^2 + 3k + 2n) + 1'],
  '5x + y': ['5(2k + 1) + 2n', '10k + 5 + 2n', '2(5k + n + 2) + 1'],
  '7x + 6y': ['7(2k + 1) + 6(2n)', '14k + 7 + 12n', '2(7k + 6n + 3) + 1'],
  '2x + 4y': ['2(2k + 1) + 4(2n)', '4k + 2 + 8n', '2(2k + 4n + 1)'],
  '6x + y': ['6(2k + 1) + 2n', '12k + 6 + 2n', '2(6k + n + 3)'],
  '4x + 2y': ['4(2k + 1) + 2(2n)', '8k + 4 + 4n', '2(4k + 2n + 2)'],
  'x + 3 + y': ['(2k + 1) + 3 + 2n', '2k + 4 + 2n', '2(k + n + 2)'],
  'x^2 + 1 + y': ['(2k + 1)^2 + 1 + 2n', '4k^2 + 4k + 2 + 2n', '2(2k^2 + 2k + n + 1)'],
  '8x + y': ['8(2k + 1) + 2n', '16k + 8 + 2n', '2(8k + n + 4)'],
};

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
    const lawan = tanya === 'ganjil' ? 'genap' : 'ganjil';
    const uji = (e: string, x: number, y: number) => m(`x = ${x}, y = ${y} \\Rightarrow ${e} = ${nilaiLatex(e, { x, y })}`);
    return {
      stem: [p(`Jika ${m('x')} adalah bilangan bulat ganjil dan ${m('y')} adalah bilangan bulat genap, ekspresi yang selalu menghasilkan bilangan ${tanya} adalah …`)],
      kunci: m(kunci),
      pengecoh: pilih.map((e) => ({ teks: m(e), alasan: `${m(`${e} = ${URAI_PARITAS[e][2]}`)} selalu ${lawan}; misalnya ${uji(e, 1, 2)}` })),
      konsep: 'Ganjil ditulis $2k + 1$ dan genap $2n$. Bentuk $2(\\ldots)$ selalu genap, bentuk $2(\\ldots) + 1$ selalu ganjil.',
      penyelesaian: [
        `Diketahui: ${m('x = 2k + 1')}, ${m('y = 2n')}`,
        m(`${kunci} = ${URAI_PARITAS[kunci][0]}`),
        m(`${kunci} = ${URAI_PARITAS[kunci][1]}`),
        m(`${kunci} = ${URAI_PARITAS[kunci][2]}`),
        tanya === 'ganjil' ? `Bentuk ${m('2(\\ldots) + 1')} selalu ganjil.` : `Bentuk ${m('2(\\ldots)')} selalu genap.`,
        `Uji: ${uji(kunci, 1, 2)}, ${uji(kunci, 3, 4)}`,
        `Ekspresi lain (${lawan}), ${m('x = 1, y = 2')}: ${pilih.map((e) => m(`${e} = ${nilaiLatex(e, { x: 1, y: 2 })}`)).join(', ')}`,
        `Jadi, ekspresi yang selalu ${tanya} adalah ${m(kunci)}.`,
      ],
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
    const lawan = syarat === 'genap' ? 'ganjil' : 'genap';
    const langsung = nilai === K - 2;
    const lewat = (v: number) => `${m(`${v} + 1 = ${v + 1} \\ge ${K}`)}, melanggar ${m(`m + n < ${K}`)}`;
    const satuSaja = (v: number) => `${m(`${v} \\times 1 = ${v}`)} ${lawan}; ${m(`m = ${v}`)} hanya boleh dengan ${m('n = 1')}`;
    return gantiCadangan(drafAngka({
      stem: [p(`Diketahui ${m('m')} dan ${m('n')} bilangan bulat positif dengan ${m(`m + n < ${K}`)}. Nilai terbesar yang mungkin untuk ${m('m')} agar ${m('mn')} ${syarat} adalah …`)],
      nilai,
      salah: [
        { n: nilai + 1, alasan: langsung ? lewat(nilai + 1) : satuSaja(nilai + 1) },
        {
          n: nilai - 1,
          alasan: syarat === 'genap'
            ? `${m(`${nilai - 1} \\times 2 = ${2 * (nilai - 1)}`)} memang genap, tetapi ${m(`m = ${nilai}`)} lebih besar dan memenuhi`
            : `${m(`${nilai - 1} \\times n`)} selalu genap karena ${m(nilai - 1)} genap`,
        },
        { n: nilai + 2, alasan: lewat(nilai + 2) },
        { n: nilai - 2, alasan: `${m(`${nilai - 2} \\times 1 = ${nilai - 2}`)} memenuhi, tetapi ${m(`m = ${nilai}`)} lebih besar` },
      ],
      konsep: `Agar ${m('m')} terbesar, ambil ${m('n')} terkecil: ${m(`m \\le ${K - 1} - n`)}. Lalu cek syarat ${syarat} pada ${m('mn')}.`,
      penyelesaian: [
        `Diketahui: ${m(`m + n < ${K}`)}, ${m('m, n \\ge 1')}, ${m('mn')} ${syarat}`,
        m(`m + n \\le ${K - 1}`),
        `Ambil ${m('n = 1')}: ${m(`m \\le ${K - 1} - 1 = ${K - 2}`)}`,
        `Syarat: ${m('mn = m \\times 1 = m')} ${syarat}`,
        ...(langsung
          ? [`Coba ${m(`m = ${K - 2}`)}: ${m(`${K - 2} \\times 1 = ${K - 2}`)} ${syarat}`]
          : [
            `Coba ${m(`m = ${K - 2}`)}: ${m(`${K - 2} \\times 1 = ${K - 2}`)} ${lawan}, gagal`,
            `Coba ${m(`m = ${K - 3}`)}: ${m(`${K - 3} \\times 1 = ${K - 3}`)} ${syarat}`,
          ]),
        `Periksa: ${m(`${nilai} + 1 = ${nilai + 1} < ${K}`)}`,
        `Jadi, nilai terbesar ${m('m')} adalah ${m(nilai)}.`,
      ],
      langkah: [`Karena ${m(`m + n < ${K}`)}, jumlahnya paling besar ${K - 1}.`, `Coba ${m('n = 1')}, lalu sesuaikan dengan syarat ${m('mn')} ${syarat}.`, `Nilai terbesar ${m('m')} adalah ${nilai}.`],
    }), (_t, n) => `${m(`m = ${n} \\ne ${nilai}`)}, nilai terbesar yang memenuhi adalah ${m(nilai)}`);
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
    return gantiCadangan(drafAngka({
      stem: [p(`Jika ${m(`${X}${pkt} + ${Y}${pkt} = ${a}`)} dan ${m(`${X}${pkt} - ${Y}${pkt} = ${b}`)}, maka ${m(`${X}^{${2 * k}} - ${Y}^{${2 * k}}`)} = …`)],
      nilai: a * b,
      salah: [
        { n: a + b, alasan: `${m(`${a} + ${b} = ${a + b}`)}, dijumlahkan, seharusnya dikalikan` },
        { n: a * a - b * b, alasan: `${m(`${a}^2 - ${b}^2 = ${a * a - b * b}`)}, padahal ${m(a)} dan ${m(b)} sudah faktor ${m('(A + B)(A - B)')}` },
        { n: a * a + b * b, alasan: `${m(`${a}^2 + ${b}^2 = ${a * a + b * b}`)}, kedua nilai dikuadratkan lalu dijumlahkan` },
        { n: b * b, alasan: `${m(`${b}^2 = ${b * b}`)}, bentuknya disamakan dengan ${m('(A - B)^2')}` },
        { n: a * a, alasan: `${m(`${a}^2 = ${a * a}`)}, bentuknya disamakan dengan ${m('(A + B)^2')}` },
      ],
      konsep: `Selisih kuadrat: ${m('A^2 - B^2 = (A + B)(A - B)')}.`,
      penyelesaian: [
        `Diketahui: ${m(`A + B = ${a}`)}, ${m(`A - B = ${b}`)}, dengan ${m(`A = ${X}${pkt}`)}, ${m(`B = ${Y}${pkt}`)}`,
        m(`${X}^{${2 * k}} - ${Y}^{${2 * k}} = (${X}${pkt})^2 - (${Y}${pkt})^2 = A^2 - B^2`),
        m('A^2 - B^2 = (A + B)(A - B)'),
        m(`A^2 - B^2 = ${a} \\times ${b}`),
        m(`A^2 - B^2 = ${a * b}`),
        `Periksa: ${m(`A = \\frac{${a} + ${b}}{2} = ${pecahan(a + b, 2)}`)}, ${m(`B = \\frac{${a} - ${b}}{2} = ${pecahan(a - b, 2)}`)}`,
        m(`A^2 - B^2 = ${pecahan((a + b) ** 2, 4)} - ${pecahan((a - b) ** 2, 4)} = ${a * b}`),
        `Jadi, ${m(`${X}^{${2 * k}} - ${Y}^{${2 * k}} = ${lx(a * b)}`)}.`,
      ],
      langkah: [`Misalkan ${m(`A = ${X}${pkt}`)} dan ${m(`B = ${Y}${pkt}`)}.`, `${m(`${X}^{${2 * k}} - ${Y}^{${2 * k}} = (A + B)(A - B) = ${a} \\times ${b} = ${a * b}`)}.`],
      caraCepat: `Langsung kalikan: ${m(`${a} \\times ${b} = ${a * b}`)}.`,
    }), (_t, n) => `${m(`${a} \\times ${b} = ${a * b}`)}, bukan ${m(lx(n))}`);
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
    // Uji nilai: a = 6, c = 2 (tambah) atau a = 2, c = 6 (kurang) selalu memberi b = 3.
    const [ua, uc] = tambah ? [6, 2] : [2, 6];
    const uji = (hitung: string, hasil: string) => `${m(`${hitung} = ${hasil} \\ne 3`)} pada ${m(`${a} = ${ua}, ${c} = ${uc}`)}`;
    return {
      stem: [p(`Diketahui bahwa ${m(ruas)}. Maka ${m(b)} = …`)],
      kunci: m(kunci),
      pengecoh: [
        { teks: m(lain), alasan: `${uji(tambah ? `\\frac{${ua} \\times ${uc}}{${uc} - ${ua}}` : `\\frac{${ua} \\times ${uc}}{${ua} - ${uc}}`, '-3')}; urutan pengurangan pada penyebut terbalik` },
        { teks: m(`\\frac{${a}${c}}{${a} + ${c}}`), alasan: `${uji(`\\frac{${ua} \\times ${uc}}{${ua} + ${uc}}`, '\\frac{3}{2}')}; suku yang pindah ruas tidak berganti tanda` },
        { teks: m(tambah ? `\\frac{${a} - ${c}}{${a}${c}}` : `\\frac{${c} - ${a}}{${a}${c}}`), alasan: `${uji(`\\frac{6 - 2}{${ua} \\times ${uc}}`, '\\frac{1}{3}')}; pecahannya belum dibalik` },
        { teks: m(tambah ? `\\frac{${a} + ${c}}{${a} - ${c}}` : `\\frac{${a} + ${c}}{${c} - ${a}}`), alasan: `${uji(`\\frac{${ua} + ${uc}}{6 - 2}`, '2')}; pembilang seharusnya hasil kali ${m(`${a}${c}`)}` },
      ],
      konsep: 'Pindahkan suku lain ke ruas kanan, samakan penyebut, lalu balik: $\\frac{1}{b} = \\frac{p}{q} \\Rightarrow b = \\frac{q}{p}$.',
      penyelesaian: [
        `Diketahui: ${m(ruas)}`,
        m(`\\frac{1}{${b}} = ${tambah ? `\\frac{1}{${c}} - \\frac{1}{${a}}` : `\\frac{1}{${a}} - \\frac{1}{${c}}`}`),
        m(`\\frac{1}{${b}} = ${tambah ? `\\frac{${a}}{${a}${c}} - \\frac{${c}}{${a}${c}}` : `\\frac{${c}}{${a}${c}} - \\frac{${a}}{${a}${c}}`}`),
        m(`\\frac{1}{${b}} = ${tambah ? `\\frac{${a} - ${c}}{${a}${c}}` : `\\frac{${c} - ${a}}{${a}${c}}`}`),
        `Balik kedua ruas: ${m(`${b} = ${kunci}`)}`,
        `Periksa, ${m(`${a} = ${ua}`)} dan ${m(`${c} = ${uc}`)}: ${m(`${b} = \\frac{${ua} \\times ${uc}}{6 - 2} = \\frac{12}{4} = 3`)}`,
        tambah
          ? m('\\frac{1}{6} + \\frac{1}{3} = \\frac{1}{6} + \\frac{2}{6} = \\frac{3}{6} = \\frac{1}{2}')
          : m('\\frac{1}{2} - \\frac{1}{3} = \\frac{3}{6} - \\frac{2}{6} = \\frac{1}{6}'),
        `Jadi, ${m(`${b} = ${kunci}`)}.`,
      ],
      langkah: [
        `${m(`\\frac{1}{${b}} = ${tambah ? `\\frac{1}{${c}} - \\frac{1}{${a}}` : `\\frac{1}{${a}} - \\frac{1}{${c}}`}`)}.`,
        `Samakan penyebut: ${m(`\\frac{1}{${b}} = ${tambah ? `\\frac{${a} - ${c}}{${a}${c}}` : `\\frac{${c} - ${a}}{${a}${c}}`}`)}.`,
        `Balikkan kedua ruas: ${m(`${b} = ${kunci}`)}.`,
      ],
      jebakan: `Setelah mendapat ${m(`\\frac{1}{${b}}`)}, jangan lupa membalik pecahannya.`,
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
    return gantiCadangan(drafAngka({
      stem: [p(`Hasil dari ${m(`${pr}\\% \\times \\frac{${a}}{${b}} + ${desimal.replace(',', '{,}')} \\div \\frac{${e}}{${f}}`)} adalah …`)],
      nilai,
      salah: [
        { n: v1 + (c / d) * (e / f), alasan: `${m(`${lx(v1)} + ${lx(c / d)} \\times \\frac{${e}}{${f}} = ${lx(v1)} + ${lx((c * e) / (d * f))} ${eqx(v1 + (c * e) / (d * f))} ${lx(v1 + (c * e) / (d * f))}`)}, pembagian diganti perkalian` },
        { n: ((pr / 100) * (a / b) + c / d) / (e / f), alasan: `${m(`(${lx(v1)} + ${lx(c / d)}) \\div \\frac{${e}}{${f}} ${eqx((v1 + c / d) / (e / f))} ${lx((v1 + c / d) / (e / f))}`)}, penjumlahan didahulukan` },
        { n: v1 * v2, alasan: `${m(`${lx(v1)} \\times ${lx(v2)} ${eqx(v1 * v2)} ${lx(v1 * v2)}`)}, tanda tambah diganti kali` },
        { n: Math.abs(v2 - v1), alasan: `${m(`${lx(Math.max(v1, v2))} - ${lx(Math.min(v1, v2))} = ${lx(Math.abs(v2 - v1))}`)}, tanda tambah diganti kurang` },
      ],
      konsep: 'Kali dan bagi didahulukan dari tambah. Gunakan $p\\% = \\frac{p}{100}$ dan $\\frac{u}{v} \\div \\frac{e}{f} = \\frac{u}{v} \\times \\frac{f}{e}$.',
      penyelesaian: [
        `Diketahui: ${m(`${pr}\\% \\times \\frac{${a}}{${b}} + ${lx(c / d)} \\div \\frac{${e}}{${f}}`)}`,
        `Bagian pertama: ${m(`\\frac{${pr}}{100} \\times \\frac{${a}}{${b}} = \\frac{${pr * a}}{${100 * b}} = ${lx(v1)}`)}`,
        `Bagian kedua: ${m(`\\frac{${c}}{${d}} \\times \\frac{${f}}{${e}} = \\frac{${c * f}}{${d * e}} = ${lx(v2)}`)}`,
        m(`${lx(v1)} + ${lx(v2)} = ${lx(nilai)}`),
        `Jadi, hasilnya adalah ${m(lx(nilai))}.`,
      ],
      langkah: [`${pr}% × ${mp(a, b)} = ${fmt(v1)}.`, `${desimal} ÷ ${m(`\\frac{${e}}{${f}}`)} = ${desimal} × ${mp(f, e)} = ${fmt(v2)}.`, `Jumlahnya ${fmt(nilai)}.`],
    }), (_t, n) => `${m(`${lx(v1)} + ${lx(v2)} = ${lx(nilai)}`)}, bukan ${m(lx(n))}`);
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
    const R = pecahan(pemb, peny);
    return gantiCadangan(drafAngka({
      stem: [p(`Jika ${m(`\\frac{x}{${a}} + \\frac{x}{${b}} = ${pecahan(pemb, peny)}`)}, maka ${m('x')} = …`)],
      nilai: x,
      // Kunci selalu bulat dan tetap tampil sebagai angka biasa; pengecoh pecahan tampil sebagai pecahan.
      tampil: (n) => (Math.abs(n - Math.round(n)) < 1e-9 ? fmt(Math.round(n)) : mpDari(n)),
      // Hasil QC 2: setiap pengecoh berasal dari satu salah langkah saat menyelesaikan persamaannya.
      salah: [
        { n: pemb, alasan: `${m(`${a + b}x = ${pemb}`)}, belum dibagi ${m(a + b)}` },
        { n: pemb / b, alasan: `${m(`x = ${a} \\times ${R} = ${fr(pemb / b)}`)}, suku ${m(`\\frac{x}{${b}}`)} terlewat` },
        { n: pemb / a, alasan: `${m(`x = ${b} \\times ${R} = ${fr(pemb / a)}`)}, suku ${m(`\\frac{x}{${a}}`)} terlewat` },
        { n: (pemb * (a + b)) / (2 * peny), alasan: `${m(`\\frac{2x}{${a + b}} = ${R} \\Rightarrow x = ${fr((pemb * (a + b)) / (2 * peny))}`)}, pembilang dan penyebut dijumlahkan langsung` },
        { n: pemb / 2, alasan: `${m(`\\frac{2x}{${a * b}} = ${R} \\Rightarrow x = ${fr(pemb / 2)}`)}, pembilang tidak ikut dikalikan saat penyebut disamakan` },
      ],
      konsep: 'Samakan penyebut: $\\frac{x}{a} + \\frac{x}{b} = \\frac{(a + b)x}{ab}$, lalu kalikan kedua ruas dengan $ab$.',
      penyelesaian: [
        `Diketahui: ${m(`\\frac{x}{${a}} + \\frac{x}{${b}} = ${R}`)}`,
        `Penyebut ${m(`${a} \\times ${b} = ${a * b}`)}:`,
        m(`\\frac{${b}x}{${a * b}} + \\frac{${a}x}{${a * b}} = ${R}`),
        m(`\\frac{${a + b}x}{${a * b}} = ${R}`),
        m(`${a + b}x = ${a * b} \\times ${R}`),
        m(`${a + b}x = ${pemb}`),
        m(`x = \\frac{${pemb}}{${a + b}} = ${x}`),
        `Periksa: ${m(`\\frac{${x}}{${a}} + \\frac{${x}}{${b}} = \\frac{${x * b}}{${a * b}} + \\frac{${x * a}}{${a * b}} = \\frac{${pemb}}{${peny}}${fpb(pemb, peny) > 1 ? ` = ${R}` : ''}`)} (sesuai)`,
        `Jadi, nilai ${m('x')} adalah ${m(x)}.`,
      ],
      langkah: [`Ruas kiri menjadi ${m(`\\frac{${a + b}x}{${a * b}}`)}.`, `Selesaikan persamaannya, sehingga ${m(`x = ${x}`)}.`],
    }), (t) => `${m(`x = \\frac{${pemb}}{${a + b}} = ${x}`)}, bukan ${t.includes('$') ? t : m(t)}`);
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
    return gantiCadangan(drafAngka({
      stem: [p(`Jika ${m(`${X} + ${Y} = ${j}`)} dan ${m(`${X}${Y} = ${k}`)}, maka ${m(tanya)} = …`)],
      nilai,
      salah: [
        { n: j * j, alasan: `${m(`${j}^2 = ${lx(j * j)}`)}, bagian ${m(`${selisih ? 4 : 2}${X}${Y}`)} belum dikurangkan` },
        { n: selisih ? j * j - 2 * k : j * j + 2 * k, alasan: selisih ? `${m(`${j}^2 - 2 \\times ${k} = ${j * j - 2 * k}`)} adalah ${m(`${X}^2 + ${Y}^2`)}, bukan kuadrat selisih` : `${m(`${j}^2 + 2 \\times ${k} = ${lx(j * j + 2 * k)}`)}, ${m(`2${X}${Y}`)} ditambahkan, seharusnya dikurangkan` },
        { n: selisih ? j * j + 4 * k : j * j - k, alasan: selisih ? `${m(`${j}^2 + 4 \\times ${k} = ${lx(j * j + 4 * k)}`)}, ${m(`4${X}${Y}`)} ditambahkan, seharusnya dikurangkan` : `${m(`${j}^2 - ${k} = ${j * j - k}`)}, koefisien ${m(`${X}${Y}`)} seharusnya 2` },
        selisih
          ? { n: Math.abs(u - v), alasan: `${m(`${Math.max(u, v)} - ${Math.min(u, v)} = ${Math.abs(u - v)}`)}, selisihnya belum dikuadratkan` }
          : { n: j + k, alasan: `${m(`${j} + ${k} = ${j + k}`)}, nilai yang diketahui langsung dijumlahkan` },
        selisih
          ? { n: j * j - k, alasan: `${m(`${j}^2 - ${k} = ${j * j - k}`)}, yang dikurangkan seharusnya ${m(`4${X}${Y}`)}` }
          : { n: j * j - 4 * k, alasan: `${m(`${j}^2 - 4 \\times ${k} = ${j * j - 4 * k}`)} adalah ${m(`(${X} - ${Y})^2`)}, bukan ${m(`${X}^2 + ${Y}^2`)}` },
      ],
      konsep: selisih ? `Kuadrat selisih: ${m('(A - B)^2 = (A + B)^2 - 4AB')}.` : `Jumlah kuadrat: ${m('A^2 + B^2 = (A + B)^2 - 2AB')}.`,
      langkah: selisih
        ? [`${m(`(${X} - ${Y})^2 = (${X} + ${Y})^2 - 4${X}${Y}`)}.`, `Masukkan nilainya: ${m(`${j}^2 - 4 \\times ${k} = ${lx(j * j)} - ${4 * k} = ${nilai}`)}.`]
        : [`${m(`${X}^2 + ${Y}^2 = (${X} + ${Y})^2 - 2${X}${Y}`)}.`, `Masukkan nilainya: ${m(`${j}^2 - 2 \\times ${k} = ${lx(j * j)} - ${2 * k} = ${nilai}`)}.`],
      penyelesaian: [
        `Diketahui: ${m(`${X} + ${Y} = ${j}`)}, ${m(`${X}${Y} = ${k}`)}`,
        m(`(${X} + ${Y})^2 = ${X}^2 + 2${X}${Y} + ${Y}^2`),
        m(`${X}^2 + ${Y}^2 = (${X} + ${Y})^2 - 2${X}${Y}`),
        ...(selisih
          ? [
            m(`(${X} - ${Y})^2 = ${X}^2 + ${Y}^2 - 2${X}${Y} = (${X} + ${Y})^2 - 4${X}${Y}`),
            m(`(${X} - ${Y})^2 = ${j}^2 - 4 \\times ${k}`),
            m(`(${X} - ${Y})^2 = ${lx(j * j)} - ${4 * k} = ${nilai}`),
          ]
          : [
            m(`${X}^2 + ${Y}^2 = ${j}^2 - 2 \\times ${k}`),
            m(`${X}^2 + ${Y}^2 = ${lx(j * j)} - ${2 * k} = ${nilai}`),
          ]),
        `Periksa, ${m(`${X} = ${Math.max(u, v)}`)} dan ${m(`${Y} = ${Math.min(u, v)}`)}: ${selisih ? m(`(${Math.max(u, v)} - ${Math.min(u, v)})^2 = ${Math.abs(u - v)}^2 = ${nilai}`) : m(`${u}^2 + ${v}^2 = ${u * u} + ${v * v} = ${nilai}`)}`,
        `Jadi, ${m(`${tanya} = ${lx(nilai)}`)}.`,
      ],
      caraCepat: `Langsung: ${m(`${j}^2 - ${selisih ? 4 : 2} \\times ${k} = ${nilai}`)}.`,
    }), (_t, n) => `${m(`${j}^2 - ${selisih ? 4 : 2} \\times ${k} = ${nilai}`)}, bukan ${m(lx(n))}`);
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
    return gantiCadangan(drafAngka({
      stem: [p(`Jika ${m(`${X} ${tanda} \\frac{1}{${X}} = ${a}`)}, maka ${m(`${X}^${pangkat} + \\frac{1}{${X}^${pangkat}}`)} = …`)],
      nilai,
      salah: empat
        ? [
            { n: kuadrat * kuadrat, alasan: `${m(`${kuadrat}^2 = ${lx(kuadrat * kuadrat)}`)}, suku tengah 2 belum dikurangkan` },
            { n: kuadrat * kuadrat + 2, alasan: `${m(`${lx(kuadrat * kuadrat)} + 2 = ${lx(kuadrat * kuadrat + 2)}`)}, suku tengah ditambahkan, seharusnya dikurangkan` },
            { n: a ** 4, alasan: `${m(`${a}^4 = ${lx(a ** 4)}`)}, suku tengah diabaikan` },
            { n: a ** 4 - 2, alasan: `${m(`(${a}^2)^2 - 2 = ${lx(a ** 4 - 2)}`)}, suku tengah pada kuadrat pertama diabaikan` },
          ]
        : [
            { n: a * a, alasan: `${m(`${a}^2 = ${a * a}`)}, suku tengah ${m(`${tambah ? '+' : '-'}2`)} diabaikan` },
            { n: tambah ? a * a + 2 : a * a - 2, alasan: `${m(`${a * a} ${tambah ? '+' : '-'} 2 = ${tambah ? a * a + 2 : a * a - 2}`)}, suku tengah pindah ruas tanpa berganti tanda` },
            { n: tambah ? a * a - 1 : a * a + 1, alasan: `${m(`${a * a} ${tambah ? '-' : '+'} 1 = ${tambah ? a * a - 1 : a * a + 1}`)}, padahal ${m(`2 \\times ${X} \\times \\frac{1}{${X}} = 2`)}` },
            { n: 2 * a, alasan: `${m(`2 \\times ${a} = ${2 * a}`)}, pangkat 2 dianggap kali 2` },
          ],
      konsep: `Kuadratkan kedua ruas; suku tengahnya bilangan karena ${m(`${X} \\times \\frac{1}{${X}} = 1`)}: ${m(`(${X} ${tanda} \\frac{1}{${X}})^2 = ${X}^2 + \\frac{1}{${X}^2} ${tanda} 2`)}.`,
      penyelesaian: [
        `Diketahui: ${m(`${X} ${tanda} \\frac{1}{${X}} = ${a}`)}`,
        `Kuadratkan: ${m(`(${X} ${tanda} \\frac{1}{${X}})^2 = ${a}^2`)}`,
        m(`${X}^2 ${tanda} 2 \\times ${X} \\times \\frac{1}{${X}} + \\frac{1}{${X}^2} = ${a * a}`),
        m(`${X}^2 ${tanda} 2 + \\frac{1}{${X}^2} = ${a * a}`),
        m(`${X}^2 + \\frac{1}{${X}^2} = ${a * a} ${tambah ? '-' : '+'} 2 = ${kuadrat}`),
        ...(empat
          ? [
            `Kuadratkan lagi: ${m(`(${X}^2 + \\frac{1}{${X}^2})^2 = ${kuadrat}^2`)}`,
            m(`${X}^4 + 2 \\times ${X}^2 \\times \\frac{1}{${X}^2} + \\frac{1}{${X}^4} = ${lx(kuadrat * kuadrat)}`),
            m(`${X}^4 + 2 + \\frac{1}{${X}^4} = ${lx(kuadrat * kuadrat)}`),
            m(`${X}^4 + \\frac{1}{${X}^4} = ${lx(kuadrat * kuadrat)} - 2 = ${lx(nilai)}`),
          ]
          : []),
        `Jadi, ${m(`${X}^${pangkat} + \\frac{1}{${X}^${pangkat}} = ${lx(nilai)}`)}.`,
      ],
      langkah: [
        `Kuadratkan: ${m(`(${X} ${tanda} \\frac{1}{${X}})^2 = ${X}^2 + \\frac{1}{${X}^2} ${tambah ? '+' : '-'} 2 = ${a * a}`)}.`,
        `Maka ${m(`${X}^2 + \\frac{1}{${X}^2} = ${kuadrat}`)}.`,
        ...(empat ? [`Kuadratkan sekali lagi: ${m(`${X}^4 + \\frac{1}{${X}^4} + 2 = ${lx(kuadrat * kuadrat)}`)}, sehingga hasilnya ${lx(nilai)}.`] : []),
      ],
      jebakan: 'Pangkat tidak bisa langsung dikenakan pada nilai yang diketahui, karena ada suku tengah.',
    }), (_t, n) => `${m(`${a}^2 ${tambah ? '-' : '+'} 2 = ${kuadrat}`)}${empat ? `, lalu ${m(`${kuadrat}^2 - 2 = ${lx(nilai)}`)}` : ''}; bukan ${m(lx(n))}`);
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
    const isi = (u: number, v: number) => (tanya === 'kali' ? `${u} \\times ${v}` : tanya === 'kuadrat' ? `${u}^2 + ${v}^2` : `${u}^{${v}}`);
    const salahBentuk = tanya === 'kali'
      ? [{ n: x + y, alasan: `${m(`${x} + ${y} = ${x + y}`)}, yang dihitung ${m(`${X} + ${Y}`)}, bukan ${m(label)}` }]
      : tanya === 'kuadrat'
        ? [
          { n: (x + y) ** 2, alasan: `${m(`(${x} + ${y})^2 = ${(x + y) ** 2}`)}, yang dihitung ${m(`(${X} + ${Y})^2`)}` },
          { n: x * y, alasan: `${m(`${x} \\times ${y} = ${x * y}`)}, yang dihitung ${m(`${X}${Y}`)}` },
        ]
        : [
          { n: y ** x, alasan: `${m(`${y}^{${x}} = ${lx(y ** x)}`)}, basis dan eksponen tertukar` },
          { n: x * y, alasan: `${m(`${x} \\times ${y} = ${x * y}`)}, yang dihitung ${m(`${X}${Y}`)}` },
        ];
    return gantiCadangan(drafAngka({
      stem: [p(`Jika ${m(`${a}${X} + ${b === 1 ? '' : b}${Y} = ${a * x + b * y}`)} dan ${m(`${X} - ${Y} = ${x - y}`)}, maka ${m(label)} = …`)],
      nilai,
      salah: [
        ...salahBentuk,
        { n: hitung(x + 1, y), alasan: `${m(`${isi(x + 1, y)} = ${lx(hitung(x + 1, y))}`)}, ${m(X)} keliru dihitung ${m(x + 1)}, padahal ${m(`${X} = ${x}`)}` },
        { n: hitung(x, y + 1), alasan: `${m(`${isi(x, y + 1)} = ${lx(hitung(x, y + 1))}`)}, ${m(Y)} keliru dihitung ${m(y + 1)}, padahal ${m(`${Y} = ${y}`)}` },
        { n: hitung(x - 1, y), alasan: `${m(`${isi(x - 1, y)} = ${lx(hitung(x - 1, y))}`)}, ${m(X)} keliru dihitung ${m(x - 1)}, padahal ${m(`${X} = ${x}`)}` },
      ],
      konsep: 'Selesaikan sistem dengan substitusi atau eliminasi, lalu masukkan kedua nilai ke bentuk yang ditanyakan.',
      penyelesaian: [
        `Diketahui: ${m(`${a}${X} + ${b === 1 ? '' : b}${Y} = ${a * x + b * y}`)} (1), ${m(`${X} - ${Y} = ${x - y}`)} (2)`,
        `Dari (2): ${m(`${X} = ${Y}${ts(x - y)}`)}`,
        'Substitusi ke (1):',
        ...(x - y === 0 ? [] : [m(`${a}(${Y}${ts(x - y)}) + ${b === 1 ? '' : b}${Y} = ${a * x + b * y}`)]),
        m(`${a}${Y}${ts(a * (x - y))} + ${b === 1 ? '' : b}${Y} = ${a * x + b * y}`),
        ...(x - y === 0 ? [] : [m(`${a + b}${Y} = ${a * x + b * y}${ts(-a * (x - y))}`)]),
        m(`${a + b}${Y} = ${(a + b) * y}`),
        m(`${Y} = \\frac{${(a + b) * y}}{${a + b}} = ${y}`),
        m(x - y === 0 ? `${X} = ${Y} = ${x}` : `${X} = ${y}${ts(x - y)} = ${x}`),
        tanya === 'kali'
          ? m(`${X}${Y} = ${x} \\times ${y} = ${nilai}`)
          : tanya === 'kuadrat'
            ? m(`${X}^2 + ${Y}^2 = ${x}^2 + ${y}^2 = ${x * x} + ${y * y} = ${nilai}`)
            : m(`${X}^${Y} = ${x}^{${y}} = ${nilai}`),
        `Jadi, ${m(`${label} = ${lx(nilai)}`)}.`,
      ],
      langkah: [`Dari persamaan kedua, ${m(`${X} = ${Y} ${x - y >= 0 ? '+' : '-'} ${Math.abs(x - y)}`)}.`, `Substitusikan ke persamaan pertama, sehingga ${m(`${X} = ${x}`)} dan ${m(`${Y} = ${y}`)}.`, `Maka ${m(label)} = ${nilai}.`],
    }), (_t, n) => `${m(`${isi(x, y)} = ${lx(nilai)}`)}, bukan ${m(lx(n))}`);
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
    const akarD = Math.abs(pp - A * q);
    // Hasil QC 2: setiap alasan pengecoh harus menjelaskan dari mana angkanya, misalnya D yang dipakai tanpa diakarkan.
    return gantiCadangan(drafAngka({
      stem: [p(`Jarak antara akar-akar persamaan ${m(pers)} adalah …`)],
      nilai, tampil,
      salah: [
        { n: Math.abs(akar1 + akar2), alasan: `${m(`|x_1 + x_2| = \\left|-\\frac{b}{a}\\right| = ${pecahan(Math.abs(pp + A * q), A)}`)}, yang dihitung jumlah akar` },
        { n: Math.abs(akar1 * akar2), alasan: `${m(`|x_1 x_2| = \\left|\\frac{c}{a}\\right| = ${pecahan(Math.abs(C), A)}`)}, yang dihitung hasil kali akar` },
        {
          n: D / A,
          alasan: A === 1
            ? `${m(`D = ${D}`)} dipakai secara langsung sebagai jarak, padahal harus diakarkan: ${m(`\\sqrt{${D}} = ${akarD}`)}`
            : `${m(`\\frac{D}{|a|} = \\frac{${D}}{${A}}${fpb(D, A) > 1 ? ` = ${pecahan(D, A)}` : ''}`)}, ${m('D')} belum diakarkan`,
        },
        { n: nilai / 2, alasan: `${m(`\\frac{\\sqrt{D}}{2|a|} = \\frac{${akarD}}{${2 * A}}${fpb(akarD, 2 * A) > 1 ? ` = ${pecahan(akarD, 2 * A)}` : ''}`)}, penyebutnya seharusnya ${m('|a|')}` },
        ...(A === 1 ? [] : [{ n: nilai * A, alasan: `${m(`\\sqrt{D} = \\sqrt{${D}} = ${akarD}`)}, belum dibagi ${m(`|a| = ${A}`)}` }]),
        { n: Math.max(Math.abs(akar1), Math.abs(akar2)), alasan: `${m(Math.abs(akar1) >= Math.abs(akar2) ? `|x_1| = ${pecahan(Math.abs(pp), A)}` : `|x_2| = ${Math.abs(q)}`)}, hanya salah satu akar` },
        { n: Math.abs(akar1 + akar2) / 2, alasan: `${m(`\\left|-\\frac{b}{2a}\\right| = ${pecahan(Math.abs(pp + A * q), 2 * A)}`)}, itu titik tengah kedua akar` },
      ],
      konsep: `Jarak akar: ${m('|x_1 - x_2| = \\frac{\\sqrt{D}}{|a|}')}, dengan ${m('D = b^2 - 4ac')}.`,
      penyelesaian: [
        `Diketahui: ${m(`a = ${A}`)}, ${m(`b = ${B}`)}, ${m(`c = ${C}`)}`,
        m(`D = b^2 - 4ac = ${kr(B)}^2 - 4 \\times ${A} \\times ${kr(C)}`),
        m(`D = ${lx(B * B)}${C === 0 ? '' : C > 0 ? ` - ${lx(4 * A * C)}` : ` + ${lx(-4 * A * C)}`} = ${lx(D)}`),
        m(`\\sqrt{D} = \\sqrt{${lx(D)}} = ${akarD}`),
        m(`|x_1 - x_2| = \\frac{\\sqrt{D}}{|a|} = \\frac{${akarD}}{${A}}${A === 1 || fpb(akarD, A) > 1 ? ` = ${pecahan(akarD, A)}` : ''}`),
        `Periksa: ${m(`(${A === 1 ? '' : A}x${ts(-pp)})(${q === 0 ? 'x' : `x${ts(-q)}`}) = 0`)}, ${m(`x_1 = ${pecahan(pp, A)}`)}, ${m(`x_2 = ${q}`)}`,
        m(`|x_1 - x_2| = |${pecahan(pp, A)} - ${kr(q)}| = ${pecahan(akarD, A)}`),
        `Jadi, jarak kedua akar adalah ${tampil(nilai)}.`,
      ],
      langkah: [`Diskriminan: ${m(`D = b^2 - 4ac = ${D}`)}.`, `Jarak akar = ${m(`\\frac{\\sqrt{${D}}}{${A}}`)} = ${tampil(nilai)}.`],
    }), (t) => `${m(`\\frac{\\sqrt{${D}}}{${A}} = ${pecahan(akarD, A)}`)}, bukan ${t}`);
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
    const sd = (n: number) => `${n}^\\circ`;
    return gantiCadangan(drafAngka({
      stem: [p(`Pada segitiga ${A}${B}${C}, besar sudut ${A} = ${a}° dan sudut ${B} = ${b}°. Sisi ${B}${C} diperpanjang melewati ${C}. Besar sudut luar di titik ${C} adalah …`)],
      nilai: luar,
      tampil: (n) => `${fmt(n)}°`,
      salah: [
        { n: 180 - luar, alasan: `${m(`180^\\circ - ${sd(a)} - ${sd(b)} = ${sd(180 - luar)}`)} adalah sudut dalam di ${m(C)}` },
        { n: 180 - a, alasan: `${m(`180^\\circ - ${sd(a)} = ${sd(180 - a)}`)} adalah sudut luar di ${m(A)}, bukan di ${m(C)}` },
        { n: 180 - b, alasan: `${m(`180^\\circ - ${sd(b)} = ${sd(180 - b)}`)} adalah sudut luar di ${m(B)}, bukan di ${m(C)}` },
        { n: b - a, alasan: `${m(`${sd(b)} - ${sd(a)} = ${sd(b - a)}`)}, kedua sudut dikurangkan, seharusnya dijumlahkan` },
        { n: b, alasan: `${m(`\\angle ${B} = ${sd(b)}`)} saja, ${m(`\\angle ${A}`)} belum ditambahkan` },
      ],
      konsep: `Sudut luar segitiga sama dengan jumlah dua sudut dalam yang tidak bersisian: ${m(`\\angle ${C}_{luar} = \\angle ${A} + \\angle ${B}`)}.`,
      penyelesaian: [
        `Diketahui: ${m(`\\angle ${A} = ${sd(a)}`)}, ${m(`\\angle ${B} = ${sd(b)}`)}`,
        `Ditanya: sudut luar di ${m(C)}`,
        m(`\\angle ${A} + \\angle ${B} + \\angle ${C} = 180^\\circ`),
        m(`\\angle ${C} = 180^\\circ - ${sd(a)} - ${sd(b)} = ${sd(180 - luar)}`),
        `Sudut luar di ${m(C)}:`,
        m(`180^\\circ - ${sd(180 - luar)} = ${sd(luar)}`),
        `Periksa: ${m(`${sd(a)} + ${sd(b)} = ${sd(luar)}`)} (sesuai)`,
        `Jadi, sudut luar di ${m(C)} adalah ${m(sd(luar))}.`,
      ],
      langkah: [`Sudut luar di ${C} = ${a}° + ${b}° = ${luar}°.`],
      caraCepat: `Langsung jumlahkan: ${m(`${sd(a)} + ${sd(b)} = ${sd(luar)}`)}.`,
    }), (_t, n) => `${m(`${sd(a)} + ${sd(b)} = ${sd(luar)}`)}, bukan ${m(sd(n))}`);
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
    const sat = tanya === 'luas' ? '\\text{ cm}^2' : '\\text{ cm}';
    const benar = tanya === 'luas' ? `\\frac{1}{2} \\times ${A} \\times ${B}` : `${A} + ${B} + ${H}`;
    return gantiCadangan(drafAngka({
      stem: [p(`Sebuah segitiga siku-siku memiliki sisi miring ${H} cm dan salah satu sisi siku-sikunya ${A} cm. ${tanya === 'luas' ? 'Luas' : 'Keliling'} segitiga tersebut adalah …`)],
      nilai,
      tampil: (n) => `${fmt(n)} ${tanya === 'luas' ? 'cm²' : 'cm'}`,
      // Hasil QC 2: pengecoh luas dan keliling berasal dari salah langkah yang berbeda.
      salah: tanya === 'luas'
        ? [
          { n: (A * H) / 2, alasan: `${m(`\\frac{1}{2} \\times ${A} \\times ${H} = ${lx((A * H) / 2)}`)}, sisi miring dipakai sebagai tinggi` },
          { n: A * B, alasan: `${m(`${A} \\times ${B} = ${lx(A * B)}`)}, belum dibagi 2` },
          { n: (A * (H - A)) / 2, alasan: `${m(`\\frac{1}{2} \\times ${A} \\times (${H} - ${A}) = ${lx((A * (H - A)) / 2)}`)}, padahal sisi lainnya ${m(`\\sqrt{${H}^2 - ${A}^2} = ${B}`)}` },
          { n: A + B + H, alasan: `${m(`${A} + ${B} + ${H} = ${A + B + H}`)} adalah keliling, bukan luas` },
          { n: (B * H) / 2, alasan: `${m(`\\frac{1}{2} \\times ${B} \\times ${H} = ${lx((B * H) / 2)}`)}, sisi miring dipakai sebagai alas` },
        ]
        : [
          { n: A + H, alasan: `${m(`${A} + ${H} = ${A + H}`)}, sisi ${m(`${B}\\text{ cm}`)} belum dijumlahkan` },
          { n: 2 * H, alasan: `${m(`${A} + (${H} - ${A}) + ${H} = ${2 * H}`)}, padahal sisi lainnya ${m(`\\sqrt{${H}^2 - ${A}^2} = ${B}`)}` },
          { n: A + B, alasan: `${m(`${A} + ${B} = ${A + B}`)}, sisi miring belum dijumlahkan` },
          { n: (A * B) / 2, alasan: `${m(`\\frac{1}{2} \\times ${A} \\times ${B} = ${lx((A * B) / 2)}`)} adalah luas, bukan keliling` },
          { n: B + H, alasan: `${m(`${B} + ${H} = ${B + H}`)}, sisi ${m(`${A}\\text{ cm}`)} belum dijumlahkan` },
        ],
      konsep: `Teorema Pythagoras: ${m('a^2 + b^2 = c^2')}, dengan ${m('c')} sisi miring.`,
      penyelesaian: [
        `Diketahui: ${m(`c = ${H}\\text{ cm}`)}, ${m(`a = ${A}\\text{ cm}`)}`,
        m(`b = \\sqrt{${H}^2 - ${A}^2} = \\sqrt{${lx(H * H)} - ${lx(A * A)}} = \\sqrt{${lx(B * B)}} = ${B}`),
        tanya === 'luas' ? m(`L = \\frac{1}{2} \\times ${A} \\times ${B} = \\frac{${lx(A * B)}}{2} = ${lx(nilai)}`) : m(`K = ${A} + ${B} + ${H} = ${lx(nilai)}`),
        `Jadi, ${tanya} segitiga tersebut adalah ${m(`${lx(nilai)}${sat}`)}.`,
      ],
      langkah: [`Sisi lainnya ${m(`\\sqrt{${H}^2 - ${A}^2} = ${B}`)} cm.`, tanya === 'luas' ? `Luas = ${m(`\\frac{1}{2} \\times ${A} \\times ${B} = ${nilai}`)} cm².` : `Keliling = ${A} + ${B} + ${H} = ${nilai} cm.`],
      caraCepat: `Kenali tripel ${m(`${a}, ${b}, ${c}`)} dikali ${m(k)}: ${m(`${A}, ${B}, ${H}`)}.`,
    }), (_t, n) => `${m(`${benar} = ${lx(nilai)}`)}, bukan ${m(lx(n))}`);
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
    return gantiCadangan(drafAngka({
      stem: [p(`Diketahui ${m(`f(x) = ${a}x ${tanda(b)}`)} dan ${m(`g(x) = x^2 ${tanda(c)}`)}. Nilai ${m(`f(g(${k}))`)} adalah …`)],
      nilai: f(g(k)),
      salah: [
        { n: g(f(k)), alasan: `${m(`g(f(${k})) = g(${f(k)}) = ${lx(g(f(k)))}`)}, urutan fungsi tertukar` },
        { n: f(k) + g(k), alasan: `${m(`f(${k}) + g(${k}) = ${f(k)} + ${kr(g(k))} = ${f(k) + g(k)}`)}, kedua fungsi dijumlahkan` },
        { n: f(k) * g(k), alasan: `${m(`f(${k}) \\times g(${k}) = ${f(k)} \\times ${kr(g(k))} = ${lx(f(k) * g(k))}`)}, kedua fungsi dikalikan` },
        { n: f(k), alasan: `${m(`f(${k}) = ${f(k)}`)}, ${m(`g(${k})`)} belum dihitung` },
      ],
      konsep: 'Komposisi dikerjakan dari dalam: $f(g(k))$ berarti hitung $g(k)$ dulu, lalu masukkan ke $f$.',
      penyelesaian: [
        `Diketahui: ${m(`f(x) = ${a}x ${tanda(b)}`)}, ${m(`g(x) = x^2 ${tanda(c)}`)}`,
        m(`g(${k}) = ${k}^2 ${tanda(c)} = ${k * k} ${tanda(c)} = ${g(k)}`),
        m(`f(g(${k})) = f(${g(k)})`),
        m(`f(${g(k)}) = ${a} \\times ${kr(g(k))} ${tanda(b)}`),
        m(`f(${g(k)}) = ${lx(a * g(k))} ${tanda(b)} = ${lx(f(g(k)))}`),
        `Jadi, ${m(`f(g(${k})) = ${lx(f(g(k)))}`)}.`,
      ],
      langkah: [`${m(`g(${k}) = ${k * k} ${tanda(c)} = ${g(k)}`)}.`, `${m(`f(${g(k)}) = ${a} \\times ${g(k)} ${tanda(b)} = ${lx(f(g(k)))}`)}.`],
    }), (_t, n) => `${m(`f(g(${k})) = f(${g(k)}) = ${lx(f(g(k)))}`)}, bukan ${m(lx(n))}`);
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
      { teks: m(`${hasilA}x + ${b}`), alasan: `${m(k === 2 ? `${a}(${a}x) + ${b} = ${hasilA}x + ${b}` : `${a}(${a}(${a}x)) + ${b} = ${hasilA}x + ${b}`)}, konstanta di dalam kurung terlewat` },
      { teks: m(`${a * k}x + ${b * k}`), alasan: `${m(`${k}(${a}x + ${b}) = ${a * k}x + ${b * k}`)}, komposisi dianggap perkalian dengan ${m(k)}` },
      { teks: m(`${a * k}x + ${hasilB}`), alasan: `${m(`${a} \\times ${k} = ${a * k}`)}, padahal koefisiennya ${m(`${a}^${k} = ${hasilA}`)}` },
      { teks: m(`${hasilA}x + ${hasilB - b}`), alasan: `${m(k === 2 ? `${a}(${a}x + ${b}) = ${hasilA}x + ${hasilB - b}` : `${a}(${a * a}x + ${b * (a + 1)}) = ${hasilA}x + ${hasilB - b}`)}, konstanta ${m(b)} terakhir belum ditambahkan` },
      { teks: m(`${hasilA}x + ${k * b}`), alasan: `${m(`${Array(k).fill(b).join(' + ')} = ${k * b}`)}, konstanta di dalam kurung tidak ikut dikalikan ${m(a)}` },
    ].filter((o, i, xs) => o.teks !== kunci && xs.findIndex((z) => z.teks === o.teks) === i).slice(0, 4);
    return {
      stem: [p(`Misalkan ${m(`f(x) = ${a}x + ${b}`)}. Maka ${m(nama)} = …`)],
      kunci, pengecoh,
      konsep: 'Substitusikan fungsi ke dalam dirinya: $f(f(x)) = a(ax + b) + b$.',
      penyelesaian: [
        `Diketahui: ${m(`f(x) = ${a}x + ${b}`)}`,
        m(`f(f(x)) = ${a} \\times f(x) + ${b}`),
        m(`f(f(x)) = ${a}(${a}x + ${b}) + ${b}`),
        m(`f(f(x)) = ${a * a}x + ${a * b} + ${b}`),
        m(`f(f(x)) = ${a * a}x + ${b * (a + 1)}`),
        ...(k === 3
          ? [
            m(`f(f(f(x))) = ${a}(${a * a}x + ${b * (a + 1)}) + ${b}`),
            m(`f(f(f(x))) = ${hasilA}x + ${a * b * (a + 1)} + ${b}`),
            m(`f(f(f(x))) = ${hasilA}x + ${hasilB}`),
          ]
          : []),
        `Periksa ${m('x = 0')}: ${m(`f(0) = ${b}`)}, ${m(`f(${b}) = ${a * b + b}`)}${k === 3 ? `, ${m(`f(${a * b + b}) = ${a * (a * b + b) + b}`)}` : ''}; ${m(`${hasilA} \\times 0 + ${hasilB} = ${hasilB}`)} (sesuai)`,
        `Jadi, ${m(`${nama} = ${hasilA}x + ${hasilB}`)}.`,
      ],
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
/** Angka-angka sebuah bilangan sebagai penjumlahan, misalnya 345 menjadi 3 + 4 + 5. */
const urai = (n: number) => String(Math.abs(n)).split('').join(' + ');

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
    return gantiCadangan(drafAngka({
      stem: [p(`Misalkan ${definisi} Maka ${m(`(${a} ${lambang} ${b}) ${lambang} ${c}`)} = …`)],
      nilai,
      salah: [
        { n: dalam, alasan: `${m(`${a} ${lambang} ${b} = ${dalam}`)}, operasi kedua dengan ${m(c)} belum dikerjakan` },
        { n: op(a, op(b, c)), alasan: `${m(`${a} ${lambang} (${b} ${lambang} ${c}) = ${a} ${lambang} ${kr(op(b, c))} = ${lx(op(a, op(b, c)))}`)}, tanda kurung diabaikan` },
        { n: op(c, dalam), alasan: `${m(`${c} ${lambang} ${kr(dalam)} = ${lx(op(c, dalam))}`)}, urutan pada operasi kedua tertukar` },
        { n: op(op(b, a), c), alasan: `${m(`(${b} ${lambang} ${a}) ${lambang} ${c} = ${kr(op(b, a))} ${lambang} ${c} = ${lx(op(op(b, a), c))}`)}, urutan pada operasi pertama tertukar` },
        ...(jenis === 'digit'
          ? [
            { n: dalam * c, alasan: `${m(`${dalam} \\times ${c} = ${lx(dalam * c)}`)}, angka-angkanya belum dijumlahkan` },
            { n: jumlahAngka(a * b * c), alasan: `${m(`${a * b} \\times ${c} = ${lx(a * b * c)} \\Rightarrow ${urai(a * b * c)} = ${jumlahAngka(a * b * c)}`)}, angka ${m(a * b)} belum dijumlahkan dulu` },
            { n: a * b * c, alasan: `${m(`${a} \\times ${b} \\times ${c} = ${lx(a * b * c)}`)}, angka-angkanya tidak dijumlahkan` },
            { n: jumlahAngka(nilai), alasan: `${m(`${urai(nilai)} = ${jumlahAngka(nilai)}`)}, angka hasil akhir dijumlahkan sekali lagi` },
            { n: a + b + c, alasan: `${m(`${a} + ${b} + ${c} = ${a + b + c}`)}, yang dijumlahkan bilangannya, bukan angka hasil kali` },
            { n: dalam + c, alasan: `${m(`${dalam} + ${c} = ${dalam + c}`)}, operasi kedua dikerjakan sebagai penjumlahan biasa` },
          ]
          : jenis === 'kali-tambah'
            ? [
              { n: dalam * c, alasan: `${m(`${kr(dalam)} \\times ${c} = ${lx(dalam * c)}`)}, suku ${m('x - y')} terlewat` },
              { n: dalam * c - dalam + c, alasan: `${m(`${kr(dalam)} \\times ${c} + ${c} - ${kr(dalam)} = ${dalam * c - dalam + c}`)}, suku ${m('x - y')} terbalik` },
            ]
            : [
              { n: 2 * dalam - 2 * c, alasan: `${m(`2 \\times ${kr(dalam)} - 2 \\times ${c} = ${lx(2 * dalam - 2 * c)}`)}, kuadrat dianggap kali 2` },
              { n: dalam * dalam - c, alasan: `${m(`${kr(dalam)}^2 - ${c} = ${lx(dalam * dalam - c)}`)}, faktor 2 pada ${m('2y')} terlewat` },
              { n: (a * a - b) ** 2 - 2 * c, alasan: `${m(`(${a}^2 - ${b})^2 - 2 \\times ${c} = ${lx((a * a - b) ** 2 - 2 * c)}`)}, faktor 2 pada ${m('2y')} terlewat di operasi pertama` },
            ]),
        { n: nilai + 1, alasan: `${m(`${kr(dalam)} ${lambang} ${c} = ${lx(nilai)}`)}, bukan ${m(nilai + 1)}` },
      ],
      konsep: 'Ikuti definisi operasi apa adanya dan kerjakan kurung lebih dulu: $(a \\ast b) \\ast c$ berarti hasil $a \\ast b$ menjadi bilangan pertama.',
      penyelesaian: [
        `Diketahui: ${jenis === 'digit' ? `${m(`x ${lambang} y`)} = jumlah angka ${m('xy')}` : jenis === 'kali-tambah' ? m(`x ${lambang} y = xy + x - y`) : m(`x ${lambang} y = x^2 - 2y`)}`,
        ...(jenis === 'digit'
          ? [
            `Dalam kurung: ${m(`${a} \\times ${b} = ${a * b}`)}`,
            String(a * b).length > 1 ? m(`${a} ${lambang} ${b} = ${urai(a * b)} = ${dalam}`) : m(`${a} ${lambang} ${b} = ${dalam}`),
            `Operasi kedua: ${m(`${dalam} \\times ${c} = ${lx(dalam * c)}`)}`,
            String(dalam * c).length > 1 ? m(`${dalam} ${lambang} ${c} = ${urai(dalam * c)} = ${lx(nilai)}`) : m(`${dalam} ${lambang} ${c} = ${lx(nilai)}`),
          ]
          : jenis === 'kali-tambah'
            ? [
              `Dalam kurung: ${m(`${a} ${lambang} ${b} = ${a} \\times ${b} + ${a} - ${b}`)}`,
              m(`${a} ${lambang} ${b} = ${a * b} + ${a} - ${b} = ${dalam}`),
              `Operasi kedua: ${m(`${dalam} ${lambang} ${c} = ${dalam} \\times ${c} + ${dalam} - ${c}`)}`,
              m(`${dalam} ${lambang} ${c} = ${lx(dalam * c)} + ${dalam} - ${c} = ${lx(nilai)}`),
            ]
            : [
              `Dalam kurung: ${m(`${a} ${lambang} ${b} = ${a}^2 - 2 \\times ${b}`)}`,
              m(`${a} ${lambang} ${b} = ${a * a} - ${2 * b} = ${dalam}`),
              `Operasi kedua: ${m(`${kr(dalam)} ${lambang} ${c} = ${kr(dalam)}^2 - 2 \\times ${c}`)}`,
              m(`${kr(dalam)} ${lambang} ${c} = ${lx(dalam * dalam)} - ${2 * c} = ${lx(nilai)}`),
            ]),
        `Jadi, ${m(`(${a} ${lambang} ${b}) ${lambang} ${c} = ${lx(nilai)}`)}.`,
      ],
      langkah: [`${m(`${a} ${lambang} ${b} = ${dalam}`)}.`, `${m(`${dalam} ${lambang} ${c} = ${lx(nilai)}`)}.`],
      bukti: { jenis },
    }), (_t, n) => `${m(`(${a} ${lambang} ${b}) ${lambang} ${c} = ${kr(dalam)} ${lambang} ${c} = ${lx(nilai)}`)}, bukan ${m(lx(n))}`);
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
    const jam = (n: number) => `${eqx(n, 2)} ${lx(n, 2)}`;
    return gantiCadangan(drafAngka({
      stem: [p(`${A} berangkat dengan kecepatan ${v1} km/jam. Setelah ${jeda} jam, ${B} berangkat dari tempat yang sama dengan kecepatan ${v2} km/jam. ${B} menyusul ${A} setelah berkendara selama …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} jam`,
      salah: [
        { n: nilai + jeda, alasan: `${m(`${lx(nilai)} + ${jeda} = ${lx(nilai + jeda)}`)}, waktu tunggu ${m(`${jeda}\\text{ jam}`)} ikut dihitung` },
        { n: (v2 * jeda) / selisih, alasan: `${m(`\\frac{${v2} \\times ${jeda}}{${selisih}} ${jam((v2 * jeda) / selisih)}`)}, jarak awal memakai kecepatan ${B}` },
        { n: (v1 * jeda) / v2, alasan: `${m(`\\frac{${v1 * jeda}}{${v2}} ${jam((v1 * jeda) / v2)}`)}, dibagi kecepatan ${B}, bukan selisih kecepatan` },
        { n: (v1 * jeda) / (v1 + v2), alasan: `${m(`\\frac{${v1 * jeda}}{${v1} + ${v2}} ${jam((v1 * jeda) / (v1 + v2))}`)}, kecepatan dijumlahkan seperti saling mendekat` },
        // Pengecoh kedua selalu sama dengan yang pertama, sehingga satu salah langkah lagi disiapkan.
        { n: jeda, alasan: `${m(`\\frac{${v1 * jeda}}{${v1}} = ${jeda}`)}, dibagi kecepatan ${A}, bukan selisih kecepatan` },
      ],
      konsep: 'Gerak searah: waktu menyusul $t = \\frac{s_0}{v_2 - v_1}$, dengan $s_0$ jarak awal.',
      penyelesaian: [
        `Diketahui: ${m(`v_1 = ${v1}`)} (${A}), ${m(`v_2 = ${v2}`)} (${B}), selisih berangkat ${m(`${jeda}\\text{ jam}`)}`,
        `Jarak awal: ${m(`s_0 = ${v1} \\times ${jeda} = ${v1 * jeda}\\text{ km}`)}`,
        `Saat menyusul: ${m(`${v2}t = ${v1 * jeda} + ${v1}t`)}`,
        m(`${v2}t - ${v1}t = ${v1 * jeda}`),
        m(`${selisih}t = ${v1 * jeda}`),
        m(`t = \\frac{${v1 * jeda}}{${selisih}} = ${lx(nilai)}`),
        `Periksa: ${m(`${v2} \\times ${lx(nilai)} = ${lx(v2 * nilai)}`)}, ${m(`${v1 * jeda} + ${v1} \\times ${lx(nilai)} = ${lx(v1 * jeda + v1 * nilai)}`)} (sama)`,
        `Jadi, ${B} menyusul setelah ${m(`${lx(nilai, 2)}\\text{ jam}`)}.`,
      ],
      langkah: [`Jarak awal: ${v1} × ${jeda} = ${v1 * jeda} km.`, `Selisih kecepatan: ${v2} − ${v1} = ${selisih} km/jam.`, `Waktu: ${v1 * jeda} : ${selisih} = ${fmt(nilai)} jam.`],
    }), (_t, n) => `${m(`\\frac{${v1 * jeda}}{${selisih}} = ${lx(nilai)}`)}, bukan ${m(lx(n, 2))}`);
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
    return gantiCadangan(drafAngka({
      stem: [p(`Sebuah mobil melaju dari ${dari} ke ${ke} dengan kecepatan ${v1} km/jam, lalu kembali melalui jalan yang sama dengan kecepatan ${v2} km/jam. Kecepatan rata-rata mobil untuk seluruh perjalanan adalah …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} km/jam`,
      salah: [
        { n: (v1 + v2) / 2, alasan: `${m(`\\frac{${v1} + ${v2}}{2} = ${lx((v1 + v2) / 2, 2)}`)}, rata-rata biasa, padahal waktu pergi dan pulang berbeda` },
        { n: v1 + v2, alasan: `${m(`${v1} + ${v2} = ${v1 + v2}`)}, kedua kecepatan dijumlahkan` },
        { n: Math.abs(v2 - v1), alasan: `${m(`${Math.max(v1, v2)} - ${Math.min(v1, v2)} = ${Math.abs(v2 - v1)}`)}, kedua kecepatan dikurangkan` },
        { n: (v1 * v2) / (v1 + v2), alasan: `${m(`\\frac{${v1} \\times ${v2}}{${v1} + ${v2}} = ${lx((v1 * v2) / (v1 + v2), 2)}`)}, total jarak ditulis ${m('s')}, bukan ${m('2s')}` },
      ],
      konsep: 'Kecepatan rata-rata = total jarak dibagi total waktu. Untuk pergi-pulang: $v = \\frac{2v_1 v_2}{v_1 + v_2}$.',
      penyelesaian: [
        `Diketahui: ${m(`v_1 = ${v1}`)}, ${m(`v_2 = ${v2}`)}, jarak satu arah ${m('s')}`,
        m(`t_1 = \\frac{s}{${v1}}, \\; t_2 = \\frac{s}{${v2}}`),
        m(`t_1 + t_2 = \\frac{${v2}s}{${v1 * v2}} + \\frac{${v1}s}{${v1 * v2}} = \\frac{${v1 + v2}s}{${v1 * v2}}`),
        m(`v = \\frac{2s}{t_1 + t_2} = 2s \\times \\frac{${v1 * v2}}{${v1 + v2}s}`),
        m(`v = \\frac{${2 * v1 * v2}}{${v1 + v2}} = ${lx(nilai, 2)}`),
        `Jadi, kecepatan rata-ratanya ${m(`${lx(nilai, 2)}\\text{ km/jam}`)}.`,
      ],
      langkah: [`Misalkan jarak satu arah ${m('s')}. Total jarak ${m('2s')}.`, `Total waktu ${m(`\\frac{s}{${v1}} + \\frac{s}{${v2}}`)}.`, `Kecepatan rata-rata = ${m(`\\frac{2 \\times ${v1} \\times ${v2}}{${v1} + ${v2}}`)} = ${fmt(nilai, 2)} km/jam.`],
      jebakan: 'Rata-rata biasa hanya benar jika waktu tempuhnya sama.',
    }), (_t, n) => `${m(`\\frac{2 \\times ${v1} \\times ${v2}}{${v1} + ${v2}} = ${lx(nilai, 2)}`)}, bukan ${m(lx(n, 2))}`);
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
    const mnt = (n: number) => `${eqx(n, 2)} ${lx(n, 2)}`;
    return gantiCadangan(drafAngka({
      stem: [p(`Sebuah bak berisi ${V} liter air. Air dipompa keluar dengan laju ${keluar} liter per menit, sementara keran pengisi tetap mengalirkan air ke dalam bak dengan laju ${masuk} liter per menit. Bak kosong setelah …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} menit`,
      salah: [
        { n: V / keluar, alasan: `${m(`\\frac{${V}}{${keluar}} ${mnt(V / keluar)}`)}, aliran keran tidak diperhitungkan` },
        { n: V / (keluar + masuk), alasan: `${m(`\\frac{${V}}{${keluar} + ${masuk}} ${mnt(V / (keluar + masuk))}`)}, laju keran ditambahkan, seharusnya dikurangkan` },
        { n: V / masuk, alasan: `${m(`\\frac{${V}}{${masuk}} ${mnt(V / masuk)}`)}, yang dipakai hanya laju keran` },
        { n: V * (keluar - masuk), alasan: `${m(`${V} \\times ${keluar - masuk} = ${lx(V * (keluar - masuk))}`)}, volume dikalikan laju bersih, seharusnya dibagi` },
        { n: V / keluar + V / masuk, alasan: `${m(`\\frac{${V}}{${keluar}} + \\frac{${V}}{${masuk}} ${mnt(V / keluar + V / masuk)}`)}, waktunya yang dijumlahkan, seharusnya lajunya` },
        { n: V / masuk - V / keluar, alasan: `${m(`\\frac{${V}}{${masuk}} - \\frac{${V}}{${keluar}} ${mnt(V / masuk - V / keluar)}`)}, waktunya yang dikurangkan, seharusnya lajunya` },
      ],
      konsep: 'Laju bersih = laju keluar dikurangi laju masuk. Waktu pengosongan $t = \\frac{V}{q_{keluar} - q_{masuk}}$.',
      penyelesaian: [
        `Diketahui: ${m(`V = ${V}\\text{ liter}`)}, ${m(`q_{keluar} = ${keluar}`)}, ${m(`q_{masuk} = ${masuk}`)} liter/menit`,
        `Bak kosong: ${m(`${V} - ${keluar}t + ${masuk}t = 0`)}`,
        m(`${V} - ${keluar - masuk}t = 0`),
        m(`${keluar - masuk}t = ${V}`),
        m(`t = \\frac{${V}}{${keluar - masuk}} = ${nilai}`),
        `Periksa: ${m(`${keluar} \\times ${nilai} - ${masuk} \\times ${nilai} = ${lx(keluar * nilai)} - ${lx(masuk * nilai)} = ${V}`)} (sesuai)`,
        `Jadi, bak kosong setelah ${m(`${nilai}\\text{ menit}`)}.`,
      ],
      langkah: [`Laju bersih: ${keluar} − ${masuk} = ${keluar - masuk} liter per menit.`, `Waktu: ${V} : ${keluar - masuk} = ${fmt(nilai)} menit.`],
      jebakan: 'Keran tetap mengalir, jadi air tidak berkurang sebesar laju pompa.',
    }), (_t, n) => `${m(`\\frac{${V}}{${keluar} - ${masuk}} = ${nilai}`)}, bukan ${m(lx(n, 2))}`);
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
    return gantiCadangan(drafAngka({
      stem: [p(`Pipa A dapat mengisi sebuah tangki kosong dalam ${a} menit, sedangkan pipa B dalam ${b} menit. Jika kedua pipa dibuka bersamaan, tangki penuh dalam …`)],
      nilai,
      tampil: (n) => `${fmt(n, 2)} menit`,
      salah: [
        { n: (a + b) / 2, alasan: `${m(`\\frac{${a} + ${b}}{2} = ${lx((a + b) / 2, 2)}`)}, dirata-ratakan, padahal hasilnya harus kurang dari ${m(`${Math.min(a, b)}\\text{ menit}`)}` },
        { n: a + b, alasan: `${m(`${a} + ${b} = ${a + b}`)}, waktunya dijumlahkan seolah pipa bergantian` },
        { n: Math.abs(a - b), alasan: `${m(`${Math.max(a, b)} - ${Math.min(a, b)} = ${Math.abs(a - b)}`)}, waktunya dikurangkan, seharusnya lajunya dijumlahkan` },
        { n: Math.min(a, b) / 2, alasan: `${m(`\\frac{${Math.min(a, b)}}{2} = ${lx(Math.min(a, b) / 2, 2)}`)}, kedua pipa dianggap secepat pipa ${a < b ? 'A' : 'B'}` },
      ],
      konsep: 'Laju dijumlahkan, bukan waktunya: $\\frac{1}{t} = \\frac{1}{t_A} + \\frac{1}{t_B}$.',
      penyelesaian: [
        `Diketahui: ${m(`t_A = ${a}`)}, ${m(`t_B = ${b}`)} menit`,
        `Laju gabungan: ${m(`\\frac{1}{${a}} + \\frac{1}{${b}} = \\frac{${b}}{${a * b}} + \\frac{${a}}{${a * b}}`)}`,
        m(`\\frac{1}{${a}} + \\frac{1}{${b}} = \\frac{${a + b}}{${a * b}}${fpb(a + b, a * b) > 1 ? ` = ${pecahan(a + b, a * b)}` : ''}`),
        m(`t \\times ${pecahan(a + b, a * b)} = 1`),
        m(`t = \\frac{${a * b}}{${a + b}}${fpb(a * b, a + b) > 1 ? ` = ${pecahan(a * b, a + b)}` : ''}${Number.isInteger(nilai) ? '' : ` = ${lx(nilai, 2)}`}`),
        `Jadi, tangki penuh dalam ${m(`${lx(nilai, 2)}\\text{ menit}`)}.`,
      ],
      langkah: [`Laju gabungan: ${mp(1, a)} + ${mp(1, b)} = ${mp(a + b, a * b)} tangki per menit.`, `Waktu: kebalikannya, yaitu ${fmt(nilai, 2)} menit.`],
    }), (_t, n) => `${m(`${lx(n, 2)} \\times ${pecahan(a + b, a * b)} ${eqx((n * (a + b)) / (a * b), 2)} ${lx((n * (a + b)) / (a * b), 2)}`)} tangki, bukan 1 tangki`);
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
