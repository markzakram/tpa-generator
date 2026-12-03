import aiDisetujui from '@/data/ai-disetujui.json';
import stokFamili from '@/data/stok-famili.json';
import sidikFr from '@/data/fr-sidik.json';
import { BLUEPRINT, kebutuhanBatch, type Kuota } from './blueprint';
import type { SumberStok } from './perakit';
import type { KodeSubtes, Pengaturan, SidikFr, Soal, Stimulus } from './types';
import { SEMUA_FAMILI } from './variasi';

const ai = aiDisetujui as unknown as { soal: Soal[]; stimulus: Record<string, Stimulus> };
const fr = sidikFr as unknown as SidikFr;

export function sumberBawaan(): SumberStok {
  return { famili: SEMUA_FAMILI, ai: ai.soal, stimulus: ai.stimulus, sidikFr: new Set(fr.potongan) };
}

export const KATA_UJI_FR: ReadonlySet<number> = new Set(fr.kataUji);

export type BarisStok = { subtes: KodeSubtes; materi: string; stok: number };

/** Stok per materi. Variasi dan figural dari hasil ukur `npm run stok`, AI dari soal yang disetujui. */
export function stokPerMateri(): Map<string, number> {
  const hasil = new Map<string, number>();
  for (const s of BLUEPRINT.subtes) {
    for (const m of s.materi) {
      const kunci = `${s.kode}/${m.kode}`;
      if (m.sumber === 'ai') hasil.set(kunci, ai.soal.filter((x) => x.subtes === s.kode && x.materi === m.kode).length);
      else hasil.set(kunci, (stokFamili as Record<string, number>)[kunci] ?? 0);
    }
  }
  return hasil;
}

export type Kesiapan = Kuota & { butuh: number; ada: number };

/** Kebutuhan batch dan stoknya per submateri. */
export function kesiapanStok(p: Pengaturan): Kesiapan[] {
  return kebutuhanBatch(p).map((q) => ({
    ...q,
    butuh: q.soal,
    ada: q.sumber === 'ai'
      ? ai.soal.filter((s) => s.subtes === q.subtes && s.materi === q.materi && (!q.submateri || s.submateri === q.submateri)).length
      : (stokFamili as Record<string, number>)[`${q.subtes}/${q.materi}/${q.submateri ?? '-'}`] ?? 0,
  }));
}

/** Kekurangan per submateri sebelum generate (PRD F1.4). */
export function cekStok(p: Pengaturan): Kesiapan[] {
  return kesiapanStok(p).filter((k) => k.ada < k.butuh);
}
