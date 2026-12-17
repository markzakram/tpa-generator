import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as D from 'docx';
import { BLUEPRINT, jumlahPaketBatch, PROFIL_PRODUKSI } from '../lib/blueprint';
import { csvBatch, laporanBatch } from '../lib/ekspor/data';
import { berkasSiadu, CARA_RUMUS, dokumenKunci, dokumenNaskah, dokumenSiadu, type CaraRumus, type Gambar } from '../lib/ekspor/word';
import { auditBatch, buatBatch, type SumberStok } from '../lib/perakit';
import type { Pengaturan, SidikFr, Soal, Stimulus } from '../lib/types';
import { SEMUA_FAMILI } from '../lib/variasi';
import { svgKePngCli } from './png';

/**
 * Generate dari terminal.
 * npm run generate                                  10 tryout + 5 latol, soal tidak berulang di antara semua paket
 * npm run generate -- --paket 5                     tryout saja
 * npm run generate -- --profil latol --paket 5      latol saja
 * npm run generate -- --rumus latex                 Word SiAdu teks LaTeX saja (equation, latex, atau equation,latex; bawaan keduanya)
 * Opsi lain: --seed JAGOTPA-2026 --izinkan-kurang --tanpa-naskah
 */
function arg(nama: string, bawaan: string) {
  const i = process.argv.indexOf(`--${nama}`);
  return i >= 0 ? process.argv[i + 1] : bawaan;
}
const ada = (nama: string) => process.argv.includes(`--${nama}`);

const svgKePng = async (svg: string): Promise<Gambar | null> => svgKePngCli(svg);

async function main() {
  const seed = arg('seed', 'JAGOTPA-2026');
  const profil = arg('profil', ada('paket') ? 'tryout' : PROFIL_PRODUKSI);
  if (!BLUEPRINT.profil.some((p) => p.kode === profil)) throw new Error(`profil tidak dikenal: ${profil}. Pilihan: ${BLUEPRINT.profil.map((p) => p.kode).join(', ')}`);
  const cara = arg('rumus', CARA_RUMUS.join(',')).split(',') as CaraRumus[];
  if (cara.some((c) => !CARA_RUMUS.includes(c))) throw new Error(`--rumus tidak dikenal: ${cara.join(',')}. Pilihan: equation, latex, atau equation,latex`);
  const jumlahPaket = jumlahPaketBatch({ profil, jumlahPaket: Number(arg('paket', String(BLUEPRINT.paketTarget))) });
  const fr =JSON.parse(readFileSync('data/fr-sidik.json', 'utf8')) as SidikFr;
  const ai = JSON.parse(readFileSync('data/ai-disetujui.json', 'utf8')) as { soal: Soal[]; stimulus: Record<string, Stimulus> };
  const sumber: SumberStok = { famili: SEMUA_FAMILI, ai: ai.soal, stimulus: ai.stimulus, sidikFr: new Set(fr.potongan) };
  const pengaturan: Pengaturan = { profil, jumlahPaket, seed, tingkat: BLUEPRINT.tingkat };

  const b = buatBatch(pengaturan, sumber);
  const audit = auditBatch(b);

  if (b.laporan.kurang.length && !ada('izinkan-kurang')) {
    for (const k of b.laporan.kurang.slice(0, 25)) console.error(`KURANG ${k.subtes}/${k.materi}/${k.submateri ?? '-'}: dapat ${k.dapat} dari ${k.butuh}`);
    console.error(`GAGAL -> stok kurang pada ${b.laporan.kurang.length} kelompok soal. Tambah stok, atau pakai --izinkan-kurang untuk uji.`);
    process.exit(1);
  }
  if (audit.kembar.length) {
    console.error(`GAGAL -> ada soal kembar: ${audit.kembar.slice(0, 5).join('; ')}`);
    process.exit(1);
  }

  // Tryout memakai nama folder lama. Profil lain diberi akhiran agar hasilnya tidak saling menimpa.
  const folder = join('output', profil === 'tryout' ? `batch-${seed}` : `batch-${seed}-${profil}`);
  mkdirSync(folder, { recursive: true });
  // Dokumen paket dari jalan sebelumnya dihapus, supaya folder hanya berisi paket pada batch ini.
  for (const x of ['siadu', ...CARA_RUMUS.map((c) => `siadu-${c}`)]) rmSync(join(folder, x), { recursive: true, force: true });
  const tulis = async (nama: string, dok: D.Document) => writeFileSync(join(folder, nama), await D.Packer.toBuffer(dok));

  for (const c of cara) {
    for (const pk of b.paket) {
      for (const s of BLUEPRINT.subtes) {
        if (!pk.soal[s.kode].length) continue;
        const nama = berkasSiadu(pk, s.kode, c);
        mkdirSync(dirname(join(folder, nama)), { recursive: true });
        await tulis(nama, await dokumenSiadu(D, svgKePng, b, pk, s.kode, c));
      }
    }
  }
  if (!ada('tanpa-naskah')) {
    await tulis('naskah-soal.docx', await dokumenNaskah(D, svgKePng, b, b.paket, 'soal'));
    await tulis('naskah-pembahasan.docx', await dokumenNaskah(D, svgKePng, b, b.paket, 'pembahasan'));
  }
  await tulis('kunci.docx', await dokumenKunci(D, b, b.paket));
  writeFileSync(join(folder, 'soal.csv'), csvBatch(b));
  writeFileSync(join(folder, 'batch.json'), JSON.stringify(b));
  writeFileSync(join(folder, 'laporan.txt'), laporanBatch(b));

  console.log(`RINGKASAN -> ${b.paket.length} paket, ${audit.jumlahSoal} soal, kembar ${audit.kembar.length}, kurang ${b.laporan.kurang.length} kelompok`);
  console.log(`BERKAS -> ${folder}`);
}

main().catch((e) => {
  console.error(`GAGAL -> ${(e as Error).message}`);
  process.exit(1);
});
