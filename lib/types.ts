export type KodeSubtes = 'verbal' | 'kuantitatif' | 'penalaran';
export type SumberSoal = 'ai' | 'variasi' | 'figural';
export type Tingkat = 'mudah' | 'sedang' | 'sulit';

export type Submateri = {
  kode: string;
  nama: string;
  soal: number;
  /** Jumlah teks bacaan yang menaungi soal-soal ini (hanya Pemahaman Bacaan). */
  bacaan?: number;
};

export type Materi = {
  kode: string;
  nama: string;
  soal: number;
  sumber: SumberSoal;
  /** Rentang nomor bawaan di dalam subtes, inklusif. */
  rentang: [number, number];
  labelFr: string;
  /** Penanda tampilan bila kuota mengikuti FR, bukan kurikulum. */
  catatanKuota?: string;
  submateri: Submateri[];
};

export type Subtes = {
  kode: KodeSubtes;
  nama: string;
  soal: number;
  menit: number;
  skalaSkor: [number, number];
  materi: Materi[];
};

/** Satu bagian batch campuran, misalnya 10 tryout dengan id TO1 sampai TO10. */
export type BagianPaket = { profil: string; jumlah: number; awalan: string; nama?: string };

export type Profil = {
  kode: string;
  nama: string;
  aktif: boolean;
  soal?: Record<KodeSubtes, number>;
  /** Menit per subtes bila berbeda dari tryout lengkap. */
  menit?: Record<KodeSubtes, number>;
  /** Jumlah soal: "subtes/materi", atau "subtes/materi/submateri" bila pembagian proporsionalnya tidak cocok. */
  kuota?: Record<string, number>;
  /** Batch yang menggabungkan beberapa profil. */
  susunan?: BagianPaket[];
};

export type Blueprint = {
  versi: number;
  diperbarui: string;
  nama: string;
  section: string;
  soalPerPaket: number;
  menitPerPaket: number;
  paketTarget: number;
  tingkat: Record<Tingkat, number>;
  profil: Profil[];
  subtes: Subtes[];
};

export type Blok =
  | { t: 'p'; teks: string }
  | { t: 'tabel'; baris: string[][]; kepala?: boolean }
  | { t: 'svg'; svg: string; alt: string };

export type Opsi = { teks?: string; svg?: string; alt?: string; alasan?: string };

export type StatusSoal = 'draf-ai' | 'lolos-qc' | 'disetujui' | 'ditolak';
export type KeputusanTelaah = 'lolos' | 'revisi' | 'tolak';

/** Hasil QC otomatis soal AI. */
export type QcSoal = {
  /** Huruf pilihan penjawab buta, atau null bila belum dijalankan. */
  penjawabButa: string | null;
  cocok: boolean | null;
  yakin?: boolean;
  masalah: string[];
  peringatan: string[];
  pada: string;
};

export type Soal = {
  id: string;
  subtes: KodeSubtes;
  materi: string;
  submateri?: string;
  tingkat: Tingkat;
  /** Bacaan atau stimulus yang dipakai bersama beberapa soal. */
  stimulusId?: string;
  stem: Blok[];
  /** Tepat lima opsi. */
  opsi: Opsi[];
  kunci: number;
  pembahasan: Blok[];
  sumber: SumberSoal;
  asal: {
    famili?: string;
    seed?: string;
    /** Keadaan yang bisa diperiksa ulang oleh pemeriksa independen. */
    bukti?: unknown;
    model?: string;
    kataUji?: string;
    /** Analogi: jenis hubungan pasangan kata. Bacaan: jenis pertanyaan. */
    hubungan?: string;
    /** Bacaan: topik teks. */
    tema?: string;
    dibuat?: string;
    qc?: QcSoal;
    /** Isi soal pernah disunting lewat aplikasi, jadi pemeriksa famili bisa tidak lagi cocok. */
    disunting?: boolean;
  };
  status?: StatusSoal;
  /** Keputusan penelaah terakhir. */
  telaah?: { keputusan: KeputusanTelaah; catatan?: string; oleh?: string; pada: string };
  /** Hash teks untuk mendeteksi soal kembar. */
  sidik: string;
};

export type Stimulus = { id: string; judul?: string; isi: Blok[] };

export type KunciSubtes = Record<KodeSubtes, string[]>;

export type Paket = { id: string; nomor: number; soal: KunciSubtes; profil?: string; nama?: string };

export type Pengaturan = {
  profil: string;
  jumlahPaket: number;
  seed: string;
  tingkat: Record<Tingkat, number>;
  /** Hanya untuk latihan bebas: kode materi -> jumlah soal. */
  kuotaBebas?: Record<string, number>;
};

export type LaporanBatch = {
  kurang: { subtes: KodeSubtes; materi: string; submateri?: string; butuh: number; dapat: number }[];
  catatan: string[];
};

export type Batch = {
  id: string;
  dibuat: string;
  versi: number;
  pengaturan: Pengaturan;
  paket: Paket[];
  soal: Record<string, Soal>;
  stimulus: Record<string, Stimulus>;
  laporan: LaporanBatch;
};

export type StatusAuditFr = 'ok' | 'kunci-janggal' | 'tanpa-kunci' | 'perlu-cek';

/** Satu baris indeks FR. Sengaja tanpa teks soal: berkas ini ikut deploy (PRD F2.2). */
export type EntriFr = {
  subtes: KodeSubtes;
  nomor: number;
  materi: string;
  submateri?: string;
  labelAsli?: string;
  kunci: string | null;
  status: StatusAuditFr;
  catatan?: string;
};

export type IndeksFr = {
  versi: number;
  dibuat: string;
  jumlah: number;
  ringkasan: Record<StatusAuditFr, number>;
  entri: EntriFr[];
};

export type SumberFr = {
  dicek: string;
  subtes: Record<KodeSubtes, { judul: string; url: string; catatan: string }>;
};

export type SidikFr = {
  versi: number;
  ukuranPotongan: number;
  /** Hash FNV-1a 32 bit dari setiap potongan kata stem, opsi, dan bacaan FR. */
  potongan: number[];
  /** Hash kata uji sinonim dan antonim FR. */
  kataUji: number[];
};
