/**
 * Menerapkan keputusan dari menu Telaah contoh.
 *
 *   npm run telaah -- status
 *   npm run telaah -- impor <telaah-putaran-N.json>
 *
 * Keputusan disimpan di data/telaah.json. Keputusan untuk soal AI ikut dicatat pada draf dan soal yang disetujui.
 */
import fs from 'node:fs';
import path from 'node:path';
import { terapkanKeputusan, type Simpanan } from '../lib/ai/pipa';
import { BLUEPRINT } from '../lib/blueprint';
import { BATAS_LOLOS, JUMLAH_PER_MATERI, nilaiMateri, type BerkasKeputusan, type Keputusan } from '../lib/telaah';
import type { KodeSubtes } from '../lib/types';

const AKAR = path.resolve(__dirname, '..');
const berkas = (n: string) => path.join(AKAR, 'data', n);
const bacaAi = (n: string): Simpanan => (fs.existsSync(berkas(n)) ? JSON.parse(fs.readFileSync(berkas(n), 'utf8')) : { soal: [], stimulus: {} });
type Riwayat = { putaran: Record<string, BerkasKeputusan> };
const bacaRiwayat = (): Riwayat => JSON.parse(fs.readFileSync(berkas('telaah.json'), 'utf8'));

function cetak(r: Riwayat) {
  const nomor = Object.keys(r.putaran).sort();
  if (!nomor.length) {
    console.log('Belum ada keputusan telaah yang diimpor.');
    console.log(`RINGKASAN -> materi lulus 0 dari ${BLUEPRINT.subtes.flatMap((s) => s.materi).length}`);
    return;
  }
  // Putaran terakhir menentukan status materi yang ikut ditelaah pada putaran itu.
  const akhir = new Map<string, string>();
  for (const n of nomor) {
    const b = r.putaran[n];
    const sampel = Object.entries(b.keputusan).map(([id, k]) => ({ id, subtes: k.subtes as KodeSubtes, materi: k.materi }));
    for (const m of nilaiMateri(sampel, b.keputusan as Record<string, Keputusan>)) {
      if (m.contoh) {
        const lengkap = m.contoh >= JUMLAH_PER_MATERI;
        akhir.set(`${m.subtes}/${m.materi}`, `${m.nama.padEnd(26)} putaran ${n}: lolos ${m.lolos}/${m.contoh}, kunci salah ${m.kunciSalah} -> ${m.status === 'lulus' && lengkap ? 'LULUS' : m.status === 'gagal' ? 'GAGAL' : 'BELUM'}`);
      }
    }
  }
  for (const s of akhir.values()) console.log(s);
  const lulus = [...akhir.values()].filter((x) => x.endsWith('LULUS')).length;
  console.log(`Aturan: minimal ${BATAS_LOLOS} dari ${JUMLAH_PER_MATERI} lolos dan tidak ada kunci salah.`);
  console.log(`RINGKASAN -> materi lulus ${lulus} dari ${BLUEPRINT.subtes.flatMap((s) => s.materi).length}`);
}

const perintah = process.argv[2] ?? 'status';
if (perintah === 'status') cetak(bacaRiwayat());
else if (perintah === 'impor') {
  const f = process.argv[3];
  if (!f) { console.error('GAGAL -> sebutkan berkas keputusan dari menu Telaah contoh'); process.exit(1); }
  const b = JSON.parse(fs.readFileSync(f, 'utf8')) as BerkasKeputusan;
  if (b.versi !== 1 || !b.keputusan) { console.error('GAGAL -> berkas ini bukan berkas keputusan telaah'); process.exit(1); }
  const r = bacaRiwayat();
  r.putaran[String(b.putaran)] = b;
  fs.writeFileSync(berkas('telaah.json'), `${JSON.stringify(r, null, 1)}\n`);
  const draf = bacaAi('ai-draf.json');
  const setuju = bacaAi('ai-disetujui.json');
  const ai = Object.fromEntries(Object.entries(b.keputusan).filter(([id]) => id.startsWith('AI-')));
  const h = terapkanKeputusan(draf, setuju, ai);
  fs.writeFileSync(berkas('ai-draf.json'), JSON.stringify(draf));
  fs.writeFileSync(berkas('ai-disetujui.json'), JSON.stringify(setuju));
  console.log(`${Object.keys(b.keputusan).length} keputusan disimpan. ${h.dicatat} untuk soal AI, ${h.ditarik} soal ditarik dari stok.`);
  cetak(r);
  console.log(`BERKAS -> ${berkas('telaah.json')}`);
} else {
  console.error(`GAGAL -> perintah tidak dikenal: ${perintah}`);
  process.exit(1);
}
