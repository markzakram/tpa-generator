import { writeFileSync } from 'node:fs';
import { buatDariFamili } from '../lib/variasi/dasar';
import { SEMUA_FAMILI } from '../lib/variasi';

/** Mengukur stok nyata: banyak soal unik yang lolos pemeriksa pada sampel seed. Hasilnya batas bawah. */
const SAMPEL = Number(process.argv[2] ?? 200);
const hasil: Record<string, number> = {};

for (const f of SEMUA_FAMILI) {
  const unik = new Set<string>();
  for (const t of f.tingkat) {
    for (let i = 0; i < SAMPEL; i++) {
      const s = buatDariFamili(f, `ukur/${f.id}/${t}/${i}`, t);
      if (s && f.periksa(s) === null) unik.add(s.sidik);
    }
  }
  for (const kunci of [`${f.subtes}/${f.materi}`, `${f.subtes}/${f.materi}/${f.submateri ?? '-'}`]) hasil[kunci] = (hasil[kunci] ?? 0) + unik.size;
}

writeFileSync('data/stok-famili.json', JSON.stringify(hasil, null, 1));
console.log(`RINGKASAN -> stok terukur untuk ${SEMUA_FAMILI.length} famili`);
console.log('BERKAS -> data/stok-famili.json');
