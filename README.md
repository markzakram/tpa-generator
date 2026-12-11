# TPA Generator

Generator paket tryout dan latihan TPA Bappenas 2026 untuk JagoTPA. Tampilannya memakai navigasi seperti UTBK Generator dan bilah status seperti SKD Studio, dengan warna JagoTPA. Spesifikasi dan hasil pemeriksaan tersedia di [PRD.md](PRD.md) dan [LAPORAN-QC.md](LAPORAN-QC.md).

**Status 11 Desember 2026.** Hasil QC 2 menerima revisi QC 1 dan menyisakan satu perbaikan, yaitu alasan pengecoh soal jarak akar (TO1 Kuantitatif nomor 23). Perbaikan itu sudah masuk ke mesin. Setelah itu seluruh 15 paket ditelaah ulang. Hasilnya: pengecoh Kuantitatif di sekitar 45 famili kini berasal dari kesalahan nyata dengan alasan yang menyebut angkanya, beberapa template diperbaiki (pecahan bernilai bulat, perbandingan yang belum disederhanakan, sisi kebun yang tidak habis dibagi jarak tiang, dan kunci yang tidak memakai syarat urutan), alasan Penalaran menyebut premis, ketentuan, atau letak yang dilanggar, klaim sebab-akibat Verbal yang terlalu mutlak dilunakkan, dan satu paket tidak lagi memuat dua analogi berkunci sama. Ke-36 temuan QC 1 dan QC 2 tetap terpenuhi. Rinciannya, termasuk nomor TO1 yang berubah, ada di bagian "QC ulang menyeluruh" pada `LAPORAN-QC.md`. Batch terbaru ada di `output/batch-JAGOTPA-2026-10to5latol`. Folder `output/revisi-qc1/TO1` berisi TO1 versi 26 November dan sudah digantikan oleh batch terbaru. Untuk membuat batch yang sama di website, pilih **10 tryout + 5 latol** dengan seed `JAGOTPA-2026` di menu **Buat paket**.

## Menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
```

```bash
npm run dev
```

Buka http://localhost:3000.

## Menu aplikasi

| Menu | Isi |
|---|---|
| Dasbor (`/`) | Target, stok per sumber, kesiapan per materi, batch terakhir, dan status telaah |
| Buat paket (`/buat`) | Profil, jumlah paket, tabel kuota dan stok, seed, serta ringkasan. Tombol mati bila stok kurang |
| Hasil paket | Baca per soal atau berurutan, panel mutu, ganti dan sunting soal, salin ke Word, tampilan peserta, dan matriks semua paket |
| Telaah contoh | 10 contoh per materi dengan keputusan Lolos, Perlu revisi, atau Tolak |
| Pustaka soal | Semua soal AI yang disetujui dan contoh setiap famili, dengan saringan dan pencarian |
| Referensi FR | Link Drive per subtes dan indeks 250 soal FR dengan status audit |
| Ekspor | Satu ZIP berisi Word SiAdu dengan persamaan Word dan gambar tersemat, naskah, kunci, CSV, JSON, dan laporan. Juga cetak, riwayat batch, dan cadangan |
| Skor estimasi | Kalkulator skor berlabel estimasi |

## Perintah

| Perintah | Isi |
|---|---|
| `npm run dev` | Aplikasi di mode pengembangan |
| `npm run build` | Build produksi |
| `npm run typecheck` | Pemeriksaan TypeScript |
| `npm run generate` | Merakit 10 tryout + 5 latol dan menulis semua ekspor ke `output/batch-<seed>-10to5latol/`. Gagal bila stok kurang, kecuali memakai `--izinkan-kurang` |
| `npm run generate -- --paket 5` | Merakit tryout saja ke `output/batch-<seed>/` |
| `npm run generate -- --profil latol --paket 5` | Merakit latol saja ke `output/batch-<seed>-latol/` |
| `npm run stok` | Mengukur stok famili dan menulis `data/stok-famili.json` |
| `npm run kosakata` | Menyusun calon kata uji dari data KBBI ke `references/ai/kosakata.json` |
| `npm run impor:fr` | Membaca ulang sumber FR dan menulis indeks serta sidik |
| `npm run telaah -- status` | Status telaah per materi |
| `npm run telaah -- impor <berkas>` | Menerapkan berkas keputusan dari menu Telaah contoh |

### Pemeriksaan

| Perintah | Isi |
|---|---|
| `npm run verify` | Semua pemeriksaan di bawah, kecuali ekspor |
| `npm run verify:blueprint` | Kuota 90/90/70, total 250, kuota latol, 2.750 soal batch produksi, dan uji data rusak |
| `npm run verify:fr` | 250 soal FR terindeks, tidak ada teks FR di `data/` dan `public/`, serta hash sama dengan Python |
| `npm run verify:famili` | Semua famili pada banyak seed, termasuk menolak kunci yang dirusak |
| `npm run verify:figural` | 24 putaran, 11 jaring, simetri tanda, kunci kubus pada dua pemeriksa, dan semua gambar bisa dirender |
| `npm run verify:ai` | Alur Verbal dengan model tiruan: rencana, QC, penjawab buta, persetujuan, dan perakitan |
| `npm run verify:telaah` | Contoh telaah, aturan kelulusan, skor estimasi, dan cadangan |
| `npm run verify:rakit` | Kuota, tanpa kembar, sebaran kunci dan tingkat, sebaran pola per paket, deterministik, ganti nomor, dan latihan bebas |
| `npm run verify:ekspor` | Struktur DOCX dan kunci pada `output/batch-JAGOTPA-2026-10to5latol`. Untuk batch baru, pakai `python -I scripts/verify_ekspor.py <folder-batch> --persamaan-word` untuk memeriksa persamaan dan gambar per soal |

### Soal Verbal

| Perintah | Isi |
|---|---|
| `npm run ai -- status` | Sasaran, draf, dan soal disetujui |
| `npm run ai -- cek` | Memeriksa kunci API dan model, tanpa biaya |
| `npm run ai -- biaya [--pilot]` | Perkiraan biaya, atau proyeksi dari hasil terukur |
| `npm run ai -- buat [--pilot] [--materi ...] [--maks N] [--effort ...]` | Membuat draf lewat jalur langsung |
| `npm run ai -- buat --batch`, lalu `npm run ai -- ambil` | Membuat draf lewat Message Batches, setengah harga |
| `npm run ai -- qc [--tanpa-buta] [--berkas] [--ulang]` | QC otomatis |
| `npm run ai -- setujui` | Memindahkan soal yang lolos QC dan penjawab buta ke stok |
| `npm run ai -- simulasi [--per-materi 30]` | Simulasi peserta awam, menengah, dan mahir pada sampel soal disetujui |
| `npm run ai -- impor <berkas>` | Menerapkan keputusan penelaah pada soal AI |
| `npm run ai -- sesi [--pilot]`, lalu `npm run ai -- tempel` | Menulis tugas ke berkas dan membaca jawabannya, tanpa API |
| `npm run ai -- buta`, lalu `npm run ai -- qc --berkas` | Penjawab buta lewat berkas, tanpa API |

Kunci API dibaca dari `ANTHROPIC_API_KEY` atau `.env.local`. Berkas itu tidak ikut git. Tanpa kunci API, aplikasi web dan seluruh mesin lokal tetap jalan. Hanya pembuatan dan penjawab buta soal Verbal yang butuh kunci.

Alur soal Verbal: `draf-ai`, lalu `lolos-qc`, lalu `disetujui`, atau `ditolak`. Hanya soal `disetujui` yang masuk perakit. Soal yang gagal QC dibuat ulang, bukan diperbaiki diam-diam.

## Data

| Berkas | Isi | Ikut deploy |
|---|---|---|
| `data/tpa-blueprint.json` | Kuota, urutan, durasi, dan profil. Ubah kuota di sini, bukan di kode | Ya |
| `data/stok-famili.json` | Stok terukur famili variasi dan figural | Ya |
| `data/ai-disetujui.json` | Soal Verbal yang boleh masuk paket | Ya |
| `data/ai-draf.json` | Draf Verbal, hanya dimuat oleh menu Telaah contoh | Ya |
| `data/telaah.json` | Keputusan telaah yang sudah diimpor | Ya |
| `data/tpa-skor.json` | Parameter skor estimasi | Ya |
| `data/fr-indeks.json` | Subtes, nomor, materi, kunci, dan status audit 250 soal FR, tanpa teks soal | Ya |
| `data/fr-sidik.json` | Hash potongan kata FR untuk cek kemiripan | Ya |
| `data/fr-sumber.json` | Link Drive per subtes dan hash berkas sumber | Ya |
| `data/fr-koreksi.json` | Status audit manual; menimpa hasil otomatis saat impor | Ya |
| `lib/figural/vendor/` | Salinan mesin figural OJK dan geometri `figural dadu`, tanpa perubahan | Ya |
| `references/fr/` | Teks dan PDF FR, serta `soal.json` hasil impor | **Tidak** |
| `references/ai/` | Kosakata, tugas sesi, jawaban penjawab buta, batch, dan log | **Tidak** |

## Aturan

- Teks soal FR hanya boleh berada di `references/`. `verify:fr` gagal bila teks itu muncul di `data/` atau `public/`.
- FR hanya acuan pola dan pembanding kemiripan. FR tidak masuk paket.
- Soal AI tidak boleh menyebut huruf opsi di dalam pembahasan, karena posisi opsi berubah saat dirakit.
- Jangan menyunting `lib/figural/vendor/`. Penyesuaian ditulis di `lib/figural/`.
- Setelah menyunting `data/fr-koreksi.json`, jalankan `npm run impor:fr`.
- Setelah mengubah famili, jalankan `npm run stok`.
- Kalau script di `package.json` berubah, perbarui `agent-office.json` di perubahan yang sama.

## Memperbarui FR

1. Simpan teks Google Doc ke `references/fr/verbal-penalaran.md` dan PDF ke `references/fr/kuantitatif.pdf`.
2. Jalankan `npm run impor:fr`.
3. Jalankan `npm run verify`.

Google Doc FR berukuran 39 MB dan melebihi batas ekspor konektor Drive, jadi gambar Penalaran nomor 31-70 harus diambil dari unduhan manual `.docx`.
