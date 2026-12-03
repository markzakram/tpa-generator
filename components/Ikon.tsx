/** Ikon menu. Bentuknya sama dengan UTBK Generator, ditambah dua menu khas TPA. */
const JALUR: Record<string, React.ReactNode> = {
  dasbor: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  buat: <path d="M12 5v14M5 12h14" />,
  hasil: <path d="M4 6h16M4 12h16M4 18h10" />,
  telaah: <><path d="M9 11l3 3 8-8" /><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" /></>,
  pustaka: <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" />,
  fr: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></>,
  ekspor: <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />,
  skor: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  kiri: <path d="M15 6l-6 6 6 6" />,
  kanan: <path d="M9 6l6 6-6 6" />,
  cari: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
};

export function Ikon({ nama, ukuran = 18 }: { nama: string; ukuran?: number }) {
  return (
    <svg aria-hidden="true" width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {JALUR[nama]}
    </svg>
  );
}
