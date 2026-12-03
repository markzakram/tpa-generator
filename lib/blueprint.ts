import data from '@/data/tpa-blueprint.json';
import type { BagianPaket, Blueprint, KodeSubtes, Materi, Pengaturan, Subtes, SumberSoal } from './types';

export const BLUEPRINT = data as unknown as Blueprint;

/** Batch produksi JagoTPA. `npm run generate` tanpa opsi merakit profil ini. */
export const PROFIL_PRODUKSI = '10to5latol';

/** Satu baris kuota terkecil: satu submateri, atau materi bila tidak punya submateri. */
export type Kuota = { subtes: KodeSubtes; materi: string; submateri?: string; soal: number; sumber: SumberSoal };

export function kuotaSubmateri(p?: Pick<Pengaturan, 'kuotaBebas'> & { profil?: string }, b: Blueprint = BLUEPRINT): Kuota[] {
  const hasil: Kuota[] = [];
  const atur = p?.kuotaBebas ?? b.profil.find((x) => x.kode === p?.profil)?.kuota;
  for (const s of b.subtes) {
    for (const m of s.materi) {
      const pilih = atur ? atur[`${s.kode}/${m.kode}`] ?? 0 : m.soal;
      const persis = atur ? m.submateri.map((x) => atur[`${s.kode}/${m.kode}/${x.kode}`]) : [];
      if (persis.some((v) => v !== undefined)) {
        m.submateri.forEach((x, i) => hasil.push({ subtes: s.kode, materi: m.kode, submateri: x.kode, soal: persis[i] ?? 0, sumber: m.sumber }));
      } else if (m.submateri.length) {
        // Kuota di bawah tryout lengkap dibagi menurut proporsi rincian kuota, dengan sisa terbesar agar jumlahnya tepat.
        const dasar = m.submateri.map((x) => (x.soal / m.soal) * pilih);
        const bulat = dasar.map(Math.floor);
        const sisa = pilih - bulat.reduce((a, b) => a + b, 0);
        dasar.map((v, i) => ({ i, f: v - bulat[i] })).sort((a, b) => b.f - a.f).slice(0, sisa).forEach(({ i }) => { bulat[i] += 1; });
        m.submateri.forEach((x, i) => hasil.push({ subtes: s.kode, materi: m.kode, submateri: x.kode, soal: bulat[i], sumber: m.sumber }));
      } else hasil.push({ subtes: s.kode, materi: m.kode, soal: pilih, sumber: m.sumber });
    }
  }
  return hasil.filter((q) => q.soal > 0);
}

/** Susunan paket menurut profil. Profil biasa hanya punya satu bagian. */
export function bagianPaket(p: Pick<Pengaturan, 'profil' | 'jumlahPaket'>, b: Blueprint = BLUEPRINT): BagianPaket[] {
  return b.profil.find((x) => x.kode === p.profil)?.susunan ?? [{ profil: p.profil, jumlah: p.jumlahPaket, awalan: 'P' }];
}

export const jumlahPaketBatch = (p: Pick<Pengaturan, 'profil' | 'jumlahPaket'>, b: Blueprint = BLUEPRINT) => bagianPaket(p, b).reduce((n, x) => n + x.jumlah, 0);

/** Total soal yang dibutuhkan satu batch per baris kuota, lintas bagian paket. */
export function kebutuhanBatch(p: Pick<Pengaturan, 'profil' | 'jumlahPaket' | 'kuotaBebas'>, b: Blueprint = BLUEPRINT): Kuota[] {
  const peta = new Map<string, Kuota>();
  for (const bag of bagianPaket(p, b)) {
    for (const q of kuotaSubmateri(bag.profil === p.profil ? p : { profil: bag.profil }, b)) {
      const k = `${q.subtes}/${q.materi}/${q.submateri ?? '-'}`;
      peta.set(k, { ...q, soal: (peta.get(k)?.soal ?? 0) + q.soal * bag.jumlah });
    }
  }
  return [...peta.values()];
}

/** Kuota satu materi pada satu profil. */
export function kuotaMateri(profil: string | undefined, subtes: KodeSubtes, materi: string, b: Blueprint = BLUEPRINT): number {
  return kuotaSubmateri({ profil }, b).filter((q) => q.subtes === subtes && q.materi === materi).reduce((n, q) => n + q.soal, 0);
}

export function menitSubtes(profil: string | undefined, s: Subtes, b: Blueprint = BLUEPRINT): number {
  return b.profil.find((x) => x.kode === profil)?.menit?.[s.kode] ?? s.menit;
}

export function namaMateri(subtes: KodeSubtes, materi: string, submateri?: string, b: Blueprint = BLUEPRINT): string {
  const m = b.subtes.find((s) => s.kode === subtes)?.materi.find((x) => x.kode === materi);
  if (!m) return materi;
  const sub = m.submateri.find((x) => x.kode === submateri);
  return sub && sub.nama !== m.nama ? `${m.nama} - ${sub.nama}` : m.nama;
}

export const namaSubtes = (kode: KodeSubtes, b: Blueprint = BLUEPRINT) => b.subtes.find((s) => s.kode === kode)?.nama ?? kode;

export const LABEL_SUMBER: Record<SumberSoal, string> = {
  ai: 'AI',
  variasi: 'Variasi',
  figural: 'Figural',
};

const SUMBER_SAH: SumberSoal[] = ['ai', 'variasi', 'figural'];

export function semuaMateri(b: Blueprint = BLUEPRINT): Materi[] {
  return b.subtes.flatMap((s) => s.materi);
}

/** Memeriksa seluruh aturan kuota. Mengembalikan daftar masalah; kosong berarti sah. */
export function periksaBlueprint(b: Blueprint): string[] {
  const masalah: string[] = [];

  const totalSoal = b.subtes.reduce((n, s) => n + s.soal, 0);
  const totalMenit = b.subtes.reduce((n, s) => n + s.menit, 0);
  if (totalSoal !== b.soalPerPaket) masalah.push(`Total soal ${totalSoal}, seharusnya ${b.soalPerPaket}.`);
  if (totalMenit !== b.menitPerPaket) masalah.push(`Total menit ${totalMenit}, seharusnya ${b.menitPerPaket}.`);

  const tingkat = b.tingkat.mudah + b.tingkat.sedang + b.tingkat.sulit;
  if (tingkat !== 100) masalah.push(`Sebaran tingkat berjumlah ${tingkat}, seharusnya 100.`);

  const kodeTerpakai = new Set<string>();
  for (const s of b.subtes) {
    const jumlahMateri = s.materi.reduce((n, m) => n + m.soal, 0);
    if (jumlahMateri !== s.soal) masalah.push(`${s.nama}: materi berjumlah ${jumlahMateri}, seharusnya ${s.soal}.`);

    let berikut = 1;
    for (const m of s.materi) {
      const kode = `${s.kode}/${m.kode}`;
      if (kodeTerpakai.has(kode)) masalah.push(`Kode materi ganda: ${kode}.`);
      kodeTerpakai.add(kode);

      if (!SUMBER_SAH.includes(m.sumber)) masalah.push(`${m.nama}: sumber "${m.sumber}" tidak dikenal.`);

      const [awal, akhir] = m.rentang;
      if (awal !== berikut) masalah.push(`${s.nama} ${m.nama}: rentang mulai ${awal}, seharusnya ${berikut}.`);
      if (akhir - awal + 1 !== m.soal) masalah.push(`${s.nama} ${m.nama}: rentang ${awal}-${akhir} tidak sama dengan kuota ${m.soal}.`);
      berikut = akhir + 1;

      if (m.submateri.length > 0) {
        const jumlahSub = m.submateri.reduce((n, x) => n + x.soal, 0);
        if (jumlahSub !== m.soal) masalah.push(`${s.nama} ${m.nama}: submateri berjumlah ${jumlahSub}, seharusnya ${m.soal}.`);
      }
    }
    if (berikut - 1 !== s.soal) masalah.push(`${s.nama}: nomor berakhir di ${berikut - 1}, seharusnya ${s.soal}.`);
  }

  for (const p of b.profil) {
    if (p.susunan) {
      for (const x of p.susunan) if (!b.profil.some((y) => y.kode === x.profil && !y.susunan)) masalah.push(`Profil ${p.nama}: bagian "${x.profil}" tidak dikenal.`);
      if (new Set(p.susunan.map((x) => x.awalan)).size !== p.susunan.length) masalah.push(`Profil ${p.nama}: awalan paket ganda.`);
    }
    if (!p.soal) continue;
    const jumlah = p.soal.verbal + p.soal.kuantitatif + p.soal.penalaran;
    if (p.kode === 'latol' && jumlah !== 50) masalah.push(`Profil ${p.nama} berjumlah ${jumlah}, seharusnya 50.`);
    const kuota = p.kuota ?? {};
    for (const s of b.subtes) {
      const isi = Object.entries(kuota).filter(([k]) => k.startsWith(`${s.kode}/`));
      const total = isi.reduce((n, [, v]) => n + v, 0);
      if (total !== p.soal[s.kode]) masalah.push(`Profil ${p.nama}: ${s.nama} berjumlah ${total}, seharusnya ${p.soal[s.kode]}.`);
      for (const [k, v] of isi) {
        const [, mat, sub] = k.split('/');
        const m = s.materi.find((x) => x.kode === mat);
        const batas = sub ? m?.submateri.find((x) => x.kode === sub)?.soal : m?.soal;
        if (batas === undefined) masalah.push(`Profil ${p.nama}: kuota "${k}" tidak dikenal.`);
        else if (v > batas) masalah.push(`Profil ${p.nama}: kuota "${k}" melebihi tryout lengkap.`);
      }
    }
  }

  return masalah;
}
