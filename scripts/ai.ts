/**
 * Pengisi AI untuk subtes Verbal.
 *
 *   npm run ai -- status                         ringkasan sasaran, draf, dan soal disetujui
 *   npm run ai -- cek                            memeriksa kunci API dan model, tanpa biaya
 *   npm run ai -- biaya [--pilot]                perkiraan biaya sebelum memanggil API
 *   npm run ai -- buat [--pilot] [--materi sinonim,antonim] [--maks 10] [--paralel 3] [--batas-biaya 25] [--effort high|medium|low] [--tiruan]
 *   npm run ai -- buat --batch [--pilot]         mengirim lewat Message Batches, setengah harga
 *   npm run ai -- ambil                          mengambil hasil Message Batches yang sudah selesai
 *   npm run ai -- qc [--tanpa-buta] [--berkas] [--ulang] [--tiruan]    QC otomatis untuk draf baru
 *   npm run ai -- buta                           menulis soal tanpa kunci untuk penjawab buta tanpa API
 *   npm run ai -- setujui [--otomatis] [--izinkan-tanpa-buta]  memindahkan soal lolos QC ke data/ai-disetujui.json
 *   npm run ai -- simulasi [--per-materi 30]     simulasi peserta awam, menengah, dan mahir pada sampel soal disetujui
 *   npm run ai -- impor <keputusan.json>         menerapkan keputusan dari menu Telaah contoh
 *   npm run ai -- sesi [--pilot]                 menulis tugas ke references/ai/sesi tanpa API
 *   npm run ai -- tempel [folder]                membaca jawaban .json di folder itu menjadi draf
 *
 * Kunci API dibaca dari ANTHROPIC_API_KEY atau .env.local di akar proyek. Berkas itu tidak ikut git.
 * Dengan --tiruan, data ditulis ke references/ai/tiruan dan tidak pernah ke data/.
 */
import fs from 'node:fs';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { susunKosakata, type DataKosakata, type Kosakata } from '../lib/ai/kosakata';
import { bacaPesan, biayaPakai, HARGA, MODEL, modelBerkas, modelClaude, modelTiruan, namaButa, nolPakai, paramPesan, tambahPakai, type Pemakaian } from '../lib/ai/model';
import { buatKelompok, panggilanBuat, qcDraf, setujui, siapOtomatis, terapkanKeputusan, type Keputusan, type Simpanan } from '../lib/ai/pipa';
import { PENJAWAB_SISTEM, promptPenjawab, promptTugas, SISTEM, type Permintaan } from '../lib/ai/prompt';
import { daftarHindari, FAKTOR_CADANGAN, rencanaVerbal, susunPermintaan } from '../lib/ai/rencana';
import { ambilSampelSimulasi, jalankanSimulasi, ringkasSimulasi, soalBermasalah } from '../lib/ai/simulasi';
import { keSoal, SKEMA_KELOMPOK, type KeluaranKelompok } from '../lib/ai/skema';
import type { KonteksQc } from '../lib/ai/qc';
import type { SidikFr } from '../lib/types';

const AKAR = path.resolve(__dirname, '..');
const ENV = path.join(AKAR, '.env.local');
if (fs.existsSync(ENV)) process.loadEnvFile(ENV);

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const ada = (n: string) => process.argv.includes(`--${n}`);
const perintah = process.argv[2] ?? 'status';
const TIRUAN = ada('tiruan');
const EFFORT = (arg('effort') ?? 'high') as 'low' | 'medium' | 'high';
if (!['low', 'medium', 'high'].includes(EFFORT)) throw new Error('--effort harus low, medium, atau high');

const DATA = TIRUAN ? path.join(AKAR, 'references', 'ai', 'tiruan') : path.join(AKAR, 'data');
const LOG = path.join(AKAR, 'references', 'ai', TIRUAN ? 'log-tiruan.jsonl' : 'log.jsonl');
const SESI = path.join(AKAR, 'references', 'ai', 'sesi');
const BUTA = path.join(SESI, 'buta');
const BATCH = path.join(AKAR, 'references', 'ai', 'batch');
const berkas = (n: string) => path.join(DATA, n);
const baca = (n: string): Simpanan => (fs.existsSync(berkas(n)) ? JSON.parse(fs.readFileSync(berkas(n), 'utf8')) : { soal: [], stimulus: {} });
const tulis = (n: string, d: Simpanan) => { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(berkas(n), JSON.stringify(d)); };
const catat = (x: object) => { fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.appendFileSync(LOG, `${JSON.stringify({ pada: new Date().toISOString(), ...x })}\n`); };
const usd = (n: number) => `US$${n.toFixed(2)}`;

const klien = () => {
  if (!process.env.ANTHROPIC_API_KEY?.trim() && !process.env.ANTHROPIC_AUTH_TOKEN?.trim()) {
    throw new Error(`ANTHROPIC_API_KEY belum diisi. Tulis baris ANTHROPIC_API_KEY=<kunci> di ${ENV}, lalu ulangi. Tanpa kunci, pakai: npm run ai -- sesi`);
  }
  return new Anthropic();
};

function muatKamus(): Kosakata | undefined {
  const f = path.join(AKAR, 'references', 'ai', 'kosakata.json');
  if (!fs.existsSync(f)) return undefined;
  return susunKosakata(JSON.parse(fs.readFileSync(f, 'utf8')) as DataKosakata);
}

function konteksQc(): KonteksQc {
  const fr = JSON.parse(fs.readFileSync(path.join(AKAR, 'data', 'fr-sidik.json'), 'utf8')) as SidikFr;
  return { kamus: TIRUAN ? undefined : muatKamus(), sidikFr: new Set(fr.potongan), kataUjiFr: new Set(fr.kataUji) };
}

function permintaan() {
  const draf = baca('ai-draf.json');
  const setuju = baca('ai-disetujui.json');
  const semua = [...draf.soal, ...setuju.soal];
  const rencana = rencanaVerbal(semua, arg('faktor') ? Number(arg('faktor')) : FAKTOR_CADANGAN);
  const kamus = muatKamus();
  if (!kamus) throw new Error('references/ai/kosakata.json belum ada. Jalankan: python -I scripts/kosakata.py');
  const k = konteksQc();
  let daftar = susunPermintaan(rencana, { seed: arg('seed') ?? 'AI-TPA-2026', pilot: ada('pilot'), kamus, ada: semua, kataUjiFr: k.kataUjiFr, materi: arg('materi')?.split(',') });
  if (arg('maks')) daftar = daftar.slice(0, Number(arg('maks')));
  return { draf, setuju, rencana, daftar };
}

/** Perkiraan token dari panjang prompt. Keluaran per soal memakai angka UTBK sampai ada ukuran pilot. */
function perkiraan(daftar: Permintaan[]): { pakai: Pemakaian; soal: number } {
  const KELUAR_SOAL = 450;
  const PEMIKIRAN = { high: 9000, medium: 5500, low: 2500 };
  const pakai = nolPakai();
  let soal = 0;
  for (const r of daftar) {
    pakai.input += Math.ceil((SISTEM.length + promptTugas(r).length) / 3.5);
    pakai.output += KELUAR_SOAL * r.butir.length + (r.bacaan ? r.bacaan.kata * 2 : 0) + PEMIKIRAN[EFFORT];
    soal += r.butir.length;
    // Penjawab buta
    pakai.input += Math.ceil(PENJAWAB_SISTEM.length / 3.5) + (r.bacaan ? r.bacaan.kata * 2 : 0) + 90 * r.butir.length;
    pakai.output += 80 * r.butir.length + Math.ceil(PEMIKIRAN.medium / 3);
  }
  return { pakai, soal };
}

/** Biaya terukur dari log: per submateri untuk menulis, dan per soal untuk penjawab buta. */
function ukurLog() {
  const tulis = new Map<string, { soal: number; pakai: Pemakaian }>();
  let buta = { soal: 0, pakai: nolPakai() };
  if (!fs.existsSync(LOG)) return { tulis, buta };
  for (const baris of fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean)) {
    const x = JSON.parse(baris) as { perintah: string; materi?: string; submateri?: string; diterima?: number; lolos?: number; tolak?: number; tanpaButa?: boolean; pakai?: Pemakaian };
    if (!x.pakai) continue;
    if (x.perintah === 'buat' && x.materi) {
      const k = x.submateri ?? x.materi;
      const a = tulis.get(k) ?? { soal: 0, pakai: nolPakai() };
      tulis.set(k, { soal: a.soal + (x.diterima ?? 0), pakai: tambahPakai(a.pakai, x.pakai) });
    }
    if (x.perintah === 'qc' && !x.tanpaButa) buta = { soal: buta.soal + (x.lolos ?? 0) + (x.tolak ?? 0), pakai: tambahPakai(buta.pakai, x.pakai) };
  }
  return { tulis, buta };
}

/** Tingkat lolos soal buatan API per submateri, menurut status draf dan stok disetujui. */
function tingkatLolos() {
  const hasil = new Map<string, { n: number; lolos: number }>();
  for (const s of [...baca('ai-draf.json').soal, ...baca('ai-disetujui.json').soal]) {
    if (s.asal.model !== MODEL || s.status === 'draf-ai') continue;
    const k = s.submateri ?? s.materi;
    const a = hasil.get(k) ?? { n: 0, lolos: 0 };
    hasil.set(k, { n: a.n + 1, lolos: a.lolos + (s.status === 'ditolak' ? 0 : 1) });
  }
  return hasil;
}

async function main() {
  if (perintah === 'status') {
    const draf = baca('ai-draf.json');
    const setuju = baca('ai-disetujui.json');
    const st: Record<string, number> = {};
    for (const s of draf.soal) st[s.status ?? '?'] = (st[s.status ?? '?'] ?? 0) + 1;
    console.log(`Soal disetujui: ${setuju.soal.length}`);
    console.log(`Draf: ${draf.soal.length} ${JSON.stringify(st)}`);
    const rencana = rencanaVerbal([...draf.soal, ...setuju.soal]);
    for (const r of rencana) console.log(`  ${(r.submateri ?? r.materi).padEnd(20)} kebutuhan ${String(r.kebutuhan).padStart(3)}  target ${String(r.target).padStart(3)}  hidup ${String(r.hidup).padStart(3)}  sisa ${String(r.sisa).padStart(3)}`);
    console.log(`RINGKASAN -> disetujui ${setuju.soal.length}, sisa ${rencana.reduce((a, x) => a + x.sisa, 0)}`);
    return;
  }

  if (perintah === 'cek') {
    const m = await klien().models.retrieve(MODEL);
    console.log(`Kunci API berlaku, model ${m.id} tersedia.`);
    console.log('RINGKASAN -> kunci ok');
    return;
  }

  if (perintah === 'biaya') {
    const { daftar } = permintaan();
    const { pakai, soal } = perkiraan(daftar);
    console.log(`${daftar.length} panggilan pembuatan, ${soal} soal, model ${MODEL}, effort ${EFFORT}`);
    console.log(`Harga per juta token: masukan US$${HARGA.input}, keluaran US$${HARGA.output}`);
    console.log(`Perkiraan token: masuk ${pakai.input.toLocaleString('id-ID')}, keluar ${pakai.output.toLocaleString('id-ID')}`);
    console.log(`Perkiraan biaya: ${usd(biayaPakai(pakai))} langsung, ${usd(biayaPakai(pakai, true))} lewat Message Batches`);
    const { tulis, buta } = ukurLog();
    if (tulis.size) {
      const lolos = tingkatLolos();
      const butaPerSoal = buta.soal ? biayaPakai(buta.pakai) / buta.soal : 0;
      let proyeksi = 0;
      let lengkap = true;
      console.log('Terukur dari jalur API, per submateri:');
      for (const r of rencanaVerbal([...baca('ai-draf.json').soal, ...baca('ai-disetujui.json').soal])) {
        const k = r.submateri ?? r.materi;
        const u = tulis.get(k);
        if (!u?.soal) { lengkap = false; console.log(`  ${k.padEnd(20)} belum terukur, sisa ${r.sisa}`); continue; }
        const l = lolos.get(k);
        const persen = l?.n ? l.lolos / l.n : 1;
        const perSoal = biayaPakai(u.pakai) / u.soal;
        // Soal yang gagal QC harus dibuat ulang, jadi jumlah yang ditulis lebih besar dari sisa.
        const ditulis = persen > 0 ? r.sisa / persen : r.sisa;
        const b = ditulis * (perSoal + butaPerSoal);
        proyeksi += b;
        console.log(`  ${k.padEnd(20)} ${usd(perSoal)} per soal, lolos ${Math.round(persen * 100)}% (${l?.lolos ?? 0}/${l?.n ?? 0}), sisa ${String(r.sisa).padStart(3)} -> ${usd(b)}`);
      }
      console.log(`Penjawab buta: ${usd(butaPerSoal)} per soal (${buta.soal} soal diukur)`);
      console.log(`Proyeksi sisa${lengkap ? '' : ' (sebagian belum terukur)'}: ${usd(proyeksi)} langsung, sekitar ${usd(proyeksi / 2)} bila semuanya lewat Message Batches`);
    } else console.log('Belum ada ukuran nyata. Angka di atas masih perkiraan.');
    console.log(`RINGKASAN -> soal ${soal}, biaya ${biayaPakai(pakai).toFixed(2)}`);
    return;
  }

  if (perintah === 'buat' && ada('batch')) {
    const { daftar } = permintaan();
    const client = klien();
    const requests = daftar.map((r, i) => ({ custom_id: `tpa-${String(i).padStart(4, '0')}`, params: paramPesan(panggilanBuat(r, EFFORT)) }));
    const b = await client.messages.batches.create({ requests: requests as never });
    fs.mkdirSync(BATCH, { recursive: true });
    fs.writeFileSync(path.join(BATCH, `${b.id}.json`), JSON.stringify({ id: b.id, dibuat: new Date().toISOString(), jumlah: requests.length, butir: Object.fromEntries(daftar.map((r, i) => [requests[i].custom_id, r.butir.length])), selesai: false }));
    console.log(`Batch ${b.id} dikirim dengan ${requests.length} permintaan. Setelah selesai: npm run ai -- ambil`);
    console.log(`RINGKASAN -> batch ${b.id}`);
    return;
  }

  if (perintah === 'ambil') {
    if (!fs.existsSync(BATCH)) throw new Error('Belum ada batch yang dikirim.');
    const client = klien();
    const draf = baca('ai-draf.json');
    let total = nolPakai();
    let tambah = 0;
    for (const f of fs.readdirSync(BATCH).filter((x) => x.endsWith('.json'))) {
      const rekam = JSON.parse(fs.readFileSync(path.join(BATCH, f), 'utf8')) as { id: string; selesai: boolean; butir: Record<string, number> };
      if (rekam.selesai) continue;
      const b = await client.messages.batches.retrieve(rekam.id);
      if (b.processing_status !== 'ended') { console.log(`${rekam.id}: masih ${b.processing_status}, ${b.request_counts.processing} berjalan`); continue; }
      const sidik = new Set(draf.soal.map((s) => s.sidik));
      for await (const hasil of await client.messages.batches.results(rekam.id)) {
        if (hasil.result.type !== 'succeeded') { console.log(`  ${hasil.custom_id}: ${hasil.result.type}`); catat({ perintah, id: hasil.custom_id, hasil: hasil.result.type }); continue; }
        const h = bacaPesan(hasil.result.message as never);
        total = tambahPakai(total, h.pakai);
        if (!h.json) { console.log(`  ${hasil.custom_id}: ${h.catatan}`); catat({ perintah, id: hasil.custom_id, catatan: h.catatan }); continue; }
        const k = keSoal(h.json as KeluaranKelompok, { model: MODEL, dibuat: new Date().toISOString() });
        for (const s of k.soal) if (!sidik.has(s.sidik)) { draf.soal.push(s); sidik.add(s.sidik); tambah += 1; }
        Object.assign(draf.stimulus, k.stimulus);
        catat({ perintah: 'buat', jalur: 'batch', id: hasil.custom_id, diterima: k.soal.length, masalah: k.masalah, pakai: { input: h.pakai.input / 2, output: h.pakai.output / 2, cacheTulis: h.pakai.cacheTulis / 2, cacheBaca: h.pakai.cacheBaca / 2 } });
      }
      fs.writeFileSync(path.join(BATCH, f), JSON.stringify({ ...rekam, selesai: true }));
    }
    tulis('ai-draf.json', draf);
    console.log(`${tambah} soal draf ditambahkan. Biaya ${usd(biayaPakai(total, true))}. Lanjutkan: npm run ai -- qc`);
    console.log(`RINGKASAN -> draf ${draf.soal.length}, biaya ${biayaPakai(total, true).toFixed(4)}`);
    return;
  }

  if (perintah === 'buat') {
    const { draf, daftar } = permintaan();
    const model = TIRUAN ? modelTiruan() : modelClaude(klien());
    let total = nolPakai();
    const paralel = Math.max(1, Number(arg('paralel') ?? 1));
    const batas = arg('batas-biaya') ? Number(arg('batas-biaya')) : Infinity;
    let gagalBeruntun = 0;
    let selesai = 0;
    let berhenti = '';
    console.log(`${daftar.length} panggilan ke ${model.nama}, effort ${EFFORT}, paralel ${paralel}${Number.isFinite(batas) ? `, batas biaya ${usd(batas)}` : ''}`);
    for (let i = 0; i < daftar.length && !berhenti; i += paralel) {
      // Daftar hindari diperbarui setiap putaran, agar hasil panggilan sebelumnya pada jalan yang sama ikut dihindari.
      const hasil = await Promise.allSettled(daftar.slice(i, i + paralel).map((r) => buatKelompok(model, { ...r, hindari: [...new Set([...(r.hindari ?? []), ...daftarHindari(draf.soal, r.materi)])] }, EFFORT)));
      hasil.forEach((x, j) => {
        const r = daftar[i + j];
        selesai += 1;
        if (x.status === 'rejected') {
          gagalBeruntun += 1;
          const pesan = (x.reason as Error)?.message?.slice(0, 160) ?? 'galat';
          catat({ perintah: 'buat-gagal', materi: r.materi, submateri: r.submateri, pesan });
          console.log(`  [${selesai}/${daftar.length}] ${r.submateri ?? r.materi}: gagal, dilewati (${pesan})`);
          return;
        }
        gagalBeruntun = 0;
        const h = x.value;
        total = tambahPakai(total, h.pakai);
        const sidik = new Set(draf.soal.map((s) => s.sidik));
        for (const s of h.soal) if (!sidik.has(s.sidik)) draf.soal.push(s);
        Object.assign(draf.stimulus, h.stimulus);
        catat({ perintah, effort: EFFORT, materi: r.materi, submateri: r.submateri, butir: r.butir.length, diterima: h.soal.length, masalah: h.masalah, pakai: h.pakai });
        console.log(`  [${selesai}/${daftar.length}] ${r.submateri ?? r.materi}: ${h.soal.length}/${r.butir.length} soal, total ${usd(biayaPakai(total))}${h.masalah.length ? ` · ${h.masalah.join('; ')}` : ''}`);
      });
      // Ditulis setiap putaran agar proses yang terputus bisa dilanjutkan dengan perintah yang sama.
      tulis('ai-draf.json', draf);
      if (biayaPakai(total) >= batas) berhenti = `biaya mencapai batas ${usd(batas)}`;
      else if (gagalBeruntun >= 6) berhenti = '6 panggilan berturut-turut gagal';
    }
    if (berhenti) console.log(`BERHENTI: ${berhenti}. Hasil yang sudah ada tersimpan, jalankan lagi untuk melanjutkan.`);
    console.log(`Biaya ${usd(biayaPakai(total))}`);
    console.log(`RINGKASAN -> draf ${draf.soal.length}, biaya ${biayaPakai(total).toFixed(4)}`);
    console.log(`BERKAS -> ${berkas('ai-draf.json')}`);
    return;
  }

  if (perintah === 'qc') {
    const draf = baca('ai-draf.json');
    // --ulang memeriksa lagi semua draf yang belum ditelaah, misalnya setelah aturan QC berubah.
    if (ada('ulang')) for (const s of draf.soal) if (!s.telaah) s.status = 'draf-ai';
    const model = ada('tanpa-buta') ? null : ada('berkas') ? modelBerkas(BUTA) : TIRUAN ? modelTiruan() : modelClaude(klien());
    const h = await qcDraf(model, draf, baca('ai-disetujui.json'), konteksQc(), undefined, () => tulis('ai-draf.json', draf));
    tulis('ai-draf.json', draf);
    catat({ perintah, lolos: h.lolos, tolak: h.tolak, tertunda: h.tertunda, pakai: h.pakai, tanpaButa: !model });
    console.log(`QC: ${h.lolos} lolos, ${h.tolak} ditolak${h.tertunda ? `, ${h.tertunda} tertunda karena gangguan` : ''}, biaya ${usd(biayaPakai(h.pakai))}`);
    const alasan: Record<string, number> = {};
    for (const s of draf.soal.filter((x) => x.status === 'ditolak')) for (const m of s.asal.qc?.masalah ?? []) { const k = m.replace(/"[^"]*"/g, '"…"'); alasan[k] = (alasan[k] ?? 0) + 1; }
    for (const [k, n] of Object.entries(alasan).sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${n} × ${k}`);
    console.log(`RINGKASAN -> lolos ${h.lolos}, ditolak ${h.tolak}`);
    return;
  }

  if (perintah === 'buta') {
    const draf = baca('ai-draf.json');
    fs.mkdirSync(BUTA, { recursive: true });
    const grup = new Map<string, typeof draf.soal>();
    for (const s of draf.soal.filter((x) => x.status === 'draf-ai')) grup.set(s.stimulusId ?? s.id, [...(grup.get(s.stimulusId ?? s.id) ?? []), s]);
    const tunggal = [...grup.values()].filter((xs) => !xs[0].stimulusId).flat();
    const kelompok = [...grup.values()].filter((xs) => xs[0].stimulusId);
    for (let i = 0; i < tunggal.length; i += 15) kelompok.push(tunggal.slice(i, i + 15));
    let n = 0;
    for (const xs of kelompok) {
      const t = promptPenjawab(xs[0].stimulusId ? draf.stimulus[xs[0].stimulusId]?.isi : undefined, xs);
      const f = path.join(BUTA, `${namaButa(t)}.md`);
      if (fs.existsSync(f)) continue;
      fs.writeFileSync(f, [PENJAWAB_SISTEM, t, 'Balas dengan JSON: {"jawaban": [{"nomor": 1, "jawaban": "B", "yakin": true}]}'].join('\n\n'));
      n += 1;
    }
    console.log(`${n} kelompok soal ditulis tanpa kunci. Setelah dijawab sebagai berkas .json dengan nama sama: npm run ai -- qc --berkas`);
    console.log(`BERKAS -> ${BUTA}`);
    return;
  }

  if (perintah === 'setujui') {
    const draf = baca('ai-draf.json');
    const setuju = baca('ai-disetujui.json');
    const izin = ada('izinkan-tanpa-buta');
    const pilih = izin ? (s: (typeof draf.soal)[number]) => s.status === 'lolos-qc' && !s.asal.qc?.masalah.length : siapOtomatis;
    const h = setujui(draf, setuju, pilih);
    tulis('ai-draf.json', draf);
    tulis('ai-disetujui.json', setuju);
    catat({ perintah, pindah: h.pindah, tertahan: h.tertahan, tanpaButa: izin });
    const belum = draf.soal.filter((s) => s.status === 'lolos-qc' && s.asal.qc?.cocok === null).length;
    console.log(`${h.pindah} soal dipindah ke data/ai-disetujui.json.${h.tertahan ? ` ${h.tertahan} soal tertahan karena soal lain pada bacaannya belum lolos.` : ''}${belum ? ` ${belum} soal menunggu penjawab buta.` : ''}`);
    console.log(`RINGKASAN -> disetujui ${setuju.soal.length}`);
    return;
  }

  if (perintah === 'simulasi') {
    const setuju = baca('ai-disetujui.json');
    const model = TIRUAN ? modelTiruan() : modelClaude(klien());
    const sampel = ambilSampelSimulasi(setuju.soal, arg('seed') ?? 'AI-TPA-2026', Number(arg('per-materi') ?? 30));
    console.log(`${sampel.length} soal disimulasikan oleh peserta awam, menengah, dan mahir`);
    const h = await jalankanSimulasi(model, sampel, setuju.stimulus, console.log);
    const ringkas = ringkasSimulasi(h.baris);
    console.log('Submateri              n   awam  menengah  mahir  mahir yakin');
    const pr = (x: number) => `${Math.round(x * 100)}%`.padStart(5);
    for (const r of ringkas) console.log(`${r.kode.padEnd(20)} ${String(r.n).padStart(3)}  ${pr(r.awam)}  ${pr(r.menengah)}     ${pr(r.mahir)}  ${pr(r.mahirYakin)}`);
    console.log('Awam tidak melihat kata uji, pasangan analogi, atau bacaan. Tebakan acak bernilai 20%.');
    const masalah = soalBermasalah(h.baris);
    for (const m of masalah) {
      const s = setuju.soal.find((x) => x.id === m.id);
      if (!s?.asal.qc) continue;
      if (!s.asal.qc.peringatan.includes(m.catatan)) s.asal.qc.peringatan.push(m.catatan);
      console.log(`  ${s.asal.kataUji ?? (s.stem[s.stem.length - 1] as { teks?: string }).teks?.slice(0, 60)} -> ${m.catatan}`);
    }
    // Hasilnya menjadi peringatan untuk penelaah. Soal tidak ditolak otomatis, karena penjawab buta sudah lolos.
    if (!TIRUAN) tulis('ai-disetujui.json', setuju);
    fs.mkdirSync(path.join(AKAR, 'references', 'ai'), { recursive: true });
    fs.writeFileSync(path.join(AKAR, 'references', 'ai', TIRUAN ? 'simulasi-tiruan.json' : 'simulasi.json'), JSON.stringify({ dibuat: new Date().toISOString(), ringkas, baris: h.baris }, null, 1));
    catat({ perintah, soal: sampel.length, gagal: h.gagal, bermasalah: masalah.length, pakai: h.pakai });
    console.log(`Biaya ${usd(biayaPakai(h.pakai))}${h.gagal ? `, ${h.gagal} kelompok gagal` : ''}`);
    console.log(`RINGKASAN -> simulasi ${sampel.length} soal, perlu dilihat ${masalah.length}`);
    return;
  }

  if (perintah === 'impor') {
    const f = process.argv[3];
    if (!f) throw new Error('Sebutkan berkas keputusan dari menu Telaah contoh.');
    const { keputusan } = JSON.parse(fs.readFileSync(f, 'utf8')) as { keputusan: Record<string, Keputusan> };
    const draf = baca('ai-draf.json');
    const setuju = baca('ai-disetujui.json');
    const h = terapkanKeputusan(draf, setuju, keputusan);
    tulis('ai-draf.json', draf);
    tulis('ai-disetujui.json', setuju);
    console.log(`${h.dicatat} keputusan untuk soal AI dicatat, ${h.ditarik} soal ditarik dari stok disetujui.`);
    console.log(`RINGKASAN -> keputusan ${h.dicatat}, ditarik ${h.ditarik}`);
    return;
  }

  if (perintah === 'sesi') {
    const { daftar } = permintaan();
    fs.mkdirSync(SESI, { recursive: true });
    fs.writeFileSync(path.join(SESI, 'panduan.md'), [SISTEM, 'Balas setiap tugas dengan satu objek JSON sesuai skema berikut:', '```json', JSON.stringify(SKEMA_KELOMPOK, null, 1), '```'].join('\n\n'));
    const nomor0 = Math.max(0, ...fs.readdirSync(SESI).map((f) => Number(/^tugas-(\d+)/.exec(f)?.[1] ?? 0)));
    daftar.forEach((r, i) => fs.writeFileSync(path.join(SESI, `tugas-${String(nomor0 + i + 1).padStart(3, '0')}-${r.submateri ?? r.materi}.md`), promptTugas(r)));
    console.log(`${daftar.length} tugas ditulis. Simpan jawaban sebagai tugas-NNN-*.json di folder itu, lalu: npm run ai -- tempel`);
    console.log(`BERKAS -> ${SESI}`);
    return;
  }

  if (perintah === 'tempel') {
    const dir = path.resolve(process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : SESI);
    const selesai = path.join(dir, 'selesai');
    const draf = baca('ai-draf.json');
    let n = 0;
    for (const f of fs.readdirSync(dir).filter((x) => /^tugas-.*\.json$/.test(x))) {
      const teks = fs.readFileSync(path.join(dir, f), 'utf8');
      const json = JSON.parse(teks.slice(teks.indexOf('{'), teks.lastIndexOf('}') + 1)) as KeluaranKelompok;
      const h = keSoal(json, { model: arg('model') ?? 'claude-sesi', dibuat: new Date().toISOString() });
      const sidik = new Set(draf.soal.map((s) => s.sidik));
      for (const s of h.soal) if (!sidik.has(s.sidik)) { draf.soal.push(s); n += 1; }
      Object.assign(draf.stimulus, h.stimulus);
      if (h.masalah.length) console.log(`  ${f}: ${h.masalah.join('; ')}`);
      fs.mkdirSync(selesai, { recursive: true });
      fs.renameSync(path.join(dir, f), path.join(selesai, f));
      const md = f.replace(/\.json$/, '.md');
      if (fs.existsSync(path.join(dir, md))) fs.renameSync(path.join(dir, md), path.join(selesai, md));
    }
    tulis('ai-draf.json', draf);
    console.log(`${n} soal draf ditambahkan. Lanjutkan: npm run ai -- qc`);
    console.log(`RINGKASAN -> draf ${draf.soal.length}`);
    return;
  }

  throw new Error(`Perintah tidak dikenal: ${perintah}`);
}

main().catch((e) => {
  const pesan = e instanceof Anthropic.AuthenticationError ? 'kunci API ditolak (401), periksa ANTHROPIC_API_KEY'
    : e instanceof Anthropic.PermissionDeniedError ? 'kunci API tidak punya akses ke model ini (403)'
    : e instanceof Error ? e.message : String(e);
  console.error(`GAGAL -> ${pesan}`);
  process.exit(1);
});
