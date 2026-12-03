'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { KartuSoal } from './IsiSoal';
import { BLUEPRINT, LABEL_SUMBER, namaMateri } from '@/lib/blueprint';
import { polos } from '@/lib/richtext';
import { stokPerMateri, sumberBawaan } from '@/lib/stok';
import type { Blok, KodeSubtes, Soal, SumberSoal, Tingkat } from '@/lib/types';
import { buatDariFamili } from '@/lib/variasi/dasar';

const teksBlok = (xs: Blok[]) => xs.map((b) => (b.t === 'p' ? polos(b.teks) : b.t === 'tabel' ? b.baris.flat().join(' ') : b.alt)).join(' ');

export function Pustaka() {
  const sumber = useMemo(sumberBawaan, []);
  const stok = useMemo(stokPerMateri, []);
  const [benih, setBenih] = useState(1);
  const [subtes, setSubtes] = useState<KodeSubtes | ''>('');
  const [materi, setMateri] = useState('');
  const [asal, setAsal] = useState<SumberSoal | ''>('');
  const [tingkat, setTingkat] = useState<Tingkat | ''>('');
  const [cari, setCari] = useState('');
  const [batas, setBatas] = useState(40);
  const [aktif, setAktif] = useState<string | null>(null);
  const q = useDeferredValue(cari.toLowerCase());

  // Soal AI tampil apa adanya; famili variasi dan figural diwakili satu contoh per tingkat.
  const contoh = useMemo<Soal[]>(() => sumber.famili.flatMap((f) => f.tingkat.map((t) => buatDariFamili(f, `pustaka/${f.id}/${t}/${benih}`, t)).filter((s): s is Soal => !!s).map((s) => ({ ...s, id: `${s.asal.famili}-${s.tingkat}` }))), [sumber, benih]);
  const semua = useMemo(() => [...sumber.ai, ...contoh], [sumber, contoh]);
  const hasil = useMemo(() => semua.filter((s) => (!subtes || s.subtes === subtes) && (!materi || s.materi === materi) && (!asal || s.sumber === asal) && (!tingkat || s.tingkat === tingkat)
    && (!q || `${s.id} ${s.asal.famili ?? ''} ${teksBlok(s.stem)} ${s.opsi.map((o) => o.teks ?? '').join(' ')}`.toLowerCase().includes(q))), [semua, subtes, materi, asal, tingkat, q]);
  const soal = hasil.find((s) => s.id === aktif) ?? hasil[0];
  const daftarMateri = subtes ? BLUEPRINT.subtes.find((s) => s.kode === subtes)!.materi : [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pustaka soal</h1>
          <p className="sub">{sumber.ai.length.toLocaleString('id-ID')} soal AI yang sudah disetujui, dan contoh dari {sumber.famili.length} famili variasi serta figural.</p>
        </div>
        <button type="button" className="btn" onClick={() => setBenih(benih + 1)}>Contoh famili lain</button>
      </div>
      <div className="card row" style={{ gap: 10, alignItems: 'flex-end' }}>
        <div className="field"><label htmlFor="f-subtes">Subtes</label>
          <select id="f-subtes" className="input" value={subtes} onChange={(e) => { setSubtes(e.target.value as KodeSubtes | ''); setMateri(''); setBatas(40); }}><option value="">Semua</option>{BLUEPRINT.subtes.map((s) => <option key={s.kode} value={s.kode}>{s.nama}</option>)}</select></div>
        <div className="field" style={{ flex: '1 1 200px' }}><label htmlFor="f-materi">Materi</label>
          <select id="f-materi" className="input" value={materi} onChange={(e) => { setMateri(e.target.value); setBatas(40); }} disabled={!subtes}><option value="">Semua</option>{daftarMateri.map((m) => <option key={m.kode} value={m.kode}>{m.nama} ({(stok.get(`${subtes}/${m.kode}`) ?? 0).toLocaleString('id-ID')})</option>)}</select></div>
        <div className="field"><label htmlFor="f-sumber">Sumber</label>
          <select id="f-sumber" className="input" value={asal} onChange={(e) => { setAsal(e.target.value as SumberSoal | ''); setBatas(40); }}><option value="">Semua</option>{(['ai', 'variasi', 'figural'] as SumberSoal[]).map((x) => <option key={x} value={x}>{LABEL_SUMBER[x]}</option>)}</select></div>
        <div className="field"><label htmlFor="f-tingkat">Tingkat</label>
          <select id="f-tingkat" className="input" value={tingkat} onChange={(e) => { setTingkat(e.target.value as Tingkat | ''); setBatas(40); }}><option value="">Semua</option><option value="mudah">Mudah</option><option value="sedang">Sedang</option><option value="sulit">Sulit</option></select></div>
        <div className="field" style={{ flex: '2 1 220px' }}><label htmlFor="f-cari">Cari teks atau id</label><input id="f-cari" className="input" value={cari} onChange={(e) => { setCari(e.target.value); setBatas(40); }} placeholder="mis. mortalitas, deret-romawi" /></div>
      </div>
      <div className="cols">
        <section className="card grow" style={{ flexBasis: 420 }}>
          <h2>{hasil.length.toLocaleString('id-ID')} soal</h2>
          <ul className="daftar-polos">
            {hasil.slice(0, batas).map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => setAktif(s.id)} aria-pressed={soal?.id === s.id}>
                  <div className="row" style={{ gap: 6 }}><span className={'tag ' + s.sumber}>{LABEL_SUMBER[s.sumber]}</span><span className="small">{namaMateri(s.subtes, s.materi, s.submateri)} · {s.tingkat}</span></div>
                  <div style={{ marginTop: 4, fontSize: 13 }}>{(s.asal.kataUji ? s.asal.kataUji.toUpperCase() : teksBlok(s.stem)).slice(0, 150)}</div>
                  <div className="small">{s.id}</div>
                </button>
              </li>
            ))}
          </ul>
          {hasil.length > batas && <button type="button" className="btn" style={{ marginTop: 10 }} onClick={() => setBatas(batas + 60)}>Tampilkan lebih banyak</button>}
        </section>
        <section className="card side panel-lengket" style={{ flexBasis: 440 }}>
          {soal ? <KartuSoal soal={soal} stimulus={soal.stimulusId ? sumber.stimulus[soal.stimulusId] : undefined} /> : <p className="sub">Tidak ada soal untuk pilihan ini.</p>}
        </section>
      </div>
    </>
  );
}
