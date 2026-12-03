import data from '@/data/tpa-skor.json';
import type { KodeSubtes } from './types';

export type ParameterSkor = { mu: number; sigma: number; soal: number };
export type DataSkor = { label: string; batas: [number, number]; pengali: number; subtes: Record<KodeSubtes, ParameterSkor>; catatan: string[] };

export const SKOR = data as unknown as DataSkor;

const pas = (x: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, x));

/** S = 50 + 10 x (X - mu) / sigma, dibatasi 20-80 (PRD F9.2). */
export function skorSubtes(benar: number, p: ParameterSkor, d: DataSkor = SKOR): number {
  return pas(50 + (10 * (benar - p.mu)) / p.sigma, d.batas);
}

/** Total = (S1 + S2 + S3) / 3 x 10. */
export function skorTotal(benar: Record<KodeSubtes, number>, d: DataSkor = SKOR): { subtes: Record<KodeSubtes, number>; total: number } {
  const subtes = {
    verbal: skorSubtes(benar.verbal, d.subtes.verbal, d),
    kuantitatif: skorSubtes(benar.kuantitatif, d.subtes.kuantitatif, d),
    penalaran: skorSubtes(benar.penalaran, d.subtes.penalaran, d),
  };
  return { subtes, total: ((subtes.verbal + subtes.kuantitatif + subtes.penalaran) / 3) * d.pengali };
}
