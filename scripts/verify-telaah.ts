import { readFileSync } from 'node:fs';
import { BLUEPRINT } from '../lib/blueprint';
import { SKOR, skorSubtes, skorTotal } from '../lib/skor';
import { buatCadangan, uraiCadangan } from '../lib/simpan';
import { ambilSampel, JUMLAH_PER_MATERI, nilaiMateri, susunBerkas, type Keputusan } from '../lib/telaah';
import type { Batch, Soal, Stimulus } from '../lib/types';
import { SEMUA_FAMILI } from '../lib/variasi';
import { paragrafDirujuk } from '../lib/bacaan';

/** Telaah contoh, skor estimasi, dan cadangan workspace. */
let gagal = 0;
function cek(nama: string, lulus: boolean, rincian = '') {
  console.log(`${lulus ? 'LULUS' : 'GAGAL'}  ${nama}${rincian ? ` (${rincian})` : ''}`);
  if (!lulus) gagal += 1;
}

const baca = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as { soal: Soal[]; stimulus: Record<string, Stimulus> };
const setuju = baca('data/ai-disetujui.json');
const draf = baca('data/ai-draf.json');
const ai = [...setuju.soal, ...draf.soal.filter((s) => s.status === 'lolos-qc')];
const stok = { famili: SEMUA_FAMILI, ai, stimulus: { ...setuju.stimulus, ...draf.stimulus } };

const a = ambilSampel('P1', stok);
const jumlahMateri = BLUEPRINT.subtes.flatMap((s) => s.materi).length;
cek('Ada 15 materi', jumlahMateri === 15, String(jumlahMateri));
cek('Contoh 150 soal', a.length === jumlahMateri * JUMLAH_PER_MATERI, String(a.length));
cek('Setiap materi punya 10 contoh', BLUEPRINT.subtes.every((s) => s.materi.every((m) => a.filter((x) => x.subtes === s.kode && x.materi === m.kode).length === JUMLAH_PER_MATERI)));
cek('Tidak ada contoh kembar', new Set(a.map((s) => s.sidik)).size === a.length);
cek('Nomor contoh unik', new Set(a.map((s) => s.id)).size === a.length);
cek('Contoh deterministik', JSON.stringify(a.map((s) => s.sidik)) === JSON.stringify(ambilSampel('P1', stok).map((s) => s.sidik)));
const b = ambilSampel('P2', stok);
cek('Putaran kedua memakai contoh lain', a.filter((x) => x.sumber !== 'ai').filter((x) => b.some((y) => y.sidik === x.sidik)).length < 15);
const analogi = a.filter((s) => s.materi === 'analogi');
cek('Kedua bentuk Analogi ikut ditelaah', new Set(analogi.map((s) => s.submateri)).size === 2);
const bacaan = a.filter((s) => s.materi === 'bacaan');
cek('Kedua bentuk Bacaan ikut ditelaah', new Set(bacaan.map((s) => s.submateri)).size === 2);
cek('Soal bacaan punya teksnya', bacaan.every((s) => !!stok.stimulus[s.stimulusId!]));
cek('Contoh lokal tetap bisa ditelusuri asalnya', a.filter((s) => s.sumber !== 'ai').every((s) => !!s.asal.famili && !!s.asal.seed));

// Aturan kelulusan materi.
const pada = '2026-11-04';
const m = a.filter((s) => s.materi === 'hitung');
const isi = (n: number, salah = false): Record<string, Keputusan> => Object.fromEntries(m.map((s, i) => [s.id, { keputusan: i < n ? 'lolos' : 'tolak', ...(salah && i === 0 ? { kunciSalah: true } : {}), pada } as Keputusan]));
const nilai = (k: Record<string, Keputusan>) => nilaiMateri(a, k).find((x) => x.materi === 'hitung')!;
cek('10 lolos berarti lulus', nilai(isi(10)).status === 'lulus');
cek('9 lolos berarti lulus', nilai(isi(9)).status === 'lulus');
cek('8 lolos berarti gagal', nilai(isi(8)).status === 'gagal');
cek('9 lolos dengan kunci salah berarti gagal', nilai(isi(9, true)).status === 'gagal');
const sebagian = Object.fromEntries(Object.entries(isi(10)).slice(0, 4));
cek('Belum semua diputuskan berarti belum selesai', nilai(sebagian).status === 'belum');
cek('Kunci salah langsung menggagalkan', nilai({ [m[0].id]: { keputusan: 'tolak', kunciSalah: true, pada } }).status === 'gagal');
const berkas = susunBerkas('P1', 1, a, isi(10), pada);
cek('Berkas keputusan berisi keputusan yang dibuat', Object.keys(berkas.keputusan).length === 10 && berkas.keputusan[m[0].id].materi === 'hitung');

// Skor estimasi: angka pembanding dari PRD F9.
const dekat = (x: number, y: number, t = 0.6) => Math.abs(x - y) <= t;
const nol = skorTotal({ verbal: 0, kuantitatif: 0, penalaran: 0 });
const penuh = skorTotal({ verbal: 90, kuantitatif: 90, penalaran: 70 });
cek('Total terendah sekitar 244', dekat(nol.total, 244), nol.total.toFixed(1));
cek('Total tertinggi sekitar 771', dekat(penuh.total, 771), penuh.total.toFixed(1));
cek('Kuantitatif penuh sekitar 73', dekat(penuh.subtes.kuantitatif, 73), penuh.subtes.kuantitatif.toFixed(1));
cek('Skor dibatasi 20', nol.subtes.verbal === 20, String(nol.subtes.verbal));
cek('Skor dibatasi 80', penuh.subtes.penalaran === 80, String(penuh.subtes.penalaran));
cek('Skor rata-rata tepat 50', dekat(skorSubtes(SKOR.subtes.verbal.mu, SKOR.subtes.verbal), 50, 1e-9));
cek('Skor berlabel estimasi', /estimasi/i.test(SKOR.label) && /belum dikonfirmasi/i.test(SKOR.label));

// Cadangan workspace.
const contoh = { id: 'x', paket: [], soal: {}, stimulus: {}, pengaturan: {}, laporan: { kurang: [], catatan: [] } } as unknown as Batch;
cek('Cadangan bisa dibaca kembali', uraiCadangan(JSON.stringify(buatCadangan([contoh]))).length === 1);
let tolak = false;
try { uraiCadangan('{"jenis":"lain"}'); } catch { tolak = true; }
cek('Berkas lain ditolak saat pemulihan', tolak);

// Sorotan paragraf pada bacaan.
const r = paragrafDirujuk({ stem: [{ t: 'p', teks: 'Menurut paragraf 5, apa ...' }], pembahasan: [{ t: 'p', teks: '**Jawaban:** A. Paragraf 30' }, { t: 'p', teks: 'Paragraf 8 dan 9 membahas. Lihat paragraf 12, 13, dan 14.' }, { t: 'p', teks: '**Pembahasan Opsi Lain:**' }, { t: 'p', teks: 'B. Dibahas pada paragraf 20.' }] });
cek('Nomor paragraf terbaca, tanpa paragraf pada alasan pengecoh', [5, 8, 9, 12, 13, 14].every((n) => r.has(n)) && r.size === 6, [...r].join());

console.log(`RINGKASAN -> verify:telaah ${gagal === 0 ? 'lulus' : `gagal ${gagal}`}`);
if (gagal > 0) process.exit(1);
