import { existsSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import type { Gambar } from '../lib/ekspor/word';

/**
 * Mengubah SVG menjadi PNG di terminal. Memuat seluruh huruf sistem pada setiap gambar sangat lambat,
 * jadi satu berkas huruf dipakai bila tersedia, dan gambar yang sama cukup dirender sekali.
 */
const CALON_HURUF = [
  'C:/Windows/Fonts/arial.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
];
const HURUF = CALON_HURUF.find((x) => existsSync(x));
const OPSI_HURUF = HURUF ? { loadSystemFonts: false, fontFiles: [HURUF], defaultFontFamily: 'Arial' } : { loadSystemFonts: true };

const SIMPANAN = new Map<string, Gambar>();

export function svgKePngCli(svg: string, zoom = 2): Gambar {
  const kunci = `${zoom}|${svg}`;
  const ada = SIMPANAN.get(kunci);
  if (ada) return ada;
  const hasil = new Resvg(svg, { fitTo: { mode: 'zoom', value: zoom }, background: '#ffffff', font: OPSI_HURUF }).render();
  const g: Gambar = { data: new Uint8Array(hasil.asPng()), lebar: Math.round(hasil.width / zoom), tinggi: Math.round(hasil.height / zoom) };
  SIMPANAN.set(kunci, g);
  return g;
}
