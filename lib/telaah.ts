import { BLUEPRINT } from './blueprint';
import { rng } from './rng';
import type { KeputusanTelaah, KodeSubtes, Soal, Stimulus, Tingkat } from './types';
import { buatDariFamili, type Famili } from './variasi/dasar';

/** Telaah contoh (PRD F6): 10 soal per materi, lulus bila minimal 9 lolos dan tidak ada kunci salah. */
export const JUMLAH_PER_MATERI = 10;
export const BATAS_LOLOS = 9;
export const PUTARAN_MAKS = 2;

export type Keputusan = {
  keputusan: KeputusanTelaah;
  kunciSalah?: boolean;
  catatan?: string;
  oleh?: string;
  pada: string;
};

export type StokTelaah = { famili: Famili[]; ai: Soal[]; stimulus: Record<string, Stimulus> };

const TINGKAT: Tingkat[] = ['mudah', 'sedang', 'sulit'];

/** Mengambil contoh setiap materi. Seed dan stok yang sama menghasilkan contoh yang sama. */
export function ambilSampel(seed: string, stok: StokTelaah): Soal[] {
  const hasil: Soal[] = [];
  for (const sub of BLUEPRINT.subtes) {
    for (const m of sub.materi) {
      const r = rng(`telaah/${seed}/${m.kode}`);
      if (m.sumber === 'ai') {
        const kandidat = r.shuffle(stok.ai.filter((s) => s.subtes === sub.kode && s.materi === m.kode));
        // Soal diambil merata dari setiap submateri, supaya kedua bentuk ikut ditelaah.
        const kelompok = m.submateri.length ? m.submateri.map((x) => kandidat.filter((s) => s.submateri === x.kode)) : [kandidat];
        const pilih: Soal[] = [];
        for (let i = 0; pilih.length < JUMLAH_PER_MATERI && i < kandidat.length; i++) {
          const k = kelompok[i % kelompok.length];
          const s = k[Math.floor(i / kelompok.length)];
          if (s) pilih.push(s);
        }
        hasil.push(...pilih);
        continue;
      }
      const famili = stok.famili.filter((f) => f.subtes === sub.kode && f.materi === m.kode);
      const urut = r.shuffle(famili);
      const sidik = new Set<string>();
      for (let i = 0, coba = 0; i < JUMLAH_PER_MATERI && coba < JUMLAH_PER_MATERI * 12 && urut.length; coba++) {
        const f = urut[coba % urut.length];
        const t = f.tingkat[coba % f.tingkat.length] ?? TINGKAT[coba % 3];
        const s = buatDariFamili(f, `telaah/${seed}/${m.kode}/${coba}`, t);
        if (!s || sidik.has(s.sidik) || f.periksa(s) !== null) continue;
        sidik.add(s.sidik);
        i += 1;
        hasil.push({ ...s, id: `T-${m.kode}-${i}` });
      }
    }
  }
  return hasil;
}

export type StatusMateri = {
  subtes: KodeSubtes;
  materi: string;
  nama: string;
  contoh: number;
  diputuskan: number;
  lolos: number;
  revisi: number;
  tolak: number;
  kunciSalah: number;
  status: 'belum' | 'lulus' | 'gagal';
};

/** Menilai setiap materi dari keputusan penelaah. */
export function nilaiMateri(sampel: Pick<Soal, 'id' | 'subtes' | 'materi'>[], keputusan: Record<string, Keputusan>): StatusMateri[] {
  return BLUEPRINT.subtes.flatMap((sub) => sub.materi.map((m) => {
    const xs = sampel.filter((s) => s.subtes === sub.kode && s.materi === m.kode);
    const ks = xs.map((s) => keputusan[s.id]).filter((k): k is Keputusan => !!k);
    const lolos = ks.filter((k) => k.keputusan === 'lolos').length;
    const kunciSalah = ks.filter((k) => k.kunciSalah).length;
    const selesai = xs.length > 0 && ks.length === xs.length;
    return {
      subtes: sub.kode,
      materi: m.kode,
      nama: m.nama,
      contoh: xs.length,
      diputuskan: ks.length,
      lolos,
      revisi: ks.filter((k) => k.keputusan === 'revisi').length,
      tolak: ks.filter((k) => k.keputusan === 'tolak').length,
      kunciSalah,
      // Kunci salah langsung menggagalkan materi, walaupun belum semua contoh diputuskan.
      status: kunciSalah > 0 ? 'gagal' : !selesai ? 'belum' : lolos >= BATAS_LOLOS ? 'lulus' : 'gagal',
    } as StatusMateri;
  }));
}

export type BerkasKeputusan = {
  versi: 1;
  seed: string;
  putaran: number;
  diekspor: string;
  keputusan: Record<string, Keputusan & { subtes: KodeSubtes; materi: string; asal?: string }>;
};

export function susunBerkas(seed: string, putaran: number, sampel: Soal[], keputusan: Record<string, Keputusan>, diekspor = new Date().toISOString()): BerkasKeputusan {
  const isi: BerkasKeputusan['keputusan'] = {};
  for (const s of sampel) {
    const k = keputusan[s.id];
    if (k) isi[s.id] = { ...k, subtes: s.subtes, materi: s.materi, asal: s.asal.famili ?? s.asal.model };
  }
  return { versi: 1, seed, putaran, diekspor, keputusan: isi };
}

/** Status setiap materi menurut putaran terakhir yang menelaahnya. */
export function statusTerakhir(putaran: Record<string, BerkasKeputusan>): (StatusMateri & { putaran: number })[] {
  const akhir = new Map<string, StatusMateri & { putaran: number }>();
  for (const n of Object.keys(putaran).sort((a, b) => Number(a) - Number(b))) {
    const b = putaran[n];
    const sampel = Object.entries(b.keputusan).map(([id, k]) => ({ id, subtes: k.subtes, materi: k.materi }));
    for (const m of nilaiMateri(sampel, b.keputusan)) if (m.contoh) akhir.set(`${m.subtes}/${m.materi}`, { ...m, putaran: Number(n) });
  }
  return [...akhir.values()];
}
