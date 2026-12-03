'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Ikon } from './Ikon';
import { BLUEPRINT } from '@/lib/blueprint';
import { batchTerakhir, pilihBatch, simpanBatch } from '@/lib/simpan';
import type { Batch } from '@/lib/types';

const MENU = [
  { href: '/', ikon: 'dasbor', nama: 'Dasbor' },
  { href: '/buat', ikon: 'buat', nama: 'Buat paket' },
  { href: '/hasil', ikon: 'hasil', nama: 'Hasil paket' },
  { href: '/telaah', ikon: 'telaah', nama: 'Telaah contoh' },
  { href: '/pustaka', ikon: 'pustaka', nama: 'Pustaka soal' },
  { href: '/referensi-fr', ikon: 'fr', nama: 'Referensi FR' },
  { href: '/ekspor', ikon: 'ekspor', nama: 'Ekspor' },
  { href: '/skor', ikon: 'skor', nama: 'Skor estimasi' },
];

type IsiKonteks = {
  batch: Batch | null;
  /** Benar selama batch terakhir masih dibaca dari peramban. */
  memuat: boolean;
  /** Memakai batch ini dan menyimpannya di peramban. */
  pakai: (b: Batch, pesan?: string) => void;
  /** Hanya mengganti batch aktif, tanpa menulis ulang isinya. */
  pindah: (b: Batch | null, pesan?: string) => void;
  kabari: (pesan: string | null) => void;
};

const Konteks = createContext<IsiKonteks | null>(null);

export function useBatch(): IsiKonteks {
  const k = useContext(Konteks);
  if (!k) throw new Error('useBatch harus dipakai di dalam Kerangka');
  return k;
}

/** Kerangka bersama semua halaman: menu samping, batch aktif, dan pesan singkat. */
export function Kerangka({ children }: { children: React.ReactNode }) {
  const lokasi = usePathname();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [pesan, setPesan] = useState<string | null>(null);
  const [menuCiut, setMenuCiut] = useState<boolean | null>(null);
  const navigasi = useRef<HTMLElement>(null);

  useEffect(() => { batchTerakhir().then((b) => { setBatch(b); setMemuat(false); }); }, []);
  useEffect(() => {
    const menu = navigasi.current;
    const aktif = menu?.querySelector<HTMLElement>('[aria-current="page"]');
    if (menu && aktif && menu.scrollWidth > menu.clientWidth) {
      menu.scrollLeft += aktif.getBoundingClientRect().left - menu.getBoundingClientRect().left - 8;
    }
  }, [lokasi]);

  const pakai = useCallback((b: Batch, info?: string) => {
    setBatch(b);
    void simpanBatch(b);
    if (info) setPesan(info);
  }, []);
  const pindah = useCallback((b: Batch | null, info?: string) => {
    setBatch(b);
    if (b) pilihBatch(b.id);
    if (info) setPesan(info);
  }, []);
  const isi = useMemo(() => ({ batch, memuat, pakai, pindah, kabari: setPesan }), [batch, memuat, pakai, pindah]);

  // Di Hasil paket menu menciut menjadi ikon agar lebar layar dipakai untuk membaca soal; pengguna bisa mengubahnya.
  const ciut = menuCiut ?? lokasi === '/hasil';
  const halaman = MENU.find((m) => m.href === lokasi)?.nama;
  const status = batch
    ? `${batch.paket.length} paket aktif`
    : memuat ? 'Memuat batch…' : 'Belum ada batch';

  return (
    <Konteks.Provider value={isi}>
      <div className={'app' + (ciut ? ' ciut' : '')}>
        <a className="lewati no-print" href="#konten-utama">Lewati ke konten</a>
        <aside className="sidebar no-print">
          <Link href="/" className="brand" aria-label="TPA Generator, ke dasbor">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="brand-mark"><img src="/logo-jagotpa.png" width={36} height={36} alt="" /></span>
            <span className="brand-title"><strong>TPA Generator</strong><small>Bappenas 2026</small></span>
          </Link>
          <nav aria-label="Navigasi utama" className="nav" id="navigasi-utama" ref={navigasi}>
            {MENU.map((m) => (
              <Link key={m.href} href={m.href} aria-current={lokasi === m.href ? 'page' : undefined} title={ciut ? m.nama : undefined}>
                <Ikon nama={m.ikon} /><span className="nav-label">{m.nama}</span>
              </Link>
            ))}
          </nav>
          <button type="button" className="ciut-btn" aria-expanded={!ciut} aria-controls="navigasi-utama" aria-label={ciut ? 'Lebarkan menu' : 'Ciutkan menu'} title={ciut ? 'Lebarkan menu' : 'Ciutkan menu'} onClick={() => setMenuCiut(!ciut)}>
            <Ikon nama={ciut ? 'kanan' : 'kiri'} />
            <span className="nav-label">{ciut ? 'Lebarkan menu' : 'Ciutkan menu'}</span>
          </button>
        </aside>
        <div className="workspace">
          <header className="topbar no-print">
            <nav className="breadcrumb" aria-label="Lokasi halaman">
              <Link href="/">Ruang kerja</Link><span aria-hidden="true">/</span><strong aria-current="page">{halaman}</strong>
            </nav>
            <div className="batch-status" role="status">
              <span className={'status-batch' + (batch ? ' aktif' : '')}>
                <span className="status-dot" aria-hidden="true" />{status}
              </span>
              {batch && <span className="batch-seed" title={batch.pengaturan.seed}>{batch.pengaturan.seed}</span>}
              <span className="versi-blueprint">Blueprint v{BLUEPRINT.versi}</span>
            </div>
          </header>
          <main className="main" id="konten-utama" tabIndex={-1}>
            {pesan && (
              <div role="status" className="note info row pemberitahuan no-print">
                <span>{pesan}</span><button type="button" className="linkbtn" onClick={() => setPesan(null)}>Tutup</button>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </Konteks.Provider>
  );
}
