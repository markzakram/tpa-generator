import { angkaDari, cocok, drafAngka, famili, fmt, fpb, m, mpDari, NAMA, nilaiLatex, p, pecahan, rp, sama, teksKunci, teksStem, type Draf, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'cerita' };

/** Angka untuk di dalam LaTeX: koma desimal sebagai {,} dan minus biasa. */
const L = (n: number, d = 4) => fmt(n, d).replace('−', '-').replace(',', '{,}');
/** Suku aljabar dengan koefisien: 1 dan −1 tidak ditulis angkanya. */
const koef = (c: number, v: string) => (c === 1 ? v : c === -1 ? '-' + v : `${c}${v}`);
/** Rupiah di dalam LaTeX. */
const R = (n: number) => `\\text{Rp}${L(n, 0)}`;
/** "= nilai" bila tepat pada `d` desimal, "\approx nilai" bila dibulatkan (untuk di dalam LaTeX). */
const ap = (x: number, d = 2) => (Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-6 ? '= ' : '\\approx ') + L(x, d);
/** Alasan pengecoh angka: nilai opsi, hitungan salahnya, lalu satu klausa yang menamai kesalahannya. */
const dari = (nilai: string, hitung: string, klausa: string) => `${nilai} diperoleh dari ${m(hitung)}, ${klausa}`;

/**
 * Pengecoh isian geseran dari `pengecohAngka` membawa alasan umum. Alasan itu diganti dengan uji balik:
 * nilai opsi dimasukkan ke cerita dan ditunjukkan bagian yang tidak cocok. Teks opsi tidak berubah.
 */
function rapikan(jelaskan: (n: number) => string, d: Draf | null): Draf | null {
  if (d) d.pengecoh = d.pengecoh.map((x) => (/tidak diperoleh dari langkah hitung yang benar/.test(x.alasan) ? { ...x, alasan: jelaskan(angkaDari(x.teks)[0]) } : x));
  return d;
}

// ---------- Aritmatika sosial ----------

const naikDiskon = famili({
  ...dasar, submateri: 'aritmatika-sosial', id: 'cerita-naik-diskon', kapasitas: 60,
  buat(r) {
    const naik = r.pick([20, 25, 30, 40, 50, 60, 75, 80, 100]);
    const diskon = r.pick([10, 15, 20, 25, 30, 40, 50]);
    const akhir = (100 + naik) * (100 - diskon) / 100;
    const hasil = akhir - 100;
    if (hasil === 0 || !Number.isInteger(hasil * 10)) return null;
    // Dua kombinasi ini dulu selalu ditolak karena opsinya kembar. Tetap dilewati agar seed lama menghasilkan soal yang sama.
    if (naik === 50 && (diskon === 10 || diskon === 40)) return null;
    const tulis = (x: number) => (x > 0 ? `Untung ${fmt(x)}%` : `Rugi ${fmt(-x)}%`);
    const kecil = (x: number) => tulis(x).toLowerCase();
    const silang = (naik * diskon) / 100;
    const potong = (diskon * (100 + naik)) / 100;
    const calon = [
      { n: naik - diskon, alasan: dari(kecil(naik - diskon), `${naik}\\% - ${diskon}\\% = ${L(naik - diskon)}\\%`, `padahal potongan dihitung dari ${100 + naik}, bukan dari 100`) },
      { n: -hasil, alasan: `${kecil(-hasil)} membalik tanda ${m(`${L(akhir)} - 100 = ${L(hasil)}`)}, padahal hasil ${hasil > 0 ? 'positif berarti untung' : 'negatif berarti rugi'}` },
      { n: naik - diskon + silang, alasan: dari(kecil(naik - diskon + silang), `${naik} - ${diskon} + \\frac{${naik} \\times ${diskon}}{100} = ${L(naik - diskon + silang)}`, `padahal suku ${m(`\\frac{${naik} \\times ${diskon}}{100}`)} seharusnya dikurangkan`) },
      { n: -diskon, alasan: dari(kecil(-diskon), `\\frac{${L(akhir)} - ${100 + naik}}{${100 + naik}} \\times 100\\% = -${diskon}\\%`, 'yaitu dibandingkan dengan harga setelah naik, bukan harga pokok') },
      { n: naik, alasan: dari(kecil(naik), `${100 + naik} - 100 = ${naik}`, `yaitu potongan ${m(L(potong))} belum dikurangkan`) },
      { n: -(diskon + silang), alasan: dari(kecil(-(diskon + silang)), `\\frac{${diskon}}{100} \\times ${100 + naik} = ${L(potong)}`, 'yaitu besar potongan dianggap sebagai kerugian') },
    ];
    const pengecoh: { teks: string; alasan: string }[] = [];
    for (const c of calon) {
      const teks = tulis(c.n);
      // Opsi 0% tidak bermakna untung atau rugi.
      if (c.n === 0 || teks === tulis(hasil) || pengecoh.some((x) => x.teks === teks)) continue;
      pengecoh.push({ teks, alasan: c.alasan });
    }
    return {
      stem: [p(`Seorang pedagang menaikkan harga barang ${naik}% dari harga pokok. Pada akhir tahun, ia memberi potongan ${diskon}% dari harga yang sudah dinaikkan. Maka pedagang tersebut …`)],
      kunci: tulis(hasil),
      pengecoh: pengecoh.slice(0, 4),
      konsep: `Persen berturut-turut dihitung dari harga terbaru: ${m('H = 100(1 + \\frac{a}{100})(1 - \\frac{b}{100})')}. Untung atau rugi dibandingkan dengan harga pokok.`,
      langkah: ['Misalkan harga pokok 100.', `Setelah naik ${naik}%: ${100 + naik}.`, `Setelah potongan ${diskon}%: ${fmt(akhir)}.`, `Dibanding 100, hasilnya ${tulis(hasil).toLowerCase()}.`],
      penyelesaian: [
        `Diketahui: ${m('\\text{harga pokok} = 100')}, ${m(`\\text{naik } ${naik}\\%`)}, ${m(`\\text{diskon } ${diskon}\\%`)}`,
        `Setelah naik: ${m(`100 + \\frac{${naik}}{100} \\times 100 = ${100 + naik}`)}`,
        `Potongan: ${m(`\\frac{${diskon}}{100} \\times ${100 + naik} = \\frac{${L(diskon * (100 + naik))}}{100} = ${L(potong)}`)}`,
        `Harga akhir: ${m(`${100 + naik} - ${L(potong)} = ${L(akhir)}`)}`,
        `Dibanding pokok: ${m(`${L(akhir)} - 100 = ${L(hasil)}`)} (${hasil > 0 ? 'positif' : 'negatif'})`,
        `Jadi, pedagang ${hasil > 0 ? 'untung' : 'rugi'} ${m(`${L(Math.abs(hasil))}\\%`)}.`,
      ],
      caraCepat: m(`${L(1 + naik / 100)} \\times ${L(1 - diskon / 100)} = ${L(akhir / 100)}`) + `, jadi ${hasil > 0 ? 'untung' : 'rugi'} ${m(`${L(Math.abs(hasil))}\\%`)}.`,
    };
  },
  periksa(s) {
    const [naik, diskon] = angkaDari(teksStem(s));
    const h = (1 + naik / 100) * (1 - diskon / 100) * 100 - 100;
    const t = teksKunci(s);
    const v = angkaDari(t)[0] * (t.startsWith('Rugi') ? -1 : 1);
    return sama(v, h) ? null : `kunci ${v}, hitung ulang ${h}`;
  },
});

const hargaLabel = famili({
  ...dasar, submateri: 'aritmatika-sosial', id: 'cerita-harga-label', tingkat: ['sedang', 'sulit'], kapasitas: 80,
  buat(r) {
    const benda = r.pick(['sepatu', 'tas', 'jaket', 'kemeja', 'helm']);
    const d1 = r.pick([10, 20, 25]), d2 = r.pick([10, 20, 25]), laba = r.pick([5, 8, 10, 20, 25]);
    const label = r.int(6, 40) * 25000;
    const jual = label * (1 - d1 / 100) * (1 - d2 / 100);
    const beli = jual / (1 + laba / 100);
    if (!Number.isInteger(beli / 1000)) return null;
    const k1 = L(1 - d1 / 100), k2 = L(1 - d2 / 100);
    return rapikan((n) => `${rp(n)} setelah dua diskon menjadi ${m(`${L(n)} \\times ${k1} \\times ${k2} ${ap((n * (100 - d1) * (100 - d2)) / 10000, 0)}`)}, bukan harga jual ${m(R(jual))}`, drafAngka({
      stem: [p(`Seorang pedagang membeli ${benda} seharga ${rp(beli)}. Barang itu diberi label harga tertentu, lalu dijual dengan diskon berturut-turut ${d1}% dan ${d2}%. Setelah dua kali diskon, pedagang masih untung ${laba}%. Harga label barang tersebut adalah …`)],
      nilai: label,
      tampil: rp,
      salah: [
        { n: Math.round((beli * (1 + laba / 100)) / (1 - (d1 + d2) / 100)), alasan: dari(rp(Math.round((beli * (1 + laba / 100)) / (1 - (d1 + d2) / 100))), `${L(jual)} : ${L(1 - (d1 + d2) / 100)} ${ap(jual / (1 - (d1 + d2) / 100), 0)}`, `yaitu kedua diskon dijumlahkan menjadi ${d1 + d2}%`) },
        { n: beli * (1 + laba / 100), alasan: dari(rp(beli * (1 + laba / 100)), `${L(beli)} \\times ${L(1 + laba / 100)} = ${L(jual)}`, 'yaitu harga jual setelah diskon, bukan harga label') },
        { n: Math.round(beli * (1 + laba / 100) * (1 + d1 / 100) * (1 + d2 / 100)), alasan: dari(rp(Math.round(beli * (1 + laba / 100) * (1 + d1 / 100) * (1 + d2 / 100))), `${L(jual)} \\times ${L(1 + d1 / 100)} \\times ${L(1 + d2 / 100)} ${ap(jual * (1 + d1 / 100) * (1 + d2 / 100), 0)}`, `padahal diskon dibalik dengan membagi ${m(k1)} dan ${m(k2)}`) },
        { n: Math.round(beli / ((1 - d1 / 100) * (1 - d2 / 100))), alasan: dari(rp(Math.round(beli / ((1 - d1 / 100) * (1 - d2 / 100)))), `${L(beli)} : (${k1} \\times ${k2}) ${ap(beli / ((1 - d1 / 100) * (1 - d2 / 100)), 0)}`, `yaitu keuntungan ${laba}% belum ditambahkan`) },
      ],
      konsep: `Harga jual ${m('J = B(1 + \\frac{u}{100}) = x(1 - \\frac{d_1}{100})(1 - \\frac{d_2}{100})')}. Diskon kedua dihitung dari harga setelah diskon pertama.`,
      langkah: [`Harga jual: ${rp(beli)} × ${fmt(1 + laba / 100)} = ${rp(jual)}.`, `Harga label × ${fmt(1 - d1 / 100)} × ${fmt(1 - d2 / 100)} = ${rp(jual)}.`, `Harga label = ${rp(label)}.`],
      penyelesaian: [
        `Diketahui: ${m(`B = ${R(beli)}`)}, ${m(`u = ${laba}\\%`)}, ${m(`d_1 = ${d1}\\%`)}, ${m(`d_2 = ${d2}\\%`)}`,
        `Ditanya: harga label ${m('x')}`,
        `Harga jual: ${m(`J = ${L(beli)} + \\frac{${laba}}{100} \\times ${L(beli)} = ${L(beli)} + ${L((beli * laba) / 100)} = ${L(jual)}`)}`,
        `Setelah dua diskon: ${m(`x \\times \\frac{${100 - d1}}{100} \\times \\frac{${100 - d2}}{100} = ${L(jual)}`)}`,
        m(`x \\times \\frac{${L((100 - d1) * (100 - d2))}}{${L(10000)}} = ${L(jual)}`),
        m(`x = ${L(jual)} \\times \\frac{${L(10000)}}{${L((100 - d1) * (100 - d2))}} = ${L(label)}`),
        `Periksa: ${m(`${L(label)} \\times ${k1} = ${L((label * (100 - d1)) / 100)}`)}, ${m(`${L((label * (100 - d1)) / 100)} \\times ${k2} = ${L(jual)}`)}, sesuai`,
        `Jadi, harga labelnya ${m(R(label))}.`,
      ],
      jebakan: 'Diskon berturut-turut tidak boleh dijumlahkan.',
    }));
  },
  periksa(s) {
    const a = angkaDari(teksStem(s));
    const [beli, d1, d2, laba] = a;
    return cocok(s, (beli * (1 + laba / 100)) / ((1 - d1 / 100) * (1 - d2 / 100)));
  },
});

const kembaliSemula = famili({
  ...dasar, submateri: 'aritmatika-sosial', id: 'cerita-kembali-semula', kapasitas: 12,
  buat(r) {
    const [a, b] = r.pick([[1, 3], [1, 4], [1, 2], [1, 9], [2, 3], [1, 5], [1, 7], [3, 7], [1, 19], [2, 5]]);
    const nilai = (a / (a + b)) * 100;
    const benda = r.pick(['sepasang sepatu', 'sebuah tas', 'sebuah jam tangan']);
    const tampil = (n: number) => `${fmt(n, 2)}%`;
    // Persen yang dibulatkan ditulis dengan tanda kira-kira.
    const samaDengan = (n: number) => (Math.abs(n * 100 - Math.round(n * 100)) < 1e-6 ? '=' : '≈');
    const persen = (x: number) => `${ap(x)}\\%`;
    return rapikan((n) => `${tampil(n)} dari ${a + b} hanya ${m(`${a + b} \\times ${L(n, 2)}\\% ${ap(((a + b) * n) / 100)}`)}, bukan potongan ${m(String(a))}`, drafAngka({
      stem: [p(`Harga ${benda} naik sebesar ${mpDari(a / b)} dari harga semula. Pada masa promo, barang itu didiskon sehingga kembali ke harga semula. Besar diskon yang diberikan adalah …`)],
      nilai, tampil,
      salah: [
        { n: (a / b) * 100, alasan: dari(tampil((a / b) * 100), `\\frac{${a}}{${b}} \\times 100\\% ${persen((a / b) * 100)}`, `yaitu persen kenaikan terhadap ${b}, bukan terhadap ${a + b}`) },
        { n: (b / (a + b)) * 100, alasan: dari(tampil((b / (a + b)) * 100), `\\frac{${b}}{${a + b}} \\times 100\\% ${persen((b / (a + b)) * 100)}`, 'yaitu harga semula, bukan besar diskonnya') },
        { n: a / (a + b), alasan: dari(tampil(a / (a + b)), `\\frac{${a}}{${a + b}} ${ap(a / (a + b))}`, `yaitu pecahan belum dikali ${m('100\\%')}`) },
        // Diskon 100% atau lebih tidak masuk akal, jadi tidak dipakai.
        { n: b - a > a ? (a / (b - a)) * 100 : NaN, alasan: dari(tampil((a / (b - a)) * 100), `\\frac{${a}}{${b} - ${a}} \\times 100\\% ${persen((a / (b - a)) * 100)}`, `padahal harga setelah naik ${m(`${b} + ${a} = ${a + b}`)}`) },
        { n: 100 - (a / b) * 100, alasan: dari(tampil(100 - (a / b) * 100), `100\\% - \\frac{${a}}{${b}} \\times 100\\% ${persen(100 - (a / b) * 100)}`, 'yaitu 100% dikurangi persen kenaikan') },
      ],
      konsep: `Diskon dihitung dari harga yang sudah naik: ${m('\\text{diskon} = \\frac{\\text{kenaikan}}{\\text{harga setelah naik}} \\times 100\\%')}.`,
      langkah: [`Misalkan harga semula ${b}. Harga naik menjadi ${a + b}.`, `Diskon yang diperlukan: ${a} dari ${a + b}.`, `Besarnya ${mpDari(a / (a + b))} ${samaDengan(nilai)} ${tampil(nilai)}.`],
      penyelesaian: [
        `Diketahui: ${m(`\\text{kenaikan} = ${pecahan(a, b)} \\times \\text{harga semula}`)}`,
        `Misalkan: ${m(`\\text{harga semula} = x`)}`,
        `Setelah naik: ${m(`x + ${pecahan(a, b)}x = ${pecahan(a + b, b)}x`)}`,
        `Potongan: ${m(`${pecahan(a + b, b)}x - x = ${pecahan(a, b)}x`)}`,
        `Persen diskon: ${m(`\\frac{${pecahan(a, b)}x}{${pecahan(a + b, b)}x} \\times 100\\% = ${pecahan(a, a + b)} \\times 100\\% ${persen(nilai)}`)}`,
        `Periksa dengan ${m(`x = ${b}`)}: ${m(`${a + b} - \\frac{${a}}{${a + b}} \\times ${a + b} = ${b}`)}, sesuai`,
        `Jadi, besar diskonnya ${m(`${L(nilai, 2)}\\%`)}.`,
      ],
      jebakan: 'Naik sekian persen lalu turun dengan persen yang sama tidak kembali ke harga semula.',
    }));
  },
  periksa(s) {
    const g = /naik sebesar \$\\frac\{(\d+)\}\{(\d+)\}\$/.exec(teksStem(s))!;
    const [a, b] = [Number(g[1]), Number(g[2])];
    const t = angkaDari(teksKunci(s))[0];
    return Math.abs(t - (a / (a + b)) * 100) < 0.01 ? null : 'besar diskon salah';
  },
});

const bungaLipat = famili({
  ...dasar, submateri: 'aritmatika-sosial', id: 'cerita-bunga-lipat', tingkat: ['sedang', 'sulit'], kapasitas: 12,
  buat(r) {
    const n = r.pick([5, 8, 10, 12, 15, 20]);
    const k = r.pick([2, 3]);
    const akar = `${k}^{\\frac{1}{${n}}}`;
    return {
      stem: [p(`Tingkat bunga majemuk tahunan pada sebuah bank membuat simpanan menjadi ${k === 2 ? 'dua' : 'tiga'} kali lipat dalam ${n} tahun. Tingkat bunga per tahun bank tersebut adalah …`)],
      kunci: m(`100(${akar} - 1)\\%`),
      pengecoh: [
        { teks: m(`(${akar} - 1)\\%`), alasan: `${m(`(${akar} - 1)\\%`)} diperoleh dari ${m(`r = ${akar} - 1`)}, yaitu desimal yang belum dikali 100` },
        { teks: m(`100 \\times ${akar}\\%`), alasan: `${m(`100 \\times ${akar}\\%`)} diperoleh dari ${m(`1 + r = ${akar}`)}, yaitu modal awal 1 belum dikurangkan` },
        { teks: m(`${pecahan(100 * (k - 1), n)}\\%`), alasan: `${m(`${pecahan(100 * (k - 1), n)}\\%`)} diperoleh dari bunga tunggal ${m(`${k}P = P + ${n}rP \\Rightarrow r = ${pecahan(k - 1, n)}`)}, padahal bunga majemuk ikut berbunga` },
        { teks: m(`100(${k}^{${n}} - 1)\\%`), alasan: `${m(`100(${k}^{${n}} - 1)\\%`)} diperoleh dari ${m(`1 + r = ${k}^{${n}}`)}, padahal kedua ruas harus dipangkatkan ${m(`\\frac{1}{${n}}`)}` },
      ],
      konsep: `Bunga majemuk: ${m('A = P(1 + r)^t')}, dengan ${m('P')} modal awal, ${m('r')} bunga per periode, dan ${m('t')} banyak periode.`,
      langkah: [`${m(`${k}P = P(1 + r)^{${n}}`)}.`, `${m(`1 + r = ${akar}`)}.`, `${m(`r = ${akar} - 1`)}, atau dalam persen ${m(`100(${akar} - 1)\\%`)}.`],
      penyelesaian: [
        `Diketahui: ${m(`A = ${k}P`)}, ${m(`t = ${n}`)}`,
        `Ditanya: ${m('r')} dalam persen`,
        m(`${k}P = P(1 + r)^{${n}}`),
        `Bagi dengan ${m('P')}: ${m(`${k} = (1 + r)^{${n}}`)}`,
        `Pangkatkan ${m(`\\frac{1}{${n}}`)}: ${m(`${akar} = 1 + r`)}`,
        m(`r = ${akar} - 1`),
        `Dalam persen: ${m(`r = 100(${akar} - 1)\\%`)}`,
        `Jadi, tingkat bunganya ${m(`100(${akar} - 1)\\%`)} per tahun.`,
      ],
    };
  },
  periksa(s) {
    const t = teksStem(s);
    const k = /dua kali/.test(t) ? 2 : 3;
    const n = angkaDari(t)[0];
    const v = nilaiLatex(teksKunci(s).replace(/\\%/g, ''));
    return sama(v, 100 * (k ** (1 / n) - 1)) ? null : 'tingkat bunga salah';
  },
});

const bagiKue = famili({
  ...dasar, submateri: 'aritmatika-sosial', id: 'cerita-bagi-kue', kapasitas: 80,
  buat(r) {
    const [A, B, C] = r.shuffle(NAMA).slice(0, 3);
    const [a1, a2] = r.pick([[1, 2], [1, 4], [2, 5], [3, 5], [1, 5], [3, 4], [2, 4]]);
    const [b1, b2] = r.pick([[1, 2], [3, 4], [1, 4], [2, 5], [3, 5], [4, 5]]);
    const sisa1 = 1 - a1 / a2;
    const sisa = sisa1 * (1 - b1 / b2);
    const nilai = sisa * 100;
    const benda = r.pick(['pizza', 'kue', 'martabak']);
    const tampil = (n: number) => `${fmt(n, 2)}%`;
    // Pecahan sederhana untuk penyelesaian (tanpa memanggil r).
    const g1 = fpb(a1, a2), g2 = fpb(b1, b2);
    const sisa1n = (a2 - a1) / g1, sisa1d = a2 / g1;
    const sisaN0 = ((b2 - b1) / g2) * sisa1n, sisaD0 = (b2 / g2) * sisa1d, gs = fpb(sisaN0, sisaD0);
    const sisaN = sisaN0 / gs, sisaD = sisaD0 / gs;
    const pa = pecahan(a1, a2), pb = pecahan(b1, b2), ps1 = pecahan(sisa1n, sisa1d), ps = pecahan(sisaN, sisaD);
    const persen = (x: number) => `\\times 100\\% ${ap(x)}\\%`;
    return rapikan((n) => `${tampil(n)} berarti ${A} dan ${B} memakan ${m(`100\\% - ${L(n, 2)}\\% = ${L(100 - n, 2)}\\%`)}, padahal ${m(`(1 - ${ps}) ${persen(100 - nilai)}`)}`, drafAngka({
      stem: [p(`${A} makan ${mpDari(a1 / a2)} bagian ${benda}. ${B} makan ${mpDari(b1 / b2)} dari sisanya. Bagian yang tersisa untuk ${C} adalah …`)],
      nilai, tampil,
      salah: [
        { n: (1 - a1 / a2 - b1 / b2) * 100, alasan: dari(tampil((1 - a1 / a2 - b1 / b2) * 100), `(1 - ${pa} - ${pb}) ${persen((1 - a1 / a2 - b1 / b2) * 100)}`, `yaitu bagian ${B} dihitung dari seluruh ${benda}`) },
        { n: sisa1 * (b1 / b2) * 100, alasan: dari(tampil(sisa1 * (b1 / b2) * 100), `${pb} \\times ${ps1} ${persen(sisa1 * (b1 / b2) * 100)}`, `yaitu bagian yang dimakan ${B}, bukan sisanya`) },
        { n: sisa1 * 100, alasan: dari(tampil(sisa1 * 100), `(1 - ${pa}) ${persen(sisa1 * 100)}`, `yaitu bagian ${B} belum dikurangkan`) },
        { n: (1 - sisa) * 100, alasan: dari(tampil((1 - sisa) * 100), `(1 - ${ps}) ${persen((1 - sisa) * 100)}`, `yaitu bagian yang dimakan ${A} dan ${B}`) },
        { n: (1 - b1 / b2) * 100, alasan: dari(tampil((1 - b1 / b2) * 100), `(1 - ${pb}) ${persen((1 - b1 / b2) * 100)}`, `yaitu bagian ${A} tidak diperhitungkan`) },
        { n: (a1 / a2) * 100, alasan: dari(tampil((a1 / a2) * 100), `${pa} ${persen((a1 / a2) * 100)}`, `yaitu bagian yang dimakan ${A}`) },
      ],
      konsep: `"Dari sisanya" berarti dikalikan dengan sisa: ${m('\\text{sisa akhir} = (1 - a)(1 - b)')}.`,
      langkah: [`Sisa setelah ${A}: ${mpDari(sisa1)}.`, `${B} makan ${mpDari(b1 / b2)} dari ${mpDari(sisa1)}, sehingga sisa ${mpDari(sisa)}.`, `Dalam persen: ${tampil(nilai)}.`],
      penyelesaian: [
        `Diketahui: ${m(`\\text{${A}} = ${pa}`)}, ${m(`\\text{${B}} = ${pb} \\text{ dari sisa}`)}, ${m(`\\text{seluruh ${benda}} = 1`)}`,
        `Sisa setelah ${A}: ${m(`1 - ${pa} = \\frac{${sisa1d}}{${sisa1d}} - ${pa} = ${ps1}`)}`,
        `Dimakan ${B}: ${m(`${pb} \\times ${ps1} = \\frac{${(b1 / g2) * sisa1n}}{${(b2 / g2) * sisa1d}}${fpb((b1 / g2) * sisa1n, (b2 / g2) * sisa1d) > 1 ? ` = ${pecahan(b1 * sisa1n, b2 * sisa1d)}` : ''}`)}`,
        `Sisa untuk ${C}: ${m(`${ps1} - ${pecahan(b1 * sisa1n, b2 * sisa1d)} = ${ps}`)}`,
        `Dalam persen: ${m(`${ps} \\times 100\\% = \\frac{${100 * sisaN}}{${sisaD}}\\% ${ap(nilai)}\\%`)}`,
        `Jadi, bagian untuk ${C} adalah ${m(`${L(nilai, 2)}\\%`)}.`,
      ],
    }));
  },
  periksa(s) {
    const g = [...teksStem(s).matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g)].map((x) => Number(x[1]) / Number(x[2]));
    const t = angkaDari(teksKunci(s))[0];
    return Math.abs(t - (1 - g[0]) * (1 - g[1]) * 100) < 0.01 ? null : 'sisa salah';
  },
});

// ---------- Diagram Venn ----------

const KEGIATAN = [['musik', 'tari'], ['basket', 'voli'], ['fotografi', 'jurnalistik'], ['catur', 'robotik'], ['paduan suara', 'teater'], ['pramuka', 'PMR']];

const vennSatu = famili({
  ...dasar, submateri: 'diagram-venn', id: 'cerita-venn-satu', kapasitas: 500,
  buat(r, t) {
    const [x, y] = r.pick(KEGIATAN);
    const batas = t === 'mudah' ? 30 : 60;
    const A = r.int(10, batas), B = r.int(10, batas);
    const both = r.int(2, Math.min(A, B) - 2);
    const none = r.int(2, 12);
    const total = A + B - both + none;
    const tanyaTotal = r.next() < 0.5;
    const satu = A + B - 2 * both;
    const nilai = tanyaTotal ? total : satu;
    const X = `\\text{${x}}`, Y = `\\text{${y}}`;
    return rapikan((n) => (tanyaTotal ? `${n} siswa berarti ${m(`n(${X} \\cup ${Y}) = ${n} - ${none} = ${n - none}`)}, padahal ${m(`${A} + ${B} - ${both} = ${A + B - both}`)}` : `${n} siswa berarti ${m(`n(${X} \\cup ${Y}) = ${n} + ${both} = ${n + both}`)}, padahal ${m(`${A} + ${B} - ${both} = ${A + B - both}`)}`), drafAngka({
      stem: [p(`Hasil pendataan klub sekolah: anggota klub ${x} ${A} siswa, anggota klub ${y} ${B} siswa, dan ${both} siswa menjadi anggota keduanya. Sebanyak ${none} siswa tidak menjadi anggota klub mana pun. ${tanyaTotal ? 'Banyak seluruh siswa' : 'Banyak siswa yang menjadi anggota satu klub saja'} adalah …`)],
      nilai,
      salah: tanyaTotal
        ? [
          { n: A + B + none, alasan: dari(String(A + B + none), `${A} + ${B} + ${none} = ${A + B + none}`, `yaitu irisan ${both} siswa terhitung dua kali`) },
          { n: A + B - both, alasan: dari(String(A + B - both), `${A} + ${B} - ${both} = ${A + B - both}`, `yaitu ${none} siswa di luar klub belum dihitung`) },
          { n: satu, alasan: dari(String(satu), `(${A} - ${both}) + (${B} - ${both}) = ${satu}`, 'yaitu hanya anggota satu klub saja') },
          { n: A + B - 2 * both + none, alasan: dari(String(A + B - 2 * both + none), `${A} + ${B} - 2 \\times ${both} + ${none} = ${A + B - 2 * both + none}`, 'yaitu irisan dikurangkan dua kali') },
          { n: A + B, alasan: dari(String(A + B), `${A} + ${B} = ${A + B}`, `yaitu irisan belum dikurangkan dan ${none} siswa di luar klub belum dihitung`) },
        ]
        : [
          { n: A + B - both, alasan: dari(String(A + B - both), `${A} + ${B} - ${both} = ${A + B - both}`, `yaitu ${both} siswa anggota kedua klub ikut terhitung`) },
          { n: total, alasan: dari(String(total), `${A} + ${B} - ${both} + ${none} = ${total}`, 'yaitu seluruh siswa') },
          { n: A + B, alasan: dari(String(A + B), `${A} + ${B} = ${A + B}`, 'yaitu irisan terhitung dua kali') },
          { n: A - both, alasan: dari(String(A - both), `${A} - ${both} = ${A - both}`, `yaitu anggota klub ${x} saja`) },
          { n: B - both, alasan: dari(String(B - both), `${B} - ${both} = ${B - both}`, `yaitu anggota klub ${y} saja`) },
          { n: satu + none, alasan: dari(String(satu + none), `${satu} + ${none} = ${satu + none}`, `yaitu ${none} siswa di luar klub ikut dihitung`) },
        ],
      konsep: `${m('n(P \\cup Q) = n(P) + n(Q) - n(P \\cap Q)')}. Siswa di luar kedua klub ditambahkan bila yang ditanya seluruh siswa.`,
      langkah: [`Hanya ${x}: ${A} − ${both} = ${A - both}.`, `Hanya ${y}: ${B} − ${both} = ${B - both}.`, tanyaTotal ? `Seluruh siswa: ${A - both} + ${B - both} + ${both} + ${none} = ${total}.` : `Hanya satu klub: ${A - both} + ${B - both} = ${satu}.`],
      penyelesaian: [
        `Diketahui: ${m(`n(${X}) = ${A}`)}, ${m(`n(${Y}) = ${B}`)}, ${m(`n(${X} \\cap ${Y}) = ${both}`)}, ${m(`\\text{di luar klub} = ${none}`)}`,
        ...(tanyaTotal
          ? [
            `Gabungan: ${m(`n(${X} \\cup ${Y}) = ${A} + ${B} - ${both} = ${A + B - both}`)}`,
            `Seluruh siswa: ${m(`${A + B - both} + ${none} = ${total}`)}`,
            `Periksa: ${m(`(${A} - ${both}) + (${B} - ${both}) + ${both} + ${none} = ${A - both} + ${B - both} + ${both} + ${none} = ${total}`)}, sesuai`,
            `Jadi, banyak seluruh siswa ${m(String(total))} orang.`,
          ]
          : [
            m(`n(${X} \\text{ saja}) = ${A} - ${both} = ${A - both}`),
            m(`n(${Y} \\text{ saja}) = ${B} - ${both} = ${B - both}`),
            `Satu klub saja: ${m(`${A - both} + ${B - both} = ${satu}`)}`,
            `Periksa: ${m(`n(${X} \\cup ${Y}) - n(${X} \\cap ${Y}) = (${A} + ${B} - ${both}) - ${both} = ${satu}`)}, sesuai`,
            `Jadi, anggota satu klub saja ada ${m(String(satu))} siswa.`,
          ]),
      ],
    }));
  },
  periksa(s) {
    const t = teksStem(s);
    const [A, B, both, none] = angkaDari(t);
    return cocok(s, /seluruh siswa/.test(t) ? A + B - both + none : A + B - 2 * both);
  },
});

const vennTepatDua = famili({
  ...dasar, submateri: 'diagram-venn', id: 'cerita-venn-tepat-dua', tingkat: ['sedang', 'sulit'], kapasitas: 300,
  buat(r) {
    const a = r.int(8, 20), b = r.int(6, 18), c = r.int(5, 15), k = r.int(2, 6);
    const nilai = a + b + c - k;
    const [x, y, z] = r.pick([['sepak bola', 'tenis', 'badminton'], ['bahasa Inggris', 'bahasa Jepang', 'bahasa Arab'], ['menyanyi', 'menari', 'melukis']]);
    return rapikan((n) => `${n} siswa berarti ${m(`s = ${n} - ${k} = ${n - k}`)} dan ${m(`s + 2d = ${n - k} + ${2 * k} = ${n + k}`)}, bukan ${m(String(a + b + c))}`, drafAngka({
      stem: [p(`Di sebuah kelas, ${a} siswa mengikuti ${x}, ${b} siswa mengikuti ${y}, dan ${c} siswa mengikuti ${z}. Ada ${k} siswa yang mengikuti tepat dua dari tiga kegiatan itu, sedangkan siswa lainnya mengikuti tepat satu kegiatan. Banyak siswa di kelas tersebut adalah …`)],
      nilai,
      salah: [
        { n: a + b + c, alasan: dari(String(a + b + c), `${a} + ${b} + ${c} = ${a + b + c}`, `yaitu ${k} siswa dua kegiatan terhitung dua kali`) },
        { n: a + b + c - 2 * k, alasan: dari(String(a + b + c - 2 * k), `s = ${a + b + c} - 2 \\times ${k} = ${a + b + c - 2 * k}`, 'yaitu hanya siswa satu kegiatan') },
        { n: a + b + c + k, alasan: dari(String(a + b + c + k), `${a + b + c} + ${k} = ${a + b + c + k}`, 'padahal kelebihan hitung harus dikurangkan') },
        { n: k, alasan: dari(String(k), `d = ${k}`, 'yaitu hanya siswa dua kegiatan') },
      ],
      konsep: `Siswa dua kegiatan terhitung dua kali: ${m('s + 2d = \\text{jumlah peserta}')}. Banyak siswa adalah ${m('s + d')}.`,
      langkah: [`Jumlah peserta tiap kegiatan: ${a} + ${b} + ${c} = ${a + b + c}.`, `Kurangi kelebihan hitung sebanyak ${k}, sehingga ${nilai} siswa.`],
      penyelesaian: [
        `Misalkan: ${m('s')} satu kegiatan, ${m('d')} dua kegiatan`,
        `Diketahui: ${m(`d = ${k}`)}, ${m(`\\text{jumlah peserta} = ${a} + ${b} + ${c} = ${a + b + c}`)}`,
        m(`s + 2d = ${a + b + c}`),
        m(`s + 2 \\times ${k} = ${a + b + c}`),
        m(`s = ${a + b + c} - ${2 * k} = ${a + b + c - 2 * k}`),
        `Banyak siswa: ${m(`s + d = ${a + b + c - 2 * k} + ${k} = ${nilai}`)}`,
        `Periksa: ${m(`${a + b + c} - ${k} = ${nilai}`)}, sesuai`,
        `Jadi, banyak siswa di kelas ${m(String(nilai))} orang.`,
      ],
    }));
  },
  periksa(s) {
    const [a, b, c, k] = angkaDari(teksStem(s));
    return cocok(s, a + b + c - k);
  },
});

const vennIrisan = famili({
  ...dasar, submateri: 'diagram-venn', id: 'cerita-venn-irisan', kapasitas: 300,
  buat(r) {
    const [x, y] = r.pick(KEGIATAN);
    const T = r.int(30, 60), both = r.int(3, 15), hanyaA = r.int(5, T - both - 8);
    const hanyaB = T - both - hanyaA;
    const A = hanyaA + both, B = hanyaB + both;
    const X = `\\text{${x}}`, Y = `\\text{${y}}`;
    return rapikan((n) => `${n} siswa berarti ${m(`n(${X} \\cup ${Y}) = ${A} + ${B} - ${n} = ${A + B - n}`)}, bukan ${m(String(T))}`, drafAngka({
      stem: [p(`Sebuah kelas berisi ${T} siswa, dan setiap siswa mengikuti sedikitnya satu klub. Sebanyak ${A} siswa mengikuti klub ${x} dan ${B} siswa mengikuti klub ${y}. Banyak siswa yang mengikuti kedua klub adalah …`)],
      nilai: both,
      salah: [
        { n: A + B, alasan: dari(String(A + B), `${A} + ${B} = ${A + B}`, `yaitu ${T} siswa belum dikurangkan`) },
        { n: T - A, alasan: dari(String(T - A), `${T} - ${A} = ${T - A}`, `yaitu siswa klub ${y} saja`) },
        { n: T - B, alasan: dari(String(T - B), `${T} - ${B} = ${T - B}`, `yaitu siswa klub ${x} saja`) },
        { n: Math.min(A, B), alasan: dari(String(Math.min(A, B)), `n(${X} \\cap ${Y}) = n(${A <= B ? X : Y}) = ${Math.min(A, B)}`, `seolah-olah semua anggotanya ikut klub ${A <= B ? y : x}`) },
        { n: 2 * T - A - B, alasan: dari(String(2 * T - A - B), `(${T} - ${A}) + (${T} - ${B}) = ${2 * T - A - B}`, 'yaitu siswa satu klub saja') },
      ],
      konsep: `${m('n(A \\cap B) = n(A) + n(B) - n(A \\cup B)')}. Setiap siswa ikut sedikitnya satu klub, jadi ${m('n(A \\cup B)')} sama dengan banyak siswa.`,
      langkah: [`Jumlah keduanya: ${A} + ${B} = ${A + B}.`, `Kelebihannya dari ${T} adalah irisan: ${A + B} − ${T} = ${both}.`],
      penyelesaian: [
        `Diketahui: ${m(`n(${X}) = ${A}`)}, ${m(`n(${Y}) = ${B}`)}, ${m(`n(${X} \\cup ${Y}) = ${T}`)}`,
        m(`n(${X} \\cup ${Y}) = n(${X}) + n(${Y}) - n(${X} \\cap ${Y})`),
        m(`${T} = ${A} + ${B} - n(${X} \\cap ${Y})`),
        m(`n(${X} \\cap ${Y}) = ${A + B} - ${T} = ${both}`),
        `Periksa: ${m(`(${A} - ${both}) + (${B} - ${both}) + ${both} = ${hanyaA} + ${hanyaB} + ${both} = ${T}`)}, sesuai`,
        `Jadi, siswa yang mengikuti kedua klub ada ${m(String(both))} orang.`,
      ],
    }));
  },
  periksa(s) {
    const [T, A, B] = angkaDari(teksStem(s));
    return cocok(s, A + B - T);
  },
});

// ---------- Geometri ----------

const tiangKeliling = famili({
  ...dasar, submateri: 'geometri-cerita', id: 'cerita-tiang-keliling', kapasitas: 200,
  buat(r) {
    const jarak = r.pick([2, 3, 4, 5, 6, 7, 8]);
    const pjgAcak = r.int(10, 60), lbrAcak = r.int(8, 40);
    // Syarat lama dipertahankan agar seed yang dulu sudah menghasilkan soal sah tetap menghasilkan soal yang sama.
    if ((2 * (pjgAcak + lbrAcak)) % jarak !== 0 || pjgAcak === lbrAcak) return null;
    // Panjang dan lebar dibulatkan ke atas menjadi kelipatan jarak agar setiap sudut kebun tepat mendapat tiang.
    const pjg = Math.ceil(pjgAcak / jarak) * jarak, lbr = Math.ceil(lbrAcak / jarak) * jarak;
    if (pjg === lbr) return null;
    const K = 2 * (pjg + lbr);
    const nilai = K / jarak;
    const nama = r.pick(NAMA);
    return rapikan((n) => `${n} tiang hanya cukup untuk ${m(`${n} \\times ${jarak} = ${n * jarak}\\text{ m}`)}, padahal ${m(`K = ${K}\\text{ m}`)}`, drafAngka({
      stem: [p(`Kebun ${nama} berbentuk persegi panjang berukuran ${pjg} m × ${lbr} m. Di sekeliling kebun akan dipasang tiang lampu dengan jarak antartiang ${jarak} m. Banyak tiang lampu yang dibutuhkan adalah …`)],
      nilai,
      salah: [
        { n: nilai + 1, alasan: dari(String(nilai + 1), `\\frac{${K}}{${jarak}} + 1 = ${nilai + 1}`, 'yaitu rumus garis terbuka, padahal keliling garis tertutup') },
        { n: K, alasan: dari(String(K), `K = 2(${pjg} + ${lbr}) = ${K}`, `yaitu keliling yang belum dibagi ${m(String(jarak))}`) },
        { n: (pjg + lbr) / jarak, alasan: dari(fmt((pjg + lbr) / jarak), `\\frac{${pjg} + ${lbr}}{${jarak}} = ${L((pjg + lbr) / jarak)}`, 'yaitu hanya setengah keliling') },
        { n: (pjg * lbr) / jarak, alasan: dari(fmt((pjg * lbr) / jarak), `\\frac{${pjg} \\times ${lbr}}{${jarak}} = ${L((pjg * lbr) / jarak)}`, 'yaitu luas yang dibagi jarak, bukan keliling') },
        { n: nilai + 4, alasan: dari(String(nilai + 4), `2(${pjg / jarak} + 1) + 2(${lbr / jarak} + 1) = ${nilai + 4}`, 'yaitu tiang di keempat sudut terhitung dua kali') },
      ],
      konsep: `Pada garis tertutup, ${m('\\text{banyak tiang} = \\frac{K}{\\text{jarak}}')}, karena tiang pertama sekaligus tiang terakhir.`,
      langkah: [`Keliling: 2 × (${pjg} + ${lbr}) = ${K} m.`, `Banyak tiang: ${K} : ${jarak} = ${nilai}.`],
      penyelesaian: [
        `Diketahui: ${m(`p = ${pjg}\\text{ m}`)}, ${m(`l = ${lbr}\\text{ m}`)}, ${m(`\\text{jarak} = ${jarak}\\text{ m}`)}`,
        `Keliling: ${m(`K = 2(p + l) = 2(${pjg} + ${lbr}) = 2 \\times ${pjg + lbr} = ${K}\\text{ m}`)}`,
        `Garis tertutup: ${m(`n = \\frac{K}{\\text{jarak}} = \\frac{${K}}{${jarak}} = ${nilai}`)}`,
        `Periksa per sisi: ${m(`\\frac{${pjg}}{${jarak}} = ${pjg / jarak}`)}, ${m(`\\frac{${lbr}}{${jarak}} = ${lbr / jarak}`)}`,
        `${m(`2(${pjg / jarak} + ${lbr / jarak}) = ${nilai}`)}, sesuai`,
        `Jadi, dibutuhkan ${m(String(nilai))} tiang lampu.`,
      ],
      jebakan: 'Pada garis tertutup tidak ada tambahan satu tiang.',
    }));
  },
  periksa(s) {
    const [pjg, lbr, jarak] = angkaDari(teksStem(s));
    return cocok(s, (2 * (pjg + lbr)) / jarak);
  },
});

const persegiBertambah = famili({
  ...dasar, submateri: 'geometri-cerita', id: 'cerita-persegi-bertambah', kapasitas: 120,
  buat(r) {
    const s = r.int(5, 25), k = r.int(2, 8);
    const tambah = 2 * s * k + k * k;
    const cm2 = (n: number) => `${fmt(n)} cm²`;
    return rapikan((n) => {
      const akar = Math.sqrt(n), bulat = Number.isInteger(akar);
      const sisi = bulat ? String(akar) : `\\sqrt{${L(n)}}`;
      return `${cm2(n)} berarti ${m(`s = ${sisi}`)} dan tambahan luas ${m(`2 \\times ${k} \\times ${sisi} + ${k * k} ${bulat ? '= ' + L(2 * k * akar + k * k) : ap(2 * k * akar + k * k)}`)}, bukan ${m(String(tambah))}`;
    }, drafAngka({
      stem: [p(`Jika panjang sisi sebuah persegi ditambah ${k} cm, luasnya bertambah ${tambah} cm². Luas persegi semula adalah …`)],
      nilai: s * s,
      tampil: (n) => `${fmt(n)} cm²`,
      salah: [
        { n: (s + k) * (s + k), alasan: dari(cm2((s + k) ** 2), `(${s} + ${k})^2 = ${L((s + k) ** 2)}`, 'yaitu luas setelah diperbesar, bukan luas semula') },
        { n: tambah, alasan: `${cm2(tambah)} sama dengan ${m(`\\text{tambahan luas} = ${tambah}`)} dari soal, bukan luas semula` },
        { n: 4 * s * s, alasan: dari(cm2(4 * s * s), `${k}s + ${k * k} = ${tambah} \\Rightarrow s = ${2 * s}`, `yaitu koefisien 2 pada ${m('2sk')} terlewat`) },
        // Tanpa mengurangi k², sisi menjadi s + k/2; hanya dipakai bila hasilnya bulat.
        { n: k % 2 === 0 ? (s + k / 2) ** 2 : NaN, alasan: dari(cm2((s + k / 2) ** 2), `${2 * k}s = ${tambah} \\Rightarrow s = ${L(s + k / 2)}`, `yaitu ${m(`${k}^2`)} belum dikurangkan`) },
        { n: s, alasan: dari(cm2(s), `s = ${s}`, 'yaitu sisi yang belum dikuadratkan') },
        { n: 4 * s, alasan: dari(cm2(4 * s), `4 \\times ${s} = ${4 * s}`, 'yaitu keliling, bukan luas') },
      ],
      konsep: `Pertambahan luas persegi bila sisinya ditambah ${m('k')}: ${m('(s + k)^2 - s^2 = 2sk + k^2')}.`,
      langkah: [`${m(`2s \\times ${k} + ${k}^2 = ${tambah}`)}.`, `${m(`${2 * k}s = ${tambah - k * k}`)}, jadi ${m(`s = ${s}`)}.`, `Luas semula ${s * s} cm².`],
      penyelesaian: [
        `Misalkan sisi semula ${m('s')} cm.`,
        `Diketahui: ${m(`\\text{sisi baru} = s + ${k}`)}, ${m(`\\text{tambahan luas} = ${tambah}\\text{ cm}^2`)}`,
        m(`(s + ${k})^2 - s^2 = ${tambah}`),
        m(`s^2 + ${2 * k}s + ${k * k} - s^2 = ${tambah}`),
        m(`${2 * k}s = ${tambah} - ${k * k} = ${tambah - k * k}`),
        m(`s = \\frac{${tambah - k * k}}{${2 * k}} = ${s}`),
        `Luas semula: ${m(`s^2 = ${s}^2 = ${L(s * s)}\\text{ cm}^2`)}`,
        `Periksa: ${m(`${s + k}^2 - ${s}^2 = ${L((s + k) ** 2)} - ${L(s * s)} = ${tambah}`)}, sesuai`,
        `Jadi, luas persegi semula ${m(`${L(s * s)}\\text{ cm}^2`)}.`,
      ],
    }));
  },
  periksa(s) {
    const [k, tambah] = angkaDari(teksStem(s).replace(/cm²/g, 'cm'));
    const sisi = (tambah - k * k) / (2 * k);
    return cocok(s, sisi * sisi);
  },
});

const persegiPanjangBertambah = famili({
  ...dasar, submateri: 'geometri-cerita', id: 'cerita-persegi-panjang', tingkat: ['sedang', 'sulit'], kapasitas: 200,
  buat(r) {
    const pjg = r.int(10, 30), lbr = r.int(5, 20), u = r.int(2, 6), v = r.int(1, 5);
    if (u === v || pjg === lbr) return null;
    const K = 2 * (pjg + lbr);
    const tambah = (pjg + u) * (lbr + v) - pjg * lbr;
    const benda = r.pick(['taman', 'kolam', 'lapangan', 'halaman']);
    const S = K / 2;
    const vp = v === 1 ? '' : String(v);
    /** Luas dari sistem p + l = jumlah dan vp + ul = kanan, bila panjang dan lebarnya bilangan bulat positif. */
    const luasSalah = (jumlah: number, kanan: number) => {
      const pp = (kanan - u * jumlah) / (v - u), ll = jumlah - pp;
      return Number.isInteger(pp) && pp > 0 && ll > 0 ? { n: pp * ll, pp, ll } : { n: NaN, pp, ll };
    };
    const tanpaUV = luasSalah(S, tambah);
    const kelilingPenuh = luasSalah(K, tambah - u * v);
    const tandaUV = luasSalah(S, tambah + u * v);
    const m2 = (n: number) => `${fmt(n)} m²`;
    return rapikan((n) => { const pp = Array.from({ length: S - 1 }, (_, i) => i + 1).find((q) => q * (S - q) === n); return pp ? `${m2(n)} berasal dari ${m(`p = ${pp}, l = ${S - pp}`)}, tetapi ${m(`(${pp} + ${u})(${S - pp} + ${v}) - ${pp} \\times ${S - pp} = ${v * pp + u * (S - pp) + u * v}`)}, bukan ${m(String(tambah))}` : `${m2(n)} tidak sesuai karena hanya ${m(`p = ${pjg}, l = ${lbr}`)} yang memenuhi (1) dan (2), dengan luas ${m(`${pjg} \\times ${lbr} = ${pjg * lbr}`)}`; }, drafAngka({
      stem: [p(`Sebuah ${benda} berbentuk persegi panjang memiliki keliling ${K} m. Jika panjangnya ditambah ${u} m dan lebarnya ditambah ${v} m, luasnya bertambah ${tambah} m². Luas ${benda} semula adalah …`)],
      nilai: pjg * lbr,
      tampil: (n) => `${fmt(n)} m²`,
      salah: [
        { n: (pjg + u) * (lbr + v), alasan: dari(m2((pjg + u) * (lbr + v)), `(${pjg} + ${u})(${lbr} + ${v}) = ${pjg + u} \\times ${lbr + v} = ${L((pjg + u) * (lbr + v))}`, 'yaitu luas setelah bertambah') },
        { n: tambah, alasan: `${m2(tambah)} sama dengan ${m(`\\text{tambahan luas} = ${tambah}`)} dari soal, bukan luas semula` },
        { n: tanpaUV.n, alasan: dari(m2(tanpaUV.n), `${vp}p + ${u}l = ${tambah} \\Rightarrow p = ${L(tanpaUV.pp)}, l = ${L(tanpaUV.ll)}`, `yaitu suku ${m(`${u} \\times ${v} = ${u * v}`)} terlewat`) },
        { n: kelilingPenuh.n, alasan: dari(m2(kelilingPenuh.n), `p + l = ${K} \\Rightarrow p = ${L(kelilingPenuh.pp)}, l = ${L(kelilingPenuh.ll)}`, `padahal ${m(`p + l = ${K} : 2 = ${S}`)}`) },
        { n: K % 4 === 0 ? (K / 4) ** 2 : NaN, alasan: dari(m2((K / 4) ** 2), `(${K} : 4)^2 = ${L(K / 4)}^2 = ${L((K / 4) ** 2)}`, `yaitu ${benda} dianggap persegi`) },
        { n: pjg * (K - pjg), alasan: dari(m2(pjg * (K - pjg)), `${pjg} \\times (${K} - ${pjg}) = ${L(pjg * (K - pjg))}`, `padahal ${m(`l = ${S} - ${pjg} = ${lbr}`)}`) },
        { n: lbr * (K - lbr), alasan: dari(m2(lbr * (K - lbr)), `${lbr} \\times (${K} - ${lbr}) = ${L(lbr * (K - lbr))}`, `padahal ${m(`p = ${S} - ${lbr} = ${pjg}`)}`) },
        { n: tandaUV.n, alasan: dari(m2(tandaUV.n), `${vp}p + ${u}l = ${tambah + u * v} \\Rightarrow p = ${L(tandaUV.pp)}, l = ${L(tandaUV.ll)}`, `yaitu tanda ${m(String(u * v))} tidak dibalik`) },
      ],
      konsep: `Susun dua persamaan dari keliling ${m('2(p + l) = K')} dan pertambahan luas, lalu selesaikan dengan eliminasi.`,
      langkah: [`${m(`p + l = ${K / 2}`)}.`, `${m(`(p + ${u})(l + ${v}) - pl = ${vp}p + ${u}l + ${u * v} = ${tambah}`)}.`, `Diperoleh ${m(`p = ${pjg}`)} dan ${m(`l = ${lbr}`)}, sehingga luas ${pjg * lbr} m².`],
      penyelesaian: [
        `Misalkan panjang ${m('p')} dan lebar ${m('l')}.`,
        `${m(`2(p + l) = ${K} \\Rightarrow p + l = ${S}`)} ... (1)`,
        m(`(p + ${u})(l + ${v}) - pl = ${tambah}`),
        m(`pl + ${vp}p + ${u}l + ${u * v} - pl = ${tambah}`),
        `${m(`${vp}p + ${u}l = ${tambah} - ${u * v} = ${tambah - u * v}`)} ... (2)`,
        `${m(`${u} \\times (1)`)}: ${m(`${u}p + ${u}l = ${u * S}`)}`,
        `${m(`(2) - ${u} \\times (1)`)}: ${m(`${koef(v - u, 'p')} = ${tambah - u * v} - ${u * S} = ${tambah - u * v - u * S}`)}`,
        m(Math.abs(v - u) === 1 ? `p = ${pjg}` : `p = \\frac{${Math.sign(v - u) * (tambah - u * v - u * S)}}{${Math.abs(v - u)}} = ${pjg}`),
        `Substitusi ke (1): ${m(`l = ${S} - ${pjg} = ${lbr}`)}`,
        `Luas semula: ${m(`pl = ${pjg} \\times ${lbr} = ${pjg * lbr}\\text{ m}^2`)}`,
        `Jadi, luas ${benda} semula ${m(`${L(pjg * lbr)}\\text{ m}^2`)}.`,
      ],
    }));
  },
  periksa(s) {
    const [K, u, v, tambah] = angkaDari(teksStem(s).replace(/m²/g, 'm'));
    const jumlah = K / 2;
    // vp + ul = tambah - uv dan p + l = jumlah.
    const pp = (tambah - u * v - u * jumlah) / (v - u);
    const ll = jumlah - pp;
    return cocok(s, pp * ll);
  },
});

const gridTepi = famili({
  ...dasar, submateri: 'geometri-cerita', id: 'cerita-grid-tepi', tingkat: ['sedang', 'sulit'], kapasitas: 80,
  buat(r) {
    const x = r.int(10, 70);
    const w = 4 * x - 4;
    const benda = r.pick(['kebun', 'lantai', 'halaman']);
    const lain = [w + 2, w - 2, w + 6, w - 6, w + 10].filter((n) => n % 4 !== 0).slice(0, 4);
    return {
      stem: [p(`Sebuah ${benda} dibagi menjadi ${m('x')} baris petak persegi, dan setiap baris memuat ${m('x')} petak. Banyak petak di tepi ${benda} adalah ${m('w')}. Nilai ${m('w')} yang mungkin adalah …`)],
      kunci: fmt(w),
      pengecoh: lain.map((n) => ({ teks: fmt(n), alasan: `${fmt(n)} memberi ${m(`x = \\frac{${L(n)} + 4}{4} = \\frac{${L(n + 4)}}{4} = ${L((n + 4) / 4)}`)}, padahal banyak baris harus bulat` })),
      konsep: `Banyak petak tepi kisi ${m('x \\times x')} adalah ${m('w = 4x - 4')}, karena keempat petak sudut berada pada dua sisi.`,
      langkah: [`Empat sisi masing-masing ${m('x')} petak, dan keempat sudut terhitung dua kali.`, `Jadi ${m('w = 4x - 4')}, yang selalu habis dibagi 4.`, `Di antara opsi, hanya ${fmt(w)} yang habis dibagi 4.`],
      penyelesaian: [
        `Diketahui: kisi ${m('x \\times x')}, ${m('x')} bulat, ${m('x \\ge 2')}`,
        `Petak tepi: ${m('w = 4x - 4 = 4(x - 1)')}`,
        `Syarat: ${m('x = \\frac{w + 4}{4}')} bulat`,
        `Uji ${m(`w = ${L(w)}`)}: ${m(`x = \\frac{${L(w)} + 4}{4} = \\frac{${L(w + 4)}}{4} = ${x}`)}`,
        `Periksa: ${m(`4 \\times ${x} - 4 = ${L(4 * x)} - 4 = ${L(w)}`)}, sesuai`,
        `Jadi, nilai ${m('w')} yang mungkin adalah ${m(L(w))}.`,
      ],
      caraCepat: `${m('w = 4(x - 1)')} selalu habis dibagi 4.`,
    };
  },
  periksa(s) {
    const benar = s.opsi.map((o) => {
      const v = angkaDari(o.teks!)[0];
      return Number.isInteger((v + 4) / 4) && (v + 4) / 4 >= 2;
    });
    return benar.filter(Boolean).length === 1 && benar[s.kunci] ? null : 'nilai w yang mungkin bukan tepat satu';
  },
});

// ---------- Aljabar ----------

const nilaiTahap = famili({
  ...dasar, submateri: 'aljabar-cerita', id: 'cerita-nilai-tahap', kapasitas: 200,
  buat(r) {
    const nama = r.pick(NAMA);
    const x = r.int(5, 25), k = r.pick([2, 3]), tambah = r.int(4, 20);
    const total = x + k * x + k * x + tambah;
    const nilai = k * x;
    const kataK = k === 2 ? 'dua' : 'tiga';
    const kX = (calc: string, n: number) => `${calc} \\Rightarrow ${k}x = ${L(n)}`;
    return rapikan((n) => `${n} memberi jumlah ${m(`\\frac{${n}}{${k}} + ${n} + ${n + tambah} ${ap(n / k + 2 * n + tambah)}`)}, bukan ${m(String(total))}`, drafAngka({
      stem: [p(`Dalam sebuah lomba, ${nama} memperoleh nilai tahap kedua ${kataK} kali nilai tahap pertama. Nilai tahap ketiga ${tambah} poin lebih besar daripada nilai tahap kedua. Jika jumlah nilai dari ketiga tahap adalah ${total}, nilai tahap kedua adalah …`)],
      nilai,
      salah: [
        { n: x, alasan: dari(String(x), `T_1 = x = ${x}`, `yaitu tahap pertama yang belum dikali ${k}`) },
        { n: k * x + tambah, alasan: dari(String(k * x + tambah), `T_3 = ${k} \\times ${x} + ${tambah} = ${k * x + tambah}`, 'yaitu nilai tahap ketiga') },
        { n: Number.isInteger(total / 3) ? total / 3 : NaN, alasan: dari(fmt(total / 3), `${total} : 3 = ${L(total / 3)}`, 'yaitu rata-rata ketiga tahap') },
        { n: total - tambah, alasan: dari(String(total - tambah), `${total} - ${tambah} = ${total - tambah}`, `yaitu ${m(`${2 * k + 1}x`)} yang belum dibagi ${2 * k + 1}`) },
        // Salah susun persamaan; dipakai hanya bila nilai tahap pertamanya bulat.
        { n: Number.isInteger((total - tambah) / (k + 2)) ? (k * (total - tambah)) / (k + 2) : NaN, alasan: dari(fmt((k * (total - tambah)) / (k + 2)), kX(`${k + 2}x + ${tambah} = ${total}`, (k * (total - tambah)) / (k + 2)), 'yaitu tahap ketiga dihitung dari tahap pertama') },
        { n: Number.isInteger(total / (2 * k + 1)) ? (k * total) / (2 * k + 1) : NaN, alasan: dari(fmt((k * total) / (2 * k + 1)), kX(`${2 * k + 1}x = ${total}`, (k * total) / (2 * k + 1)), `yaitu tambahan ${tambah} belum dikurangkan`) },
        { n: Number.isInteger((total - tambah) / (2 * k)) ? (total - tambah) / 2 : NaN, alasan: dari(fmt((total - tambah) / 2), kX(`${2 * k}x + ${tambah} = ${total}`, (total - tambah) / 2), 'yaitu tahap pertama tidak dijumlahkan') },
        { n: Number.isInteger((total + tambah) / (2 * k + 1)) ? (k * (total + tambah)) / (2 * k + 1) : NaN, alasan: dari(fmt((k * (total + tambah)) / (2 * k + 1)), kX(`${2 * k + 1}x = ${total} + ${tambah}`, (k * (total + tambah)) / (2 * k + 1)), `yaitu tanda ${tambah} tidak dibalik`) },
        { n: Number.isInteger((total - tambah) / (k + 1)) ? (k * (total - tambah)) / (k + 1) : NaN, alasan: dari(fmt((k * (total - tambah)) / (k + 1)), kX(`${k + 1}x + ${tambah} = ${total}`, (k * (total - tambah)) / (k + 1)), `yaitu tahap ketiga ditulis ${tambah} saja`) },
        { n: Number.isInteger((total - tambah) / 3) ? (total - tambah) / 3 : NaN, alasan: dari(fmt((total - tambah) / 3), `(${total} - ${tambah}) : 3 = ${L((total - tambah) / 3)}`, 'yaitu ketiga tahap dianggap sama') },
        { n: total - x, alasan: dari(String(total - x), `${total} - ${x} = ${total - x}`, 'yaitu tahap ketiga belum dikurangkan') },
        { n: (k + 1) * x, alasan: dari(String((k + 1) * x), `${total} - ${k * x + tambah} = ${(k + 1) * x}`, 'yaitu tahap pertama belum dikurangkan') },
      ],
      konsep: 'Nyatakan semua nilai dengan satu variabel, lalu susun persamaan dari jumlahnya.',
      langkah: [`Misalkan tahap pertama ${m('x')}. Tahap kedua ${m(`${k}x`)}, tahap ketiga ${m(`${k}x + ${tambah}`)}.`, `${m(`${2 * k + 1}x + ${tambah} = ${total}`)}, sehingga ${m(`x = ${x}`)}.`, `Nilai tahap kedua: ${nilai}.`],
      penyelesaian: [
        `Misalkan: ${m('T_1 = x')}, ${m(`T_2 = ${k}x`)}, ${m(`T_3 = ${k}x + ${tambah}`)}`,
        `Ditanya: ${m('T_2')}`,
        `Jumlah: ${m(`x + ${k}x + (${k}x + ${tambah}) = ${total}`)}`,
        m(`${2 * k + 1}x + ${tambah} = ${total}`),
        m(`${2 * k + 1}x = ${total} - ${tambah} = ${total - tambah}`),
        m(`x = \\frac{${total - tambah}}{${2 * k + 1}} = ${x}`),
        `Tahap kedua: ${m(`T_2 = ${k} \\times ${x} = ${nilai}`)}`,
        `Periksa: ${m(`${x} + ${nilai} + ${nilai + tambah} = ${total}`)}, sesuai`,
        `Jadi, nilai tahap kedua adalah ${m(String(nilai))}.`,
      ],
    }));
  },
  periksa(s) {
    const t = teksStem(s);
    const k = /kedua dua kali/.test(t) ? 2 : 3;
    const [tambah, total] = angkaDari(t);
    return cocok(s, (k * (total - tambah)) / (2 * k + 1));
  },
});

const rataUlangan = famili({
  ...dasar, submateri: 'aljabar-cerita', id: 'cerita-rata-ulangan', kapasitas: 80,
  sekaliPerPaket: true,
  buat(r) {
    const nama = r.pick(NAMA);
    const k2 = r.pick([2, 3]), k3 = r.pick([2, 3]);
    const x = r.int(2, 16) * 3;
    const b = k2 * x, c = k3 * b;
    const rata = (x + b + c) / 3;
    // Nilai ulangan berskala 0 sampai 100, jadi nilai tertinggi tidak boleh melewatinya.
    if (!Number.isInteger(rata) || c > 100) return null;
    return rapikan((n) => `${n} memberi rata-rata ${m(`\\frac{${L(n / k2, 2)} + ${n} + ${n * k3}}{3} ${ap((n / k2 + n + n * k3) / 3)}`)}, bukan ${m(String(rata))}`, drafAngka({
      stem: [p(`${nama} mengikuti tiga ulangan. Nilai ulangan kedua ${k2} kali nilai ulangan pertama, dan nilai ulangan ketiga ${k3} kali nilai ulangan kedua. Rata-rata ketiga nilai adalah ${rata}. Nilai ulangan kedua adalah …`)],
      nilai: b,
      salah: [
        { n: x, alasan: dari(String(x), `U_1 = x = ${x}`, `yaitu nilai pertama yang belum dikali ${k2}`) },
        { n: c, alasan: dari(String(c), `U_3 = ${k2 * k3} \\times ${x} = ${c}`, 'yaitu nilai ulangan ketiga') },
        { n: rata, alasan: dari(String(rata), `\\frac{${x} + ${b} + ${c}}{3} = ${rata}`, 'yaitu rata-rata, bukan nilai kedua') },
        { n: rata * 3, alasan: dari(String(rata * 3), `3 \\times ${rata} = ${rata * 3}`, 'yaitu jumlah ketiga nilai') },
      ],
      konsep: `${m('\\text{jumlah} = \\text{rata-rata} \\times \\text{banyak nilai}')}. Nyatakan ketiga nilai dengan satu variabel.`,
      langkah: [`Misalkan nilai pertama ${m('x')}. Nilai kedua ${m(`${k2}x`)}, nilai ketiga ${m(`${k2 * k3}x`)}.`, `${m(`${1 + k2 + k2 * k3}x = ${rata * 3}`)}, sehingga ${m(`x = ${x}`)}.`, `Nilai kedua: ${b}.`],
      penyelesaian: [
        `Misalkan: ${m('U_1 = x')}, ${m(`U_2 = ${k2}x`)}, ${m(`U_3 = ${k3} \\times ${k2}x = ${k2 * k3}x`)}`,
        `Ditanya: ${m('U_2')}`,
        `Jumlah nilai: ${m(`x + ${k2}x + ${k2 * k3}x = 3 \\times ${rata}`)}`,
        m(`${1 + k2 + k2 * k3}x = ${rata * 3}`),
        m(`x = \\frac{${rata * 3}}{${1 + k2 + k2 * k3}} = ${x}`),
        `Ulangan kedua: ${m(`U_2 = ${k2} \\times ${x} = ${b}`)}`,
        `Periksa: ${m(`\\frac{${x} + ${b} + ${c}}{3} = \\frac{${x + b + c}}{3} = ${rata}`)}, sesuai`,
        `Jadi, nilai ulangan kedua adalah ${m(String(b))}.`,
      ],
    }));
  },
  periksa(s) {
    const [k2, k3, rata] = angkaDari(teksStem(s));
    return cocok(s, (k2 * rata * 3) / (1 + k2 + k2 * k3));
  },
});

export const FAMILI_CERITA: Famili[] = [
  naikDiskon, hargaLabel, kembaliSemula, bungaLipat, bagiKue,
  vennSatu, vennTepatDua, vennIrisan,
  tiangKeliling, persegiBertambah, persegiPanjangBertambah, gridTepi,
  nilaiTahap, rataUlangan,
];
