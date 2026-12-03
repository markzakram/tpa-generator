'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Ikon } from './Ikon';
import { useBatch } from './Kerangka';
import indeksFr from '@/data/fr-indeks.json';
import riwayatTelaah from '@/data/telaah.json';
import { bagianPaket, BLUEPRINT, jumlahPaketBatch, LABEL_SUMBER, PROFIL_PRODUKSI } from '@/lib/blueprint';
import { kesiapanStok, stokPerMateri, sumberBawaan } from '@/lib/stok';
import { statusTerakhir, type BerkasKeputusan } from '@/lib/telaah';

const angka = (n: number) => n.toLocaleString('id-ID');
const pct = (n: number, d: number) => `${d ? Math.min(100, Math.round((n / d) * 1000) / 10) : 0}%`;

function StatStok({ ikon, warna, label, jumlah, detail }: { ikon: string; warna?: string; label: string; jumlah: number; detail: string }) {
  return (
    <div className="stat">
      <div className="lbl"><span className={`stat-ikon ${warna ?? ''}`}><Ikon nama={ikon} ukuran={17} /></span>{label}</div>
      <div className="val">{angka(jumlah)}</div>
      <div className="small">{detail}</div>
    </div>
  );
}

export function Dasbor() {
  const { batch, memuat } = useBatch();
  const produksi = { profil: PROFIL_PRODUKSI, jumlahPaket: jumlahPaketBatch({ profil: PROFIL_PRODUKSI, jumlahPaket: 0 }), seed: '', tingkat: BLUEPRINT.tingkat };
  const siap = useMemo(() => kesiapanStok(produksi), []); // eslint-disable-line react-hooks/exhaustive-deps
  const stok = useMemo(stokPerMateri, []);
  const sumber = useMemo(sumberBawaan, []);
  const telaah = useMemo(() => statusTerakhir((riwayatTelaah as unknown as { putaran: Record<string, BerkasKeputusan> }).putaran), []);
  const bagian = bagianPaket(produksi);
  const total = siap.reduce((n, k) => n + k.butuh, 0);
  const kurang = siap.filter((k) => k.ada < k.butuh).length;
  const jumlahFamili = (figural: boolean) => sumber.famili.filter((f) => (f.sumber === 'figural') === figural).length;
  const stokSumber = (s: string) => BLUEPRINT.subtes.flatMap((x) => x.materi.filter((m) => m.sumber === s).map((m) => stok.get(`${x.kode}/${m.kode}`) ?? 0)).reduce((a, b) => a + b, 0);
  const butuhSumber = (s: string) => siap.filter((k) => k.sumber === s).reduce((n, k) => n + k.butuh, 0);
  const lulus = telaah.filter((m) => m.status === 'lulus').length;
  const fr = (indeksFr as unknown as { ringkasan: Record<string, number>; jumlah: number });

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Produksi TPA Bappenas 2026</h1>
          <p className="sub">Kesiapan stok soal untuk {bagian.map((b) => `${b.jumlah} ${(b.nama ?? b.profil).toLowerCase()}`).join(' + ')}</p>
        </div>
        <div className="row">
          <Link className="btn" href="/referensi-fr"><Ikon nama="fr" ukuran={17} />Referensi FR</Link>
          <Link className="btn btn-primary" href="/buat"><Ikon nama="buat" ukuran={17} />Buat paket</Link>
        </div>
      </div>

      <section className="stats-grid" aria-label="Ringkasan stok">
        <StatStok ikon="hasil" label="Target produksi" jumlah={total} detail={`${BLUEPRINT.soalPerPaket} soal per tryout`} />
        <StatStok ikon="telaah" warna="ai" label="Soal AI disetujui" jumlah={sumber.ai.length} detail={`Kebutuhan Verbal ${angka(butuhSumber('ai'))}`} />
        <StatStok ikon="pustaka" warna="variasi" label="Variasi lokal" jumlah={stokSumber('variasi')} detail={`${jumlahFamili(false)} famili, butuh ${angka(butuhSumber('variasi'))}`} />
        <StatStok ikon="dasbor" warna="figural" label="Figural" jumlah={stokSumber('figural')} detail={`${jumlahFamili(true)} famili, butuh ${angka(butuhSumber('figural'))}`} />
      </section>

      <section className="card">
        <div className="row bagian-kepala">
          <h2 id="judul-kesiapan">Kesiapan per materi</h2>
          <span className={`tag ${kurang ? 'revisi' : 'lulus'}`}>{kurang ? `${kurang} submateri perlu tambahan stok` : 'Stok memenuhi kuota'}</span>
        </div>
        <div className="tbl-wrap" tabIndex={0} role="region" aria-labelledby="judul-kesiapan">
          <table className="tbl" style={{ minWidth: 680 }}>
            <thead><tr><th>Subtes</th><th>Materi</th><th>Sumber</th><th style={{ width: '30%' }}>Stok siap</th><th className="r">Stok</th><th className="r">Butuh</th><th className="r">Kurang</th></tr></thead>
            <tbody className="num">
              {BLUEPRINT.subtes.flatMap((s) => s.materi.map((m, i) => {
                const baris = siap.filter((k) => k.subtes === s.kode && k.materi === m.kode);
                const butuh = baris.reduce((n, k) => n + k.butuh, 0);
                const terpakai = baris.reduce((n, k) => n + Math.min(k.butuh, k.ada), 0);
                return (
                  <tr key={`${s.kode}/${m.kode}`}>
                    <td>{i === 0 ? <strong>{s.nama}</strong> : null}</td>
                    <td>{m.nama}</td>
                    <td><span className={'tag ' + m.sumber}>{LABEL_SUMBER[m.sumber]}</span></td>
                    <td style={{ verticalAlign: 'middle' }}><div className={'bar' + (terpakai >= butuh ? ' full' : '')} role="img" aria-label={`${terpakai} siap dari ${butuh}`}><div className={'seg-' + m.sumber} style={{ width: pct(terpakai, butuh) }} /></div></td>
                    <td className="r">{angka(stok.get(`${s.kode}/${m.kode}`) ?? 0)}</td>
                    <td className="r">{angka(butuh)}</td>
                    <td className={'r ' + (butuh > terpakai ? 'teks-kurang' : 'teks-ok')}>{angka(butuh - terpakai)}</td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
        <p className="small" style={{ margin: '10px 0 0' }}>Setiap submateri harus memenuhi kuotanya sendiri.</p>
      </section>

      <div className="cols">
        <section className="card grow" style={{ flexBasis: 420 }}>
          <h2>Batch terakhir</h2>
          {batch ? (
            <>
              <p className="sub" style={{ marginTop: 0 }}>{batch.paket.length} paket · seed {batch.pengaturan.seed} · dibuat {new Date(batch.dibuat).toLocaleString('id-ID')}</p>
              <div className="row num"><span><strong>{angka(Object.keys(batch.soal).length)}</strong> soal terisi</span><span className={batch.laporan.kurang.length ? 'teks-kurang' : 'teks-ok'}>{batch.laporan.kurang.length ? `kurang ${batch.laporan.kurang.length} kelompok` : 'tidak ada yang kurang'}</span></div>
              <div className="row" style={{ marginTop: 12 }}><Link className="btn" href="/hasil">Buka hasil paket</Link><Link className="btn" href="/ekspor">Ekspor</Link></div>
            </>
          ) : <p className="sub">{memuat ? 'Memuat batch…' : 'Belum ada batch. Buat paket untuk memulai.'}</p>}
        </section>
        <section className="card side">
          <h2>Telaah dan referensi</h2>
          <div className={'note ' + (lulus === 15 ? 'ok' : 'amber')} style={{ marginBottom: 10 }}>
            <strong>{lulus} dari 15 materi lulus telaah contoh oleh Claude.</strong> <Link href="/telaah">Lihat contoh</Link>
          </div>
          <div className="note amber">
            <strong>{fr.jumlah} soal FR diaudit.</strong> {fr.ringkasan['kunci-janggal']} kunci janggal, {fr.ringkasan['tanpa-kunci']} tanpa kunci, dan {fr.ringkasan['perlu-cek']} perlu dicek. FR dipakai sebagai acuan pola.
          </div>
        </section>
      </div>
    </>
  );
}
