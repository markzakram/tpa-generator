import { BLUEPRINT, namaMateri } from '../blueprint';
import { polos } from '../richtext';
import type { Batch, Blok } from '../types';
import { hurufKunci } from './word';

const sel = (s: string) => (/[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
const blokPolos = (xs: Blok[]) => xs.map((b) => (b.t === 'p' ? polos(b.teks) : b.t === 'tabel' ? b.baris.map((r) => r.map(polos).join(' | ')).join(' / ') : '[gambar]')).join(' ');

/** CSV satu baris per soal di setiap paket, untuk audit dan pengolahan lain. */
export function csvBatch(b: Batch): string {
  const kepala = ['paket', 'subtes', 'nomor', 'id', 'materi', 'tingkat', 'sumber', 'bacaan', 'soal', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e', 'kunci', 'asal'];
  const baris = [kepala.join(',')];
  for (const pk of b.paket) {
    for (const sub of BLUEPRINT.subtes) {
      for (const [i, id] of pk.soal[sub.kode].entries()) {
        const s = b.soal[id];
        baris.push([
          pk.id, sub.nama, String(i + 1), id, namaMateri(s.subtes, s.materi, s.submateri), s.tingkat, s.sumber,
          s.stimulusId ? s.stimulusId : '', blokPolos(s.stem),
          ...[0, 1, 2, 3, 4].map((k) => (s.opsi[k]?.svg ? '[gambar]' : polos(s.opsi[k]?.teks ?? ''))),
          hurufKunci(s), s.asal.famili ?? s.asal.model ?? '',
        ].map(sel).join(','));
      }
    }
  }
  return '﻿' + baris.join('\r\n');
}

export function laporanBatch(b: Batch): string {
  const baris = [`Batch ${b.id}`, `Seed ${b.pengaturan.seed}`, `Paket ${b.paket.length}`, `Soal ${Object.keys(b.soal).length}`, ''];
  for (const pk of b.paket) {
    baris.push(`${pk.id}: ${BLUEPRINT.subtes.map((s) => `${s.nama} ${pk.soal[s.kode].length}`).join(', ')}`);
  }
  if (b.laporan.kurang.length) {
    baris.push('', 'Kekurangan:');
    for (const k of b.laporan.kurang) baris.push(`- ${namaMateri(k.subtes, k.materi, k.submateri)}: dapat ${k.dapat} dari ${k.butuh}`);
  }
  return baris.join('\r\n');
}
