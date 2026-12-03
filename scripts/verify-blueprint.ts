import { BLUEPRINT, jumlahPaketBatch, kebutuhanBatch, kuotaSubmateri, menitSubtes, periksaBlueprint, PROFIL_PRODUKSI, semuaMateri } from '../lib/blueprint';
import type { Blueprint } from '../lib/types';

let gagal = 0;
function cek(nama: string, lulus: boolean, rincian = '') {
  console.log(`${lulus ? 'LULUS' : 'GAGAL'}  ${nama}${rincian ? ` (${rincian})` : ''}`);
  if (!lulus) gagal += 1;
}

const masalah = periksaBlueprint(BLUEPRINT);
for (const m of masalah) console.log(`  - ${m}`);
cek('Blueprint sah', masalah.length === 0, `${masalah.length} masalah`);

const perSubtes = BLUEPRINT.subtes.map((s) => s.soal).join('/');
cek('Kuota per subtes 90/90/70', perSubtes === '90/90/70', perSubtes);
cek('Total 250 soal per paket', BLUEPRINT.soalPerPaket === 250);
const target = BLUEPRINT.soalPerPaket * BLUEPRINT.paketTarget;
cek('Target 5 paket = 1.250 soal', target === 1250, String(target));
cek('15 materi', semuaMateri().length === 15, String(semuaMateri().length));

const kebutuhan = (kode: string) => BLUEPRINT.subtes.find((s) => s.kode === kode)!.soal * BLUEPRINT.paketTarget;
cek('Kebutuhan Verbal 450', kebutuhan('verbal') === 450);
cek('Kebutuhan Kuantitatif 450', kebutuhan('kuantitatif') === 450);
cek('Kebutuhan Penalaran 350', kebutuhan('penalaran') === 350);

// Profil latol dan batch produksi.
const jumlah = (xs: { soal: number }[]) => xs.reduce((n, q) => n + q.soal, 0);
const latol = kuotaSubmateri({ profil: 'latol' });
cek('Latol 50 soal', jumlah(latol) === 50, String(jumlah(latol)));
cek('Latol per subtes 18/18/14', ['verbal', 'kuantitatif', 'penalaran'].map((k) => jumlah(latol.filter((q) => q.subtes === k))).join('/') === '18/18/14');
cek('Latol memakai satu bacaan pendek utuh', jumlah(latol.filter((q) => q.submateri === 'bacaan-pendek')) === 5 && !latol.some((q) => q.submateri === 'bacaan-panjang'));
cek('Latol memuat semua materi', semuaMateri().every((m) => latol.some((q) => q.materi === m.kode)));
const produksi = { profil: PROFIL_PRODUKSI, jumlahPaket: 0 };
cek('Batch produksi 15 paket', jumlahPaketBatch(produksi) === 15);
const butuh = kebutuhanBatch(produksi);
cek('Batch produksi 2.750 soal', jumlah(butuh) === 2750, String(jumlah(butuh)));
cek('Kebutuhan Verbal produksi 990', jumlah(butuh.filter((q) => q.sumber === 'ai')) === 990, String(jumlah(butuh.filter((q) => q.sumber === 'ai'))));
cek('Menit latol 36', BLUEPRINT.subtes.reduce((n, s) => n + menitSubtes('latol', s), 0) === 36);
cek('Menit tryout tetap 180', BLUEPRINT.subtes.reduce((n, s) => n + menitSubtes('tryout', s), 0) === 180);

// Pemeriksa harus benar-benar menolak data rusak.
function salinan(): Blueprint {
  return JSON.parse(JSON.stringify(BLUEPRINT));
}
const rusakKuota = salinan();
rusakKuota.subtes[0].materi[0].soal = 34;
cek('Menolak kuota materi yang salah', periksaBlueprint(rusakKuota).length > 0);

const rusakSub = salinan();
rusakSub.subtes[1].materi[0].submateri[0].soal = 8;
cek('Menolak rincian submateri yang salah', periksaBlueprint(rusakSub).length > 0);

const rusakRentang = salinan();
rusakRentang.subtes[2].materi[2].rentang = [32, 36];
cek('Menolak rentang nomor yang bergeser', periksaBlueprint(rusakRentang).length > 0);

const rusakLatol = salinan();
rusakLatol.profil.find((p) => p.kode === 'latol')!.kuota!['verbal/sinonim'] = 7;
cek('Menolak kuota latol yang jumlahnya salah', periksaBlueprint(rusakLatol).length > 0);

const rusakKode = salinan();
const kuotaRusak = rusakKode.profil.find((p) => p.kode === 'latol')!.kuota!;
kuotaRusak['verbal/tidak-ada'] = kuotaRusak['verbal/sinonim'];
delete kuotaRusak['verbal/sinonim'];
cek('Menolak kode materi latol yang tidak dikenal', periksaBlueprint(rusakKode).length > 0);

const rusakSusunan = salinan();
rusakSusunan.profil.find((p) => p.kode === PROFIL_PRODUKSI)!.susunan![1].profil = 'tidak-ada';
cek('Menolak susunan batch yang tidak dikenal', periksaBlueprint(rusakSusunan).length > 0);

const rusakTingkat = salinan();
rusakTingkat.tingkat.sulit = 25;
cek('Menolak sebaran tingkat selain 100', periksaBlueprint(rusakTingkat).length > 0);

console.log(`RINGKASAN -> verify:blueprint ${gagal === 0 ? 'lulus' : `gagal ${gagal}`}`);
if (gagal > 0) process.exit(1);
