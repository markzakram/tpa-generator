import { readFileSync } from 'node:fs';
import { BLUEPRINT, kebutuhanBatch, kuotaSubmateri, PROFIL_PRODUKSI, semuaMateri } from '../lib/blueprint';
import { auditBatch, bagiTingkat, BATAS_KEMIRIPAN_FR, buatBatch, gantiSoal, teksSoal, type SumberStok } from '../lib/perakit';
import { kemiripan } from '../lib/kemiripan';
import { levelSoal, suntingSoal } from '../lib/mutu';
import type { Batch, Pengaturan, SidikFr, Soal, Stimulus } from '../lib/types';
import { SEMUA_FAMILI } from '../lib/variasi';
import { nilaiOpsi } from '../lib/variasi/dasar';

let gagal = 0;
function cek(nama: string, lulus: boolean, rincian = '') {
  console.log(`${lulus ? 'LULUS' : 'GAGAL'}  ${nama}${rincian ? ` (${rincian})` : ''}`);
  if (!lulus) gagal += 1;
}

const fr = JSON.parse(readFileSync('data/fr-sidik.json', 'utf8')) as SidikFr;
const ai = JSON.parse(readFileSync('data/ai-disetujui.json', 'utf8')) as { soal: Soal[]; stimulus: Record<string, Stimulus> };
const sumber: SumberStok = { famili: SEMUA_FAMILI, ai: ai.soal, stimulus: ai.stimulus, sidikFr: new Set(fr.potongan) };
const pengaturan: Pengaturan = { profil: 'tryout', jumlahPaket: 5, seed: 'UJI-RAKIT', tingkat: BLUEPRINT.tingkat };

const t0 = Date.now();
const b = buatBatch(pengaturan, sumber, '2026-11-04T00:00:00Z');
const durasi = Date.now() - t0;
const audit = auditBatch(b);

const adaFigural = SEMUA_FAMILI.some((f) => f.sumber === 'figural');
const adaAi = ai.soal.length > 0;
const kuota = kuotaSubmateri();
const kuotaAktif = kuota.filter((q) => (q.sumber === 'variasi') || (q.sumber === 'figural' && adaFigural) || (q.sumber === 'ai' && adaAi));
const butuhAktif = kuotaAktif.reduce((n, q) => n + q.soal, 0) * 5;

cek('Jumlah soal sesuai stok aktif', audit.jumlahSoal === butuhAktif, `${audit.jumlahSoal} dari ${butuhAktif}`);
cek('Kekurangan hanya pada sumber yang belum aktif', b.laporan.kurang.every((k) => !kuotaAktif.some((q) => q.subtes === k.subtes && q.materi === k.materi && q.submateri === k.submateri)), `${b.laporan.kurang.length} kelompok`);
cek('Tidak ada soal kembar di batch', audit.kembar.length === 0, audit.kembar.slice(0, 3).join('; '));
cek('Waktu rakit di bawah 10 detik', durasi < 10000, `${durasi} ms`);

// Kuota per submateri pada setiap paket.
let salahKuota = 0;
for (const p of b.paket) {
  for (const q of kuotaAktif) {
    const n = p.soal[q.subtes].filter((id) => b.soal[id].materi === q.materi && (b.soal[id].submateri ?? undefined) === q.submateri).length;
    if (n !== q.soal) salahKuota += 1;
  }
}
cek('Kuota tiap submateri terpenuhi di setiap paket', salahKuota === 0, `salah ${salahKuota}`);

// Urutan nomor mengikuti urutan materi blueprint.
let salahUrut = 0;
for (const p of b.paket) {
  for (const s of BLUEPRINT.subtes) {
    const urut = s.materi.map((m) => m.kode);
    let terakhir = -1;
    for (const id of p.soal[s.kode]) {
      const i = urut.indexOf(b.soal[id].materi);
      if (i < terakhir) salahUrut += 1;
      terakhir = i;
    }
  }
}
cek('Urutan nomor mengikuti blueprint', salahUrut === 0);

// Sebaran kunci: setiap huruf 15-25% per subtes per paket, bila subtesnya penuh.
let keluarRentang = 0;
for (const p of audit.perPaket) {
  for (const s of BLUEPRINT.subtes) {
    const k = p.kunci[s.kode];
    const total = k.reduce((x, y) => x + y, 0);
    if (total !== s.soal) continue;
    for (const n of k) if (n / total < 0.15 || n / total > 0.25) keluarRentang += 1;
  }
}
cek('Sebaran kunci 15-25% per subtes', keluarRentang === 0, `keluar rentang ${keluarRentang}`);

// Sebaran tingkat mengikuti persen, dalam toleransi pembulatan per submateri.
const semua = Object.values(b.soal);
const persen = (['mudah', 'sedang', 'sulit'] as const).map((t) => Math.round((semua.filter((s) => s.tingkat === t).length / semua.length) * 100));
cek('Sebaran tingkat mendekati 30/50/20', Math.abs(persen[0] - 30) <= 6 && Math.abs(persen[1] - 50) <= 6 && Math.abs(persen[2] - 20) <= 6, persen.join('/'));
const bagi = bagiTingkat(25, { mudah: 30, sedang: 50, sulit: 20 });
cek('Pembagian tingkat jumlahnya tepat', bagi.length === 25, String(bagi.length));

// Setiap soal lengkap dan kuncinya lolos pemeriksa.
const peta = new Map(SEMUA_FAMILI.map((f) => [f.id, f]));
let rusak = 0;
let tidakLengkap = 0;
let mirip = 0;
for (const s of semua) {
  if (s.opsi.length !== 5 || s.kunci < 0 || s.kunci > 4 || !s.pembahasan.length || !s.stem.length) tidakLengkap += 1;
  const f = s.asal.famili ? peta.get(s.asal.famili) : undefined;
  if (f && f.periksa(s) !== null) rusak += 1;
  if (kemiripan(teksSoal(s), sumber.sidikFr!) > BATAS_KEMIRIPAN_FR) mirip += 1;
}
cek('Semua soal lengkap', tidakLengkap === 0, `tidak lengkap ${tidakLengkap}`);
cek('Semua kunci lolos pemeriksa independen', rusak === 0, `gagal ${rusak}`);
cek('Tidak ada soal mirip FR', mirip === 0, `mirip ${mirip}`);
cek('Setiap paket punya materi yang beragam', semuaMateri().filter((m) => m.sumber === 'variasi').every((m) => semua.some((s) => s.materi === m.kode)));

// Deterministik: seed sama, isi sama.
const c = buatBatch(pengaturan, sumber, '2026-11-04T00:00:00Z');
const sidikUrut = (x: Batch) => x.paket.flatMap((p) => BLUEPRINT.subtes.flatMap((s) => p.soal[s.kode].map((id) => x.soal[id].sidik))).join();
cek('Seed yang sama menghasilkan paket yang sama', sidikUrut(b) === sidikUrut(c));
const d = buatBatch({ ...pengaturan, seed: 'UJI-RAKIT-LAIN' }, sumber, '2026-11-04T00:00:00Z');
cek('Seed berbeda menghasilkan paket berbeda', sidikUrut(b) !== sidikUrut(d));

// Ganti nomor.
const idUji = b.paket[0].soal.kuantitatif[10];
const lama = b.soal[idUji];
const hasil = gantiSoal(b, idUji, sumber, 7);
cek('Ganti nomor berhasil', hasil.ok, hasil.ok ? '' : hasil.alasan);
if (hasil.ok) {
  cek('Pengganti berbeda dan submaterinya sama', hasil.soal.sidik !== lama.sidik && hasil.soal.submateri === lama.submateri && hasil.soal.materi === lama.materi);
  cek('Pengganti tidak kembar di batch', !semua.some((s) => s.sidik === hasil.soal.sidik));
  cek('Posisi kunci pengganti tetap', hasil.soal.kunci === lama.kunci);
}

// Soal Verbal dari stok AI.
if (adaAi) {
  const verbal = semua.filter((s) => s.subtes === 'verbal');
  cek('Semua soal AI berstatus disetujui', verbal.every((s) => s.status === 'disetujui'));
  cek('Semua soal AI lolos penjawab buta', verbal.every((s) => s.asal.qc?.cocok === true));
  const kata = verbal.map((s) => s.asal.kataUji).filter((x): x is string => !!x);
  cek('Kata uji tidak berulang di batch', new Set(kata).size === kata.length, `${kata.length} kata`);
  let bocor = 0;
  for (const p of b.paket) {
    const xs = p.soal.verbal.map((id) => b.soal[id]).filter((s) => s.asal.kataUji);
    const kunci = new Map(xs.map((s) => [(s.opsi[s.kunci].teks ?? '').trim().toLowerCase(), s.asal.kataUji]));
    for (const s of xs) if (kunci.has(s.asal.kataUji!) && kunci.get(s.asal.kataUji!) !== s.asal.kataUji) bocor += 1;
  }
  cek('Kata uji tidak menjadi kunci soal lain dalam satu paket', bocor === 0, `bocor ${bocor}`);
  const pasangan = verbal.filter((s) => s.materi === 'analogi').map((s) => (s.stem[1]?.t === 'p' ? s.stem[1].teks.split('=')[0].trim().toLowerCase() : ''));
  cek('Pasangan analogi tidak berulang di batch', new Set(pasangan).size === pasangan.length, `${pasangan.length} pasangan`);

  let bacaanSalah = 0;
  const bacaanTerpakai = new Set<string>();
  for (const p of b.paket) {
    const soalBacaan = p.soal.verbal.map((id) => b.soal[id]).filter((s) => s.materi === 'bacaan');
    const perTeks = new Map<string, number>();
    for (const s of soalBacaan) perTeks.set(s.stimulusId!, (perTeks.get(s.stimulusId!) ?? 0) + 1);
    if ([...perTeks.values()].sort((x, y) => x - y).join() !== '5,10') bacaanSalah += 1;
    for (const id of perTeks.keys()) {
      if (bacaanTerpakai.has(id) || !b.stimulus[id]) bacaanSalah += 1;
      bacaanTerpakai.add(id);
    }
    // Soal sebacaan harus bersebelahan, karena peserta membaca satu teks untuk semua soalnya.
    const urut = soalBacaan.map((s) => s.stimulusId);
    if (urut.some((id, i) => i > 0 && id !== urut[i - 1] && urut.slice(0, i).includes(id))) bacaanSalah += 1;
  }
  cek('Setiap paket memuat satu bacaan pendek dan satu panjang, utuh dan tidak berulang', bacaanSalah === 0, `salah ${bacaanSalah}`);

  const hurufBenar = (s: Soal) => {
    const baris = s.pembahasan.flatMap((x) => (x.t === 'p' ? [x.teks] : []));
    return (baris.find((x) => x.startsWith('**Jawaban:**')) ?? '').startsWith(`**Jawaban:** ${'ABCDE'[s.kunci]}. ${s.opsi[s.kunci].teks}`)
      && s.opsi.every((o, i) => i === s.kunci || baris.includes(`${'ABCDE'[i]}. ${o.alasan}`))
      && !baris.some((x) => x.startsWith(`${'ABCDE'[s.kunci]}. `));
  };
  cek('Huruf pada pembahasan AI mengikuti posisi opsi', verbal.every(hurufBenar), `salah ${verbal.filter((s) => !hurufBenar(s)).length}`);

  const idVerbal = b.paket[0].soal.verbal[0];
  const gantiVerbal = gantiSoal(b, idVerbal, sumber, 3);
  cek('Ganti nomor Verbal berhasil', gantiVerbal.ok, gantiVerbal.ok ? '' : gantiVerbal.alasan);
  if (gantiVerbal.ok) {
    const lamaV = b.soal[idVerbal];
    cek('Pengganti Verbal berbeda, materi dan posisi kunci sama, huruf benar', gantiVerbal.soal.sidik !== lamaV.sidik && gantiVerbal.soal.materi === lamaV.materi && gantiVerbal.soal.kunci === lamaV.kunci && hurufBenar(gantiVerbal.soal));
    cek('Pengganti Verbal belum dipakai di batch', !semua.some((s) => s.sidik === gantiVerbal.soal.sidik));
  }
  const idBacaan = b.paket[0].soal.verbal.find((id) => b.soal[id].materi === 'bacaan')!;
  cek('Soal bacaan tidak bisa diganti satu per satu', !gantiSoal(b, idBacaan, sumber, 3).ok);
}

// Latihan bebas.
const permintaan = { 'kuantitatif/hitung': 10, 'kuantitatif/deret': 7, 'kuantitatif/komparasi': 8, 'kuantitatif/cerita': 3, 'penalaran/silogisme': 4, 'penalaran/analitis': 5 };
const bebas = buatBatch({ ...pengaturan, profil: 'latihan-bebas', jumlahPaket: 1, kuotaBebas: permintaan }, sumber, '2026-11-04T00:00:00Z');
const dimintaTotal = Object.values(permintaan).reduce((a, x) => a + x, 0);
cek('Latihan bebas memuat jumlah yang diminta', Object.keys(bebas.soal).length === dimintaTotal, `${Object.keys(bebas.soal).length} dari ${dimintaTotal}`);
for (const [kunci, n] of Object.entries(permintaan)) {
  const [sub, mat] = kunci.split('/');
  const dapat = Object.values(bebas.soal).filter((s) => s.subtes === sub && s.materi === mat).length;
  if (dapat !== n) cek(`Latihan bebas ${kunci}`, false, `${dapat} dari ${n}`);
}

// Batch produksi: 10 tryout + 5 latol. Sebelum stok Verbal penuh, kekurangan Verbal masih boleh ada.
const produksi: Pengaturan = { profil: PROFIL_PRODUKSI, jumlahPaket: 15, seed: 'JAGOTPA-2026', tingkat: BLUEPRINT.tingkat };
const t1 = Date.now();
const bp = buatBatch(produksi, sumber, '2026-11-05T00:00:00Z');
const durasiProduksi = Date.now() - t1;
const auditProduksi = auditBatch(bp);
const stokPenuh = kebutuhanBatch(produksi).filter((q) => q.sumber === 'ai').every((q) => ai.soal.filter((s) => s.materi === q.materi && s.submateri === q.submateri).length >= q.soal);
cek('Batch produksi berisi TO1-TO10 dan LT1-LT5', bp.paket.map((p) => p.id).join() === [...Array.from({ length: 10 }, (_, i) => `TO${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `LT${i + 1}`)].join());
cek('Paket produksi diberi nama', bp.paket[0].nama === 'Tryout 1' && bp.paket[14].nama === 'Latol 5');
cek('Waktu rakit produksi di bawah 10 detik', durasiProduksi < 10000, `${durasiProduksi} ms`);
cek('Tidak ada soal kembar di seluruh batch produksi', auditProduksi.kembar.length === 0, auditProduksi.kembar.slice(0, 3).join('; '));
cek('Kuantitatif dan Penalaran produksi tidak kurang', !bp.laporan.kurang.some((k) => k.subtes !== 'verbal'), `kurang ${bp.laporan.kurang.filter((k) => k.subtes !== 'verbal').length}`);
const dibatasi = new Set(SEMUA_FAMILI.filter((f) => f.sekaliPerPaket).map((f) => f.id));
cek('Pola Kuantitatif yang dibatasi muncul paling banyak sekali per paket', bp.paket.every((p) => {
  const pola = p.soal.kuantitatif.map((id) => bp.soal[id].asal.famili ?? '').filter((f) => dibatasi.has(f));
  return new Set(pola).size === pola.length;
}));
// Hasil QC 1: satu pola penyelesaian tidak menumpuk dalam satu paket. Batasnya banyak soal submateri dibagi banyak familinya.
const lewatBatas: string[] = [];
for (const p of bp.paket) {
  for (const sub of ['kuantitatif', 'penalaran'] as const) {
    const grup = new Map<string, Soal[]>();
    for (const id of p.soal[sub]) {
      const s = bp.soal[id];
      if (!s.asal.famili) continue;
      const k = `${s.materi}/${s.submateri ?? '-'}`;
      grup.set(k, [...(grup.get(k) ?? []), s]);
    }
    for (const xs of grup.values()) {
      const calon = SEMUA_FAMILI.filter((f) => f.subtes === xs[0].subtes && f.materi === xs[0].materi && f.submateri === xs[0].submateri);
      const hit = new Map<string, number>();
      for (const s of xs) hit.set(s.asal.famili!, (hit.get(s.asal.famili!) ?? 0) + 1);
      for (const [f, n] of hit) {
        const batas = calon.find((c) => c.id === f)?.sekaliPerPaket ? 1 : Math.ceil(xs.length / calon.length);
        if (n > batas) lewatBatas.push(`${p.id} ${f} ${n}x`);
      }
    }
  }
}
cek('Pola Kuantitatif dan Penalaran tersebar rata dalam setiap paket', lewatBatas.length === 0, lewatBatas.slice(0, 5).join('; '));
const spldvTertukar = Object.values(bp.soal).filter((s) => s.asal.famili === 'hitung-spldv' && !/\^\{?[a-z]\}?\$ = …/.test(teksSoal(s))
  && s.opsi.some((o) => /tertukar/.test(o.alasan ?? '')));
cek('Pengecoh persamaan tidak menyebut variabel tertukar bila hasilnya simetris', spldvTertukar.length === 0, spldvTertukar.slice(0, 3).map((s) => s.id).join(', '));
// Hasil QC 2: alasan pengecoh harus menjelaskan asal angkanya, dan opsi tidak boleh bernilai sama dengan tulisan berbeda.
const nilaiTampil = (teks: string): number | null => {
  // Hanya opsi yang berupa satu bilangan (boleh pecahan, akar, persen, Rp, atau satuan di belakang).
  const t = teks.trim().replace(/^Rp\s?/, '').replace(/\s+[A-Za-z][A-Za-z²³/]*$/u, '');
  const inti = t.replace(/\$/g, '').replace(/\\(d?frac|sqrt|left|right|%)/g, '');
  if (/,\s/.test(inti) || !/^[-−]?(\d[\d.,]*|\{\d+\}\{\d+\}|\d*\{\d+\})%?$/.test(inti.replace(/\s/g, ''))) return null;
  const persen = /%\$?$/.test(t);
  const n = nilaiOpsi(t.replace(/\\?%(\$?)$/, '$1'));
  return Number.isFinite(n) ? (persen ? n / 100 : n) : null;
};
const opsiSamaNilai = Object.values(bp.soal).filter((s) => s.subtes === 'kuantitatif').filter((s) => {
  const v = s.opsi.map((o) => nilaiTampil(o.teks ?? '')).filter((x): x is number => x !== null);
  return v.some((x, i) => v.some((y, j) => j > i && Math.abs(x - y) < 1e-9));
});
cek('Opsi Kuantitatif tidak bernilai sama dengan tulisan berbeda', opsiSamaNilai.length === 0, opsiSamaNilai.slice(0, 3).map((s) => `${s.id}: ${s.opsi.map((o) => o.teks).join(' | ')}`).join('; '));
const alasanKarangan = Object.values(bp.soal).filter((s) => s.opsi.some((o) => /tanpa alasan|kurang tepat$/.test(o.alasan ?? '')));
cek('Tidak ada alasan pengecoh "tanpa alasan" atau "kurang tepat"', alasanKarangan.length === 0, alasanKarangan.slice(0, 3).map((s) => s.id).join(', '));
const k23 = kuantitatifTO1Awal()[22];
cek('TO1 Kuantitatif 23: pengecoh 4 dijelaskan sebagai D yang dipakai langsung', k23.asal.famili === 'hitung-jarak-akar'
  && k23.opsi.some((o) => o.teks === '$4$' && /D = 4/.test(o.alasan ?? '') && /secara langsung/.test(o.alasan ?? '')));
function kuantitatifTO1Awal() { return bp.paket[0].soal.kuantitatif.map((id) => bp.soal[id]); }
const kuantitatifTO1 = bp.paket[0].soal.kuantitatif.map((id) => bp.soal[id]);
for (const [awal, ulang, pola] of [
  [52, 62, 'komparasi-bagi-positif'],
  [59, 60, 'komparasi-rumus-pq'],
  [81, 84, 'cerita-rata-ulangan'],
] as const) {
  const a = kuantitatifTO1[awal - 1], b = kuantitatifTO1[ulang - 1];
  cek(`TO1 mempertahankan nomor ${awal} dan mengganti pola nomor ${ulang}`, a.asal.famili === pola
    && b.asal.famili !== pola && b.submateri === a.submateri);
}
if (stokPenuh) cek('Verbal produksi tidak kurang', bp.laporan.kurang.length === 0, `kurang ${bp.laporan.kurang.length}`);
else console.log(`CATATAN  stok Verbal belum penuh, kurang ${bp.laporan.kurang.length} kelompok`);

let salahProduksi = 0;
const dipakaiAi = new Set<string>();
let aiBerulang = 0;
for (const p of bp.paket) {
  for (const q of kuotaSubmateri({ profil: p.profil })) {
    if (q.subtes === 'verbal' && !stokPenuh) continue;
    const n = p.soal[q.subtes].filter((id) => bp.soal[id].materi === q.materi && (bp.soal[id].submateri ?? undefined) === q.submateri).length;
    if (n !== q.soal) salahProduksi += 1;
  }
  for (const id of p.soal.verbal) {
    const asal = bp.soal[id].sidik;
    if (dipakaiAi.has(asal)) aiBerulang += 1;
    dipakaiAi.add(asal);
  }
}
cek('Kuota tiap paket produksi mengikuti profilnya', salahProduksi === 0, `salah ${salahProduksi}`);
cek('Soal Verbal tidak berulang antara tryout dan latol', aiBerulang === 0, `berulang ${aiBerulang}`);

// Sebaran kunci latol: dengan 14 atau 18 soal, tiap huruf selisih paling banyak satu.
let kunciLatol = 0;
for (const p of auditProduksi.perPaket.filter((x) => x.id.startsWith('LT'))) {
  for (const s of BLUEPRINT.subtes) {
    const k = p.kunci[s.kode];
    const total = k.reduce((x, y) => x + y, 0);
    if (total === BLUEPRINT.profil.find((y) => y.kode === 'latol')!.soal![s.kode] && Math.max(...k) - Math.min(...k) > 1) kunciLatol += 1;
  }
}
cek('Kunci latol tersebar rata', kunciLatol === 0, `tidak rata ${kunciLatol}`);
const semuaProduksi = Object.values(bp.soal);
const persenProduksi = (['mudah', 'sedang', 'sulit'] as const).map((t) => Math.round((semuaProduksi.filter((s) => s.tingkat === t).length / semuaProduksi.length) * 100));
cek('Tingkat produksi mendekati 30/50/20', Math.abs(persenProduksi[0] - 30) <= 6 && Math.abs(persenProduksi[1] - 50) <= 6 && Math.abs(persenProduksi[2] - 20) <= 6, persenProduksi.join('/'));
const soalLatol = bp.paket.filter((p) => p.profil === 'latol').flatMap((p) => Object.values(p.soal).flat().map((id) => bp.soal[id]));
const persenLatol = (['mudah', 'sedang', 'sulit'] as const).map((t) => Math.round((soalLatol.filter((s) => s.tingkat === t).length / soalLatol.length) * 100));
cek('Tingkat latol mendekati 30/50/20', Math.abs(persenLatol[0] - 30) <= 8 && Math.abs(persenLatol[1] - 50) <= 8 && Math.abs(persenLatol[2] - 20) <= 8, persenLatol.join('/'));
const petaProduksi = new Map(SEMUA_FAMILI.map((f) => [f.id, f]));
const rusakProduksi = semuaProduksi.filter((s) => s.asal.famili && petaProduksi.get(s.asal.famili)!.periksa(s) !== null).length;
cek('Semua kunci produksi lolos pemeriksa independen', rusakProduksi === 0, `gagal ${rusakProduksi}`);
// Panel mutu di Hasil paket harus bersih pada soal yang belum disunting, dan menandai kunci yang dirusak.
const galatMutu = semuaProduksi.filter((s) => levelSoal(s) === 'galat');
cek('Panel mutu tidak menemukan galat di batch produksi', galatMutu.length === 0, galatMutu.slice(0, 3).map((s) => s.id).join(', '));
const contohRusak = [bp.paket[0].soal.verbal[0], bp.paket[0].soal.kuantitatif[0], bp.paket[0].soal.penalaran[40]].filter(Boolean).map((id) => bp.soal[id]);
cek('Panel mutu menandai kunci yang dirusak', contohRusak.every((s) => levelSoal({ ...s, kunci: (s.kunci + 1) % 5 }) === 'galat'));
const tersunting = suntingSoal(bp, contohRusak[0].id, { tingkat: 'sulit' });
cek('Suntingan tidak mengubah batch lama', tersunting.soal[contohRusak[0].id].asal.disunting === true && !bp.soal[contohRusak[0].id].asal.disunting && tersunting.soal[contohRusak[0].id].tingkat === 'sulit');
if (stokPenuh) {
  const bacaanLatol = bp.paket.filter((p) => p.profil === 'latol').every((p) => new Set(p.soal.verbal.map((id) => bp.soal[id]).filter((s) => s.materi === 'bacaan').map((s) => s.stimulusId)).size === 1);
  cek('Setiap latol memuat satu bacaan utuh', bacaanLatol);
  const kataProduksi = semuaProduksi.map((s) => s.asal.kataUji).filter((x): x is string => !!x);
  cek('Kata uji tidak berulang di batch produksi', new Set(kataProduksi).size === kataProduksi.length, `${kataProduksi.length} kata`);
  let bocorProduksi = 0;
  for (const p of bp.paket) {
    const xs = p.soal.verbal.map((id) => bp.soal[id]).filter((s) => s.asal.kataUji);
    const kunci = new Map(xs.map((s) => [(s.opsi[s.kunci].teks ?? '').trim().toLowerCase(), s.asal.kataUji]));
    for (const s of xs) if (kunci.has(s.asal.kataUji!) && kunci.get(s.asal.kataUji!) !== s.asal.kataUji) bocorProduksi += 1;
  }
  cek('Kata uji tidak menjadi kunci soal lain dalam satu paket produksi', bocorProduksi === 0, `bocor ${bocorProduksi}`);
  let pasanganUlang = 0;
  const rapi = (t: string) => t.trim().toLowerCase().replace(/\s+/g, ' ');
  for (const p of bp.paket) {
    const xs = p.soal.verbal.map((id) => bp.soal[id]).filter((s) => s.materi === 'analogi');
    const stem = new Set(xs.flatMap((s) => (s.stem[1]?.t === 'p' ? [rapi(s.stem[1].teks.split('=')[0])] : [])));
    for (const s of xs) for (const o of s.opsi) if (stem.has(rapi(o.teks ?? ''))) pasanganUlang += 1;
  }
  cek('Pasangan analogi tidak muncul lagi sebagai opsi dalam satu paket', pasanganUlang === 0, `ulang ${pasanganUlang}`);
  const kunciAnalogiUlang = bp.paket.flatMap((p) => {
    const kunci = p.soal.verbal.map((id) => bp.soal[id]).filter((s) => s.materi === 'analogi').map((s) => rapi(s.opsi[s.kunci].teks ?? ''));
    return kunci.filter((k, i) => kunci.indexOf(k) !== i).map((k) => `${p.id} ${k}`);
  });
  cek('Kunci analogi tidak berulang dalam satu paket', kunciAnalogiUlang.length === 0, kunciAnalogiUlang.slice(0, 5).join('; '));
}

console.log(`RINGKASAN -> verify:rakit ${gagal === 0 ? 'lulus' : `gagal ${gagal}`}`);
if (gagal > 0) process.exit(1);
