'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TampilanNaskah, TampilanSoal, type ModeNaskah } from './BacaPaket';
import { Ikon } from './Ikon';
import { HURUF } from './IsiSoal';
import { useBatch } from './Kerangka';
import { BLUEPRINT, kuotaMateri, menitSubtes, namaMateri } from '@/lib/blueprint';
import { svgKePng } from '@/lib/gambar-peramban';
import { levelSoal, suntingSoal, type Suntingan } from '@/lib/mutu';
import { auditBatch, gantiSoal } from '@/lib/perakit';
import { polos } from '@/lib/richtext';
import { keClipboard, salinan } from '@/lib/salin';
import { daftarBatch } from '@/lib/simpan';
import { sumberBawaan } from '@/lib/stok';
import type { Batch, Blok, KodeSubtes, Paket, Soal, Tingkat } from '@/lib/types';

const pct = (n: number, d: number) => `${d ? Math.round((n / d) * 1000) / 10 : 0}%`;
const angka = (n: number) => n.toLocaleString('id-ID');
const UKURAN = ['14px', '15.5px', '17px'];

type Pref = { peserta: boolean; pembahasan: boolean; ukuran: number; mode: 'soal' | 'naskah'; naskah: ModeNaskah };
const PREF_AWAL: Pref = { peserta: false, pembahasan: true, ukuran: 0, mode: 'soal', naskah: 'kunci' };
const KUNCI_PREF = 'tpa-baca-v1';

const teksBlok = (xs: Blok[]) => xs.map((b) => (b.t === 'p' ? polos(b.teks) : b.t === 'tabel' ? b.baris.flat().join(' ') : b.alt)).join(' ');

const profilPaket = (b: Batch, p: Paket) => p.profil ?? b.pengaturan.profil;

/** Kuota satu subtes pada satu paket. Latihan bebas memakai kuota yang diisi pengguna. */
function kuotaSel(b: Batch, p: Paket, subtes: KodeSubtes): number {
  const profil = profilPaket(b, p);
  const materi = BLUEPRINT.subtes.find((s) => s.kode === subtes)!.materi;
  if (profil === 'latihan-bebas') return materi.reduce((n, m) => n + (b.pengaturan.kuotaBebas?.[`${subtes}/${m.kode}`] ?? 0), 0);
  return materi.reduce((n, m) => n + kuotaMateri(profil, subtes, m.kode), 0);
}

export function HasilPaket() {
  const { batch, memuat, pakai, pindah: pindahBatch, kabari } = useBatch();
  const [layar, setLayar] = useState<'baca' | 'matriks'>('baca');
  const [sel, setSel] = useState<{ paket: string; subtes: KodeSubtes } | null>(null);
  const [aktif, setAktif] = useState<string | null>(null);
  const [pilih, setPilih] = useState<Set<string>>(new Set());
  const [sunting, setSunting] = useState<Soal | null>(null);
  const [riwayat, setRiwayat] = useState<Batch[]>([]);
  const [cari, setCari] = useState('');
  const [pref, setPref] = useState<Pref>(PREF_AWAL);

  useEffect(() => { daftarBatch().then(setRiwayat); }, [batch?.id]);
  useEffect(() => { try { const x = localStorage.getItem(KUNCI_PREF); if (x) setPref({ ...PREF_AWAL, ...JSON.parse(x) }); } catch { /* abaikan */ } }, []);
  const ubahPref = (u: Partial<Pref>) => setPref((p) => { const n = { ...p, ...u }; try { localStorage.setItem(KUNCI_PREF, JSON.stringify(n)); } catch { /* abaikan */ } return n; });

  const audit = useMemo(() => (batch ? auditBatch(batch) : null), [batch]);
  const pk = batch ? batch.paket.find((x) => x.id === sel?.paket) ?? batch.paket[0] : null;
  const subtesAda = pk ? BLUEPRINT.subtes.filter((s) => pk.soal[s.kode].length || kuotaSel(batch!, pk, s.kode)) : [];
  const subtes = subtesAda.find((s) => s.kode === sel?.subtes) ?? subtesAda[0] ?? BLUEPRINT.subtes[0];
  const ids = useMemo(() => pk?.soal[subtes.kode] ?? [], [pk, subtes.kode]);
  const idAktif = aktif && ids.includes(aktif) ? aktif : ids[0];

  const cocok = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q || !batch) return null;
    return new Set(ids.filter((id, i) => {
      if (/^\d+$/.test(q)) return String(i + 1) === q;
      const s = batch.soal[id];
      const st = s.stimulusId ? batch.stimulus[s.stimulusId] : undefined;
      return [teksBlok(s.stem), ...s.opsi.map((o) => polos(o.teks ?? '')), st ? teksBlok(st.isi) : '', namaMateri(s.subtes, s.materi, s.submateri)].join(' ').toLowerCase().includes(q);
    }));
  }, [cari, ids, batch]);

  const pindah = useCallback((arah: 1 | -1) => {
    const daftar = cocok ? ids.filter((id) => cocok.has(id)) : ids;
    const i = daftar.indexOf(idAktif);
    const j = i < 0 ? 0 : Math.max(0, Math.min(daftar.length - 1, i + arah));
    if (daftar[j]) setAktif(daftar[j]);
  }, [cocok, ids, idAktif]);

  useEffect(() => {
    if (layar !== 'baca' || pref.mode !== 'soal' || sunting) return;
    const tekan = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'j') pindah(1); else if (e.key === 'k') pindah(-1); else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tekan);
    return () => window.removeEventListener('keydown', tekan);
  }, [layar, pref.mode, sunting, pindah]);

  if (!batch || !audit || !pk) {
    return (
      <section className="card">
        <h1 className="page-title">Hasil paket</h1>
        <p className="sub">{memuat ? 'Memuat batch…' : 'Belum ada paket. Susun batch dari halaman Buat paket.'}</p>
        {!memuat && <Link className="btn btn-primary" style={{ marginTop: 12 }} href="/buat">Buat paket</Link>}
      </section>
    );
  }

  const bukaSel = (paket: string, kode: KodeSubtes) => { setSel({ paket, subtes: kode }); setAktif(null); setPilih(new Set()); };
  const soalSel = ids.map((id) => batch.soal[id]);
  const posisi = [0, 1, 2, 3, 4].map((k) => soalSel.filter((s) => s.kunci === k).length);
  const level = soalSel.map(levelSoal);
  const hitung = (l: string) => level.filter((x) => x === l).length;

  const ganti = (target: string[]) => {
    let b = batch;
    let jadi = 0;
    const gagal: string[] = [];
    for (const id of target) {
      const g = gantiSoal(b, id, sumberBawaan(), Date.now() + jadi);
      if (g.ok) { b = { ...b, soal: { ...b.soal, [id]: g.soal } }; jadi += 1; } else gagal.push(`Nomor ${ids.indexOf(id) + 1}: ${g.alasan}`);
    }
    if (jadi) pakai(b);
    kabari([jadi ? `${jadi} nomor diganti di ${pk.id} ${subtes.nama}.` : '', ...gagal].filter(Boolean).join(' '));
    setPilih(new Set());
  };
  const keData = async (svg: string) => {
    const g = await svgKePng(svg);
    let biner = '';
    for (const x of g.data) biner += String.fromCharCode(x);
    return `data:image/png;base64,${btoa(biner)}`;
  };
  const salin = async (target: string[]) => {
    const isi = target.map((id) => {
      const s = batch.soal[id];
      return { soal: s, nomor: ids.indexOf(id) + 1, stimulus: s.stimulusId ? batch.stimulus[s.stimulusId] : undefined };
    });
    try {
      const jenis = await keClipboard(salinan(isi, pref.mode === 'naskah' ? pref.naskah !== 'soal' : !pref.peserta, keData));
      kabari(`${target.length} soal disalin${jenis === 'teks' ? ' sebagai teks biasa, karena browser menolak format Word' : '. Tempel di Word atau Google Docs'}.`);
    } catch { kabari('Browser menolak akses clipboard. Gunakan halaman Ekspor.'); }
  };
  const aksi = { ganti, sunting: setSunting, salin };

  return (
    <>
      <div className="page-head no-print">
        <div>
          <h1 className="page-title judul-baca">{layar === 'matriks' ? 'Matriks semua paket' : `${pk.nama ?? pk.id} · ${subtes.nama}`}</h1>
          <p className="sub">Batch dibuat {new Date(batch.dibuat).toLocaleString('id-ID')}</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {riwayat.length > 1 && (
            <select className="input" style={{ width: 'auto' }} aria-label="Buka batch lain" value={batch.id} onChange={(e) => { const b = riwayat.find((x) => x.id === e.target.value); if (b) { pindahBatch(b, `Batch seed ${b.pengaturan.seed} dibuka.`); setSel(null); setAktif(null); } }}>
              {riwayat.map((b) => <option key={b.id} value={b.id}>{b.pengaturan.seed} · {b.paket.length} paket · {new Date(b.dibuat).toLocaleDateString('id-ID')}</option>)}
            </select>
          )}
          <button type="button" className="btn" aria-pressed={layar === 'matriks'} onClick={() => setLayar(layar === 'baca' ? 'matriks' : 'baca')}>{layar === 'baca' ? 'Matriks semua paket' : 'Kembali membaca soal'}</button>
          <Link className="btn btn-primary" href="/ekspor"><Ikon nama="ekspor" ukuran={17} />Ekspor</Link>
        </div>
      </div>
      {audit.kembar.length > 0 && <div className="note warn"><strong>Ada soal kembar:</strong> {audit.kembar.slice(0, 5).join(' · ')}</div>}
      {batch.laporan.kurang.length > 0 && <div className="note warn"><strong>Batch ini kurang {batch.laporan.kurang.length} kelompok soal:</strong> {batch.laporan.kurang.slice(0, 4).map((k) => `${namaMateri(k.subtes, k.materi, k.submateri)} (${k.dapat}/${k.butuh})`).join(', ')}</div>}

      {layar === 'matriks' ? (
        <MatriksPaket batch={batch} pilihan={{ paket: pk.id, subtes: subtes.kode }} kembar={audit.kembar.length} buka={(paket, kode) => { bukaSel(paket, kode); setLayar('baca'); }} />
      ) : (
        <>
          <div className="row pemilih no-print">
            <label className="row" style={{ gap: 6 }}><span className="small">Paket</span>
              <select className="input" style={{ width: 'auto', fontWeight: 700 }} value={pk.id} onChange={(e) => bukaSel(e.target.value, subtes.kode)}>
                {batch.paket.map((x) => <option key={x.id} value={x.id}>{x.nama ?? x.id}</option>)}
              </select>
            </label>
            <div className="tab-subtes" role="tablist" aria-label="Subtes">
              {subtesAda.map((s) => {
                const isi = pk.soal[s.kode].length, kuota = kuotaSel(batch, pk, s.kode);
                return (
                  <button key={s.kode} type="button" role="tab" aria-selected={subtes.kode === s.kode} className={isi < kuota ? 'kurang' : undefined} onClick={() => bukaSel(pk.id, s.kode)}>
                    {s.nama}<span className="small">{isi}/{kuota}</span>
                  </button>
                );
              })}
            </div>
            <span className="small">{ids.length} soal{profilPaket(batch, pk) === 'latihan-bebas' ? '' : ` · ${menitSubtes(profilPaket(batch, pk), subtes)} menit`}</span>
          </div>

          <div className="bilah-alat no-print">
            <div className="seg" role="group" aria-label="Cara membaca">
              <button type="button" aria-pressed={pref.mode === 'soal'} onClick={() => ubahPref({ mode: 'soal' })}>Per soal</button>
              <button type="button" aria-pressed={pref.mode === 'naskah'} onClick={() => ubahPref({ mode: 'naskah' })}>Baca berurutan</button>
            </div>
            <label className="cari">
              <Ikon nama="cari" ukuran={16} />
              <input type="search" aria-label="Cari soal" placeholder="Cari nomor, materi, atau teks soal" value={cari} onChange={(e) => setCari(e.target.value)} />
              {cocok && <span className="small">{cocok.size} cocok</span>}
            </label>
            {pref.mode === 'soal' ? (
              <>
                <div className="seg" role="group" aria-label="Mode tampilan">
                  <button type="button" aria-pressed={!pref.peserta} onClick={() => ubahPref({ peserta: false })}>Dengan kunci</button>
                  <button type="button" aria-pressed={pref.peserta} onClick={() => ubahPref({ peserta: true })}>Tampilan peserta</button>
                </div>
                <label className="row" style={{ gap: 6, fontSize: 13 }}><input type="checkbox" checked={pref.pembahasan && !pref.peserta} disabled={pref.peserta} onChange={(e) => ubahPref({ pembahasan: e.target.checked })} />Pembahasan</label>
              </>
            ) : (
              <div className="seg" role="group" aria-label="Isi naskah">
                {([['soal', 'Soal saja'], ['kunci', '+ Kunci'], ['lengkap', '+ Pembahasan']] as const).map(([k, l]) => (
                  <button key={k} type="button" aria-pressed={pref.naskah === k} onClick={() => ubahPref({ naskah: k })}>{l}</button>
                ))}
              </div>
            )}
            <div className="row" role="group" aria-label="Ukuran huruf" style={{ gap: 4 }}>
              <button type="button" className="btn btn-sm huruf-btn" aria-label="Perkecil huruf" disabled={pref.ukuran === 0} onClick={() => ubahPref({ ukuran: pref.ukuran - 1 })}>A−</button>
              <button type="button" className="btn btn-sm huruf-btn" aria-label="Perbesar huruf" disabled={pref.ukuran === UKURAN.length - 1} onClick={() => ubahPref({ ukuran: pref.ukuran + 1 })} style={{ fontSize: 15 }}>A+</button>
            </div>
            <div className="chip-mutu">
              <span title="Jumlah kunci per huruf">Kunci <b>{posisi.map((n, k) => HURUF[k] + n).join(' · ')}</b></span>
              <span className="ok">{hitung('ok')} lolos cek</span>
              {hitung('catatan') > 0 && <span className="catatan">{hitung('catatan')} catatan</span>}
              {hitung('galat') > 0 && <span className="galat">{hitung('galat')} galat</span>}
            </div>
          </div>

          {!idAktif ? (
            <section className="card"><p className="sub">Belum ada soal untuk {pk.nama ?? pk.id} · {subtes.nama}.</p></section>
          ) : pref.mode === 'naskah' ? (
            <TampilanNaskah batch={batch} ids={ids} ukuran={UKURAN[pref.ukuran]} cocok={cocok} aksi={aksi} mode={pref.naskah} />
          ) : (
            <TampilanSoal batch={batch} ids={ids} idAktif={idAktif} setAktif={setAktif} pindah={pindah} peserta={pref.peserta} pembahasan={pref.pembahasan}
              ukuran={UKURAN[pref.ukuran]} cocok={cocok} pilih={pilih} setPilih={setPilih} aksi={aksi} />
          )}
        </>
      )}
      {sunting && <DialogSunting soal={sunting} tutup={() => setSunting(null)} simpan={(u) => { pakai(suntingSoal(batch, sunting.id, u), `Nomor ${ids.indexOf(sunting.id) + 1} disunting.`); setSunting(null); }} />}
    </>
  );
}

/** Ringkasan batch dan matriks paket × subtes; klik sel membuka soalnya. */
function MatriksPaket({ batch, pilihan, kembar, buka }: { batch: Batch; pilihan: { paket: string; subtes: KodeSubtes }; kembar: number; buka: (paket: string, subtes: KodeSubtes) => void }) {
  const [mode, setMode] = useState<'subtes' | 'materi'>('subtes');
  const semua = Object.values(batch.soal);
  const kuota = batch.paket.reduce((n, p) => n + BLUEPRINT.subtes.reduce((m, s) => m + kuotaSel(batch, p, s.kode), 0), 0);
  const selKurang = batch.paket.reduce((n, p) => n + BLUEPRINT.subtes.filter((s) => p.soal[s.kode].length < kuotaSel(batch, p, s.kode)).length, 0);
  const semuaProfil = [...new Set(batch.paket.map((p) => profilPaket(batch, p)))];
  const n = (x: Soal['sumber']) => semua.filter((s) => s.sumber === x).length;
  return (
    <>
      <div className="row" style={{ gap: 12 }}>
        <div className="stat"><div className="lbl">Soal terisi</div><div className="val">{angka(semua.length)} <span className="small">/ {angka(kuota)}</span></div></div>
        <div className="stat"><div className="lbl">Sel kurang</div><div className={'val ' + (selKurang ? 'teks-kurang' : 'teks-ok')}>{selKurang}</div></div>
        <div className="stat"><div className="lbl">Soal kembar</div><div className={'val ' + (kembar ? 'teks-kurang' : 'teks-ok')}>{kembar}</div></div>
        <div className="stat"><div className="lbl">AI / variasi / figural</div><div className="val" style={{ fontSize: 20, lineHeight: 1.9 }}>{angka(n('ai'))} / {angka(n('variasi'))} / {angka(n('figural'))}</div></div>
      </div>
      <section className="card" style={{ padding: '16px 18px' }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <div><h2 style={{ margin: 0 }}>Matriks paket</h2><div className="small">Klik sel untuk membaca soalnya</div></div>
          <div className="seg" role="group" aria-label="Rincian matriks">
            <button type="button" aria-pressed={mode === 'subtes'} onClick={() => setMode('subtes')}>Per subtes</button>
            <button type="button" aria-pressed={mode === 'materi'} onClick={() => setMode('materi')}>Per materi</button>
          </div>
        </div>
        {mode === 'subtes' ? (
          <div className="tbl-wrap">
            <table className="matrix">
              <thead><tr><th>Paket</th>{BLUEPRINT.subtes.map((s) => <th key={s.kode}>{s.nama}</th>)}<th style={{ textAlign: 'right' }}>Total</th></tr></thead>
              <tbody>
                {batch.paket.map((p, i) => (
                  <tr key={p.id} className={i > 0 && profilPaket(batch, p) !== profilPaket(batch, batch.paket[i - 1]) ? 'pisah' : ''}>
                    <th scope="row">{p.nama ?? p.id}</th>
                    {BLUEPRINT.subtes.map((s) => {
                      const ids = p.soal[s.kode], q = kuotaSel(batch, p, s.kode);
                      const isi = (x: Soal['sumber']) => ids.filter((id) => batch.soal[id].sumber === x).length;
                      return (
                        <td key={s.kode}>
                          <button type="button" className={'cell' + (ids.length < q ? ' kurang' : '')} aria-pressed={pilihan.paket === p.id && pilihan.subtes === s.kode} aria-label={`${p.nama ?? p.id} ${s.nama}: ${ids.length} dari ${q} soal`} onClick={() => buka(p.id, s.kode)}>
                            <b>{ids.length}/{q}</b>
                            <span className="mini"><span className="seg-ai" style={{ width: pct(isi('ai'), q) }} /><span className="seg-variasi" style={{ width: pct(isi('variasi'), q) }} /><span className="seg-figural" style={{ width: pct(isi('figural'), q) }} /></span>
                          </button>
                        </td>
                      );
                    })}
                    <td className="num small" style={{ textAlign: 'right' }}>{BLUEPRINT.subtes.reduce((m, s) => m + p.soal[s.kode].length, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl num">
              <thead><tr><th>Subtes</th><th>Materi</th><th className="r">Kuota</th>{batch.paket.map((p) => <th key={p.id} className="r">{p.id}</th>)}</tr></thead>
              <tbody>
                {BLUEPRINT.subtes.flatMap((s) => s.materi.map((m, j) => (
                  <tr key={`${s.kode}/${m.kode}`}>
                    <td>{j === 0 ? <strong>{s.nama}</strong> : null}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{m.nama}</td>
                    <td className="r" style={{ whiteSpace: 'nowrap' }}>{semuaProfil.includes('latihan-bebas') ? '-' : semuaProfil.map((x) => kuotaMateri(x, s.kode, m.kode)).join(' / ')}</td>
                    {batch.paket.map((p) => {
                      const jml = p.soal[s.kode].filter((id) => batch.soal[id].materi === m.kode).length;
                      const kurang = profilPaket(batch, p) !== 'latihan-bebas' && jml < kuotaMateri(profilPaket(batch, p), s.kode, m.kode);
                      return <td key={p.id} className={'r' + (kurang ? ' teks-kurang' : '')}><button type="button" className="linkbtn" style={{ textDecoration: 'none', color: 'inherit', padding: 0 }} aria-label={`${p.nama ?? p.id} ${m.nama}, ${jml} soal`} onClick={() => buka(p.id, s.kode)}>{jml}</button></td>;
                    })}
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        )}
        <div className="legend" style={{ marginTop: 10 }}><span><i className="seg-ai" />AI</span><span><i className="seg-variasi" />Variasi</span><span><i className="seg-figural" />Figural</span><span><i className="kurang" />Kurang</span></div>
      </section>
    </>
  );
}

/** Penyunting sederhana: paragraf stem dan pembahasan, teks opsi, kunci, dan tingkat. Tabel dan gambar dipertahankan. */
function DialogSunting({ soal, tutup, simpan }: { soal: Soal; tutup: () => void; simpan: (u: Suntingan) => void }) {
  const [stem, setStem] = useState<Blok[]>(soal.stem);
  const [pemb, setPemb] = useState<Blok[]>(soal.pembahasan);
  const [opsi, setOpsi] = useState(soal.opsi);
  const [kunci, setKunci] = useState(soal.kunci);
  const [tingkat, setTingkat] = useState<Tingkat>(soal.tingkat);
  const bergambar = opsi.some((o) => o.svg);
  const ubahBlok = (xs: Blok[], set: (b: Blok[]) => void, i: number, teks: string) => set(xs.map((b, k) => (k === i && b.t === 'p' ? { ...b, teks } : b)));
  const editor = (judul: string, xs: Blok[], set: (b: Blok[]) => void) => (
    <fieldset>
      <legend className="small">{judul}</legend>
      {xs.map((b, i) => (b.t === 'p'
        ? <textarea key={i} aria-label={`${judul} paragraf ${i + 1}`} className="input" rows={Math.min(8, Math.ceil(b.teks.length / 90) + 1)} value={b.teks} onChange={(e) => ubahBlok(xs, set, i, e.target.value)} style={{ marginBottom: 6 }} />
        : <div key={i} className="small" style={{ marginBottom: 6 }}>[{b.t === 'tabel' ? 'tabel' : 'gambar'} dipertahankan]</div>))}
    </fieldset>
  );
  return (
    <div role="dialog" aria-modal="true" aria-label={`Sunting soal ${soal.id}`} className="tirai">
      <div className="card stack dialog">
        <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ margin: 0 }}>Sunting {soal.id}</h2><button type="button" className="btn btn-sm" onClick={tutup}>Tutup</button></div>
        <p className="small" style={{ margin: 0 }}>Gunakan $…$ untuk rumus dan **…** untuk tebal. Suntingan hanya berlaku di batch ini, dan soalnya ditandai Disunting.</p>
        {editor('Soal', stem, setStem)}
        <fieldset>
          <legend className="small">Opsi dan kunci</legend>
          {opsi.map((o, i) => (
            <div key={i} className="row" style={{ gap: 8, marginBottom: 6, flexWrap: 'nowrap' }}>
              <label className="row" style={{ gap: 4, flexWrap: 'nowrap', flex: 'none' }}><input type="radio" name="kunci" checked={kunci === i} onChange={() => setKunci(i)} />{HURUF[i]}</label>
              {o.svg ? <span className="small">[gambar dipertahankan]</span> : <input className="input" aria-label={`Opsi ${HURUF[i]}`} value={o.teks ?? ''} onChange={(e) => setOpsi(opsi.map((x, k) => (k === i ? { ...x, teks: e.target.value } : x)))} />}
            </div>
          ))}
          {bergambar && <p className="small" style={{ margin: 0 }}>Gambar tidak bisa disunting. Pakai Ganti nomor ini bila gambarnya bermasalah.</p>}
        </fieldset>
        <div className="field"><label htmlFor="tingkat">Tingkat kesulitan</label>
          <select id="tingkat" className="input" style={{ width: 'auto' }} value={tingkat} onChange={(e) => setTingkat(e.target.value as Tingkat)}>
            <option value="mudah">Mudah</option><option value="sedang">Sedang</option><option value="sulit">Sulit</option>
          </select>
        </div>
        {editor('Pembahasan', pemb, setPemb)}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={tutup}>Batal</button>
          <button type="button" className="btn btn-primary" onClick={() => simpan({ stem, opsi, kunci, tingkat, pembahasan: pemb })}>Simpan suntingan</button>
        </div>
      </div>
    </div>
  );
}
