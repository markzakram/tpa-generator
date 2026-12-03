import type { Batch } from './types';

/** Penyimpanan peramban: batch di IndexedDB. Semua akses dibungkus try/catch. */
const DB = 'tpa-generator';
const STORE = 'batch';
const KUNCI_TERAKHIR = 'tpa-batch-terakhir';

function buka(): Promise<IDBDatabase> {
  return new Promise((ok, gagal) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => gagal(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, kerja: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await buka();
  return new Promise((ok, gagal) => {
    const req = kerja(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => gagal(req.error);
  });
}

export async function simpanBatch(b: Batch) {
  try {
    await tx('readwrite', (s) => s.put(b));
    localStorage.setItem(KUNCI_TERAKHIR, b.id);
  } catch { /* penyimpanan tidak tersedia */ }
}
export async function hapusBatch(id: string) {
  try { await tx('readwrite', (s) => s.delete(id)); } catch { /* abaikan */ }
}
export async function daftarBatch(): Promise<Batch[]> {
  try {
    return ((await tx('readonly', (s) => s.getAll())) as Batch[]).sort((a, b) => b.dibuat.localeCompare(a.dibuat));
  } catch { return []; }
}
export async function batchTerakhir(): Promise<Batch | null> {
  try {
    const id = localStorage.getItem(KUNCI_TERAKHIR);
    return id ? ((await tx('readonly', (s) => s.get(id))) as Batch) ?? null : null;
  } catch { return null; }
}
export function pilihBatch(id: string) {
  try { localStorage.setItem(KUNCI_TERAKHIR, id); } catch { /* abaikan */ }
}

/** Cadangan workspace: semua batch dalam satu berkas JSON. */
export type Cadangan = { jenis: 'cadangan-tpa-generator'; versi: 1; dibuat: string; batch: Batch[] };

export const buatCadangan = (batch: Batch[], dibuat = new Date().toISOString()): Cadangan => ({ jenis: 'cadangan-tpa-generator', versi: 1, dibuat, batch });

/** Membaca berkas cadangan. Melempar galat bila bentuknya bukan cadangan aplikasi ini. */
export function uraiCadangan(teks: string): Batch[] {
  const x = JSON.parse(teks) as Partial<Cadangan>;
  if (x.jenis !== 'cadangan-tpa-generator' || !Array.isArray(x.batch)) throw new Error('Berkas ini bukan cadangan TPA Generator.');
  for (const b of x.batch) {
    if (!b?.id || !b.paket || !b.soal) throw new Error('Isi cadangan tidak lengkap.');
  }
  return x.batch;
}

export async function pulihkanBatch(batch: Batch[]): Promise<number> {
  for (const b of batch) await tx('readwrite', (s) => s.put(b));
  return batch.length;
}
