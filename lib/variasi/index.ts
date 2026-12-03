import { FAMILI_KUBUS } from '../figural/kubus';
import { FAMILI_OJK } from '../figural/ojk';
import type { Tingkat } from '../types';
import { FAMILI_ANALITIS } from './analitis';
import { FAMILI_CERITA } from './cerita';
import type { Famili } from './dasar';
import { FAMILI_DERET } from './deret';
import { FAMILI_HITUNG } from './hitung';
import { FAMILI_KOMPARASI } from './komparasi';
import { FAMILI_SILOGISME } from './silogisme';

/**
 * Tingkat yang wajar menurut langkah penyelesaiannya. Label ini perkiraan aplikasi, bukan hasil kalibrasi empiris.
 * Famili yang tidak disebut boleh dipakai pada semua tingkat, atau sudah menetapkan tingkatnya sendiri.
 */
const TINGKAT_KHUSUS: Record<string, Tingkat[]> = {
  'hitung-selisih-persen': ['mudah', 'sedang'],
  'hitung-desimal-berulang': ['mudah', 'sedang'],
  'hitung-persen-berantai': ['mudah', 'sedang'],
  'hitung-paritas': ['mudah', 'sedang'],
  'hitung-selisih-kuadrat': ['mudah', 'sedang'],
  'hitung-campur': ['mudah', 'sedang'],
  'hitung-pecahan-linear': ['mudah', 'sedang'],
  'hitung-sudut-luar': ['mudah', 'sedang'],
  'hitung-komposisi': ['mudah', 'sedang'],
  'hitung-jkw-susul': ['mudah', 'sedang'],
  'hitung-vdw-pompa': ['mudah', 'sedang'],
  'deret-selang-tambah-kali': ['sedang', 'sulit'],
  'deret-dua-berikutnya': ['mudah', 'sedang'],
  'deret-selisih-dikali': ['mudah', 'sedang'],
  'deret-rasio-berulang': ['mudah', 'sedang'],
  'deret-bagi-tambah': ['sedang', 'sulit'],
  'deret-jumlah-bertanda': ['mudah', 'sedang'],
  'matriks-kali': ['mudah', 'sedang'],
  'matriks-jumlah': ['mudah', 'sedang'],
  'deret-huruf-angka': ['mudah', 'sedang'],
  'komparasi-banding-pecahan': ['mudah', 'sedang'],
  'komparasi-persen-tukar': ['sedang', 'sulit'],
  'komparasi-linear-rentang': ['mudah', 'sedang'],
  'komparasi-rasio-bagi': ['mudah', 'sedang'],
  'cerita-naik-diskon': ['mudah', 'sedang'],
  'cerita-kembali-semula': ['sedang', 'sulit'],
  'cerita-bagi-kue': ['mudah', 'sedang'],
  'cerita-tiang-keliling': ['mudah', 'sedang'],
};

export const SEMUA_FAMILI: Famili[] = [...FAMILI_HITUNG, ...FAMILI_DERET, ...FAMILI_KOMPARASI, ...FAMILI_CERITA, ...FAMILI_SILOGISME, ...FAMILI_ANALITIS, ...FAMILI_KUBUS, ...FAMILI_OJK]
  .map((f) => (TINGKAT_KHUSUS[f.id] ? { ...f, tingkat: TINGKAT_KHUSUS[f.id] } : f));

export function familiUntuk(subtes: string, materi: string, submateri?: string): Famili[] {
  return SEMUA_FAMILI.filter((f) => f.subtes === subtes && f.materi === materi && (submateri === undefined || f.submateri === submateri));
}
