# PRD: TPA Generator (JagoTPA)

Versi draf 1 · 4 November 2026 · status: menunggu tinjauan

## 1. Ringkasan

TPA Generator menyusun paket tryout dan latihan soal TPA Bappenas 2026 untuk JagoTPA. Satu paket berisi **250 soal** dalam tiga subtes: Verbal, Kuantitatif, dan Penalaran. Target produksi adalah **10 tryout (2.500 soal) dan 5 latol (250 soal)**, total 2.750 soal tanpa soal berulang, ditambah latihan bebas per materi.

Paket berisi **soal baru**. Soal FR menjadi acuan pola dan pembanding kemiripan, dan tidak masuk paket. Soal dibuat dengan tiga cara:

- **Variasi lokal** untuk Kuantitatif, Silogisme, dan Analitis.
- **Mesin figural** untuk kubus, The Next Box, dan Kotak 3x3.
- **Claude API lewat CLI** untuk seluruh Verbal.

Hasilnya diekspor ke format impor SiAdu, PDF/Word, dan CSV/JSON.

Proyek acuan utama:

- **UTBK Generator:** struktur aplikasi, perakit, jalur AI, QC otomatis.
- **SKD Generator:** ekspor SiAdu, ganti nomor, famili TIU.
- **Tes OJK Generator/Tahap 1:** The Next Box dan Kotak 3x3.
- **figural dadu:** geometri kubus dan jaring-jaring.
- **KBBI Generator dan Scrape KBBI:** bahan kosakata.

## 2. Tujuan dan ukuran keberhasilan

| Tujuan | Ukuran selesai |
|---|---|
| Menghasilkan 10 tryout + 5 latol | 2.750 soal. Kuota tiap materi dan submateri terpenuhi persis sesuai §7 dan profil latol di F1.2 |
| Tidak ada soal berulang | Tidak ada soal identik atau nyaris identik di antara 15 paket. Teks soal dan bacaan tidak menyalin FR (cek kemiripan lulus) |
| Kunci bisa dipertanggungjawabkan | Soal variasi dan figural lolos pemeriksa independen. Soal AI lolos penjawab buta. 100% soal punya kunci dan pembahasan |
| Mutu terukur sebelum produksi | Contoh tiap materi lolos telaah akademik sesuai §9 F6 sebelum batch produksi dijalankan |
| Siap input | Ekspor SiAdu per subtes terbaca importir tanpa koreksi manual, termasuk rumus dan gambar opsi |
| FR mudah dirujuk | Menu Referensi FR menampilkan link Drive per subtes dan indeks 250 soal FR dengan status audit |

## 3. Di luar cakupan

- Perhitungan skor resmi. Skor dijalankan di SiAdu/Markaz, dan rumus yang ada masih rekonstruksi. Generator paling jauh menyediakan pratinjau berlabel "estimasi" (F9).
- Materi ajar, video, dan kelas.
- Penyalinan soal FR ke dalam paket.
- Pembacaan atau penyimpanan data skor peserta asli (`TPA DARING LEKANTARA 220426.pdf`). Berkas itu memuat data pribadi dan tidak dibutuhkan generator.
- Membetulkan soal FR. Audit hanya mencatat masalahnya; perbaikan dokumen sumber menjadi urusan pemilik dokumen.

## 4. Pengguna

- **Operator atau tim produk:** menyusun paket, mengganti nomor, dan mengekspor ke SiAdu.
- **Tim akademik:** menelaah contoh soal per materi sebelum produksi.
- **Agent Office:** menjalankan pekerjaan tanpa token lewat `agent-office.json`.

Peserta tidak memakai aplikasi ini secara langsung.

## 5. Sumber data

### 5.1 Daftar sumber

Status dicek pada 4 November 2026.

| Sumber | Status | Dipakai untuk |
|---|---|---|
| `G:\Downloads\JagoTPA - Riset dan Kurikulum TPA Bappenas 2026 (2).docx` | Terbaca | Struktur tes dan kuota kelompok materi |
| [Sheet JAGO TPA](https://docs.google.com/spreadsheets/d/1RKzATXXE60oZXNNh9nJyz0C_Anq8exjp6hODm4qq3pA/edit) | Terbaca | Target 5 paket, pembagian bacaan pendek/panjang, paket 50 soal |
| [FR Verbal](https://docs.google.com/document/d/1CVVgJk9XlUdVR2fes1hKBo7Hew1q40M6-A0VuRnVvo4/edit?tab=t.0) | Teks terbaca, 90 soal | Pola soal dan pembanding kemiripan |
| [FR Kuantitatif (PDF)](https://drive.google.com/file/d/1aVkJCNFPxE8sAojwXg2JX0owj8N-Z5cl/view?usp=sharing) | Terunduh, 108 halaman, 90 soal | Pola soal dan sebaran submateri |
| [FR Penalaran](https://docs.google.com/document/d/1CVVgJk9XlUdVR2fes1hKBo7Hew1q40M6-A0VuRnVvo4/edit?tab=t.8m77vk2o5079) | Teks terbaca, 70 soal. **Gambar belum** | Pola soal; gambar menjadi acuan gaya figural |
| [Sistem Skoring, tab TPA](https://docs.google.com/document/d/1xbLuUkz8F_XnwGVxgEtAfEfolV-oSM-53bHx3d9Hd-w/edit?tab=t.m91xjiq6fcc8) | Terbaca | Parameter pratinjau skor estimasi |
| `G:\Downloads\answer_key_Testing_Formula_TPA_Bappenas_jagotpa.csv` | Terbaca | Nama section dan lesson di Markaz |
| `Scrape KBBI/data/kbbi.db` dan `KBBI Generator/public/data/kbbi-soal.json` | Ada | Calon kata uji dan makna acuan |
| `ICON Aplikasi generator/Jago TPA/` | Ada | Identitas visual |

Google Doc FR berukuran 39 MB dan melebihi batas ekspor konektor Drive. Untuk 40 soal bergambar (Penalaran nomor 31 sampai 70), berkas harus diunduh manual sebagai `.docx`. Tab Kuantitatif di Google Doc itu kosong, jadi FR Kuantitatif hanya tersedia di PDF.

### 5.2 Struktur tes

| Subtes | Soal | Waktu | Skala skor |
|---|---|---|---|
| Verbal | 90 | 60 menit | 20-80 |
| Kuantitatif | 90 | 60 menit | 20-80 |
| Penalaran | 70 | 60 menit | 20-80 |
| **Total** | **250** | **180 menit** | **200-800** |

Semua soal berbentuk pilihan ganda A sampai E dengan satu kunci.

### 5.3 Perbedaan antarsumber

| Hal | Kurikulum | FR | Keputusan |
|---|---|---|---|
| Kuota figural | Next Box 15, Kotak 3x3 10 | Next Box 10 (nomor 46-55), Kotak 3x3 15 (nomor 56-70) | Jumlah ikut FR. Urutan Next Box sebelum Kotak 3x3 atas permintaan tim akademik (14 Desember 2026) |
| Kelompok Kuantitatif | 25/25/25/15 | 26/25/23/16, setelah label salah dibetulkan | Ikut kurikulum |
| Rincian submateri Kuantitatif | Tidak ada | Ada | Ikut sebaran FR, disesuaikan ke kuota kurikulum (§7) |
| Geometri | Di Hitung dan Soal Cerita | Juga 6 soal di Komparasi | Ikut FR: Komparasi memuat Geometri |
| Rasio | Di Komparasi | 1 soal di Soal Cerita | Ikut kurikulum |
| Nama "Penalaran Logis" | Figural Serial | Label `[PENALARAN LOGIS]` dipakai untuk Silogisme, `[PENALARAN ABSTRAK]` untuk kubus dan figural | Chapter memakai nama kurikulum. Label FR hanya tampil di Referensi FR |
| Nama kelompok | Hitung Menghitung | Hitung Berhitung | Ikut kurikulum |
| Bab 3.3 kurikulum | Masih menyebut "seleksi kepolisian" | Tidak relevan | Sisa salinan; perlu dibetulkan di dokumen sumber |

### 5.4 Mutu FR

FR adalah rekaman soal dari lapangan dan kunci serta pembahasannya belum tentu benar. Contoh temuan:

| Soal | Masalah |
|---|---|
| Kuantitatif 12 | Kunci D, tetapi pembahasan menurunkan `ac/(a-c)` yang tidak ada di opsi |
| Kuantitatif 13 | Kunci B (5), tetapi pembahasan menghasilkan 6 yang tidak ada di opsi |
| Kuantitatif 58 | Kunci A, tetapi contoh di pembahasan menunjukkan pernyataan A tidak selalu benar |
| Kuantitatif 3 dan 64 | Tidak ada baris jawaban |
| Kuantitatif 19 dan 25, 38 | Label materi salah tulis ("Berhitung", "Soal: Cerita", "Matrisk Deret") |
| Verbal 1 | Kunci tertulis "B. Lembut", padahal Lembut berada di urutan pertama |
| Verbal 26 | Kata slang WIBU dengan opsi nama negara; bukan hubungan sinonim |

Hasil audit M0 (4 November 2026), dengan rincian per nomor di `data/fr-indeks.json` dan `data/fr-koreksi.json`:

| Status | Verbal | Kuantitatif | Penalaran | Total |
|---|---:|---:|---:|---:|
| `ok` | 85 | 71 | 24 | 180 |
| `kunci-janggal` | 4 | 12 | 1 | 17 |
| `tanpa-kunci` | 0 | 2 | 0 | 2 |
| `perlu-cek` | 1 | 5 | 45 | 51 |
| **Total** | **90** | **90** | **70** | **250** |

Batas audit ini:

- **Penalaran nomor 31-70** berstatus `perlu-cek` karena gambarnya belum terbaca. Nomor 22 dan 23 juga bergantung pada data yang belum terbaca.
- **Pemahaman Bacaan** baru dicek sekilas dari pertanyaan, opsi, dan kuncinya; bacaannya tidak ditelaah kalimat per kalimat.
- **Sinonim dan Antonim** dicocokkan dengan data `KBBI Generator`. Delapan kata tidak ada di data itu, jadi kuncinya dinilai tanpa acuan kamus.
- **Status `ok`** berarti tidak ditemukan masalah pada pemeriksaan ini, bukan jaminan dari tim akademik.

## 6. Keputusan

Keputusan 1 sampai 6 disetujui pemilik pada 4 November 2026.

1. **Link FR di aplikasi.** Menu Referensi FR berisi link Drive per subtes dan indeks nomor, materi, serta status audit. Teks soal FR tidak ikut di-deploy karena isi `public/` di Vercel bisa dibaca siapa pun.
2. **Peran FR.** Acuan pola dan pembanding kemiripan. FR tidak masuk paket.
3. **Produksi.** 10 tryout, 5 latol 50 soal, dan latihan bebas per materi. Sebelumnya target ini 5 tryout, lalu diubah pemilik pada 5 November 2026.
4. **Kuota.** Figural ikut FR. Kelompok Kuantitatif ikut kurikulum, rinciannya ikut sebaran FR. Semuanya berada di konfigurasi, tidak di kode.
5. **Verbal memakai Claude API setelah pilot,** dengan KBBI sebagai acuan makna.
6. **Telaah.** QC otomatis untuk semua soal, ditambah telaah akademik pada contoh per materi sebelum produksi penuh.
7. **Bentuk aplikasi.** Next.js dan TypeScript seperti UTBK. Aplikasi berjalan di browser, data tersimpan di IndexedDB, dan bisa di-deploy ke Vercel tanpa environment variable.
8. **AI hanya di CLI operator.** API key tidak pernah masuk web app. Soal yang disetujui ditulis ke `data/`, lalu web app memakainya.
9. **Modul lama disalin ke repo ini,** bukan diimpor lintas folder, karena build Vercel hanya melihat folder proyek. Setiap salinan mencatat asal dan tanggalnya, dan pemeriksa independennya ikut disalin.

## 7. Blueprint per paket

Disimpan di `data/tpa-blueprint.json`. Kolom terakhir adalah kebutuhan 5 paket.

### Verbal

| Materi | Rincian | Soal | 5 paket |
|---|---|---:|---:|
| Sinonim | | 35 | 175 |
| Antonim | | 15 | 75 |
| Analogi | Lengkapi pasangan 13, pilih pasangan 12 | 25 | 125 |
| Pemahaman Bacaan pendek | 1 bacaan | 5 | 25 |
| Pemahaman Bacaan panjang | 1 bacaan | 10 | 50 |
| **Jumlah Verbal** | | **90** | **450** |

### Kuantitatif

| Materi | Rincian | Soal | 5 paket |
|---|---|---:|---:|
| Hitung Menghitung | Berhitung 7, Analitis 6, Aljabar 4, Persamaan 2, Geometri 2, Fungsi 1, Operasi Biner 1, JKW 1, VDW 1 | 25 | 125 |
| Deret Bilangan | Deret Angka 17, Matriks Deret 6, Deret Non-Angka 2 | 25 | 125 |
| Komparasi Kuantitatif | Perbandingan 10, Pertidaksamaan 7, Geometri 6, Analitis-Perbandingan 1, Rasio 1 | 25 | 125 |
| Soal Cerita | Aritmatika Sosial 5, Diagram Venn 4, Geometri 4, Aljabar 2 | 15 | 75 |
| **Jumlah Kuantitatif** | | **90** | **450** |

Penyesuaian dari sebaran FR ke kuota kurikulum:

- Hitung Menghitung tidak menghitung soal 19 yang labelnya salah tulis.
- Soal 25 ("Soal: Cerita") dihitung sebagai Aljabar karena pembahasannya memakai persamaan.
- Rasio dipindah ke Komparasi, dan Perbandingan ditambah 1 untuk menggenapkan 25.

### Penalaran

| Materi | Rincian | Soal | 5 paket |
|---|---|---:|---:|
| Verbal Silogisme | Logika Kuantor 5, Bentuk Ekuivalen dan Ingkaran 5, Periksa Kebenaran 5 | 15 | 75 |
| Verbal Analitis | | 15 | 75 |
| Rotasi Kubus | | 5 | 25 |
| Visualisasi Kubus | | 5 | 25 |
| Jaring-jaring Kubus | | 5 | 25 |
| Figural Serial: Kotak 3x3 | | 15 | 75 |
| Figural Serial: The Next Box | | 10 | 50 |
| **Jumlah Penalaran** | | **70** | **350** |

### Urutan dan tingkat

- **Verbal dan Penalaran:** urutan materi sama seperti FR, yaitu sesuai tabel di atas.
- **Kuantitatif:** bawaannya Hitung 1-25, Deret 26-50, Komparasi 51-75, Soal Cerita 76-90. Blok Deret sama dengan FR; bagian lain di FR bercampur. Urutan bisa diubah lewat konfigurasi.
- **Tingkat kesulitan:** FR tidak memuat label tingkat. Bawaan sementara 30/50/20 (mudah/sedang/sulit) sampai ada ketetapan (§15). Label ini perkiraan aplikasi, bukan hasil kalibrasi empiris.

## 8. Spesifikasi soal per materi

Bentuk di bawah diturunkan dari teks dan pembahasan FR. Bentuk visual kubus dan figural dikonfirmasi setelah gambar FR terbaca.

| Materi | Bentuk dan aturan |
|---|---|
| **Sinonim** | Instruksi meminta makna SETARA dengan kata berhuruf KAPITAL. Opsi umumnya satu kata, sebagian frasa pendek. Kata uji didominasi istilah serapan, ilmiah, dan jarang dipakai. Kunci harus didukung makna kamus, dan kata slang tidak dipakai |
| **Antonim** | Instruksi meminta makna BERKEBALIKAN. Tepat satu opsi berlawanan makna; sinonim kata uji boleh menjadi pengecoh |
| **Analogi** | Dua bentuk: `A : B = C : ...` dengan opsi satu kata, dan `A : B = ...` dengan opsi pasangan. Hubungan mencakup cabang ilmu dan objeknya, kelompok dan cirinya, kategori dan anggotanya, kesamaan, serta lawan. Tepat satu opsi berbagi hubungan yang sama |
| **Bacaan pendek** | ±250 kata, topik ilmiah populer, paragraf bernomor, 5 soal: detail, alasan, dampak, simpulan, dan lawan kata dalam konteks |
| **Bacaan panjang** | ±860 kata, sekitar 20 paragraf bernomor, topik esai humaniora, 10 soal: topik, detail, fungsi bagian, parafrasa, makna kontekstual, sikap penulis, gagasan utama, kesesuaian isi, dan letak paragraf (opsi berupa daftar nomor paragraf) |
| **Hitung Menghitung** | Bentuk akar, pecahan, persen, desimal berulang, aljabar, persamaan, fungsi komposisi, operasi biner buatan, jarak-kecepatan-waktu, volume-debit-waktu, geometri, dan penalaran bilangan |
| **Deret Bilangan** | Bilangan berikutnya, dua bilangan berikutnya, unsur pertama yang melewati batas, jumlah n suku, deret 2-3 larik, huruf-angka, angka Romawi, dan matriks 4 x 3 dengan sel `?` di kanan bawah |
| **Komparasi** | Menentukan pernyataan yang selalu benar. Domain bilangan wajib ditulis. Istilah "garis" dan "ruas garis" tidak boleh tertukar. Masalah pada soal FR 58 dan 64 tidak boleh terulang |
| **Soal Cerita** | Aritmatika sosial, diagram Venn, aljabar, dan geometri dalam konteks sehari-hari |
| **Silogisme** | Tiga kelompok: menarik kesimpulan, bentuk ekuivalen dan ingkaran, serta memeriksa kebenaran pernyataan. Opsi "Tidak dapat ditarik kesimpulan" muncul pada premis yang memang tidak menghasilkan simpulan pasti |
| **Analitis** | Syarat masuk/keluar, susunan posisi, pengelompokan, jadwal, dan perbandingan ukuran. Satu stimulus boleh dipakai beberapa soal |
| **Rotasi Kubus** | Satu kubus utama, opsi berupa kubus lain, tepat satu opsi hasil putaran sah. Tanda pada sisi meliputi kotak, panah, dan titik |
| **Visualisasi Kubus** | Beberapa tampilan kubus yang sama, peserta menentukan sisi yang tertutup atau bertanda `?` |
| **Jaring-jaring Kubus** | Jaring di kiri, kubus di kanan dengan satu sisi `?`, opsi berupa gambar sisi |
| **Kotak 3x3** | Matriks 3 x 3 dengan satu sel kosong. Aturan bisa berupa jumlah unsur per baris, jenis isian, dan distribusi |
| **The Next Box** | Deret empat kotak, peserta memilih kotak kelima. Bisa memuat dua aturan yang berjalan bersamaan |

**Pembahasan** memakai format Cerebrum: Konsep, Kata Kunci, Analisis Soal, Langkah, Pembahasan Opsi Lain, Jebakan Soal, Cara Cepat. Soal kosakata boleh memakai versi ringkas: makna kata uji, asal kata bila relevan, dan alasan tiap pengecoh salah. Soal figural dan kubus disertai gambar langkah.

## 9. Kebutuhan fungsional

### F1. Blueprint dan profil

- F1.1 Kuota, urutan, dan durasi dibaca dari `data/tpa-blueprint.json`, tidak ditulis di kode.
- F1.2 Profil: `10to5latol` (10 tryout + 5 latol, profil bawaan), `tryout` (250 soal), `latol` (50 soal), dan `latihan-bebas` (pilih subtes, materi, atau submateri dengan jumlah bebas). Batch campuran memakai id paket TO1 sampai TO10 dan LT1 sampai LT5.
- F1.3 Rincian latol:

| Subtes | Soal | Menit | Rincian |
|---|---:|---:|---|
| Verbal | 18 | 12 | Sinonim 6, Antonim 3, Analogi 4 (2 lengkapi, 2 pilih), Bacaan 5 (satu teks pendek utuh) |
| Kuantitatif | 18 | 12 | Hitung 5, Deret 5, Komparasi 5, Cerita 3 |
| Penalaran | 14 | 12 | Silogisme 3, Analitis 3, Rotasi 1, Visualisasi 1, Jaring 1, Kotak 3x3 3, Next Box 2 |

  Jumlah 18/18/14 berasal dari sheet JAGO TPA dan disetujui pemilik. Rincian materi dan durasi 36 menit adalah usulan aplikasi: seperlima kuota tryout, kecuali Bacaan yang mengikuti ukuran teks. Tingkat kesulitan latol dibagi per subtes, karena kuota kecil selalu jatuh ke tingkat sedang bila dibagi per submateri.
- F1.4 Stok diperiksa sebelum generate. Kekurangan menghentikan proses dengan pesan per submateri, tanpa mengganti materi diam-diam.

### F2. Referensi dan audit FR

- F2.1 `scripts/impor-fr.py` membaca sumber FR dan menulis hasilnya ke `references/fr/`. Folder ini tidak ikut git dan deploy.
- F2.2 `data/fr-indeks.json` hanya berisi metadata: subtes, nomor, materi, submateri, status audit, catatan. Tidak ada teks soal.
- F2.3 Status audit: `ok`, `kunci-janggal`, `tanpa-kunci`, `perlu-cek`. Pemeriksaan otomatis mengisi status awal, lalu penelaah bisa mengubahnya lewat berkas koreksi.
- F2.4 Menu **Referensi FR** menampilkan link Drive per subtes dan tabel indeks dengan filter. Izin dokumen tetap diatur di Drive.
- F2.5 `data/fr-sidik.json` menyimpan sidik potongan kata (hash satu arah) agar cek kemiripan tetap jalan di browser tanpa menyertakan teks FR.

### F3. Variasi lokal

Cakupan: seluruh Kuantitatif, Silogisme, dan Analitis.

- F3.1 Satu famili per bentuk soal. Famili mengacak angka, konteks, dan nama, lalu menghitung kunci dari konstruksinya. Pola diambil dari `UTBK Generator/lib/variasi/` (`pk.ts`, `pm.ts`, `pu.ts`, `famili.ts`) dan `SKD Generator/lib/tiu-*.ts`.
- F3.2 Pengecoh ditulis sebagai salah hitung atau salah nalar tertentu, supaya pembahasan bisa menyebut kekeliruannya.
- F3.3 **Pemeriksa independen:** membaca ulang teks soal jadi dan menurunkan kunci lewat rumus yang ditulis terpisah. Silogisme memakai model Venn, Analitis mencoba semua susunan, dan pemeriksa diuji dengan kunci yang sengaja dirusak.
- F3.4 Soal dengan lebih dari satu jawaban benar ditolak otomatis.
- F3.5 Kapasitas famili dihitung. Target kapasitas per submateri minimal **2 kali** kebutuhan 10 tryout + 5 latol, agar ganti nomor dan batch berikutnya tetap punya stok. Permintaan di atas kapasitas ditolak sebelum proses mulai.
- F3.6 **Sebaran pola per paket** (Hasil QC 1, 27 November 2026). Dalam satu paket, satu famili Kuantitatif atau Penalaran muncul paling banyak sebanyak jumlah soal submateri dibagi jumlah familinya, dibulatkan ke atas. Famili bertanda `sekaliPerPaket` hanya boleh sekali. Kelebihan diganti setelah penomoran dengan famili lain dari submateri, tingkat, dan posisi kunci yang sama, sehingga nomor lain tidak bergeser. Ganti nomor di layar Hasil paket mengikuti batas yang sama.
- F3.7 Alasan pengecoh harus sesuai dengan cara angka itu dihitung. Contoh: pada $pq$ dan $p^2 + q^2$, menukar variabel tidak mengubah hasil, jadi alasan "variabel tertukar" tidak boleh dipakai. Pengecoh tidak dibuat dari jawaban dikali atau dibagi konstanta lalu diberi alasan yang tidak menghasilkan angka itu. Contoh dari Hasil QC 2: pada soal jarak akar, angka 4 adalah $D$ yang dipakai tanpa diakarkan, jadi alasannya harus menyebut itu.
- F3.8 **Aturan pengecoh dari QC ulang** (11 Desember 2026):
  - Setiap pengecoh berasal dari satu kesalahan nyata. Angka tidak dibuat dari jawaban ±1, ×2, atau +konstanta lalu diberi alasan "kurang teliti".
  - Pengecoh cadangan ("nilai … tidak diperoleh dari langkah hitung yang benar") hanya dipakai bila semua kesalahan nyata menghasilkan angka yang sama dengan opsi lain.
  - Dua opsi tidak boleh bernilai sama walau tulisannya berbeda, misalnya 13,5% dan 0,135.
  - Pecahan dalam stem tidak boleh bernilai bilangan bulat, dan perbandingan ditulis dalam bentuk paling sederhana.
  - Soal "pernyataan yang selalu benar" harus memakai semua syarat di stem; pernyataan yang sudah benar hanya dari tanda bilangan tidak dipakai sebagai kunci.
  - Alasan Penalaran menyebut fakta pada opsi itu: premis yang dilanggar (silogisme), nomor ketentuan (analitis), atau letak dan arah yang benar dibanding opsi kunci (kubus).
- F3.9 **Pembahasan gaya FR** (masukan tim akademik, 14 Desember 2026):
  - Famili Kuantitatif dan Penalaran verbal mengisi `penyelesaian`, yang tampil di bawah judul **Penyelesaian** menggantikan Langkah bernomor.
  - Kuantitatif: dibuka "Diketahui" atau "Misalkan", lalu satu persamaan per baris dengan hitungan antara, dan ditutup "Jadi, …". Sebagian besar famili memuat baris "Periksa".
  - Silogisme memakai pemisalan "Misalkan: P = …, Q = …, R = …", menuliskan premis dalam simbol, lalu menyebut nama polanya. Analitis menuliskan ulang ketentuan secara ringkas, lalu menyusun kemungkinan sampai tersisa satu.
  - Pada soal "pernyataan yang pasti benar", setiap opsi salah diberi contoh penyangkal sendiri lengkap dengan hitungannya. Opsi yang selalu salah diberi bukti aljabarnya.
- F3.11 **Revisi kedua tim akademik** (14 Desember 2026):
  - Kuantitatif: penyelesaian dibuka "Diketahui:" (dan "Ditanya:" bila perlu), lalu hampir semua baris berupa persamaan LaTeX. Teks di luar LaTeX hanya label pendek ≤ 10 kata. Konsep memuat rumus inti. Alasan opsi lain dibuka dengan nilai opsi dan hitungan kesalahannya, tanpa awalan "Tidak tepat karena".
  - Silogisme: setiap pembahasan memuat **Aturan Logika** dengan rumus baku ($p \rightarrow q$; $\neg q$; $\therefore \neg p$ dan sejenisnya), lalu baris "Penerapan" yang menyubstitusikan premis soal. Simbol premis memakai LaTeX ($\neg P$, $P \rightarrow Q$, $\lor$, $\land$).
  - Figural: alasan pengecoh menyebut nilai pada opsi itu dan nilai yang benar beserta sebabnya, diambil dari data mutasi gambar. Dua opsi dalam satu soal tidak boleh beralasan sama persis.
  - Verbal: soal dengan kata uji polisemi atau homonim, makna yang bergeser menurut ragam, atau analogi yang bisa dibaca dengan dua hubungan diberi Konsep yang menyebut semua makna relevan dan Penjelasan yang menunjukkan cara menentukan makna yang diuji. Pengecoh yang benar menurut makna lain diganti.
- F3.12 **Jawaban di baris pertama pembahasan** (permintaan pemilik, 14 Desember 2026): semua pembahasan (variasi, figural, dan Verbal AI) dibuka dengan "**Jawaban:** huruf. teks kunci", baru kemudian Konsep dan seterusnya. Penyorotan paragraf bacaan mengambil rujukan dari uraian sebelum "Pembahasan Opsi Lain" tanpa baris Jawaban. Naskah Word berpembahasan tidak lagi menambah baris kunci terpisah, sedangkan ekspor SiAdu tetap menulis "Jawaban: X" sebelum "Pembahasan:".
- F3.13 **Judul dan simbol** (17 Desember 2026): judul uraian Verbal adalah **Pembahasan** (sebelumnya Penjelasan), dan ingkaran ditulis `\neg` (¬), bukan `\sim` (∼). Importir SiAdu memakai baris "Pembahasan:" sebagai penanda, jadi di ekspor SiAdu judul di dalam isi ditulis "Uraian pembahasan:".
- F3.10 **Silogisme kondisional** (14 Desember 2026, di luar FR atas permintaan tim akademik): famili `silogisme-kondisional`, `silogisme-ekuivalen-kondisional`, dan `silogisme-periksa-kondisional` mencakup modus ponens, modus tollens, silogisme hipotetis, silogisme disjungtif, bentuk setara dan ingkaran implikasi, serta bentuk tidak sah (menegaskan konsekuen, menyangkal anteseden). Ketiganya berbagi submateri dengan famili lama, sehingga sekitar separuh soal silogisme per paket berbentuk kondisional. Pemeriksanya menurunkan kunci dari tabel kebenaran.

### F4. Mesin figural

- F4.1 **The Next Box dan Kotak 3x3:** menyalin mesin `Tes OJK Generator/Tahap 1/js/` (`serial-corak.js`, `serial-petak.js`, `matriks-*.js`) beserta pemeriksanya (`cek-*.js`). Bentuk OJK di luar FR, seperti kotak ganda dan matriks 5x5, dinonaktifkan.
- F4.2 **Kubus:** memakai geometri `figural dadu/js/geometry.js` dan `render.js` (24 rotasi, 11 jaring). Bentuk soal Rotasi, Visualisasi, dan Jaring dengan sisi `?` dibuat baru.
- F4.3 **Keunikan kunci kubus:** semua orientasi yang konsisten dengan gambar soal dihitung. Soal dipakai hanya jika tepat satu opsi yang benar. Tanda sisi tanpa arah tidak boleh membuat dua opsi setara.
- F4.4 Pengecoh kubus dibuat dari kesalahan nyata: sisi tertukar, tanda berputar, dan pencerminan.
- F4.5 Gambar berupa SVG, dan PNG untuk Word, dengan gaya yang sama di aplikasi dan semua ekspor. Gaya disesuaikan dengan gambar FR setelah `.docx` tersedia.

### F5. Pengisi AI Verbal

- F5.1 **CLI** `npm run ai -- <perintah>`: `status`, `cek`, `biaya`, `buat`, `qc`, `setujui`, `tempel`. Proses yang terputus bisa dilanjutkan. Pola diambil dari `UTBK Generator/lib/ai/` dan `scripts/ai.ts`.
- F5.2 **Sasaran:** 990 soal untuk 10 tryout + 5 latol, dengan faktor cadangan 1,1, jadi sekitar 1.092 soal. Target bisa dinaikkan jika ingin stok ganti nomor lebih besar.
- F5.3 **Kosakata:** calon kata diambil dari `Scrape KBBI/data/kbbi.db` beserta maknanya. Data siap pakai KBBI Generator hanya memuat kunci untuk 3 dari 35 kata sinonim FR dan 1 dari 14 kata antonim FR, jadi data itu menjadi pelengkap. Stok berfrekuensi rendahnya (2.366 sinonim dan 305 antonim) perlu dinilai mutunya dulu.
- F5.4 **Tidak ada kata uji yang dipakai dua kali** di seluruh batch. Kata uji FR tidak dipakai ulang secara bawaan.
- F5.5 **Analogi** dibuat per jenis hubungan dari daftar hubungan di §8, dengan sebaran bentuk 13:12.
- F5.6 **Bacaan** dibuat sebagai satu kelompok: satu teks orisinal dan semua soalnya. Topik tidak boleh sama dengan bacaan FR atau bacaan lain di batch.
- F5.7 **Masukan prompt:** definisi materi, tingkat, format pembahasan (sejak 14 Desember 2026: 2 sampai 3 paragraf penjelasan gaya FR di bawah judul **Pembahasan**), makna KBBI untuk kosakata, serta larangan menyalin FR. Bagian tetap ditaruh di awal agar bisa di-cache.
- F5.8 **QC otomatis:** skema, penjawab buta tanpa kunci, kesesuaian dengan makna KBBI, opsi tertebak dari ciri permukaan, kemiripan dengan FR dan soal lain, format pembahasan, dan EYD dasar.
- F5.9 **Status soal:** `draf-ai`, `lolos-qc`, `disetujui`, `ditolak`. Hanya `disetujui` yang masuk perakit. Soal yang gagal QC dibuat ulang, bukan diperbaiki diam-diam.
- F5.10 **Model:** `claude-opus-5-5` dengan adaptive thinking. Effort diset eksplisit: `high` untuk menulis dan `medium` untuk penjawab buta. Keluaran memakai structured outputs (`output_config.format`). Pembuatan massal memakai Message Batches dan hasilnya dicocokkan lewat `custom_id`. `stop_reason: refusal` ditangani, dan fallback sisi server (`fallbacks: "default"`) diaktifkan pada jalur non-batch; dukungannya di batch dicek saat pilot.
- F5.11 **Biaya:** perkiraan awal US$60-120 untuk 585 draf memakai angka UTBK. Biaya nyata pada 4 November 2026 adalah US$28,24 untuk 582 soal disetujui, atau sekitar US$0,05 per soal, termasuk QC, simulasi, dan pembuatan ulang Bacaan dan Analogi lengkapi pasangan, lewat jalur langsung. Penambahan 512 soal pada 5 November 2026 berbiaya US$11,82 termasuk QC dan simulasi, karena penulisan soal memakai Message Batches. Total sampai saat ini US$40,06. Perintah `biaya` menghitung ulang dari log, dan jalan penuh menunggu persetujuan pemilik.
- F5.12 **Jalur tanpa API key:** perintah `sesi` menulis tugas ke berkas, lalu jawabannya diimpor dengan `tempel`. Penjawab buta bisa dijalankan lewat `buta` dan `qc --berkas`, dengan syarat penjawabnya bukan penulis soal.

### F6. Telaah contoh

- F6.1 Sebelum produksi, 10 soal per materi diambil acak dari stok siap pakai. Dengan 15 materi, totalnya 150 soal.
- F6.2 Menu **Telaah contoh** menampilkan antrean dengan tombol Lolos, Perlu revisi, Tolak, dan catatan. Keputusan diekspor ke berkas yang dibaca CLI, karena web app tidak menulis ke `data/`.
- F6.3 Sebuah materi lolos bila minimal 9 dari 10 contoh lolos dan tidak ada kunci salah. Jika gagal, yang diperbaiki adalah famili, mesin, atau prompt, lalu contoh baru diambil. Paling banyak dua putaran; sisanya dicatat sebagai risiko dan diputuskan pemilik.
- F6.4 Simulasi peserta (awam, menengah, mahir) dijalankan pada sampel soal AI untuk mendeteksi soal ambigu dan kunci tertebak.
- F6.5 Atas keputusan pemilik pada 5 November 2026, telaah dikerjakan Claude dan tidak memakai penelaah manusia. Soal Verbal juga ditulis model Claude, jadi telaah ini bukan pemeriksaan pihak independen. Hasilnya ada di `data/telaah.json` dengan `oleh: Claude`.

### F7. Perakit paket

- F7.1 Mengisi kuota §7 secara deterministik menurut seed. Seed dan versi data yang sama menghasilkan paket yang sama.
- F7.2 Larangan pengulangan berlaku antarpaket: soal, kata uji, bacaan, dan kombinasi famili-parameter.
- F7.3 Bacaan dan stimulus bersama tidak dipecah.
- F7.4 Sebaran tingkat dan posisi kunci diperiksa per subtes. Setiap huruf kunci berada di rentang 15-25%.
- F7.5 **Ganti nomor:** satu atau beberapa nomor bisa diganti dengan soal dari submateri dan tingkat yang sama, tanpa kembar di batch. Dasarnya `UTBK Generator/lib/ganti.ts` dan `SKD Generator/lib/replace.ts`.
- F7.6 **Kunci analogi tidak berulang dalam satu paket** (QC ulang, 11 Desember 2026), termasuk saat ganti nomor. Dua soal analogi berkunci sama saling membocorkan jawaban.
- F7.7 **Tema silogisme tidak berulang dalam satu paket** (14 Desember 2026), termasuk saat variasi pola dan ganti nomor. Dua soal kondisional bertema sama bisa saling membocorkan kesimpulan.

### F8. Web app dan ekspor

- F8.1 **Menu:** Dasbor, Buat paket, Hasil paket, Telaah contoh, Pustaka soal, Referensi FR, Ekspor, Skor estimasi.
- F8.2 **Buat paket:** profil, subtes, seed, dan jumlah paket, dengan ringkasan blueprint dan cek stok di samping.
- F8.3 **Hasil paket:** bacaan tampil belah layar, soal lain tiga kolom, dan ada baca berurutan, tampilan peserta, sakelar pembahasan, ukuran huruf, serta matriks semua paket. Satu atau beberapa nomor bisa diganti dan disalin ke Word. Suntingan hanya berlaku di batch itu dan soalnya diberi tanda Disunting.
- F8.4 **Tampilan** mengikuti §16. Bahasa antarmuka Indonesia.
- F8.5 **Ekspor SiAdu:** satu DOCX per subtes per paket, dengan Lesson Verbal/Kuantitatif/Penalaran dan Chapter sesuai materi. Gambar per opsi ikut. Pengguna memilih format rumus: equation Word (`siadu-equation/`, bawaan di web), teks `$$LaTeX$$` (`siadu-latex/`), atau keduanya. Di CLI: `--rumus equation|latex|equation,latex`, bawaan keduanya. Isi soal dan kunci kedua format sama. Satu angka saja (mis. `$36$`, `$2{,}5$`) ditulis sebagai teks biasa, sedangkan daftar seperti `$64, 73$` tetap rumus. Dasarnya `SKD Generator/lib/siadu.ts`.
- F8.6 **Ekspor lain:** naskah soal, soal berkunci, kunci saja, soal dan pembahasan (PDF/Word), ZIP, CSV/JSON, dan laporan validasi.
- F8.7 **CLI:** `npm run generate` merakit 10 tryout + 5 latol. `--paket 5` merakit tryout saja, dan `--profil latol --paket 5` merakit latol saja. Perintah ini menulis semua ekspor dan mencetak baris RINGKASAN/BERKAS. `agent-office.json` diperbarui setiap kali opsi CLI berubah.
- F8.8 Riwayat batch dan cadangan/pulihkan workspace (IndexedDB).

### F9. Pratinjau skor estimasi

- F9.1 Kalkulator kecil mengubah jumlah benar per subtes menjadi skor, memakai parameter di `data/tpa-skor.json`.

| Subtes | Rata-rata | Simpangan baku |
|---|---:|---:|
| Verbal | 47,15 | 15,15 |
| Kuantitatif | 41,99 | 20,83 |
| Penalaran | 31,37 | 11,76 |

- F9.2 Rumus: `S = 50 + 10 × (X - μ) / σ`, dibatasi 20-80. Total: `(S1 + S2 + S3) / 3 × 10`.
- F9.3 Selalu berlabel "estimasi, belum dikonfirmasi penyelenggara". Rata-ratanya berasal dari perkiraan satu peserta, total skor hanya bergerak dari 244 sampai 771, dan 90 benar di Kuantitatif hanya menghasilkan 73.

## 10. Model data (ringkas)

```ts
type Subtes = 'verbal' | 'kuantitatif' | 'penalaran';
type Tingkat = 'mudah' | 'sedang' | 'sulit';
type Sumber = 'variasi' | 'figural' | 'ai';

type Opsi = { teks?: string; gambar?: GambarSoal; alasan: string };

type Soal = {
  id: string;
  subtes: Subtes;
  materi: string;
  submateri?: string;
  subsubmateri?: string;
  tingkat: Tingkat;
  stimulusId?: string;              // bacaan atau stimulus Analitis
  stem: string;                     // teks kaya: LaTeX, tabel
  gambarSoal?: GambarSoal;
  opsi: Opsi[];                     // tepat 5
  kunci: 0 | 1 | 2 | 3 | 4;
  pembahasan: string;
  sumber: Sumber;
  asal: {
    famili?: string; seed?: string; // variasi dan figural
    bukti?: unknown;                // keadaan yang bisa diperiksa ulang oleh pemeriksa independen
    model?: string; qc?: QcHasil;   // ai
    kataUji?: string;
  };
  telaah?: { status: 'draf-ai' | 'lolos-qc' | 'disetujui' | 'ditolak'; catatan?: string; oleh?: string; pada?: string };
};

type EntriFr = {
  subtes: Subtes; nomor: number; materi: string; submateri?: string;
  status: 'ok' | 'kunci-janggal' | 'tanpa-kunci' | 'perlu-cek'; catatan?: string;
};
```

Berkas data: `data/tpa-blueprint.json`, `data/fr-indeks.json`, `data/fr-sidik.json`, `data/tpa-skor.json`, `data/ai-disetujui.json`, `data/telaah.json`. Bahan mentah ada di `references/` dan tidak ikut deploy.

## 11. Mutu dan verifikasi

| Perintah | Isi |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm run verify:blueprint` | Kuota per subtes 90/90/70, total 250, kuota latol 18/18/14, dan 2.750 soal untuk batch produksi |
| `npm run verify:fr` | 250 soal FR terindeks, label materi ternormalisasi, tidak ada teks FR di `public/` atau `data/` |
| `npm run verify:famili` | Pemeriksa independen untuk semua famili pada banyak seed, uji kunci dirusak, dan kapasitas |
| `npm run verify:figural` | Keunikan kunci kubus dan figural, pengecoh terbukti salah, gambar cocok dengan bukti |
| `npm run verify:ai` | Skema, status, kata uji unik, kemiripan, dan bacaan utuh |
| `npm run verify:telaah` | Contoh telaah, aturan kelulusan materi, skor estimasi, dan cadangan |
| `npm run verify:rakit` | Kuota, tanpa duplikat, stimulus utuh, sebaran kunci, ganti nomor, opsi Kuantitatif tidak bernilai sama, alasan pengecoh tidak dikarang, dan kunci analogi tidak berulang dalam satu paket |
| `npm run verify:ekspor` | Struktur DOCX sesuai kontrak importir, termasuk rumus dan gambar opsi |
| `scripts/browser-*.mjs` | Alur web app, ekspor, dan tampilan 1440/1000/375 px |

## 12. Kebutuhan non-fungsional

- Web app bisa dipakai tanpa server AI dan tidak menyimpan rahasia. API key hanya ada di `.env.local` mesin operator.
- Generate 10 tryout + 5 latol dari stok yang sudah ada selesai dalam kurang dari 10 detik di browser.
- Build hanya memuat data yang boleh terbaca publik.
- Dependensi inti sama dengan UTBK: Next.js 16, React 19, `docx`, `fflate`, `katex`, `@anthropic-ai/sdk`, dan `tsx`.

## 13. Tahapan

| Tahap | Isi | Selesai bila |
|---|---|---|
| **M0 Fondasi** | Kerangka Next.js, blueprint, skema data, impor dan audit FR | Blueprint lulus `verify:blueprint`. 250 soal FR terindeks. Daftar kunci janggal final tersedia |
| **M1 Perakit, Kuantitatif, Penalaran verbal** | F1, F2.4, F3, F7, F8 | Subtes Kuantitatif plus Silogisme dan Analitis bisa dirakit, diganti nomornya, dan diekspor. Menu Referensi FR tampil. Satu berkas uji berhasil diimpor ke SiAdu |
| **M2 Figural** | F4. **Butuh `.docx` FR** | 15 soal kubus dan 25 soal figural per paket terbangkitkan dengan gaya yang mendekati FR. `verify:figural` lulus |
| **M3 Verbal** | F5, dimulai dengan **pilot 20 soal per materi Verbal**, lalu laporan biaya dan tingkat lolos, lalu jalan penuh setelah disetujui | Stok Verbal menutup 450 soal dan `verify:ai` lulus |
| **M4 Telaah dan produksi** | F6, F9, generate 5 paket, ekspor, dan input SiAdu | 15 materi lolos telaah. 1.250 soal lolos seluruh verifikasi dan diserahkan |

**Status 4 November 2026:**

| Tahap | Status | Yang tersisa |
|---|---|---|
| M0 | Selesai | Audit 40 soal bergambar, menunggu `.docx` FR |
| M1 | Selesai | Uji impor SiAdu sungguhan oleh operator |
| M2 | Mesin selesai dan lulus `verify:figural` | Penyesuaian gaya dengan gambar FR, menunggu `.docx` FR |
| M3 | Selesai: 1.090 soal disetujui untuk kebutuhan 990, biaya total US$40,06 | Pilih pasangan masih relatif mudah ditebak, lihat `LAPORAN-QC.md` |
| M4 | 15 materi lolos telaah Claude. 10 tryout + 5 latol, 2.750 soal, lolos semua pemeriksaan otomatis | Uji impor SiAdu sungguhan oleh operator |

Rinciannya ada di `LAPORAN-QC.md`.

## 14. Risiko

| Risiko | Mitigasi |
|---|---|
| Kata uji TPA sangat jarang dipakai, sehingga sinonim dan antonimnya sulit dipastikan | Kunci wajib didukung makna KBBI. Penjawab buta. Kata yang meragukan ditolak |
| Stok antonim yang layak di level sulit tidak cukup untuk 75 soal | Status stok dipantau lewat `npm run ai -- status`. Tambah calon dari `kbbi.db` atau turunkan porsi sulit dengan persetujuan |
| Gambar FR berbeda dari gaya mesin OJK dan `figural dadu` | Diperiksa di awal M2 sebelum membangun bentuk baru. Penyesuaian gaya menjadi bagian F4.5 |
| `.docx` FR tidak tersedia | M0, M1, dan M3 tetap jalan. M2 memakai bentuk dari pembahasan dan ditandai belum final |
| Famili Kuantitatif terasa berulang pada 25 soal per kelompok | Target kapasitas 3 kali kebutuhan dan cek kombinasi parameter antarpaket |
| Soal mirip soal ujian asli | FR tidak masuk paket, cek kemiripan pada teks dan bacaan, teks dibuat orisinal |
| Link atau teks FR terbaca publik | Teks tidak di-deploy. Izin dokumen Drive dibatasi, dan deploy bisa dibatasi aksesnya bila perlu |
| Rumus skor keliru dianggap resmi | Di luar cakupan paket. Pratinjau selalu berlabel estimasi |
| Biaya AI melebihi perkiraan | Pilot dulu, perintah `biaya`, Message Batches, dan persetujuan sebelum jalan penuh |
| Telaah akademik menjadi hambatan jadwal | Hanya contoh per materi, paling banyak dua putaran, dan perbaikan di tingkat mesin |

## 15. Pertanyaan terbuka

| # | Pertanyaan | Bawaan sampai dijawab | Menghambat |
|---:|---|---|---|
| 1 | Kapan `.docx` FR diunduh (File, Download, Microsoft Word, simpan di `G:\Downloads`)? | M2 belum final | M2 |
| 2 | Paket 50 soal (18/18/14) di sheet JAGO TPA dipakai untuk apa? | Terjawab 5 November 2026: menjadi latol. Rincian materi dan durasi di F1.3 masih usulan | Tidak |
| 3 | Berapa sebaran tingkat kesulitan resmi? | 30/50/20 | Tidak |
| 4 | Apa nama Category SiAdu yang dipakai? | `TPA Bappenas` | Sebelum uji impor M1 |
| 5 | Siapa penelaah contoh? | Terjawab 5 November 2026: Claude, atas keputusan pemilik (F6.5) | Tidak |
| 6 | Berapa anggaran AI untuk pilot dan jalan penuh? | Pilot dulu, jalan penuh menunggu persetujuan | M3 |
| 7 | Apakah kuota Kotak 3x3 dan Next Box sudah dikonfirmasi tim kurikulum? | Ikut FR (15 dan 10) | Tidak |

## 16. Desain tampilan (diubah 25 November 2026)

Pemilik meminta tampilan TPA Generator selaras dengan SKD Generator dan UTBK Generator, dengan tetap menyesuaikan kebutuhan TPA. Kerangkanya sekarang mengikuti **UTBK Generator**, karena alurnya paling dekat: dasbor, buat paket, hasil paket, telaah, pustaka, sumber, dan ekspor. Konsep B Lembar Kerja yang dipilih pada 4 November 2026 tidak dipakai lagi.

### Yang sama dengan generator lain

- **Kerangka:** menu samping berikon, kotak batch aktif, dan menu yang menciut menjadi ikon di Hasil paket.
- **Komponen:** judul halaman, kartu, kotak angka, pilihan bertombol, bar sumber, label, catatan, dan tabel.
- **Font:** Plus Jakarta Sans.
- **Layar baca:** per soal atau berurutan, dengan kunci atau tampilan peserta, sakelar pembahasan, ukuran huruf, pencarian, dan pintasan J/K.
- **Warna sumber:** AI ungu dan variasi hijau, sama dengan UTBK.

### Yang khas TPA

- **Warna merek:** aksen `#A64B00`, latar aksen `#FFF1E2`, dan logo JagoTPA di atas marun `#401810`.
- **Sumber figural:** biru `#2F6FB3`, karena TPA tidak memakai bank soal ACC.
- **Opsi bergambar:** lima kotak berjajar, supaya rotasi, jaring, dan matriks bisa dibandingkan sekaligus.
- **Daftar soal dikelompokkan per materi:** satu subtes TPA memuat 70-90 nomor, jadi setiap kelompok punya judul dan rentang nomor.
- **Matriks paket:** per subtes atau per materi, karena TPA punya 15 materi.
- **Menu tambahan:** Referensi FR dan Skor estimasi.

### Aturan

- Setiap status punya teks, tidak hanya warna.
- Semua halaman tidak bergulir ke samping pada lebar 375 px.
- Paragraf yang dirujuk soal disorot, dan sorotannya disembunyikan pada tampilan peserta.
- Panel mutu memakai pemeriksa yang sama dengan perakit. Soal yang disunting diberi catatan bila pemeriksa famili tidak lagi berlaku.
