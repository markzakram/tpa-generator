import { readFileSync } from 'node:fs';
import { susunKosakata, type DataKosakata } from '../lib/ai/kosakata';
import { biayaPakai, modelTiruan, type Model } from '../lib/ai/model';
import { buatKelompok, qcDraf, setujui, siapOtomatis, terapkanKeputusan, type Simpanan } from '../lib/ai/pipa';
import { promptPenjawab, promptTugas } from '../lib/ai/prompt';
import { cekEyd, qcLokal, type KonteksQc } from '../lib/ai/qc';
import { rencanaVerbal, susunPermintaan } from '../lib/ai/rencana';
import { ambilSampelSimulasi, jalankanSimulasi, promptAwam, ringkasSimulasi, soalBermasalah } from '../lib/ai/simulasi';
import { keSoal, rapikanOpsi, rapikanStem, tataPembahasan, type KeluaranKelompok } from '../lib/ai/skema';
import { BLUEPRINT } from '../lib/blueprint';
import { fnv1a } from '../lib/kemiripan';
import { auditBatch, buatBatch } from '../lib/perakit';
import type { Blok, Soal, SidikFr } from '../lib/types';
import { SEMUA_FAMILI } from '../lib/variasi';

/** Menguji alur Verbal dari ujung ke ujung dengan model tiruan, tanpa API dan tanpa menulis ke data/. */
let gagal = 0;
function cek(nama: string, lulus: boolean, rincian = '') {
  console.log(`${lulus ? 'LULUS' : 'GAGAL'}  ${nama}${rincian ? ` (${rincian})` : ''}`);
  if (!lulus) gagal += 1;
}

const fr = JSON.parse(readFileSync('data/fr-sidik.json', 'utf8')) as SidikFr;
const kamusUji = susunKosakata({
  sinonim: [{ kata: 'lampai', kelas: 'a', freq: 1, tingkat: 'sulit', arti: 'ramping; langsing', kunci: ['ramping'], semua: ['ramping', 'langsing'] }],
  antonim: [{ kata: 'absurd', kelas: 'a', freq: 1, tingkat: 'sulit', arti: 'tidak masuk akal', kunci: ['logis'], semua: ['logis', 'masuk akal'] }],
  lema: ['lampai', 'ramping', 'langsing', 'absurd', 'logis', 'kasar', 'tinggi', 'rendah', 'besar', 'kecil'],
  makna: { lampai: 'ramping; langsing; panjang', absurd: 'tidak masuk akal; mustahil' },
} satisfies DataKosakata);
const konteks: KonteksQc = { sidikFr: new Set(fr.potongan), kataUjiFr: new Set(fr.kataUji) };

// --- Rencana ---------------------------------------------------------------------------------
const rencana = rencanaVerbal([]);
cek('Rencana mencakup semua kuota Verbal', rencana.length === 6, String(rencana.length));
const kebutuhan = rencana.reduce((a, r) => a + r.kebutuhan, 0);
const target = rencana.reduce((a, r) => a + r.target, 0);
cek('Kebutuhan 10 tryout + 5 latol 990 soal', kebutuhan === 990, String(kebutuhan));
cek('Target sekitar 1.090 soal', target >= 1085 && target <= 1100, String(target));
cek('Target bacaan kelipatan ukuran kelompok', rencana.filter((r) => r.materi === 'bacaan').every((r) => r.target % (r.submateri === 'bacaan-pendek' ? 5 : 10) === 0));
const pilot = susunPermintaan(rencana, { seed: 'UJI', pilot: true, ada: [] });
const soalPilot = pilot.reduce((a, r) => a + r.butir.length, 0);
cek('Pilot sesuai rencana', soalPilot === 75, `${soalPilot} soal, ${pilot.length} panggilan`);
const bentuk = pilot.filter((r) => r.materi === 'analogi');
cek('Analogi memuat dua bentuk', new Set(bentuk.map((r) => r.submateri)).size === 2);
cek('Prompt tidak memuat kunci atau teks FR', pilot.every((r) => !/SOAL \d+ \\\[/.test(promptTugas(r))));
const penuh = susunPermintaan(rencana, { seed: 'UJI', ada: [] });
cek('Rencana penuh memenuhi target', penuh.reduce((a, r) => a + r.butir.length, 0) === target);

// --- Alur tiruan -----------------------------------------------------------------------------
async function main() {
  const model = modelTiruan();
  const draf: Simpanan = { soal: [], stimulus: {} };
  for (const r of pilot) {
    const h = await buatKelompok(model, r, 'high');
    if (h.masalah.length) cek(`Kelompok ${r.submateri ?? r.materi} tanpa masalah struktur`, false, h.masalah.join('; '));
    draf.soal.push(...h.soal);
    Object.assign(draf.stimulus, h.stimulus);
  }
  cek('Model tiruan menghasilkan semua soal', draf.soal.length === soalPilot, String(draf.soal.length));
  cek('Semua draf berstatus draf-ai', draf.soal.every((s) => s.status === 'draf-ai'));
  cek('Posisi kunci beragam', new Set(draf.soal.map((s) => s.kunci)).size === 5);

  const q = await qcDraf(model, draf, { soal: [], stimulus: {} }, konteks);
  const alasan = [...new Set(draf.soal.filter((s) => s.status === 'ditolak').flatMap((s) => s.asal.qc?.masalah ?? []).map((x) => x.replace(/\d+/g, '#')))];
  cek('QC meloloskan soal tiruan yang sah', q.tolak === 0, alasan.slice(0, 3).join(' | '));
  cek('Biaya tercatat', biayaPakai(q.pakai) > 0);

  // Penjawab buta tidak boleh melihat kunci dan alasan.
  const contoh = draf.soal[0];
  const prompt = promptPenjawab(undefined, [contoh]);
  cek('Prompt penjawab buta tanpa kunci dan pembahasan', !/Konsep|Jawaban:|Alasan tiruan/.test(prompt));

  // --- Penjawab buta menolak kunci yang salah --------------------------------------------------
  const tiruanSalah: Model = { nama: 'salah', panggil: async (p) => ({ json: { jawaban: [...p.pengguna.matchAll(/^Soal (\d+):/gm)].map((m) => ({ nomor: Number(m[1]), jawaban: 'A', yakin: true })) }, pakai: { input: 1, output: 1, cacheTulis: 0, cacheBaca: 0 } }) };
  const salah: Simpanan = { soal: draf.soal.filter((s) => s.kunci !== 0 && !s.stimulusId).slice(0, 3).map((s) => ({ ...s, status: 'draf-ai' as const, id: `${s.id}-x`, asal: { ...s.asal } })), stimulus: {} };
  const qs = await qcDraf(tiruanSalah, salah, { soal: [], stimulus: {} }, {});
  cek('Jawaban penjawab buta yang beda dari kunci ditolak', qs.tolak === salah.soal.length, `${qs.tolak}/${salah.soal.length}`);

  const tiruanRagu: Model = { nama: 'ragu', panggil: async (p) => ({ json: { jawaban: [...p.pengguna.matchAll(/^Soal (\d+):[\s\S]*?(?=^Soal |$(?![\s\S]))/gm)].map((m) => ({ nomor: Number(m[1]), jawaban: /([A-E])\. [^\n]*KUNCITIRUAN/.exec(m[0])?.[1] ?? 'A', yakin: false })) }, pakai: { input: 1, output: 1, cacheTulis: 0, cacheBaca: 0 } }) };
  const ragu: Simpanan = { soal: [{ ...draf.soal[0], status: 'draf-ai', id: 'ragu-1', asal: { ...draf.soal[0].asal } }], stimulus: {} };
  const qr = await qcDraf(tiruanRagu, ragu, { soal: [], stimulus: {} }, {});
  cek('Penjawab buta yang ragu membuat soal ditolak', qr.tolak === 1);

  // --- QC lokal menolak kerusakan ---------------------------------------------------------------
  const dasar = (materi: 'sinonim' | 'antonim', kata: string, jawaban: string, pengecoh: string[]): Soal => keSoal({ bacaan: { judul: '', topik: '', paragraf: [] }, soal: [{ materi, submateri: '', tingkat: 'sulit', kata_uji: kata, hubungan: '', stem: '', jawaban, pengecoh: pengecoh.map((teks) => ({ teks, alasan: `Makna ${teks} berbeda.` })), pembahasan: { konsep: 'Makna kata.', kata_kunci: 'kata', langkah: ['Cari makna.'], jebakan: '', cara_cepat: '' } }] }, { model: 'uji', dibuat: '2026-11-04' }).soal[0];
  const k2: KonteksQc = { ...konteks, kamus: kamusUji };
  cek('Sinonim sah lolos', qcLokal(dasar('sinonim', 'lampai', 'ramping', ['kasar', 'tinggi', 'rendah', 'besar']), undefined, k2).masalah.length === 0, qcLokal(dasar('sinonim', 'lampai', 'ramping', ['kasar', 'tinggi', 'rendah', 'besar']), undefined, k2).masalah.join('; '));
  cek('Kunci di luar makna KBBI ditolak', qcLokal(dasar('sinonim', 'lampai', 'besar', ['kasar', 'tinggi', 'rendah', 'kecil']), undefined, k2).masalah.some((x) => x.includes('tidak didukung')));
  cek('Pengecoh yang juga benar ditolak', qcLokal(dasar('sinonim', 'lampai', 'ramping', ['langsing', 'tinggi', 'rendah', 'besar']), undefined, k2).masalah.some((x) => x.includes('juga benar')));
  cek('Kata di luar KBBI ditolak', qcLokal(dasar('sinonim', 'zzzqqq', 'halus', ['kasar', 'tinggi', 'rendah', 'besar']), undefined, k2).masalah.some((x) => x.includes('tidak ada di KBBI')));
  const frUji = new Set([fnv1a('lampai')]);
  cek('Kata uji FR ditolak', qcLokal(dasar('sinonim', 'lampai', 'ramping', ['kasar', 'tinggi', 'rendah', 'besar']), undefined, { ...k2, kataUjiFr: frUji }).masalah.some((x) => x.includes('dipakai FR')));
  const opsiKembar = dasar('sinonim', 'lampai', 'ramping', ['kasar', 'kasar', 'rendah', 'besar']);
  cek('Opsi kembar ditolak', qcLokal(opsiKembar, undefined, k2).masalah.some((x) => x.includes('kembar')));
  const sebutHuruf = dasar('sinonim', 'lampai', 'ramping', ['kasar', 'tinggi', 'rendah', 'besar']);
  sebutHuruf.pembahasan = [...sebutHuruf.pembahasan, { t: 'p', teks: 'Jadi opsi B benar.' } as Blok];
  cek('Pembahasan yang menyebut huruf ditolak', qcLokal(sebutHuruf, undefined, k2).masalah.some((x) => x.includes('huruf opsi')));
  const panjang = dasar('sinonim', 'lampai', 'ramping', ['kasar', 'tinggi', 'rendah', 'besar']);
  panjang.opsi[panjang.kunci].teks = 'ramping dan langsing sekali pada semua keadaan yang berbeda beda';
  cek('Kunci jauh lebih panjang ditolak', qcLokal(panjang, undefined, k2).masalah.some((x) => x.includes('tertebak')));
  cek('EYD menemukan kata tidak baku', cekEyd('Resiko dan aktifitas  ini.').length === 3, cekEyd('Resiko dan aktifitas  ini.').join('; '));

  const analogiSalah = keSoal({ bacaan: { judul: '', topik: '', paragraf: [] }, soal: [{ materi: 'analogi', submateri: 'pilih-pasangan', tingkat: 'mudah', kata_uji: '', hubungan: 'alat', stem: 'PALU : PAKU = Obeng : ...', jawaban: 'sekrup', pengecoh: [1, 2, 3, 4].map((n) => ({ teks: `kata${n}`, alasan: 'Salah.' })), pembahasan: { konsep: 'K.', kata_kunci: '', langkah: ['L.'], jebakan: '', cara_cepat: '' } }] }, { model: 'uji', dibuat: '' }).soal[0];
  cek('Bentuk analogi yang salah ditolak', qcLokal(analogiSalah, undefined, {}).masalah.some((x) => x.includes('pilih pasangan')));

  // --- Kata uji dan bacaan tidak berulang --------------------------------------------------------
  const a = dasar('sinonim', 'lampai', 'ramping', ['kasar', 'tinggi', 'rendah', 'besar']);
  const b = dasar('sinonim', 'lampai', 'langsing', ['kasar', 'tinggi', 'rendah', 'besar']);
  const dobel: Simpanan = { soal: [a, b], stimulus: {} };
  await qcDraf(null, dobel, { soal: [], stimulus: {} }, k2);
  cek('Kata uji yang sama ditolak', dobel.soal.filter((s) => s.status === 'ditolak').length === 1, `${dobel.soal.filter((s) => s.status === 'ditolak').length} ditolak`);
  cek('Tanpa penjawab buta, cocok tetap null', dobel.soal[0].asal.qc?.cocok === null);
  cek('Tanpa penjawab buta, soal belum siap disetujui', !siapOtomatis(dobel.soal[0]));

  // --- Satu soal bacaan gagal, seluruh bacaan ditahan ---------------------------------------------
  const sid = Object.keys(draf.stimulus)[0];
  const sebacaan = draf.soal.filter((s) => s.stimulusId === sid);
  const satuGagal: Simpanan = {
    soal: sebacaan.map((s, i) => ({ ...s, id: `b${i}`, status: 'draf-ai' as const, asal: { ...s.asal }, opsi: i === 0 ? s.opsi.map((o) => ({ ...o, teks: 'sama' })) : s.opsi })),
    stimulus: { [sid]: draf.stimulus[sid] },
  };
  await qcDraf(model, satuGagal, { soal: [], stimulus: {} }, {});
  cek('Satu soal gagal menolak seluruh bacaan', satuGagal.soal.every((s) => s.status === 'ditolak'));

  // Bacaan yang kuncinya hampir selalu opsi terpanjang ditolak.
  const terpanjang: Simpanan = {
    soal: sebacaan.map((s, i) => ({ ...s, id: `p${i}`, status: 'draf-ai' as const, asal: { ...s.asal }, opsi: s.opsi.map((o, j) => ({ ...o, teks: j === s.kunci ? `${o.teks} ditambah keterangan` : o.teks })) })),
    stimulus: { [sid]: draf.stimulus[sid] },
  };
  await qcDraf(null, terpanjang, { soal: [], stimulus: {} }, {});
  cek('Bacaan dengan kunci selalu terpanjang ditolak', terpanjang.soal.every((s) => s.status === 'ditolak' && s.asal.qc!.masalah.some((m) => m.includes('terpanjang'))));

  // --- Penyetujuan dan perakitan ------------------------------------------------------------------
  const setuju: Simpanan = { soal: [], stimulus: {} };
  const jumlahAwal = draf.soal.length;
  const pindah = setujui(draf, setuju, siapOtomatis);
  cek('Soal lolos QC pindah ke disetujui', pindah.pindah === jumlahAwal && draf.soal.length === 0, `${pindah.pindah}/${jumlahAwal}`);
  cek('Teks bacaan ikut pindah', setuju.soal.filter((s) => s.stimulusId).every((s) => !!setuju.stimulus[s.stimulusId!]));

  const b1 = buatBatch(
    { profil: 'latihan-bebas', jumlahPaket: 1, seed: 'UJI-AI', tingkat: BLUEPRINT.tingkat, kuotaBebas: { 'verbal/sinonim': 6, 'verbal/antonim': 6, 'verbal/analogi': 8, 'verbal/bacaan': 15 } },
    { famili: SEMUA_FAMILI, ai: setuju.soal, stimulus: setuju.stimulus },
    '2026-11-04T00:00:00Z',
  );
  const verbal = Object.values(b1.soal).filter((s) => s.subtes === 'verbal');
  cek('Perakit memakai soal AI', verbal.length === 35, `${verbal.length} soal, kurang ${JSON.stringify(b1.laporan.kurang)}`);
  cek('Tidak ada kembar', auditBatch(b1).kembar.length === 0);
  const bacaanTerpakai = new Map<string, number>();
  for (const s of verbal) if (s.stimulusId) bacaanTerpakai.set(s.stimulusId, (bacaanTerpakai.get(s.stimulusId) ?? 0) + 1);
  cek('Bacaan dipakai utuh', [...bacaanTerpakai.values()].sort().join() === '10,5', [...bacaanTerpakai.values()].join());

  // Setelah kunci dipindah, huruf pada pembahasan harus ikut benar.
  let hurufSalah = 0;
  for (const s of verbal) {
    const baris = s.pembahasan.flatMap((x) => (x.t === 'p' ? [x.teks] : []));
    const jawab = baris.find((x) => x.startsWith('**Jawaban:**')) ?? '';
    if (!jawab.startsWith(`**Jawaban:** ${'ABCDE'[s.kunci]}. ${s.opsi[s.kunci].teks}`)) hurufSalah += 1;
    s.opsi.forEach((o, i) => { if (i !== s.kunci && !baris.includes(`${'ABCDE'[i]}. ${o.alasan}`)) hurufSalah += 1; });
    if (baris.some((x) => x.startsWith(`${'ABCDE'[s.kunci]}. `))) hurufSalah += 1;
  }
  cek('Huruf pada pembahasan mengikuti posisi opsi baru', hurufSalah === 0, `salah ${hurufSalah}`);
  const u = verbal[0];
  cek('Menata pembahasan dua kali tetap sama', JSON.stringify(tataPembahasan(u)) === JSON.stringify(u.pembahasan));

  // Keputusan penelaah.
  const satu = setuju.soal[0].id;
  const dua = setuju.soal.find((s) => !s.stimulusId && s.id !== satu)!.id;
  const hk = terapkanKeputusan(draf, setuju, {
    [satu]: { keputusan: 'lolos', pada: '2026-11-04' },
    [dua]: { keputusan: 'tolak', catatan: 'Kunci salah.', pada: '2026-11-04' },
  });
  cek('Keputusan telaah tercatat', hk.dicatat === 2 && hk.ditarik === 1);
  cek('Soal yang ditolak penelaah keluar dari stok', !setuju.soal.some((s) => s.id === dua) && draf.soal.some((s) => s.id === dua && s.status === 'ditolak'));

  // Simulasi peserta.
  const sampelSim = ambilSampelSimulasi(setuju.soal, 'UJI', 6);
  cek('Sampel simulasi mencakup semua materi', new Set(sampelSim.map((s) => s.materi)).size === 4, `${sampelSim.length} soal`);
  const bacaanSim = new Map<string, number>();
  for (const s of sampelSim) if (s.stimulusId) bacaanSim.set(s.stimulusId, (bacaanSim.get(s.stimulusId) ?? 0) + 1);
  cek('Bacaan pada simulasi diambil utuh', [...bacaanSim.values()].every((n) => n === 5 || n === 10));
  const contohKosakata = sampelSim.find((s) => s.materi === 'sinonim')!;
  const pa = promptAwam([contohKosakata]);
  cek('Peserta awam tidak melihat kata uji', !pa.includes((contohKosakata.asal.kataUji ?? '').toUpperCase()) && !/Konsep|Alasan tiruan/.test(pa));
  const contohBacaan = sampelSim.find((s) => s.stimulusId)!;
  cek('Peserta awam tidak melihat bacaan', !promptAwam([contohBacaan]).includes('kata1'));
  const sim = await jalankanSimulasi(model, sampelSim, setuju.stimulus);
  cek('Simulasi menjawab semua soal untuk ketiga peran', sim.baris.every((b) => b.jawaban.awam && b.jawaban.menengah && b.jawaban.mahir) && sim.gagal === 0);
  cek('Ringkasan simulasi menghitung persentase', ringkasSimulasi(sim.baris).every((r) => r.mahir === 1 && r.n > 0));
  const salahSim = sim.baris.map((b, i) => (i === 0 ? { ...b, jawaban: { ...b.jawaban, mahir: { huruf: b.kunci === 'A' ? 'B' : 'A', yakin: true } } } : i === 1 ? { ...b, jawaban: { ...b.jawaban, mahir: { huruf: b.kunci, yakin: false } } } : b));
  cek('Peserta mahir yang keliru atau ragu ditandai', soalBermasalah(salahSim).length === 2);

  // Rencana memperhitungkan yang sudah ada.
  const rencana2 = rencanaVerbal(setuju.soal);
  cek('Sisa rencana berkurang setelah ada stok', rencana2.reduce((a2, r) => a2 + r.sisa, 0) < target);

  // Temuan telaah: "vitamin D" pernah berubah menjadi "vitamin d" karena semua huruf dikecilkan.
  const opsiRapi = rapikanOpsi('pilih-pasangan', ['kekurangan vitamin D : rakhitis', 'DNA : gen', 'TUKANG KAYU : PALU']);
  cek('Penyeragaman opsi mempertahankan huruf kapital bermakna', opsiRapi[0] === 'Kekurangan vitamin D : Rakhitis' && opsiRapi[1] === 'DNA : Gen' && opsiRapi[2] === 'Tukang kayu : Palu', opsiRapi.join(' | '));
  const stemRapi = rapikanStem('analogi', 'lengkapi-pasangan', 'garam : asin = vitamin D : ...');
  cek('Penyeragaman stem mempertahankan huruf kapital bermakna', stemRapi === 'GARAM : ASIN = Vitamin D : ...', stemRapi);

  console.log(`RINGKASAN -> verify:ai ${gagal === 0 ? 'lulus' : `gagal ${gagal}`}`);
  if (gagal > 0) process.exit(1);
}

main().catch((e) => {
  console.error(`GAGAL -> ${(e as Error).stack}`);
  process.exit(1);
});
