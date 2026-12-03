'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Ikon } from './Ikon';
import { useBatch } from './Kerangka';
import { bagianPaket, BLUEPRINT, jumlahPaketBatch, kuotaMateri, LABEL_SUMBER, menitSubtes, namaMateri, PROFIL_PRODUKSI } from '@/lib/blueprint';
import { buatBatch } from '@/lib/perakit';
import { kesiapanStok, stokPerMateri, sumberBawaan } from '@/lib/stok';
import type { KodeSubtes, Pengaturan, SumberSoal } from '@/lib/types';

const angka = (n: number) => n.toLocaleString('id-ID');
const pct = (n: number, d: number) => `${d ? Math.round((n / d) * 1000) / 10 : 0}%`;
const SUMBER: SumberSoal[] = ['ai', 'variasi', 'figural'];

export function BuatPaket() {
  const router = useRouter();
  const { pakai } = useBatch();
  const [profil, setProfil] = useState(PROFIL_PRODUKSI);
  const [jumlahBebas, setJumlah] = useState(BLUEPRINT.paketTarget);
  const [seed, setSeed] = useState('JAGOTPA-2026');
  const [kuotaBebas, setKuotaBebas] = useState<Record<string, number>>({});
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState('');

  const bebas = profil === 'latihan-bebas';
  const stok = useMemo(stokPerMateri, []);
  const susunan = BLUEPRINT.profil.find((p) => p.kode === profil)?.susunan;
  const paket = jumlahPaketBatch({ profil, jumlahPaket: jumlahBebas });
  const pengaturan: Pengaturan = { profil, jumlahPaket: paket, seed: seed.trim() || 'JAGOTPA-2026', tingkat: BLUEPRINT.tingkat, ...(bebas ? { kuotaBebas } : {}) };
  const siap = useMemo(() => kesiapanStok(pengaturan), [profil, paket, kuotaBebas]); // eslint-disable-line react-hooks/exhaustive-deps
  const kurang = siap.filter((k) => k.ada < k.butuh);
  const total = siap.reduce((n, k) => n + k.butuh, 0);
  const bagian = bagianPaket(pengaturan);
  const butuhMateri = (subtes: string, materi: string) => siap.filter((q) => q.subtes === subtes && q.materi === materi).reduce((n, q) => n + q.butuh, 0);
  const soalSubtes = (subtes: KodeSubtes, p: string) => (BLUEPRINT.subtes.find((s) => s.kode === subtes)?.materi ?? [])
    .reduce((n, m) => n + (p === 'latihan-bebas' ? kuotaBebas[`${subtes}/${m.kode}`] ?? 0 : kuotaMateri(p, subtes, m.kode)), 0);
  const soalPaket = (p: string) => BLUEPRINT.subtes.reduce((n, s) => n + soalSubtes(s.kode, p), 0);
  const menitPaket = (p: string) => BLUEPRINT.subtes.reduce((n, s) => n + menitSubtes(p, s), 0);
  /** Kuota per paket. Batch campuran menampilkan kuota tiap bagian, misalnya 35 / 6. */
  const teksKuota = (subtes: KodeSubtes, materi: string) => bagian.map((b) => kuotaMateri(b.profil, subtes, materi)).join(' / ');
  const namaSusunan = susunan ? susunan.map((b) => `${b.jumlah} ${(b.nama ?? b.profil).toLowerCase()}`).join(' + ') : '';
  const bisaBuat = !kurang.length && total > 0 && !proses;

  const keteranganProfil = (kode: string) => {
    const x = BLUEPRINT.profil.find((p) => p.kode === kode)!;
    if (x.susunan) return `${angka(x.susunan.reduce((n, b) => n + b.jumlah * soalPaket(b.profil), 0))} soal, tidak ada yang berulang`;
    if (kode === 'latihan-bebas') return 'Pilih materi dan jumlahnya sendiri';
    return `${soalPaket(kode)} soal, ${menitPaket(kode)} menit per paket`;
  };

  function buat() {
    setProses(true);
    setGalat('');
    // Beri kesempatan layar menampilkan status sebelum perakit berjalan.
    setTimeout(() => {
      try {
        const b = buatBatch(pengaturan, sumberBawaan());
        pakai(b, `${b.paket.length} paket dibuat, ${angka(Object.keys(b.soal).length)} soal.`);
        router.push('/hasil');
      } catch (e) {
        setGalat((e as Error).message);
        setProses(false);
      }
    }, 20);
  }

  return (
    <>
      <div>
        <h1 className="page-title">Buat paket</h1>
        <p className="sub">Pilih profil dan periksa kecukupan stok soal untuk tiap materi.</p>
      </div>
      {galat ? <div className="note warn" role="alert">{galat}</div> : null}
      <div className="cols">
        <div className="grow stack">
          <section className="card">
            <h2>Profil paket</h2>
            <div className="profile-grid">
              {BLUEPRINT.profil.filter((p) => p.aktif).map((p) => (
                <button key={p.kode} type="button" className="choice" aria-pressed={profil === p.kode} onClick={() => setProfil(p.kode)}>
                  <b>{p.nama}</b><span>{keteranganProfil(p.kode)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="card">
            <h2>Jumlah paket</h2>
            {susunan ? (
              <div className="row" style={{ gap: '14px 28px' }}>
                {susunan.map((b) => (
                  <div key={b.profil}>
                    <div className="small" style={{ marginBottom: 4 }}>{b.nama ?? b.profil} · {soalPaket(b.profil)} soal, {menitPaket(b.profil)} menit</div>
                    <div className="num" style={{ fontSize: 20, fontWeight: 800 }}>{b.jumlah}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="stepper">
                <button type="button" aria-label="Kurangi jumlah paket" onClick={() => setJumlah((n) => Math.max(1, n - 1))}>−</button>
                <output aria-live="polite" className="num">{jumlahBebas}</output>
                <button type="button" aria-label="Tambah jumlah paket" onClick={() => setJumlah((n) => Math.min(50, n + 1))}>+</button>
              </div>
            )}
          </section>

          <section className="card">
            <h2 id="judul-kuota">Kuota dan stok per materi</h2>
            <div className="tbl-wrap" tabIndex={0} role="region" aria-labelledby="judul-kuota">
              <table className="tbl" style={{ minWidth: 640 }}>
                <thead><tr><th>Subtes</th><th>Materi</th><th>Sumber</th><th className="r">Kuota</th><th className="r">Butuh</th><th className="r">Stok</th><th className="r">Selisih</th></tr></thead>
                <tbody className="num">
                  {BLUEPRINT.subtes.map((s) => [
                    ...s.materi.map((m, i) => {
                      const kunci = `${s.kode}/${m.kode}`;
                      const butuh = butuhMateri(s.kode, m.kode);
                      const selisih = (stok.get(kunci) ?? 0) - butuh;
                      return (
                        <tr key={kunci}>
                          <td>{i === 0 ? <strong>{s.nama}</strong> : null}</td>
                          <td>{m.nama}{m.catatanKuota ? <span className="small"> · {m.catatanKuota}</span> : null}</td>
                          <td><span className={'tag ' + m.sumber}>{LABEL_SUMBER[m.sumber]}</span></td>
                          <td className="r" style={{ whiteSpace: 'nowrap' }}>
                            {bebas ? (
                              <input className="input input-sel num" type="number" min={0} max={m.soal} aria-label={`Kuota ${m.nama}`} value={kuotaBebas[kunci] ?? 0}
                                onChange={(e) => setKuotaBebas({ ...kuotaBebas, [kunci]: Math.max(0, Math.min(m.soal, Number(e.target.value) || 0)) })} />
                            ) : teksKuota(s.kode, m.kode)}
                          </td>
                          <td className="r">{angka(butuh)}</td>
                          <td className="r">{angka(stok.get(kunci) ?? 0)}</td>
                          <td className={'r ' + (selisih >= 0 ? 'teks-ok' : 'teks-kurang')}>{selisih >= 0 ? '+' : '−'}{angka(Math.abs(selisih))}</td>
                        </tr>
                      );
                    }),
                    <tr key={`${s.kode}-jumlah`} className="jumlah">
                      <td>Jumlah</td>
                      <td colSpan={2}>{bebas ? '' : bagian.map((b) => `${menitSubtes(b.profil, s)} menit`).join(' / ')}</td>
                      <td className="r" style={{ whiteSpace: 'nowrap' }}>{bebas ? soalSubtes(s.kode, 'latihan-bebas') : bagian.map((b) => soalSubtes(s.kode, b.profil)).join(' / ')}</td>
                      <td className="r">{angka(siap.filter((q) => q.subtes === s.kode).reduce((n, q) => n + q.butuh, 0))}</td>
                      <td></td><td></td>
                    </tr>,
                  ])}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Pengaturan lanjutan</h2>
            <div className="row" style={{ gap: '16px 24px', alignItems: 'flex-end' }}>
              <div className="field" style={{ flex: '1 1 200px' }}>
                <label htmlFor="seed">Seed</label>
                <input id="seed" className="input" type="text" value={seed} onChange={(e) => setSeed(e.target.value)} />
              </div>
              <div style={{ flex: '2 1 280px' }}>
                <div className="small" style={{ marginBottom: 4 }}>Sebaran tingkat</div>
                <div className="row" style={{ gap: 6 }}>
                  <span className="tag">Mudah {BLUEPRINT.tingkat.mudah}%</span><span className="tag">Sedang {BLUEPRINT.tingkat.sedang}%</span><span className="tag sulit">Sulit {BLUEPRINT.tingkat.sulit}%</span>
                </div>
              </div>
            </div>
            <p className="small" style={{ margin: '10px 0 0' }}>Seed dan stok yang sama selalu menghasilkan paket yang sama.</p>
          </section>
        </div>

        <aside className="card side stack panel-lengket ringkasan-batch" aria-labelledby="judul-ringkasan-batch">
          <div>
            <h2 id="judul-ringkasan-batch">Ringkasan batch</h2>
            <strong className="num total-batch">{angka(total)} soal</strong>
            <div className="small">{paket} paket{namaSusunan ? ` · ${namaSusunan}` : ''}</div>
          </div>
          <div className="legend"><span><i className="seg-ai" />AI</span><span><i className="seg-variasi" />Variasi</span><span><i className="seg-figural" />Figural</span><span><i className="kurang" />Kurang</span></div>
          <div className="stack" style={{ gap: 11 }}>
            {BLUEPRINT.subtes.map((s) => {
              const baris = siap.filter((k) => k.subtes === s.kode);
              const butuh = baris.reduce((n, k) => n + k.butuh, 0);
              const isi = (x: SumberSoal) => baris.filter((k) => k.sumber === x).reduce((n, k) => n + Math.min(k.butuh, k.ada), 0);
              const terisi = SUMBER.reduce((n, x) => n + isi(x), 0);
              return (
                <div key={s.kode}>
                  <div className="row num" style={{ justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><strong>{s.nama}</strong><span className="muted">{angka(terisi)} siap / {angka(butuh)}</span></div>
                  <div className={'bar' + (terisi >= butuh ? ' full' : '')}>{SUMBER.map((x) => <div key={x} className={'seg-' + x} style={{ width: pct(isi(x), butuh) }} />)}</div>
                </div>
              );
            })}
          </div>
          {kurang.length ? (
            <div role="status" className="note warn"><strong>Stok {kurang.length} submateri kurang.</strong> {kurang.slice(0, 4).map((k) => `${namaMateri(k.subtes, k.materi, k.submateri)} (ada ${angka(k.ada)}, butuh ${angka(k.butuh)})`).join(', ')}{kurang.length > 4 ? ', dan lainnya' : ''}.</div>
          ) : total > 0 ? <div role="status" className="note ok"><strong>Stok per submateri cukup.</strong></div>
            : <div role="status" className="note amber">Isi kuota minimal satu materi di tabel.</div>}
          <button type="button" className="btn btn-primary" disabled={!bisaBuat} onClick={buat}><Ikon nama="buat" ukuran={17} />{proses ? 'Merakit…' : `Buat ${namaSusunan || `${paket} paket`}`}</button>
        </aside>
      </div>
    </>
  );
}
