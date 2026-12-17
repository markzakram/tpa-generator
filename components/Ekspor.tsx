'use client';

import { strToU8, zipSync } from 'fflate';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { KartuSoal } from './IsiSoal';
import { useBatch } from './Kerangka';
import { BLUEPRINT } from '@/lib/blueprint';
import { csvBatch, laporanBatch } from '@/lib/ekspor/data';
import { berkasSiadu, CATEGORY_SIADU, dokumenKunci, dokumenNaskah, dokumenSiadu, type IsiDokumen } from '@/lib/ekspor/word';
import { svgKePng, unduh } from '@/lib/gambar-peramban';
import { buatCadangan, daftarBatch, hapusBatch, pulihkanBatch, uraiCadangan } from '@/lib/simpan';
import type { Batch } from '@/lib/types';

const PILIHAN = [
  ['siadu-equation', 'Word SiAdu, rumus equation Word (folder siadu-equation)'],
  ['siadu-latex', 'Word SiAdu, rumus teks $$LaTeX$$ (folder siadu-latex)'],
  ['soal', 'Naskah soal (Word, tanpa kunci)'],
  ['soal-kunci', 'Naskah soal berkunci (Word)'],
  ['pembahasan', 'Naskah soal + pembahasan (Word)'],
  ['kunci', 'Kunci jawaban (Word)'],
  ['csv', 'CSV per soal, untuk audit'],
  ['json', 'JSON batch'],
  ['laporan', 'Laporan ringkas (teks)'],
] as const;
type Isi = (typeof PILIHAN)[number][0];
const AWAL: Record<Isi, boolean> = { 'siadu-equation': true, 'siadu-latex': false, soal: false, 'soal-kunci': false, pembahasan: true, kunci: true, csv: true, json: true, laporan: true };

export function Ekspor() {
  const { batch, memuat, pindah, kabari } = useBatch();
  const [pilih, setPilih] = useState(AWAL);
  const [paket, setPaket] = useState('semua');
  const [proses, setProses] = useState<string | null>(null);
  const [galat, setGalat] = useState('');
  const [cetak, setCetak] = useState<null | 'soal' | 'pembahasan'>(null);
  const [semua, setSemua] = useState<Batch[]>([]);

  useEffect(() => { daftarBatch().then(setSemua); }, [batch?.id]);
  useEffect(() => {
    if (!cetak) return;
    const t = setTimeout(() => window.print(), 600);
    const selesai = () => setCetak(null);
    window.addEventListener('afterprint', selesai);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', selesai); };
  }, [cetak]);

  async function jalankan(b: Batch) {
    const D = await import('docx');
    const daftar = paket === 'semua' ? b.paket : b.paket.filter((x) => x.id === paket);
    const bagian = { ...b, paket: daftar };
    const berkas: Record<string, Uint8Array> = {};
    const tambah = async (nama: string, dok: InstanceType<typeof D.Document>) => { berkas[nama] = new Uint8Array(await (await D.Packer.toBlob(dok)).arrayBuffer()); };
    setGalat('');
    try {
      const cara = (['equation', 'latex'] as const).filter((c) => pilih[`siadu-${c}`]);
      if (cara.length) {
        const total = cara.length * daftar.reduce((n, pk) => n + BLUEPRINT.subtes.filter((s) => pk.soal[s.kode].length).length, 0);
        let ke = 0;
        for (const c of cara) {
          for (const pk of daftar) {
            for (const s of BLUEPRINT.subtes) {
              if (!pk.soal[s.kode].length) continue;
              ke += 1;
              setProses(`Menyiapkan SiAdu ${c === 'latex' ? 'LaTeX' : 'equation'} ${pk.nama ?? pk.id} ${s.nama} (${ke}/${total})…`);
              await tambah(berkasSiadu(pk, s.kode, c), await dokumenSiadu(D, svgKePng, b, pk, s.kode, c));
            }
          }
        }
      }
      for (const isi of ['soal', 'soal-kunci', 'pembahasan'] as IsiDokumen[]) {
        if (!pilih[isi as Isi]) continue;
        setProses(`Menyiapkan naskah ${isi}…`);
        await tambah(`naskah-${isi}.docx`, await dokumenNaskah(D, svgKePng, b, daftar, isi));
      }
      if (pilih.kunci) { setProses('Menyiapkan kunci…'); await tambah('kunci.docx', await dokumenKunci(D, b, daftar)); }
      if (pilih.csv) berkas['soal.csv'] = strToU8(csvBatch(bagian));
      if (pilih.json) berkas['batch.json'] = strToU8(JSON.stringify(b));
      if (pilih.laporan) berkas['laporan.txt'] = strToU8(laporanBatch(bagian));
      setProses('Mengemas ZIP…');
      unduh(`tpa-${b.pengaturan.seed}-${paket === 'semua' ? `${b.paket.length}-paket` : paket}.zip`, zipSync(berkas).slice().buffer, 'application/zip');
      kabari(`Ekspor selesai: ${Object.keys(berkas).length} berkas dalam satu ZIP.`);
    } catch (e) {
      setGalat(`Ekspor gagal: ${(e as Error).message}`);
    } finally {
      setProses(null);
    }
  }

  async function buang(b: Batch) {
    if (!window.confirm(`Hapus batch ${b.pengaturan.seed} dari peramban ini?`)) return;
    await hapusBatch(b.id);
    const sisa = await daftarBatch();
    setSemua(sisa);
    if (batch?.id === b.id) pindah(sisa[0] ?? null);
    kabari(`Batch ${b.pengaturan.seed} dihapus dari peramban ini.`);
  }

  async function pulihkan(f: File) {
    try {
      const n = await pulihkanBatch(uraiCadangan(await f.text()));
      const isi = await daftarBatch();
      setSemua(isi);
      if (!batch && isi[0]) pindah(isi[0]);
      kabari(`${n} batch dipulihkan dari cadangan.`);
    } catch (e) {
      setGalat(`Cadangan gagal dibaca: ${(e as Error).message}`);
    }
  }

  const daftarCetak = batch ? (paket === 'semua' ? batch.paket : batch.paket.filter((x) => x.id === paket)) : [];

  return (
    <>
      <div className="no-print">
        <h1 className="page-title">Ekspor</h1>
        <p className="sub">{batch ? `Seed ${batch.pengaturan.seed} · ${batch.paket.length} paket · ${Object.keys(batch.soal).length.toLocaleString('id-ID')} soal` : memuat ? 'Memuat batch…' : 'Belum ada batch untuk diekspor.'}</p>
      </div>
      {galat && <div className="note warn no-print" role="alert">{galat}</div>}

      {batch ? (
        <div className="cols no-print">
          <section className="card grow stack">
            <div className="field"><label htmlFor="paket">Paket</label>
              <select id="paket" className="input" style={{ width: 'auto' }} value={paket} onChange={(e) => setPaket(e.target.value)}>
                <option value="semua">Semua ({batch.paket.length} paket)</option>
                {batch.paket.map((x) => <option key={x.id} value={x.id}>{x.nama ?? x.id}</option>)}
              </select>
            </div>
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend className="small" style={{ marginBottom: 6 }}>Isi ZIP</legend>
              {PILIHAN.map(([k, label]) => (
                <label key={k} className="row" style={{ gap: 8, padding: '4px 0', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                  <input type="checkbox" checked={pilih[k]} onChange={(e) => setPilih({ ...pilih, [k]: e.target.checked })} />{label}
                </label>
              ))}
            </fieldset>
            <div className="row">
              <button type="button" className="btn btn-primary" disabled={!!proses || !Object.values(pilih).some(Boolean)} onClick={() => jalankan(batch)}>{proses ? 'Menyiapkan…' : 'Unduh ZIP'}</button>
              <button type="button" className="btn" disabled={paket === 'semua'} onClick={() => setCetak('soal')}>Cetak / PDF soal</button>
              <button type="button" className="btn" disabled={paket === 'semua'} onClick={() => setCetak('pembahasan')}>Cetak / PDF + pembahasan</button>
            </div>
            {paket === 'semua' && <p className="small" style={{ margin: 0 }}>Cetak dilakukan per paket. Pilih satu paket lebih dulu.</p>}
            {proses && <div role="status" className="note info">{proses} Paket lengkap bisa butuh beberapa menit. Biarkan tab ini tetap terlihat, karena tab di latar belakang berjalan jauh lebih lambat.</div>}
          </section>
          <section className="card side">
            <h2>Catatan SiAdu</h2>
            <p className="sub">Setiap soal memakai <strong>Option New</strong>. Gambar disematkan di dokumen. Pilih salah satu format rumus, atau keduanya:</p>
            <ul className="small" style={{ margin: '0 0 10px', paddingLeft: 18 }}>
              <li><strong>Equation Word:</strong> rumus tampil jadi dan bisa disunting di Word.</li>
              <li><strong>Teks LaTeX:</strong> rumus ditulis sebagai kode, misalnya <code>{'$$\\frac{1}{2}$$'}</code>.</li>
            </ul>
            <p className="small">Isi soal dan kunci kedua format sama. Angka tanpa operasi ditulis sebagai teks biasa.</p>
            <p className="small">Category <strong>{CATEGORY_SIADU}</strong></p>
          </section>
        </div>
      ) : !memuat ? <section className="card no-print"><Link className="btn btn-primary" href="/buat">Buat paket</Link></section> : null}

      <section className="card no-print">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <h2 style={{ margin: 0 }}>Riwayat dan cadangan</h2>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn btn-sm" disabled={!semua.length} onClick={() => unduh(`tpa-cadangan-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(buatCadangan(semua)), 'application/json')}>Unduh cadangan</button>
            <label className="btn btn-sm">Pulihkan dari berkas<input className="sr-only" type="file" accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; if (f) pulihkan(f); e.target.value = ''; }} /></label>
          </div>
        </div>
        <p className="small" style={{ margin: '0 0 8px' }}>Batch tersimpan di peramban ini saja. Unduh cadangan sebelum membersihkan data peramban atau berpindah komputer.</p>
        {semua.length ? (
          <div className="tbl-wrap">
            <table className="tbl num" style={{ minWidth: 600 }}>
              <thead><tr><th>Seed</th><th>Dibuat</th><th className="r">Paket</th><th className="r">Soal</th><th>Keadaan</th><th></th></tr></thead>
              <tbody>
                {semua.map((x) => (
                  <tr key={x.id}>
                    <td><strong>{x.pengaturan.seed}</strong></td>
                    <td>{new Date(x.dibuat).toLocaleString('id-ID')}</td>
                    <td className="r">{x.paket.length}</td>
                    <td className="r">{Object.keys(x.soal).length.toLocaleString('id-ID')}</td>
                    <td>{batch?.id === x.id ? <span className="tag lulus">Sedang dipakai</span> : x.laporan.kurang.length ? <span className="tag gagal">Kurang {x.laporan.kurang.length} kelompok</span> : <span className="tag">Lengkap</span>}</td>
                    <td className="r" style={{ whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-sm" disabled={batch?.id === x.id} onClick={() => { pindah(x, `Batch ${x.pengaturan.seed} dipakai.`); setPaket('semua'); }}>Pakai</button>{' '}
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => buang(x)}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="sub">Belum ada batch tersimpan.</p>}
      </section>

      {cetak && batch && (
        <div className="print-area">
          {daftarCetak.map((pk) => (
            <section key={pk.id}>
              <h1 style={{ fontSize: 22 }}>{BLUEPRINT.nama}, {pk.nama ?? pk.id}</h1>
              {BLUEPRINT.subtes.map((s) => pk.soal[s.kode].length > 0 && (
                <div key={s.kode}>
                  <h2 style={{ fontSize: 17, margin: '16px 0 8px' }}>{s.nama}</h2>
                  {pk.soal[s.kode].map((id, i) => {
                    const so = batch.soal[id];
                    const awal = so.stimulusId && batch.soal[pk.soal[s.kode][i - 1]]?.stimulusId !== so.stimulusId;
                    return <div key={id} style={{ breakInside: 'avoid', marginBottom: 14 }}><KartuSoal soal={so} nomor={i + 1} stimulus={awal ? batch.stimulus[so.stimulusId!] : undefined} peserta={cetak === 'soal'} /></div>;
                  })}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
