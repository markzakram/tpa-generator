'use client';

import { useMemo, useState } from 'react';
import indeksData from '@/data/fr-indeks.json';
import sumberData from '@/data/fr-sumber.json';
import { BLUEPRINT } from '@/lib/blueprint';
import type { EntriFr, IndeksFr, KodeSubtes, StatusAuditFr, SumberFr } from '@/lib/types';

const indeks = indeksData as unknown as IndeksFr;
const sumber = sumberData as unknown as SumberFr;

const LABEL_STATUS: Record<StatusAuditFr, string> = { ok: 'Tidak ada temuan', 'kunci-janggal': 'Kunci janggal', 'tanpa-kunci': 'Tanpa kunci', 'perlu-cek': 'Perlu dicek' };
const KELAS: Record<StatusAuditFr, string> = { ok: 'tag lulus', 'kunci-janggal': 'tag gagal', 'tanpa-kunci': 'tag gagal', 'perlu-cek': 'tag revisi' };
const URUT = Object.keys(LABEL_STATUS) as StatusAuditFr[];

export function ReferensiFr() {
  const [subtes, setSubtes] = useState<KodeSubtes | 'semua'>('semua');
  const [status, setStatus] = useState<StatusAuditFr | 'semua'>('semua');
  const baris = useMemo(() => indeks.entri.filter((e: EntriFr) => (subtes === 'semua' || e.subtes === subtes) && (status === 'semua' || e.status === status)), [subtes, status]);

  return (
    <>
      <div>
        <h1 className="page-title">Referensi FR</h1>
        <p className="sub">FR menjadi acuan pola dan pembanding kemiripan, dan tidak masuk paket. Teks soal hanya bisa dibuka lewat dokumen sumber di Drive, sesuai izin dokumen masing-masing. Dicek {sumber.dicek}.</p>
      </div>
      <div className="row" style={{ gap: 12 }}>
        {URUT.map((st) => <div key={st} className="stat"><div className="lbl">{LABEL_STATUS[st]}</div><div className="val">{indeks.ringkasan[st]}</div><div className="small">{BLUEPRINT.subtes.map((s) => `${s.nama} ${indeks.entri.filter((e) => e.subtes === s.kode && e.status === st).length}`).join(' · ')}</div></div>)}
      </div>
      <section className="card">
        <h2>Dokumen sumber</h2>
        <div className="tbl-wrap">
          <table className="tbl" style={{ minWidth: 560 }}>
            <thead><tr><th>Subtes</th><th>Dokumen</th><th>Catatan</th></tr></thead>
            <tbody>
              {BLUEPRINT.subtes.map((s) => {
                const x = sumber.subtes[s.kode];
                return <tr key={s.kode}><td><strong>{s.nama}</strong></td><td><a href={x.url} target="_blank" rel="noreferrer">{x.judul}</a></td><td>{x.catatan}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>{baris.length} soal FR</h2>
          <div className="row" style={{ gap: 8 }}>
            <div className="seg" role="group" aria-label="Saring subtes">
              <button type="button" aria-pressed={subtes === 'semua'} onClick={() => setSubtes('semua')}>Semua</button>
              {BLUEPRINT.subtes.map((s) => <button key={s.kode} type="button" aria-pressed={subtes === s.kode} onClick={() => setSubtes(s.kode)}>{s.nama}</button>)}
            </div>
            <div className="seg" role="group" aria-label="Saring status">
              <button type="button" aria-pressed={status === 'semua'} onClick={() => setStatus('semua')}>Semua status</button>
              {URUT.map((st) => <button key={st} type="button" aria-pressed={status === st} onClick={() => setStatus(st)}>{LABEL_STATUS[st]}</button>)}
            </div>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl" style={{ minWidth: 720 }}>
            <thead><tr><th>Subtes</th><th className="r">No</th><th>Materi</th><th>Submateri</th><th>Kunci FR</th><th>Status</th><th>Catatan</th></tr></thead>
            <tbody>
              {baris.map((e) => (
                <tr key={`${e.subtes}-${e.nomor}`}>
                  <td>{BLUEPRINT.subtes.find((s) => s.kode === e.subtes)?.nama}</td>
                  <td className="r num">{e.nomor}</td>
                  <td>{e.materi}</td>
                  <td>{e.submateri ?? ''}</td>
                  <td>{e.kunci ?? '-'}</td>
                  <td><span className={KELAS[e.status]}>{LABEL_STATUS[e.status]}</span></td>
                  <td>{e.catatan ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
