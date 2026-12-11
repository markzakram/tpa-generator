import { angkaDari, cocok, drafAngka, famili, fmt, m, mpDari, NAMA, nilaiLatex, p, pecahan, rp, sama, teksKunci, teksStem, type Famili } from './dasar';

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
    // Dua kombinasi ini dulu selalu ditolak karena opsinya kembar. Tetap dilewati agar seed lama menghasilkan soal yang sama.
    if (naik === 50 && (diskon === 10 || diskon === 40)) return null;
    const tulis = (x: number) => (x > 0 ? `Untung ${fmt(x)}%` : `Rugi ${fmt(-x)}%`);
    const silang = (naik * diskon) / 100;
    const calon = [
      { n: naik - diskon, alasan: 'persentase dikurangkan langsung, padahal potongan dihitung dari harga yang sudah naik' },
      { n: -hasil, alasan: 'untung dan rugi tertukar' },
      { n: naik - diskon + silang, alasan: `pada ${m(`${naik} - ${diskon} - \\frac{${naik} \\times ${diskon}}{100}`)}, suku ${m(`\\frac{${naik} \\times ${diskon}}{100} = ${fmt(silang)}`)} ditambahkan, padahal seharusnya dikurangkan` },
      { n: -diskon, alasan: `harga akhir ${fmt(akhir)} dibandingkan dengan harga setelah naik (${100 + naik}), bukan dengan harga pokok (100)` },
      { n: naik, alasan: 'potongan harga belum diperhitungkan, yang dihitung hanya kenaikannya' },
      { n: -(diskon + silang), alasan: `kenaikan harga tidak diperhitungkan; besar potongan, yaitu ${diskon}% × ${100 + naik} = ${fmt(diskon + silang)}, dianggap sebagai kerugian` },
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
    // Persen yang dibulatkan ditulis dengan tanda kira-kira.
    const samaDengan = (n: number) => (Math.abs(n * 100 - Math.round(n * 100)) < 1e-6 ? '=' : '≈');
    return drafAngka({
      stem: [p(`Harga ${benda} naik sebesar ${mpDari(a / b)} dari harga semula. Pada masa promo, barang itu didiskon sehingga kembali ke harga semula. Besar diskon yang diberikan adalah …`)],
      nilai, tampil,
      salah: [
        { n: (a / b) * 100, alasan: 'persen kenaikan dianggap sama dengan persen diskon, padahal dasar hitungnya berbeda' },
        { n: (b / (a + b)) * 100, alasan: `yang dihitung harga semula sebagai persen dari harga setelah naik, yaitu ${b} dari ${a + b}, bukan besar diskonnya` },
        { n: a / (a + b), alasan: `pecahan ${mpDari(a / (a + b))} langsung ditulis sebagai persen tanpa dikali 100` },
        // Diskon 100% atau lebih tidak masuk akal, jadi tidak dipakai.
        { n: b - a > a ? (a / (b - a)) * 100 : NaN, alasan: `harga setelah naik dihitung ${b} − ${a} = ${b - a} bagian, padahal seharusnya ${b} + ${a} = ${a + b} bagian` },
        { n: 100 - (a / b) * 100, alasan: `diskon dihitung sebagai 100% dikurangi persen kenaikan ${tampil((a / b) * 100)}` },
      ],
      konsep: 'Diskon dihitung dari harga yang sudah naik.',
      langkah: [`Misalkan harga semula ${b}. Harga naik menjadi ${a + b}.`, `Diskon yang diperlukan: ${a} dari ${a + b}.`, `Besarnya ${mpDari(a / (a + b))} ${samaDengan(nilai)} ${tampil(nilai)}.`],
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
      stem: [p(`Tingkat bunga majemuk tahunan pada sebuah bank membuat simpanan menjadi ${k === 2 ? 'dua' : 'tiga'} kali lipat dalam ${n} tahun. Tingkat bunga per tahun bank tersebut adalah …`)],
      kunci: m(`100(${akar} - 1)\\%`),
      pengecoh: [
        { teks: m(`(${akar} - 1)\\%`), alasan: 'hasilnya belum dikali 100 untuk menjadi persen' },
        { teks: m(`100 \\times ${akar}\\%`), alasan: 'modal awal belum dikurangkan' },
        { teks: m(`${pecahan(100 * (k - 1), n)}\\%`), alasan: 'rumus bunga tunggal yang dipakai' },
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
        { n: (1 - b1 / b2) * 100, alasan: `bagian yang dimakan ${A} tidak diperhitungkan, sehingga sisa dihitung ${m(`1 - ${pecahan(b1, b2)}`)}` },
        { n: (a1 / a2) * 100, alasan: `yang dihitung bagian yang dimakan ${A}` },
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
      stem: [p(`Hasil pendataan klub sekolah: anggota klub ${x} ${A} siswa, anggota klub ${y} ${B} siswa, dan ${both} siswa menjadi anggota keduanya. Sebanyak ${none} siswa tidak menjadi anggota klub mana pun. ${tanyaTotal ? 'Banyak seluruh siswa' : 'Banyak siswa yang menjadi anggota satu klub saja'} adalah …`)],
      nilai,
      salah: tanyaTotal
        ? [
          { n: A + B + none, alasan: `irisan belum dikurangkan, sehingga ${both} siswa anggota kedua klub terhitung dua kali` },
          { n: A + B - both, alasan: `${none} siswa yang tidak menjadi anggota klub mana pun belum dihitung` },
          { n: satu, alasan: 'yang dihitung siswa yang hanya menjadi anggota satu klub' },
          { n: A + B - 2 * both + none, alasan: `irisan dikurangkan dua kali, sehingga ${both} siswa anggota kedua klub tidak terhitung sama sekali` },
          { n: A + B, alasan: `irisan belum dikurangkan dan ${none} siswa yang tidak menjadi anggota klub mana pun belum dihitung` },
        ]
        : [
          { n: A + B - both, alasan: `${both} siswa anggota kedua klub ikut terhitung` },
          { n: total, alasan: 'yang dihitung seluruh siswa' },
          { n: A + B, alasan: `irisan belum dikurangkan, sehingga ${both} siswa anggota kedua klub terhitung dua kali` },
          { n: A - both, alasan: `yang dihitung hanya siswa yang menjadi anggota klub ${x} saja` },
          { n: B - both, alasan: `yang dihitung hanya siswa yang menjadi anggota klub ${y} saja` },
          { n: satu + none, alasan: `${none} siswa yang tidak menjadi anggota klub mana pun ikut dihitung` },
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
        { n: a + b + c - 2 * k, alasan: `yang dihitung siswa yang mengikuti tepat satu kegiatan, karena ${k} siswa dikurangkan dua kali` },
        { n: a + b + c + k, alasan: 'siswa yang mengikuti dua kegiatan malah ditambahkan' },
        { n: k, alasan: 'yang dihitung hanya siswa yang mengikuti dua kegiatan' },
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
        { n: Math.min(A, B), alasan: `irisan dianggap sama dengan banyak anggota klub ${A <= B ? x : y}, seolah-olah semua anggotanya juga mengikuti klub ${A <= B ? y : x}` },
        { n: 2 * T - A - B, alasan: `yang dihitung siswa yang hanya mengikuti satu klub, yaitu ${T - A} + ${T - B}` },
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
    const pjgAcak = r.int(10, 60), lbrAcak = r.int(8, 40);
    // Syarat lama dipertahankan agar seed yang dulu sudah menghasilkan soal sah tetap menghasilkan soal yang sama.
    if ((2 * (pjgAcak + lbrAcak)) % jarak !== 0 || pjgAcak === lbrAcak) return null;
    // Panjang dan lebar dibulatkan ke atas menjadi kelipatan jarak agar setiap sudut kebun tepat mendapat tiang.
    const pjg = Math.ceil(pjgAcak / jarak) * jarak, lbr = Math.ceil(lbrAcak / jarak) * jarak;
    if (pjg === lbr) return null;
    const K = 2 * (pjg + lbr);
    const nilai = K / jarak;
    const nama = r.pick(NAMA);
    return drafAngka({
      stem: [p(`Kebun ${nama} berbentuk persegi panjang berukuran ${pjg} m × ${lbr} m. Di sekeliling kebun akan dipasang tiang lampu dengan jarak antartiang ${jarak} m. Banyak tiang lampu yang dibutuhkan adalah …`)],
      nilai,
      salah: [
        { n: nilai + 1, alasan: 'rumus garis terbuka dipakai, padahal keliling kebun adalah garis tertutup' },
        { n: K, alasan: 'yang dihitung keliling kebun' },
        { n: (pjg + lbr) / jarak, alasan: `keliling dihitung setengah, yaitu ${pjg} + ${lbr} = ${pjg + lbr} m` },
        { n: (pjg * lbr) / jarak, alasan: 'luas dipakai, seharusnya keliling' },
        { n: nilai + 4, alasan: 'setiap sisi dihitung sebagai garis terbuka (ditambah satu tiang), sehingga tiang di keempat sudut terhitung dua kali' },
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
        { n: 4 * s * s, alasan: `koefisien 2 pada ${m('2sk')} terlewat, sehingga persamaannya ${m(`${k}s + ${k}^2 = ${tambah}`)} dan sisi yang diperoleh ${2 * s} cm` },
        // Tanpa mengurangi k², sisi menjadi s + k/2; hanya dipakai bila hasilnya bulat.
        { n: k % 2 === 0 ? (s + k / 2) ** 2 : NaN, alasan: `${m(`${k}^2`)} belum dikurangkan, sehingga persamaannya ${m(`${2 * k}s = ${tambah}`)} dan sisi yang diperoleh ${s + k / 2} cm` },
        { n: s, alasan: 'yang dihitung panjang sisi, belum dikuadratkan' },
        { n: 4 * s, alasan: 'yang dihitung keliling persegi semula, bukan luasnya' },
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
    return drafAngka({
      stem: [p(`Sebuah ${benda} berbentuk persegi panjang memiliki keliling ${K} m. Jika panjangnya ditambah ${u} m dan lebarnya ditambah ${v} m, luasnya bertambah ${tambah} m². Luas ${benda} semula adalah …`)],
      nilai: pjg * lbr,
      tampil: (n) => `${fmt(n)} m²`,
      salah: [
        { n: (pjg + u) * (lbr + v), alasan: 'yang dihitung luas setelah bertambah' },
        { n: tambah, alasan: 'yang dihitung pertambahan luas' },
        { n: tanpaUV.n, alasan: `suku ${m(`${u} \\times ${v} = ${u * v}`)} terlewat, sehingga persamaannya ${m(`${vp}p + ${u}l = ${tambah}`)} dan diperoleh ${m(`p = ${tanpaUV.pp}`)}, ${m(`l = ${tanpaUV.ll}`)}` },
        { n: kelilingPenuh.n, alasan: `keliling dianggap sama dengan ${m('p + l')}, padahal ${m(`p + l = ${K} : 2 = ${S}`)}; diperoleh ${m(`p = ${kelilingPenuh.pp}`)}, ${m(`l = ${kelilingPenuh.ll}`)}` },
        { n: K % 4 === 0 ? (K / 4) ** 2 : NaN, alasan: `${benda} dianggap persegi, sehingga sisinya ${K} : 4 = ${K / 4} m` },
        { n: pjg * (K - pjg), alasan: `lebar dihitung ${K} − ${pjg} = ${K - pjg}, padahal seharusnya ${S} − ${pjg} = ${lbr}` },
        { n: lbr * (K - lbr), alasan: `panjang dihitung ${K} − ${lbr} = ${K - lbr}, padahal seharusnya ${S} − ${lbr} = ${pjg}` },
        { n: tandaUV.n, alasan: `tanda suku ${u * v} tidak dibalik saat dipindahkan ke ruas kanan, sehingga persamaannya ${m(`${vp}p + ${u}l = ${tambah + u * v}`)} dan diperoleh ${m(`p = ${tandaUV.pp}`)}, ${m(`l = ${tandaUV.ll}`)}` },
      ],
      konsep: 'Susun dua persamaan dari keliling dan pertambahan luas.',
      langkah: [`${m(`p + l = ${K / 2}`)}.`, `${m(`(p + ${u})(l + ${v}) - pl = ${vp}p + ${u}l + ${u * v} = ${tambah}`)}.`, `Diperoleh ${m(`p = ${pjg}`)} dan ${m(`l = ${lbr}`)}, sehingga luas ${pjg * lbr} m².`],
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
        { n: Number.isInteger(total / 3) ? total / 3 : NaN, alasan: 'yang dihitung rata-rata ketiga tahap' },
        { n: total - tambah, alasan: `persamaan ${m(`${2 * k + 1}x = ${total - tambah}`)} belum dibagi ${2 * k + 1}` },
        // Salah susun persamaan; dipakai hanya bila nilai tahap pertamanya bulat.
        { n: Number.isInteger((total - tambah) / (k + 2)) ? (k * (total - tambah)) / (k + 2) : NaN, alasan: `tahap ketiga dianggap ${tambah} poin lebih besar daripada tahap pertama, sehingga persamaannya ${m(`${k + 2}x + ${tambah} = ${total}`)}` },
        { n: Number.isInteger(total / (2 * k + 1)) ? (k * total) / (2 * k + 1) : NaN, alasan: `tambahan ${tambah} poin belum dikurangkan, sehingga persamaannya ${m(`${2 * k + 1}x = ${total}`)}` },
        { n: Number.isInteger((total - tambah) / (2 * k)) ? (total - tambah) / 2 : NaN, alasan: `nilai tahap pertama tidak ikut dijumlahkan, sehingga persamaannya ${m(`${2 * k}x + ${tambah} = ${total}`)}` },
        { n: Number.isInteger((total + tambah) / (2 * k + 1)) ? (k * (total + tambah)) / (2 * k + 1) : NaN, alasan: `tanda ${tambah} tidak dibalik saat dipindahkan ke ruas kanan, sehingga persamaannya ${m(`${2 * k + 1}x = ${total + tambah}`)}` },
        { n: Number.isInteger((total - tambah) / (k + 1)) ? (k * (total - tambah)) / (k + 1) : NaN, alasan: `nilai tahap ketiga ditulis ${tambah} saja, padahal ${m(`${k}x + ${tambah}`)}, sehingga persamaannya ${m(`${k + 1}x + ${tambah} = ${total}`)}` },
        { n: Number.isInteger((total - tambah) / 3) ? (total - tambah) / 3 : NaN, alasan: `setelah ${tambah} dikurangkan, ${total - tambah} dibagi tiga seolah-olah ketiga tahap bernilai sama` },
        { n: total - x, alasan: `nilai tahap kedua dihitung ${total} − ${x}, padahal nilai tahap ketiga juga harus dikurangkan dari jumlah` },
        { n: (k + 1) * x, alasan: `nilai tahap kedua dihitung ${total} − ${k * x + tambah}, padahal nilai tahap pertama juga harus dikurangkan dari jumlah` },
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
