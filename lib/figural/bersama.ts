import type { Blok, Opsi } from '../types';
import { HURUF, p } from '../variasi/dasar';

/** Merapikan alasan pengecoh: huruf besar di awal dan titik di akhir. */
export function rapikanAlasan(a: string): string {
  const t = a.trim();
  const besar = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?]$/.test(besar) ? besar : besar + '.';
}

/** Pembahasan soal figural mengikuti urutan yang sama dengan soal variasi, ditambah gambar penjelas. */
export function pembahasanFigural(a: {
  konsep: string;
  langkah: string[];
  gambar?: Blok[];
  kunci: number;
  opsi: Opsi[];
  jebakan?: string;
  caraCepat?: string;
}): Blok[] {
  const hasil: Blok[] = [p('**Konsep:** ' + a.konsep), p('**Langkah:**')];
  let nomor = 0;
  for (const l of a.langkah) {
    if (l.startsWith('• ')) hasil.push(p(l));
    else {
      nomor += 1;
      hasil.push(p(`${nomor}. ${l}`));
    }
  }
  hasil.push(...(a.gambar ?? []));
  hasil.push(p(`**Jawaban:** ${HURUF[a.kunci]}.`));
  hasil.push(p('**Pembahasan Opsi Lain:**'));
  a.opsi.forEach((o, i) => {
    if (i !== a.kunci && o.alasan) hasil.push(p(`${HURUF[i]}. ${rapikanAlasan(o.alasan)}`));
  });
  if (a.jebakan) hasil.push(p('**Jebakan Soal:** ' + a.jebakan));
  if (a.caraCepat) hasil.push(p('**Cara Cepat:** ' + a.caraCepat));
  return hasil;
}
