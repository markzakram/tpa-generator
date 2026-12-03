'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { KartuSoal } from './IsiSoal';
import { useBatch } from './Kerangka';
import riwayat from '@/data/telaah.json';
import { namaMateri } from '@/lib/blueprint';
import { unduh } from '@/lib/gambar-peramban';
import { sumberBawaan } from '@/lib/stok';
import { ambilSampel, BATAS_LOLOS, JUMLAH_PER_MATERI, nilaiMateri, PUTARAN_MAKS, statusTerakhir, susunBerkas, type BerkasKeputusan, type Keputusan } from '@/lib/telaah';
import type { KeputusanTelaah, Soal, Stimulus } from '@/lib/types';

const NAMA_KEPUTUSAN: Record<KeputusanTelaah, string> = { lolos: 'Lolos', revisi: 'Perlu revisi', tolak: 'Ditolak' };
const NAMA_STATUS = { belum: 'Belum selesai', lulus: 'Lulus', gagal: 'Gagal' };
const KELAS_STATUS = { belum: 'tag', lulus: 'tag lulus', gagal: 'tag gagal' };
const kunciSimpan = (putaran: number) => `tpa-telaah-${putaran}`;

function bacaSimpanan(putaran: number): Record<string, Keputusan> {
  try { return JSON.parse(localStorage.getItem(kunciSimpan(putaran)) ?? '{}'); } catch { return {}; }
}

export function Telaah() {
  const { kabari } = useBatch();
  const [putaran, setPutaran] = useState(1);
  const [sampel, setSampel] = useState<Soal[] | null>(null);
  const [stimulus, setStimulus] = useState<Record<string, Stimulus>>({});
  const [keputusan, setKeputusan] = useState<Record<string, Keputusan>>({});
  const [aktif, setAktif] = useState<string | null>(null);
  const [catatan, setCatatan] = useState('');
  const [kunciSalah, setKunciSalah] = useState(false);
  const [oleh, setOleh] = useState('');
  const [materi, setMateri] = useState('');
  const [saring, setSaring] = useState<'antrean' | 'diputuskan' | 'semua'>('semua');
  const [galat, setGalat] = useState('');

  useEffect(() => {
    let batal = false;
    setSampel(null);
    (async () => {
      // Draf yang lolos QC ikut ditelaah. Berkasnya hanya dimuat di halaman ini.
      const draf = (await import('@/data/ai-draf.json')).default as unknown as { soal: Soal[]; stimulus: Record<string, Stimulus> };
      const sumber = sumberBawaan();
      const ai = [...sumber.ai, ...draf.soal.filter((s) => s.status === 'lolos-qc')];
      const gabung = { ...sumber.stimulus, ...draf.stimulus };
      const hasil = ambilSampel(`P${putaran}`, { famili: sumber.famili, ai, stimulus: gabung });
      if (batal) return;
      setStimulus(gabung);
      setSampel(hasil);
      setKeputusan(bacaSimpanan(putaran));
      setAktif(null);
    })();
    return () => { batal = true; };
  }, [putaran]);

  useEffect(() => { try { setOleh(localStorage.getItem('tpa-penelaah') ?? ''); } catch { /* abaikan */ } }, []);

  const impor = useMemo(() => statusTerakhir((riwayat as unknown as { putaran: Record<string, BerkasKeputusan> }).putaran), []);
  const status = useMemo(() => (sampel ? nilaiMateri(sampel, keputusan) : []), [sampel, keputusan]);
  const tampil = useMemo(() => (sampel ?? []).map((s, i) => ({ s, no: i + 1 })).filter(({ s }) => (!materi || `${s.subtes}/${s.materi}` === materi) && (saring === 'semua' || (saring === 'antrean' ? !keputusan[s.id] : !!keputusan[s.id]))), [sampel, materi, saring, keputusan]);
  const kini = tampil.find((x) => x.s.id === aktif) ?? tampil[0];
  const soal = kini?.s;
  const ini = soal ? keputusan[soal.id] : undefined;

  useEffect(() => {
    setCatatan(ini?.catatan ?? '');
    setKunciSalah(!!ini?.kunciSalah);
    setGalat('');
    // Isian hanya diperbarui saat pindah soal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soal?.id]);

  const putuskan = useCallback((k: KeputusanTelaah) => {
    if (!soal) return;
    if (k !== 'lolos' && !catatan.trim() && !kunciSalah) { setGalat('Tulis catatan atau tandai kunci salah supaya perbaikannya jelas.'); return; }
    const baru = { ...keputusan, [soal.id]: { keputusan: k, ...(kunciSalah ? { kunciSalah: true } : {}), ...(catatan.trim() ? { catatan: catatan.trim() } : {}), ...(oleh.trim() ? { oleh: oleh.trim() } : {}), pada: new Date().toISOString() } };
    const i = tampil.findIndex((x) => x.s.id === soal.id);
    setKeputusan(baru);
    try {
      localStorage.setItem(kunciSimpan(putaran), JSON.stringify(baru));
      localStorage.setItem('tpa-penelaah', oleh.trim());
    } catch { /* Keputusan tetap ada selama halaman terbuka. */ }
    setAktif(tampil[i + 1]?.s.id ?? tampil[i - 1]?.s.id ?? null);
  }, [soal, catatan, kunciSalah, keputusan, oleh, putaran, tampil]);

  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement || e.ctrlKey || e.metaKey || e.altKey) return;
      const i = tampil.findIndex((x) => x.s.id === soal?.id);
      if (e.key === 'j') setAktif(tampil[Math.min(tampil.length - 1, i + 1)]?.s.id ?? null);
      else if (e.key === 'k') setAktif(tampil[Math.max(0, i - 1)]?.s.id ?? null);
      else if (e.key === 'a') putuskan('lolos');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tekan);
    return () => window.removeEventListener('keydown', tekan);
  }, [tampil, soal, putuskan]);

  if (!sampel) return <section className="card"><h1 className="page-title">Telaah contoh</h1><p className="sub">Menyiapkan contoh…</p></section>;

  const selesai = Object.keys(keputusan).filter((id) => sampel.some((s) => s.id === id)).length;
  const hitung = (k: KeputusanTelaah) => sampel.filter((s) => keputusan[s.id]?.keputusan === k).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Telaah contoh</h1>
          <p className="sub">{JUMLAH_PER_MATERI} contoh per materi. Keputusan tersimpan di peramban ini; unduh lalu terapkan dengan <code>npm run telaah -- impor &lt;berkas&gt;</code>.</p>
        </div>
        <button type="button" className="btn btn-primary" disabled={selesai === 0} onClick={() => {
          unduh(`telaah-putaran-${putaran}.json`, JSON.stringify(susunBerkas(`P${putaran}`, putaran, sampel, keputusan), null, 1), 'application/json');
          kabari(`Berkas keputusan diunduh. Terapkan dengan: npm run telaah -- impor telaah-putaran-${putaran}.json`);
        }}>Unduh keputusan ({selesai})</button>
      </div>

      <div className="row" style={{ gap: 12 }}>
        <div className="stat"><div className="lbl">Diputuskan di sini</div><div className="val">{selesai} <span className="small">/ {sampel.length}</span></div></div>
        <div className="stat"><div className="lbl"><span className="dot" style={{ background: 'var(--green-ink)' }} />Lolos</div><div className="val">{hitung('lolos')}</div></div>
        <div className="stat"><div className="lbl"><span className="dot" style={{ background: '#D08A1A' }} />Perlu revisi</div><div className="val">{hitung('revisi')}</div></div>
        <div className="stat"><div className="lbl"><span className="dot" style={{ background: 'var(--red-ink)' }} />Ditolak</div><div className="val">{hitung('tolak')}</div></div>
        <div className="stat"><div className="lbl">Hasil yang sudah diimpor</div><div className="val">{impor.filter((m) => m.status === 'lulus').length} <span className="small">/ 15 materi lulus</span></div></div>
      </div>

      <div className="cols" style={{ gap: 18 }}>
        <section className="card side" style={{ flexBasis: 290, padding: 14 }}>
          <div className="seg" role="group" aria-label="Putaran" style={{ marginBottom: 8, marginRight: 8 }}>
            {Array.from({ length: PUTARAN_MAKS }, (_, i) => i + 1).map((p) => <button key={p} type="button" aria-pressed={p === putaran} onClick={() => setPutaran(p)}>Putaran {p}</button>)}
          </div>
          <div className="seg" role="group" aria-label="Saring antrean" style={{ marginBottom: 8 }}>
            {([['antrean', 'Antrean'], ['diputuskan', 'Diputuskan'], ['semua', 'Semua']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={saring === k} onClick={() => setSaring(k)}>{l}</button>)}
          </div>
          <select className="input" aria-label="Saring materi" value={materi} onChange={(e) => setMateri(e.target.value)} style={{ marginBottom: 8 }}>
            <option value="">Semua materi ({sampel.length} contoh)</option>
            {status.map((m) => <option key={`${m.subtes}/${m.materi}`} value={`${m.subtes}/${m.materi}`}>{m.nama} ({m.diputuskan}/{m.contoh})</option>)}
          </select>
          <div className="small" style={{ marginBottom: 6 }}>{tampil.length} soal · J/K pindah, A lolos</div>
          <ul className="daftar-polos daftar-gulir-tetap">
            {tampil.map(({ s, no }) => {
              const k = keputusan[s.id];
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => setAktif(s.id)} aria-pressed={soal?.id === s.id}>
                    <div className="row" style={{ gap: 6 }}><strong className="num">{no}</strong><span className={'tag ' + s.sumber}>{s.tingkat}</span>{k && <span className={k.keputusan === 'lolos' ? 'tag lulus' : 'tag gagal'}>{NAMA_KEPUTUSAN[k.keputusan]}</span>}</div>
                    <div className="small" style={{ marginTop: 2 }}>{namaMateri(s.subtes, s.materi, s.submateri)}</div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card grow" style={{ flexBasis: 480 }}>
          {soal ? (
            <>
              <KartuSoal soal={soal} stimulus={soal.stimulusId ? stimulus[soal.stimulusId] : undefined} nomor={kini.no} />
              {soal.asal.qc ? (
                <div className={'note ' + (soal.asal.qc.peringatan.length ? 'amber' : 'ok')} style={{ marginTop: 12 }}>
                  <strong>QC otomatis:</strong> penjawab buta memilih {soal.asal.qc.penjawabButa ?? '-'} ({soal.asal.qc.cocok ? 'sama dengan kunci' : 'berbeda dari kunci'}).
                  {soal.asal.qc.peringatan.length ? <> <strong>Periksa:</strong> {soal.asal.qc.peringatan.join('; ')}.</> : ' Tidak ada peringatan.'}
                </div>
              ) : null}
            </>
          ) : <p className="sub">Tidak ada soal pada saringan ini.</p>}
        </section>

        <aside className="card side stack panel-lengket" style={{ flexBasis: 270, gap: 12 }}>
          <h2 style={{ margin: 0 }}>Keputusan</h2>
          <div className="field"><label htmlFor="penelaah">Nama penelaah</label><input id="penelaah" className="input" value={oleh} onChange={(e) => setOleh(e.target.value)} /></div>
          <div className="field"><label htmlFor="catatan">Catatan (wajib untuk revisi dan tolak)</label><textarea id="catatan" className="input" rows={4} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></div>
          <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={kunciSalah} onChange={(e) => setKunciSalah(e.target.checked)} />Kunci salah</label>
          {galat && <div className="note warn" role="alert">{galat}</div>}
          <button type="button" className="btn btn-primary" disabled={!soal} onClick={() => putuskan('lolos')}>Lolos (A)</button>
          <button type="button" className="btn" disabled={!soal} onClick={() => putuskan('revisi')}>Perlu revisi</button>
          <button type="button" className="btn btn-danger" disabled={!soal} onClick={() => putuskan('tolak')}>Tolak</button>
          {ini && <div className="small">Keputusan tersimpan: {NAMA_KEPUTUSAN[ini.keputusan]}{ini.oleh ? ` oleh ${ini.oleh}` : ''}</div>}
          <div>
            <h2 style={{ fontSize: 14, marginBottom: 4 }}>Status per materi</h2>
            <p className="small" style={{ margin: '0 0 6px' }}>Lulus bila minimal {BATAS_LOLOS} dari {JUMLAH_PER_MATERI} lolos dan tidak ada kunci salah.</p>
            {status.map((m) => {
              const sudah = impor.find((x) => x.subtes === m.subtes && x.materi === m.materi);
              const pakai = m.diputuskan ? m.status : sudah?.status ?? 'belum';
              return (
                <div key={`${m.subtes}/${m.materi}`} className="row" style={{ justifyContent: 'space-between', gap: 8, padding: '3px 0' }}>
                  <span style={{ fontSize: 13 }}>{m.nama}</span>
                  <span className={KELAS_STATUS[pakai]} title={m.diputuskan ? 'Keputusan di peramban ini' : sudah ? `Diimpor, putaran ${sudah.putaran}` : undefined}>{NAMA_STATUS[pakai]}</span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </>
  );
}
