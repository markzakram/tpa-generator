'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bacaan, HURUF, IsiSoal, LabelSoal, PanelMutu } from './IsiSoal';
import { paragrafDirujuk } from '@/lib/bacaan';
import { LABEL_SUMBER, namaMateri } from '@/lib/blueprint';
import { levelSoal } from '@/lib/mutu';
import type { Batch, Soal } from '@/lib/types';

/** Dua cara membaca Hasil paket: per soal (daftar, soal, mutu) dan baca berurutan (naskah). */

export type AksiBaca = {
  ganti: (ids: string[]) => void;
  sunting: (s: Soal) => void;
  salin: (ids: string[]) => void;
};

type PropsBaca = {
  batch: Batch; ids: string[]; idAktif: string; setAktif: (id: string) => void; pindah: (arah: 1 | -1) => void;
  peserta: boolean; pembahasan: boolean; ukuran: string; cocok: Set<string> | null;
  pilih: Set<string>; setPilih: React.Dispatch<React.SetStateAction<Set<string>>>; aksi: AksiBaca;
};

type Kelompok = { materi: string; stimulusId?: string; ids: string[]; awal: number };

/** Soal berurutan dengan materi (dan bacaan) yang sama menjadi satu kelompok. */
export function kelompokkan(batch: Batch, ids: string[]): Kelompok[] {
  const hasil: Kelompok[] = [];
  ids.forEach((id, i) => {
    const s = batch.soal[id];
    const akhir = hasil[hasil.length - 1];
    if (akhir && akhir.materi === s.materi && akhir.stimulusId === s.stimulusId) akhir.ids.push(id);
    else hasil.push({ materi: s.materi, stimulusId: s.stimulusId, ids: [id], awal: i });
  });
  return hasil;
}

const rentang = (g: Kelompok) => (g.ids.length > 1 ? `${g.awal + 1}–${g.awal + g.ids.length}` : `${g.awal + 1}`);

function labelKelompok(batch: Batch, g: Kelompok) {
  const s = batch.soal[g.ids[0]];
  return `${namaMateri(s.subtes, s.materi)} · ${rentang(g)}`;
}

const alih = (set: Set<string>, id: string) => { const n = new Set(set); if (n.has(id)) n.delete(id); else n.add(id); return n; };

function Navigasi({ pindah, nomor, jumlah }: { pindah: (arah: 1 | -1) => void; nomor: number; jumlah: number }) {
  return (
    <span className="kanan">
      <button type="button" className="btn btn-sm" aria-label="Soal sebelumnya" disabled={nomor <= 1} onClick={() => pindah(-1)}>←</button>
      <span className="small" aria-live="polite">{nomor} / {jumlah}</span>
      <button type="button" className="btn btn-sm" aria-label="Soal berikutnya" disabled={nomor >= jumlah} onClick={() => pindah(1)}>→</button>
    </span>
  );
}

type Saringan = 'semua' | 'catatan' | Soal['sumber'];

/** Daftar nomor di kiri, soal di tengah, mutu di kanan. Soal bacaan memakai belah layar: teks di tengah, soal di kanan. */
export function TampilanSoal(p: PropsBaca) {
  const { batch, ids, idAktif } = p;
  const [saring, setSaring] = useState<Saringan>('semua');
  const s = batch.soal[idAktif];
  const nomor = ids.indexOf(idAktif) + 1;
  const stim = s.stimulusId ? batch.stimulus[s.stimulusId] : undefined;
  const sorot = useMemo(() => (stim && !p.peserta ? paragrafDirujuk(s) : undefined), [s, stim, p.peserta]);
  const info = useMemo(() => ids.map((id, i) => ({ id, no: i + 1, soal: batch.soal[id], level: levelSoal(batch.soal[id]) })), [batch, ids]);
  const masuk = (x: (typeof info)[number], k: Saringan) => k === 'semua' || (k === 'catatan' ? x.level !== 'ok' : x.soal.sumber === k);
  const tampil = info.filter((x) => masuk(x, saring) && (!p.cocok || p.cocok.has(x.id)));
  const saringan = (['semua', 'catatan', 'ai', 'variasi', 'figural'] as Saringan[]).filter((k) => k === 'semua' || info.some((x) => masuk(x, k)));
  const kel = useMemo(() => kelompokkan(batch, ids), [batch, ids]);
  const judul = new Map(kel.map((g) => [g.ids[0], labelKelompok(batch, g)]));
  let judulTertunda = '';

  // Baris soal aktif dijaga tetap terlihat saat pindah dengan J/K, tanpa ikut menggulir halaman.
  const gulir = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wadah = gulir.current;
    const baris = wadah?.querySelector<HTMLElement>('.baris-soal.aktif');
    if (!wadah || !baris) return;
    const atas = baris.getBoundingClientRect().top - wadah.getBoundingClientRect().top + wadah.scrollTop;
    if (atas - 30 < wadah.scrollTop) wadah.scrollTop = Math.max(0, atas - 30);
    else if (atas + baris.offsetHeight > wadah.scrollTop + wadah.clientHeight) wadah.scrollTop = atas + baris.offsetHeight - wadah.clientHeight + 8;
  }, [idAktif, p.cocok, saring]);

  return (
    <div className={'baca-tiga' + (stim ? ' dengan-bacaan' : '')}>
      <section className="baca-panel daftar" aria-label="Daftar soal">
        <div className="baca-kepala" role="group" aria-label="Saring daftar">
          {saringan.map((k) => (
            <button key={k} type="button" className={'chip' + (saring === k ? ' aktif' : '')} aria-pressed={saring === k} onClick={() => setSaring(k)}>
              {k === 'semua' ? 'Semua' : k === 'catatan' ? 'Catatan' : LABEL_SUMBER[k]} {info.filter((x) => masuk(x, k)).length}
            </button>
          ))}
        </div>
        <div className="daftar-gulir" ref={gulir}>
          {info.map((x) => {
            // Judul kelompok menempel pada soal pertama yang tampil di kelompok itu.
            if (judul.has(x.id)) judulTertunda = judul.get(x.id)!;
            if (!tampil.includes(x)) return null;
            const kepala = judulTertunda;
            judulTertunda = '';
            return (
              <div key={x.id}>
                {kepala ? <div className="judul-grup">{kepala}</div> : null}
                <div className={'baris-soal' + (x.id === idAktif ? ' aktif' : '')}>
                  <input type="checkbox" aria-label={`Pilih soal ${x.no}`} checked={p.pilih.has(x.id)} onChange={() => p.setPilih((y) => alih(y, x.id))} />
                  <button type="button" aria-current={x.id === idAktif ? 'true' : undefined} onClick={() => p.setAktif(x.id)}>
                    <span className="no">{x.no}</span>
                    <span className="sb">{x.soal.submateri ? namaMateri(x.soal.subtes, x.soal.materi, x.soal.submateri).replace(/^.* - /, '') : x.soal.asal.kataUji ?? namaMateri(x.soal.subtes, x.soal.materi)}</span>
                    <span className={'tag ' + x.soal.sumber}>{LABEL_SUMBER[x.soal.sumber]}</span>
                    <span className="kc">{p.peserta ? '' : HURUF[x.soal.kunci]}</span>
                    <span className={'titik ' + x.level} role="img" aria-label={x.level === 'ok' ? 'lolos cek' : x.level === 'catatan' ? 'ada catatan' : 'ada galat'} />
                  </button>
                </div>
              </div>
            );
          })}
          {!tampil.length && <p className="small" style={{ padding: 14 }}>Tidak ada soal pada saringan ini.</p>}
        </div>
        <div className="baca-kaki">
          <span className="small">{p.pilih.size} dipilih</span>
          {p.pilih.size > 0 && <button type="button" className="btn btn-sm" onClick={() => p.setPilih(new Set())}>Kosongkan</button>}
          <button type="button" className="btn btn-sm" disabled={!p.pilih.size} onClick={() => p.aksi.ganti(ids.filter((id) => p.pilih.has(id)))}>Ganti terpilih</button>
          <button type="button" className="btn btn-sm" disabled={!p.pilih.size} onClick={() => p.aksi.salin(ids.filter((id) => p.pilih.has(id)))}>Salin terpilih</button>
        </div>
      </section>

      {stim && (
        <section className="baca-panel" aria-label="Bacaan">
          <div className="baca-kepala">
            <span className="tag" style={{ fontWeight: 700 }}>Bacaan · soal {rentang(kel.find((g) => g.ids.includes(idAktif))!)}</span>
            {sorot && sorot.size > 0 && <span className="small kanan"><i className="kotak-sorot" aria-hidden="true" />dirujuk soal aktif</span>}
          </div>
          <div className="baca-gulir" style={{ fontSize: p.ukuran }}><Bacaan stimulus={stim} sorot={sorot} /></div>
        </section>
      )}

      <section className="baca-panel soal-aktif" aria-label="Soal">
        <div className="baca-kepala">
          <LabelSoal soal={s} nomor={nomor} ringkas={!stim} />
          <Navigasi pindah={p.pindah} nomor={nomor} jumlah={ids.length} />
        </div>
        <div className="baca-gulir" style={{ fontSize: p.ukuran }}>
          <div className="lebar-baca">
            <IsiSoal soal={s} peserta={p.peserta} pembahasan={p.pembahasan} />
            {stim && !p.peserta && <details className="mutu-ringkas"><summary>Mutu otomatis dan asal soal</summary><div className="stack" style={{ gap: 8 }}><PanelMutu soal={s} /></div></details>}
          </div>
        </div>
        <div className="baca-kaki no-print">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => p.aksi.ganti([s.id])}>Ganti nomor ini</button>
          <button type="button" className="btn btn-sm" onClick={() => p.aksi.sunting(s)}>Sunting</button>
          <button type="button" className="btn btn-sm" onClick={() => p.aksi.salin([s.id])}>Salin ke Word</button>
          <span className="small kanan">J/K pindah soal</span>
        </div>
      </section>

      {!stim && <aside className="baca-kanan" aria-label="Mutu dan asal soal">{p.peserta ? <section className="card mutu-panel"><p className="small" style={{ margin: 0 }}>Kunci, pembahasan, dan mutu disembunyikan pada tampilan peserta.</p></section> : <PanelMutu soal={s} />}</aside>}
    </div>
  );
}

export type ModeNaskah = 'soal' | 'kunci' | 'lengkap';

/** Baca berurutan: satu subtes utuh seperti naskah, dengan daftar isi dan aksi kecil di setiap soal. */
export function TampilanNaskah({ batch, ids, ukuran, cocok, aksi, mode }: { batch: Batch; ids: string[]; ukuran: string; cocok: Set<string> | null; aksi: AksiBaca; mode: ModeNaskah }) {
  const kel = useMemo(() => kelompokkan(batch, ids), [batch, ids]);
  const ke = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div className="baca-naskah">
      <nav className="baca-panel toc" aria-label="Daftar isi subtes">
        <div className="small" style={{ fontWeight: 700, margin: '0 8px 6px' }}>Daftar isi</div>
        {kel.map((g) => <button key={g.awal} type="button" onClick={() => ke('naskah-g' + g.awal)}>{labelKelompok(batch, g)}</button>)}
      </nav>
      <article className="naskah" style={{ fontSize: ukuran }}>
        {kel.filter((g) => !cocok || g.ids.some((id) => cocok.has(id))).map((g) => {
          const stim = g.stimulusId ? batch.stimulus[g.stimulusId] : undefined;
          return (
            <section key={g.awal} id={'naskah-g' + g.awal} className="naskah-grup" aria-label={labelKelompok(batch, g)}>
              <h2>{labelKelompok(batch, g)}</h2>
              {stim && (
                <div style={{ marginTop: 10 }}>
                  <div className="small" style={{ marginBottom: 8 }}><span className="tag" style={{ fontWeight: 700 }}>Bacaan untuk soal nomor {rentang(g)}</span></div>
                  <Bacaan stimulus={stim} />
                </div>
              )}
              {g.ids.filter((id) => !cocok || cocok.has(id)).map((id) => {
                const s = batch.soal[id];
                return (
                  <div key={id} className="naskah-soal">
                    <div className="naskah-kepala">
                      <span className="nomor">{ids.indexOf(id) + 1}.</span>
                      <LabelSoal soal={s} ringkas />
                      <span className="aksi-kecil no-print">
                        <button type="button" onClick={() => aksi.ganti([id])}>Ganti</button>
                        <button type="button" onClick={() => aksi.sunting(s)}>Sunting</button>
                        <button type="button" onClick={() => aksi.salin([id])}>Salin</button>
                      </span>
                    </div>
                    <IsiSoal soal={s} peserta={mode === 'soal'} pembahasan={mode === 'lengkap'} />
                  </div>
                );
              })}
            </section>
          );
        })}
      </article>
    </div>
  );
}
