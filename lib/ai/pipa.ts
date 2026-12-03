import type { QcSoal, Soal, Stimulus } from '../types';
import { nolPakai, tambahPakai, type Model, type Pemakaian } from './model';
import { PENJAWAB_SISTEM, promptPenjawab, promptTugas, SISTEM, type Permintaan } from './prompt';
import { cocokPenjawab, qcAntarSoal, qcLokal, type KonteksQc } from './qc';
import { keSoal, SKEMA_KELOMPOK, SKEMA_PENJAWAB, type KeluaranKelompok, type KeluaranPenjawab } from './skema';

export type Simpanan = { soal: Soal[]; stimulus: Record<string, Stimulus> };

export const panggilanBuat = (r: Permintaan, effort: 'low' | 'medium' | 'high' = 'high') => ({ sistem: SISTEM, pengguna: promptTugas(r), skema: SKEMA_KELOMPOK as object, effort, maksToken: 32000 });

/** Satu panggilan pembuatan. Masalah struktur dikembalikan agar kelompok bisa dibuat ulang. */
export async function buatKelompok(model: Model, r: Permintaan, effort: 'low' | 'medium' | 'high' = 'high', dibuat = new Date().toISOString()) {
  const h = await model.panggil(panggilanBuat(r, effort));
  if (!h.json) return { soal: [] as Soal[], stimulus: {} as Record<string, Stimulus>, masalah: [h.catatan ?? 'tidak ada keluaran'], pakai: h.pakai };
  const hasil = keSoal(h.json as KeluaranKelompok, { model: model.nama, dibuat });
  if (hasil.soal.length !== r.butir.length) hasil.masalah.push(`diminta ${r.butir.length} soal, diterima ${hasil.soal.length}`);
  return { ...hasil, pakai: h.pakai };
}

/**
 * QC otomatis: pemeriksaan lokal, antarsoal, dan penjawab buta.
 * Soal lolos bila tidak ada masalah dan penjawab buta memilih kunci dengan yakin.
 * Tanpa penjawab buta, soal bisa lolos QC lokal tetapi `cocok` tetap null, dan soal itu belum boleh disetujui otomatis.
 */
export async function qcDraf(model: Model | null, data: Simpanan, disetujui: Simpanan, konteks: KonteksQc, pada = new Date().toISOString(), setelahKelompok?: () => void): Promise<{ lolos: number; tolak: number; tertunda: number; pakai: Pemakaian }> {
  let pakai = nolPakai();
  let lolos = 0;
  let tolak = 0;
  let tertunda = 0;
  const antre = data.soal.filter((s) => s.status === 'draf-ai');
  const semua = [...disetujui.soal, ...data.soal];
  const antar = qcAntarSoal(semua, { ...disetujui.stimulus, ...data.stimulus });

  const grup = new Map<string, Soal[]>();
  for (const s of antre) {
    const k = s.stimulusId ?? s.id;
    grup.set(k, [...(grup.get(k) ?? []), s]);
  }
  // Soal tunggal dijawab berkelompok agar lebih hemat. Bacaan tetap per teks.
  const tunggal = [...grup.entries()].filter(([, xs]) => !xs[0].stimulusId).flatMap(([, xs]) => xs);
  const kelompok: Soal[][] = [...grup.values()].filter((xs) => xs[0].stimulusId);
  for (let i = 0; i < tunggal.length; i += 15) kelompok.push(tunggal.slice(i, i + 15));

  for (const xs of kelompok) {
    const stim = xs[0].stimulusId ? data.stimulus[xs[0].stimulusId] : undefined;
    let jawab: KeluaranPenjawab['jawaban'] = [];
    let catatan: string | undefined;
    if (model) {
      try {
        const h = await model.panggil({ sistem: PENJAWAB_SISTEM, pengguna: promptPenjawab(stim?.isi, xs), skema: SKEMA_PENJAWAB, effort: 'medium', maksToken: 8000 });
        pakai = tambahPakai(pakai, h.pakai);
        jawab = (h.json as KeluaranPenjawab | null)?.jawaban ?? [];
        catatan = h.catatan;
      } catch {
        // Gangguan jaringan bukan kesalahan soal. Kelompok ini tetap draf dan diperiksa pada jalan berikutnya.
        tertunda += xs.length;
        continue;
      }
    }
    xs.forEach((s, i) => {
      const lokal = qcLokal(s, stim, konteks);
      const masalah = [...lokal.masalah, ...(antar.get(s.id) ?? [])];
      const peringatan = [...lokal.peringatan];
      const j = jawab.find((x) => x.nomor === i + 1);
      let cocok: boolean | null = null;
      if (model) {
        if (!j) masalah.push(`penjawab buta tidak menjawab${catatan ? ` (${catatan})` : ''}`);
        else {
          cocok = cocokPenjawab(s, j.jawaban);
          if (!cocok) masalah.push(`penjawab buta memilih ${j.jawaban}, kunci ${'ABCDE'[s.kunci]}`);
          else if (!j.yakin) masalah.push('penjawab buta ragu, mungkin ada lebih dari satu jawaban');
        }
      } else peringatan.push('penjawab buta belum dijalankan');
      const qc: QcSoal = { penjawabButa: j?.jawaban ?? null, cocok, yakin: j?.yakin, masalah, peringatan, pada };
      s.asal = { ...s.asal, qc };
      s.status = masalah.length ? 'ditolak' : 'lolos-qc';
      if (masalah.length) tolak += 1;
      else lolos += 1;
    });
    setelahKelompok?.();
  }
  // Satu soal bacaan yang gagal membuat seluruh bacaan ditolak, karena bacaan dipakai utuh.
  for (const xs of grup.values()) {
    if (!xs[0].stimulusId || !xs.some((s) => s.status === 'ditolak')) continue;
    for (const s of xs) {
      if (s.status === 'ditolak') continue;
      s.status = 'ditolak';
      s.asal.qc?.masalah.push('soal lain pada bacaan yang sama gagal QC');
      lolos -= 1;
      tolak += 1;
    }
  }
  return { lolos, tolak, tertunda, pakai };
}

export type Keputusan = { keputusan: 'lolos' | 'revisi' | 'tolak'; catatan?: string; oleh?: string; pada: string };

/** Soal lolos QC yang penjawab butanya cocok, siap disetujui. */
export const siapOtomatis = (s: Soal) => s.status === 'lolos-qc' && s.asal.qc?.cocok === true && !s.telaah;

/** Memindahkan soal terpilih ke simpanan disetujui. Bacaan selalu dipindah utuh. */
export function setujui(draf: Simpanan, setuju: Simpanan, pilih: (s: Soal) => boolean): { pindah: number; tertahan: number } {
  const perBacaan = new Map<string, Soal[]>();
  for (const s of draf.soal) if (s.stimulusId) perBacaan.set(s.stimulusId, [...(perBacaan.get(s.stimulusId) ?? []), s]);
  let pindah = 0;
  let tertahan = 0;
  const sisa: Soal[] = [];
  for (const s of draf.soal) {
    const anggota = s.stimulusId ? perBacaan.get(s.stimulusId)! : [s];
    if (anggota.every(pilih)) {
      setuju.soal.push({ ...s, status: 'disetujui' });
      if (s.stimulusId && draf.stimulus[s.stimulusId]) setuju.stimulus[s.stimulusId] = draf.stimulus[s.stimulusId];
      pindah += 1;
    } else {
      if (pilih(s)) tertahan += 1;
      sisa.push(s);
    }
  }
  const pakai = new Set(sisa.map((s) => s.stimulusId).filter(Boolean));
  draf.soal = sisa;
  draf.stimulus = Object.fromEntries(Object.entries(draf.stimulus).filter(([id]) => pakai.has(id)));
  return { pindah, tertahan };
}

/** Keputusan penelaah dari menu Telaah contoh dicatat pada soal di draf maupun soal yang sudah disetujui. */
export function terapkanKeputusan(draf: Simpanan, setuju: Simpanan, keputusan: Record<string, Keputusan>): { dicatat: number; ditarik: number } {
  let dicatat = 0;
  let ditarik = 0;
  for (const s of draf.soal) {
    const k = keputusan[s.id];
    if (!k) continue;
    s.telaah = { keputusan: k.keputusan, catatan: k.catatan, oleh: k.oleh, pada: k.pada };
    if (k.keputusan === 'tolak') s.status = 'ditolak';
    dicatat += 1;
  }
  setuju.soal = setuju.soal.filter((s) => {
    const k = keputusan[s.id];
    if (!k) return true;
    dicatat += 1;
    if (k.keputusan === 'lolos') { s.telaah = { keputusan: k.keputusan, catatan: k.catatan, oleh: k.oleh, pada: k.pada }; return true; }
    // Soal disetujui yang ternyata bermasalah kembali ke draf dengan catatannya.
    draf.soal.push({ ...s, status: k.keputusan === 'tolak' ? 'ditolak' : 'lolos-qc', telaah: { keputusan: k.keputusan, catatan: k.catatan, oleh: k.oleh, pada: k.pada } });
    if (s.stimulusId && setuju.stimulus[s.stimulusId]) draf.stimulus[s.stimulusId] = setuju.stimulus[s.stimulusId];
    ditarik += 1;
    return false;
  });
  // Teks bacaan yang tidak lagi dipakai soal disetujui ikut keluar, agar tidak terbawa ke aplikasi.
  const dipakai = new Set(setuju.soal.map((s) => s.stimulusId).filter(Boolean));
  setuju.stimulus = Object.fromEntries(Object.entries(setuju.stimulus).filter(([id]) => dipakai.has(id)));
  return { dicatat, ditarik };
}
