import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BLUEPRINT } from '../lib/blueprint';
import { fnv1a, kataUjiDipakai, kemiripan, normalisasi, potongan } from '../lib/kemiripan';
import type { IndeksFr, SidikFr, StatusAuditFr } from '../lib/types';

const AKAR = process.cwd();
const baca = <T,>(jalur: string): T => JSON.parse(readFileSync(join(AKAR, jalur), 'utf8')) as T;

let gagal = 0;
function cek(nama: string, lulus: boolean, rincian = '') {
  console.log(`${lulus ? 'LULUS' : 'GAGAL'}  ${nama}${rincian ? ` (${rincian})` : ''}`);
  if (!lulus) gagal += 1;
}

const indeks = baca<IndeksFr>('data/fr-indeks.json');
const sidik = baca<SidikFr>('data/fr-sidik.json');

cek('Indeks memuat 250 soal', indeks.entri.length === 250 && indeks.jumlah === 250, String(indeks.entri.length));

for (const s of BLUEPRINT.subtes) {
  const baris = indeks.entri.filter((e) => e.subtes === s.kode);
  const nomor = baris.map((e) => e.nomor).sort((a, b) => a - b);
  const urut = nomor.every((n, i) => n === i + 1);
  cek(`${s.nama}: ${s.soal} soal, nomor berurutan`, baris.length === s.soal && urut, String(baris.length));
}

// Verbal dan Penalaran di FR memang sama dengan kuota blueprint.
for (const kode of ['verbal', 'penalaran'] as const) {
  const s = BLUEPRINT.subtes.find((x) => x.kode === kode)!;
  for (const m of s.materi) {
    const n = indeks.entri.filter((e) => e.subtes === kode && e.materi === m.nama).length;
    cek(`${s.nama} ${m.nama}: ${m.soal} soal`, n === m.soal, String(n));
  }
}

// Kuantitatif FR memang berbeda dari kuota kurikulum (PRD 5.3), jadi dibandingkan dengan angka FR.
const fakta: Record<string, number> = { 'Hitung Menghitung': 26, 'Deret Bilangan': 25, 'Komparasi Kuantitatif': 23, 'Soal Cerita': 16 };
for (const [materi, n] of Object.entries(fakta)) {
  const dapat = indeks.entri.filter((e) => e.subtes === 'kuantitatif' && e.materi === materi).length;
  cek(`Kuantitatif ${materi}: ${n} soal di FR`, dapat === n, String(dapat));
}

const nama = new Set(BLUEPRINT.subtes.flatMap((s) => s.materi.map((m) => m.nama)));
cek('Semua label materi ternormalisasi', indeks.entri.every((e) => nama.has(e.materi)));

const statusSah: StatusAuditFr[] = ['ok', 'kunci-janggal', 'tanpa-kunci', 'perlu-cek'];
cek('Status audit sah', indeks.entri.every((e) => statusSah.includes(e.status)));
cek('Status bermasalah selalu punya catatan', indeks.entri.every((e) => e.status === 'ok' || Boolean(e.catatan)));
const hitung = statusSah.map((st) => indeks.entri.filter((e) => e.status === st).length);
cek('Ringkasan cocok dengan isi', statusSah.every((st, i) => indeks.ringkasan[st] === hitung[i]), hitung.join('/'));

const kunciTerlarang = ['stem', 'opsi', 'pembahasan', 'teks', 'bacaan', 'kataUji'];
cek('Indeks tidak punya kolom teks soal', indeks.entri.every((e) => kunciTerlarang.every((k) => !(k in e))));
cek('Sidik berisi bilangan saja', sidik.potongan.every((n) => Number.isInteger(n)) && sidik.kataUji.every((n) => Number.isInteger(n)));

const jalurSoal = join(AKAR, 'references/fr/soal.json');
if (!existsSync(jalurSoal)) {
  console.log('LEWATI references/fr/soal.json tidak ada, cek kebocoran dan kecocokan hash dilewati.');
} else {
  type SoalFr = { subtes: string; nomor: number; materi: string; submateri: string | null; stem: string; opsi: string[]; kataUji: string | null; teksSidik: string };
  const soal = JSON.parse(readFileSync(jalurSoal, 'utf8')) as SoalFr[];

  // Kebocoran: potongan delapan kata dari teks FR tidak boleh muncul di data/ dan public/.
  const berkas: string[] = [];
  const telusuri = (folder: string) => {
    if (!existsSync(folder)) return;
    for (const nama of readdirSync(folder)) {
      const jalur = join(folder, nama);
      if (statSync(jalur).isDirectory()) telusuri(jalur);
      else if (/\.(json|txt|md|csv|html|js|ts)$/.test(nama)) berkas.push(jalur);
    }
  };
  telusuri(join(AKAR, 'data'));
  telusuri(join(AKAR, 'public'));
  const isiBerkas = berkas.map((b) => normalisasi(readFileSync(b, 'utf8')).join(' '));
  const contoh = soal
    .map((s) => normalisasi(s.stem))
    .filter((k) => k.length >= 20)
    .map((k) => k.slice(10, 18).join(' '));
  const bocor = contoh.filter((c) => isiBerkas.some((t) => t.includes(c)));
  cek('Tidak ada teks FR di data/ dan public/', bocor.length === 0, `${contoh.length} contoh, ${berkas.length} berkas, bocor ${bocor.length}`);

  // Hash Python dan TypeScript harus sama.
  const himpunan = new Set(sidik.potongan);
  const kata = new Set(sidik.kataUji);
  const salah = soal.filter((s) => potongan(s.teksSidik).some((h) => !himpunan.has(h)));
  cek('Hash Python sama dengan TypeScript', salah.length === 0, `tidak cocok ${salah.length}`);

  const hitungSub = (materi: string, sub: string) => soal.filter((s) => s.materi === materi && s.submateri === sub).length;
  cek('Analogi FR 13 lengkapi dan 12 pasangan', hitungSub('Analogi', 'Lengkapi pasangan') === 13 && hitungSub('Analogi', 'Pilih pasangan') === 12);
  cek('Bacaan FR 5 pendek dan 10 panjang', hitungSub('Pemahaman Bacaan', 'Bacaan pendek') === 5 && hitungSub('Pemahaman Bacaan', 'Bacaan panjang') === 10);
  cek('Silogisme FR 5 + 5 + 5', ['Logika Kuantor', 'Bentuk Ekuivalen dan Ingkaran', 'Periksa Kebenaran'].every((x) => hitungSub('Verbal Silogisme', x) === 5));

  const adaKata = soal.filter((s) => s.kataUji);
  cek('Semua kata uji FR dikenali', adaKata.every((s) => kataUjiDipakai(s.kataUji!, kata)), String(adaKata.length));
  cek('Kata umum tidak dianggap kata uji FR', !kataUjiDipakai('rumah', kata) && fnv1a('rumah') > 0);

  const panjang = soal.find((s) => normalisasi(s.stem).length > 200)!;
  cek('Bacaan FR terdeteksi sangat mirip', kemiripan(panjang.stem, himpunan) > 0.9, kemiripan(panjang.stem, himpunan).toFixed(3));
  const baru = 'Hutan mangrove tumbuh di wilayah pasang surut yang berlumpur dan miskin oksigen sehingga tidak banyak tumbuhan mampu bertahan di sana.';
  cek('Teks baru tidak dianggap mirip', kemiripan(baru, himpunan) < 0.05, kemiripan(baru, himpunan).toFixed(3));
}

console.log(`RINGKASAN -> verify:fr ${gagal === 0 ? 'lulus' : `gagal ${gagal}`}`);
if (gagal > 0) process.exit(1);
