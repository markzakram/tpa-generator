import { angkaDari, cocok, drafAngka, famili, fmt, m, mpDari, NAMA, nilaiLatex, p, rp, sama, teksKunci, teksStem, type Famili } from './dasar';

const dasar = { subtes: 'kuantitatif' as const, materi: 'cerita' };

// ---------- Aritmatika sosial ----------

const naikDiskon = famili({
  ...dasar, submateri: 'aritmatika-sosial', id: 'cerita-naik-diskon', kapasitas: 60,
  buat(r) {
    const naik = r.pick([20, 25, 30, 40, 50, 60, 75, 80, 100]);
    const diskon = r.pick([10, 15, 20, 25, 30, 40, 50]);
    const akhir = (100 + naik) * (100 - diskon) / 100;
    const hasil = akhir - 100;
    if (hasil === 0 || !Number.isInteger(hasil * 10)) return null;
    const tulis = (x: number) => (x > 0 ? `Untung ${fmt(x)}%` : `Rugi ${fmt(-x)}%`);
    return {
      stem: [p(`Seorang pedagang menaikkan harga barang ${naik}% dari harga pokok. Pada akhir tahun, ia memberi potongan ${diskon}% dari harga yang sudah dinaikkan. Maka pedagang tersebut …`)],
      kunci: tulis(hasil),
      pengecoh: [
        { teks: tulis(naik - diskon), alasan: 'persentase dikurangkan langsung, padahal potongan dihitung dari harga yang sudah naik' },
        { teks: tulis(-hasil), alasan: 'untung dan rugi tertukar' },
        { teks: tulis(hasil + (hasil > 0 ? 5 : -5)), alasan: 'hasil hitung persentase kurang teliti' },
        { teks: tulis(hasil + (hasil > 0 ? -2 : 2) || 1), alasan: 'hasil hitung persentase kurang teliti' },
      ],
      konsep: 'Persen berturut-turut dihitung dari harga terbaru, bukan dari harga awal.',
      langkah: ['Misalkan harga pokok 100.', `Setelah naik ${naik}%: ${100 + naik}.`, `Setelah potongan ${diskon}%: ${fmt(akhir)}.`, `Dibanding 100, hasilnya ${tulis(hasil).toLowerCase()}.`],
      caraCepat: 'Misalkan harga pokok 100 agar persentase langsung terbaca.',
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
    return drafAngka({
      stem: [p(`Seorang pedagang membeli ${benda} seharga ${rp(beli)}. Barang itu diberi label harga tertentu, lalu dijual dengan diskon berturut-turut ${d1}% dan ${d2}%. Setelah dua kali diskon, pedagang masih untung ${laba}%. Harga label barang tersebut adalah …`)],
      nilai: label,
      tampil: rp,
      salah: [
        { n: Math.round((beli * (1 + laba / 100)) / (1 - (d1 + d2) / 100)), alasan: 'diskon berturut-turut dijumlahkan' },
        { n: beli * (1 + laba / 100), alasan: 'yang dihitung harga jual setelah diskon' },
        { n: Math.round(beli * (1 + laba / 100) * (1 + d1 / 100) * (1 + d2 / 100)), alasan: 'diskon ditambahkan sebagai persen kenaikan' },
        { n: Math.round(beli / ((1 - d1 / 100) * (1 - d2 / 100))), alasan: 'keuntungan belum diperhitungkan' },
      ],
      konsep: 'Harga jual adalah harga beli ditambah keuntungan, dan juga harga label setelah dua kali diskon.',
      langkah: [`Harga jual: ${rp(beli)} × ${fmt(1 + laba / 100)} = ${rp(jual)}.`, `Harga label × ${fmt(1 - d1 / 100)} × ${fmt(1 - d2 / 100)} = ${rp(jual)}.`, `Harga label = ${rp(label)}.`],
      jebakan: 'Diskon berturut-turut tidak boleh dijumlahkan.',
    });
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
    return drafAngka({
      stem: [p(`Harga ${benda} naik sebesar ${mpDari(a / b)} dari harga semula. Pada masa promo, barang itu didiskon sehingga kembali ke harga semula. Besar diskon yang diberikan adalah …`)],
      nilai, tampil,
      salah: [
        { n: (a / b) * 100, alasan: 'persen kenaikan dianggap sama dengan persen diskon, padahal dasar hitungnya berbeda' },
        { n: nilai + 5, alasan: 'hasil pembagian kurang teliti' },
        { n: nilai - 5, alasan: 'hasil pembagian kurang teliti' },
        { n: (a / (a + b + 1)) * 100, alasan: 'penyebut harga baru tidak dihitung dengan benar' },
      ],
      konsep: 'Diskon dihitung dari harga yang sudah naik.',
      langkah: [`Misalkan harga semula ${b}. Harga naik menjadi ${a + b}.`, `Diskon yang diperlukan: ${a} dari ${a + b}.`, `Besarnya ${mpDari(a / (a + b))} = ${tampil(nilai)}.`],
      jebakan: 'Naik sekian persen lalu turun dengan persen yang sama tidak kembali ke harga semula.',
    });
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
      stem: [p(`Tingkat bunga majemuk pada sebuah bank membuat simpanan menjadi ${k === 2 ? 'dua' : 'tiga'} kali lipat dalam ${n} tahun. Tingkat bunga per tahun bank tersebut adalah …`)],
      kunci: m(`100(${akar} - 1)\\%`),
      pengecoh: [
        { teks: m(`(${akar} - 1)\\%`), alasan: 'hasilnya belum dikali 100 untuk menjadi persen' },
        { teks: m(`100 \\times ${akar}\\%`), alasan: 'modal awal belum dikurangkan' },
        { teks: m(`\\frac{${100 * (k - 1)}}{${n}}\\%`), alasan: 'rumus bunga tunggal yang dipakai' },
        { teks: m(`100(${k}^{${n}} - 1)\\%`), alasan: 'pangkatnya seharusnya kebalikan dari lama tahun' },
      ],
      konsep: `Bunga majemuk: ${m('A = P(1 + r)^t')}.`,
      langkah: [`${m(`${k}P = P(1 + r)^{${n}}`)}.`, `${m(`1 + r = ${akar}`)}.`, `${m(`r = ${akar} - 1`)}, atau dalam persen ${m(`100(${akar} - 1)\\%`)}.`],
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
    return drafAngka({
      stem: [p(`${A} makan ${mpDari(a1 / a2)} bagian ${benda}. ${B} makan ${mpDari(b1 / b2)} dari sisanya. Bagian yang tersisa untuk ${C} adalah …`)],
      nilai, tampil,
      salah: [
        { n: (1 - a1 / a2 - b1 / b2) * 100, alasan: 'bagian kedua dihitung dari keseluruhan, bukan dari sisa' },
        { n: sisa1 * (b1 / b2) * 100, alasan: `yang dihitung bagian yang dimakan ${B}` },
        { n: sisa1 * 100, alasan: `bagian yang dimakan ${B} belum dikurangkan` },
        { n: (1 - sisa) * 100, alasan: 'yang dihitung bagian yang sudah dimakan' },
      ],
      konsep: 'Pecahan "dari sisanya" dihitung terhadap sisa, bukan terhadap keseluruhan.',
      langkah: [`Sisa setelah ${A}: ${mpDari(sisa1)}.`, `${B} makan ${mpDari(b1 / b2)} dari ${mpDari(sisa1)}, sehingga sisa ${mpDari(sisa)}.`, `Dalam persen: ${tampil(nilai)}.`],
    });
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
    return drafAngka({
      stem: [p(`Hasil pendataan klub sekolah: anggota klub ${x} ${A} siswa, anggota klub ${y} ${B} siswa, dan ${both} siswa menjadi anggota keduanya. Sebanyak ${none} siswa tidak menjadi anggota kedua klub itu. ${tanyaTotal ? 'Banyak seluruh siswa' : 'Banyak siswa yang menjadi anggota satu klub saja'} adalah …`)],
      nilai,
      salah: [
        { n: A + B + none, alasan: 'siswa yang mengikuti keduanya terhitung dua kali' },
        { n: A + B - both, alasan: tanyaTotal ? 'siswa yang tidak ikut klub belum dihitung' : 'siswa yang mengikuti keduanya ikut terhitung' },
        { n: tanyaTotal ? satu : total, alasan: tanyaTotal ? 'yang dihitung siswa yang hanya mengikuti satu klub' : 'yang dihitung seluruh siswa' },
        { n: A + B, alasan: 'irisan belum dikurangkan' },
      ],
      konsep: 'Irisan harus dikurangkan agar tidak terhitung dua kali.',
      langkah: [`Hanya ${x}: ${A} − ${both} = ${A - both}.`, `Hanya ${y}: ${B} − ${both} = ${B - both}.`, tanyaTotal ? `Seluruh siswa: ${A - both} + ${B - both} + ${both} + ${none} = ${total}.` : `Hanya satu klub: ${A - both} + ${B - both} = ${satu}.`],
    });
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
    return drafAngka({
      stem: [p(`Di sebuah kelas, ${a} siswa mengikuti ${x}, ${b} siswa mengikuti ${y}, dan ${c} siswa mengikuti ${z}. Ada ${k} siswa yang mengikuti tepat dua dari tiga kegiatan itu, sedangkan siswa lainnya mengikuti tepat satu kegiatan. Banyak siswa di kelas tersebut adalah …`)],
      nilai,
      salah: [
        { n: a + b + c, alasan: 'siswa yang mengikuti dua kegiatan terhitung dua kali' },
        { n: a + b + c - 2 * k, alasan: 'pengurangannya dihitung dua kali' },
        { n: a + b + c + k, alasan: 'siswa yang mengikuti dua kegiatan malah ditambahkan' },
        { n: nilai - 1, alasan: 'hasil hitung kurang teliti' },
      ],
      konsep: 'Setiap siswa yang mengikuti dua kegiatan terhitung dua kali pada penjumlahan.',
      langkah: [`Jumlah peserta tiap kegiatan: ${a} + ${b} + ${c} = ${a + b + c}.`, `Kurangi kelebihan hitung sebanyak ${k}, sehingga ${nilai} siswa.`],
    });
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
    return drafAngka({
      stem: [p(`Sebuah kelas berisi ${T} siswa, dan setiap siswa mengikuti sedikitnya satu klub. Sebanyak ${A} siswa mengikuti klub ${x} dan ${B} siswa mengikuti klub ${y}. Banyak siswa yang mengikuti kedua klub adalah …`)],
      nilai: both,
      salah: [
        { n: A + B, alasan: 'kedua klub dijumlahkan tanpa mengurangi banyak siswa' },
        { n: T - A, alasan: `yang dihitung siswa yang hanya mengikuti klub ${y}` },
        { n: T - B, alasan: `yang dihitung siswa yang hanya mengikuti klub ${x}` },
        { n: both + 1, alasan: 'hasil hitung kurang teliti' },
      ],
      konsep: `${m('n(A \\cap B) = n(A) + n(B) - n(A \\cup B)')}.`,
      langkah: [`Jumlah keduanya: ${A} + ${B} = ${A + B}.`, `Kelebihannya dari ${T} adalah irisan: ${A + B} − ${T} = ${both}.`],
    });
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
    const pjg = r.int(10, 60), lbr = r.int(8, 40);
    const K = 2 * (pjg + lbr);
    if (K % jarak !== 0 || pjg === lbr) return null;
    const nilai = K / jarak;
    const nama = r.pick(NAMA);
    return drafAngka({
      stem: [p(`Kebun ${nama} berbentuk persegi panjang berukuran ${pjg} m × ${lbr} m. Di sekeliling kebun akan dipasang tiang lampu dengan jarak antartiang ${jarak} m. Banyak tiang lampu yang dibutuhkan adalah …`)],
      nilai,
      salah: [
        { n: nilai + 1, alasan: 'rumus garis terbuka dipakai, padahal keliling kebun adalah garis tertutup' },
        { n: K, alasan: 'yang dihitung keliling kebun' },
        { n: (pjg + lbr) / jarak, alasan: 'keliling dihitung setengah' },
        { n: Math.round((pjg * lbr) / jarak), alasan: 'luas dipakai, seharusnya keliling' },
      ],
      konsep: 'Pada garis tertutup, banyak tiang sama dengan keliling dibagi jarak.',
      langkah: [`Keliling: 2 × (${pjg} + ${lbr}) = ${K} m.`, `Banyak tiang: ${K} : ${jarak} = ${nilai}.`],
      jebakan: 'Pada garis tertutup tidak ada tambahan satu tiang.',
    });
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
    return drafAngka({
      stem: [p(`Jika panjang sisi sebuah persegi ditambah ${k} cm, luasnya bertambah ${tambah} cm². Luas persegi semula adalah …`)],
      nilai: s * s,
      tampil: (n) => `${fmt(n)} cm²`,
      salah: [
        { n: (s + k) * (s + k), alasan: 'yang dihitung luas persegi setelah diperbesar' },
        { n: tambah, alasan: 'yang dihitung pertambahan luas' },
        { n: (s + 1) * (s + 1), alasan: 'panjang sisi kurang tepat' },
        { n: (s - 1) * (s - 1), alasan: 'panjang sisi kurang tepat' },
      ],
      konsep: `${m('(s + k)^2 - s^2 = 2sk + k^2')}.`,
      langkah: [`${m(`2s \\times ${k} + ${k}^2 = ${tambah}`)}.`, `${m(`${2 * k}s = ${tambah - k * k}`)}, jadi ${m(`s = ${s}`)}.`, `Luas semula ${s * s} cm².`],
    });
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
    return drafAngka({
      stem: [p(`Sebuah ${benda} berbentuk persegi panjang memiliki keliling ${K} m. Jika panjangnya ditambah ${u} m dan lebarnya ditambah ${v} m, luasnya bertambah ${tambah} m². Luas ${benda} semula adalah …`)],
      nilai: pjg * lbr,
      tampil: (n) => `${fmt(n)} m²`,
      salah: [
        { n: (pjg + u) * (lbr + v), alasan: 'yang dihitung luas setelah bertambah' },
        { n: (pjg + 1) * (lbr - 1), alasan: 'panjang dan lebar kurang tepat' },
        { n: (pjg - 1) * (lbr + 1), alasan: 'panjang dan lebar kurang tepat' },
        { n: tambah, alasan: 'yang dihitung pertambahan luas' },
      ],
      konsep: 'Susun dua persamaan dari keliling dan pertambahan luas.',
      langkah: [`${m(`p + l = ${K / 2}`)}.`, `${m(`(p + ${u})(l + ${v}) - pl = ${v}p + ${u}l + ${u * v} = ${tambah}`)}.`, `Diperoleh ${m(`p = ${pjg}`)} dan ${m(`l = ${lbr}`)}, sehingga luas ${pjg * lbr} m².`],
    });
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
      pengecoh: lain.map((n) => ({ teks: fmt(n), alasan: 'bilangan ini tidak habis dibagi 4' })),
      konsep: `Banyak petak tepi pada kisi ${m('x \\times x')} adalah ${m('4x - 4')}.`,
      langkah: [`Empat sisi masing-masing ${m('x')} petak, dan keempat sudut terhitung dua kali.`, `Jadi ${m('w = 4x - 4')}, yang selalu habis dibagi 4.`, `Di antara opsi, hanya ${fmt(w)} yang habis dibagi 4.`],
      caraCepat: 'Cari opsi yang habis dibagi 4.',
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
    return drafAngka({
      stem: [p(`Dalam sebuah lomba, ${nama} memperoleh nilai tahap kedua ${kataK} kali nilai tahap pertama. Nilai tahap ketiga ${tambah} poin lebih besar daripada nilai tahap kedua. Jika jumlah nilai dari ketiga tahap adalah ${total}, nilai tahap kedua adalah …`)],
      nilai,
      salah: [
        { n: x, alasan: 'yang dihitung nilai tahap pertama' },
        { n: k * x + tambah, alasan: 'yang dihitung nilai tahap ketiga' },
        { n: Math.round(total / 3), alasan: 'yang dihitung rata-rata ketiga tahap' },
        { n: total - tambah, alasan: 'persamaan belum dibagi koefisien' },
      ],
      konsep: 'Nyatakan semua nilai dengan satu variabel, lalu susun persamaan.',
      langkah: [`Misalkan tahap pertama ${m('x')}. Tahap kedua ${m(`${k}x`)}, tahap ketiga ${m(`${k}x + ${tambah}`)}.`, `${m(`${2 * k + 1}x + ${tambah} = ${total}`)}, sehingga ${m(`x = ${x}`)}.`, `Nilai tahap kedua: ${nilai}.`],
    });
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
    return drafAngka({
      stem: [p(`${nama} mengikuti tiga ulangan. Nilai ulangan kedua ${k2} kali nilai ulangan pertama, dan nilai ulangan ketiga ${k3} kali nilai ulangan kedua. Rata-rata ketiga nilai adalah ${rata}. Nilai ulangan kedua adalah …`)],
      nilai: b,
      salah: [
        { n: x, alasan: 'yang dihitung nilai ulangan pertama' },
        { n: c, alasan: 'yang dihitung nilai ulangan ketiga' },
        { n: rata, alasan: 'rata-rata dianggap sama dengan nilai kedua' },
        { n: rata * 3, alasan: 'yang dihitung jumlah ketiga nilai' },
      ],
      konsep: 'Jumlah nilai sama dengan rata-rata dikali banyak nilai.',
      langkah: [`Misalkan nilai pertama ${m('x')}. Nilai kedua ${m(`${k2}x`)}, nilai ketiga ${m(`${k2 * k3}x`)}.`, `${m(`${1 + k2 + k2 * k3}x = ${rata * 3}`)}, sehingga ${m(`x = ${x}`)}.`, `Nilai kedua: ${b}.`],
    });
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
