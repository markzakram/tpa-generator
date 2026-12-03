import { writeFileSync } from 'node:fs';
import { polos } from '../lib/richtext';
import type { Soal, Tingkat } from '../lib/types';
import { SEMUA_FAMILI } from '../lib/variasi';
import { buatDariFamili } from '../lib/variasi/dasar';

/** Contoh satu soal per famili dan tingkat, untuk dibaca penelaah. Pemakaian: tsx scripts/qc-sampel.ts [benih] [berkas] [saring] */
const benih = process.argv[2] ?? '1';
const berkas = process.argv[3] ?? 'output/qc-sampel.txt';
const saring = process.argv[4];
const HURUF = 'ABCDE';

const ringkas = (s: Soal) => {
  const stem = s.stem.map((b) => (b.t === 'p' ? polos(b.teks) : b.t === 'tabel' ? b.baris.map((r) => r.join(' ')).join(' / ') : '[gambar]')).join(' | ');
  const opsi = s.opsi.map((o, i) => `${i === s.kunci ? '*' : ''}${HURUF[i]} ${o.svg ? '[gambar]' : polos(o.teks ?? '')}`).join('  ');
  const bahas = s.pembahasan.map((b) => (b.t === 'p' ? polos(b.teks) : '')).filter((x) => !/^Pembahasan Opsi Lain|^[A-E]\. Tidak/.test(x)).join(' ');
  return `${stem}\n  ${opsi}\n  > ${bahas.slice(0, 340)}`;
};

const keluar: string[] = [];
for (const f of SEMUA_FAMILI) {
  if (saring && !f.id.includes(saring)) continue;
  const t: Tingkat = f.tingkat.includes('sedang') ? 'sedang' : f.tingkat[0];
  const s = buatDariFamili(f, `qc/${f.id}/${benih}`, t);
  keluar.push(`[${f.id}]`, s ? ringkas(s) : '(gagal dibuat)', '');
}
writeFileSync(berkas, keluar.join('\n'));
console.log(`BERKAS -> ${berkas}`);
