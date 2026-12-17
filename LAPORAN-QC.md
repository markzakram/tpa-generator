# Laporan QC TPA Generator

Setiap tahap dicatat di sini: apa yang diperiksa, apa yang ditemukan, apa yang diperbaiki, dan apa yang belum bisa dipastikan.

## M1: Perakit, Kuantitatif, Penalaran verbal (4 November 2026)

### Pemeriksaan otomatis

| Perintah | Hasil |
|---|---|
| `npm run typecheck` | Lulus |
| `npm run verify:blueprint` | Lulus |
| `npm run verify:fr` | Lulus |
| `npm run verify:famili` (89 famili × tingkat × 120 seed) | Lulus. Setiap famili juga menolak kunci yang sengaja dirusak |
| `npm run verify:rakit` (5 paket) | Lulus: kuota tepat, tanpa kembar, kunci 15-25% per subtes, tingkat 32/52/17, deterministik, ganti nomor, latihan bebas |
| `npm run verify:ekspor` (2 paket, 240 soal) | Lulus: struktur, kunci, dan penanda rumus DOCX SiAdu |
| `npm run build` | Lulus |

Kapasitas terukur setiap submateri melewati target 3 kali kebutuhan 5 paket. Angka terendah adalah Analitis-Perbandingan (18 soal unik, target 15), karena bentuknya memang terbatas.

### Pemeriksaan manual

Satu soal dari setiap famili (89 soal) dibaca lengkap dengan opsi dan pembahasannya.

| Temuan | Tingkat | Tindakan |
|---|---|---|
| Soal `x⁴ + y⁴ = 4`, `x⁴ − y⁴ = 13` tidak punya penyelesaian real, walaupun aljabarnya benar | Tinggi | `a` kini selalu lebih besar dari `b` |
| Deret dua larik hanya menampilkan dua suku larik kedua, sehingga jawaban tidak tunggal (+13 atau ×2) | Tinggi | Setiap larik kini tampil minimal tiga suku. Pemeriksa menemukan ini setelah pengecoh diubah |
| Deret pecahan selang punya masalah yang sama | Tinggi | Barisan diperpanjang menjadi 7 suku |
| Latihan bebas merakit 37 soal dari 39 yang diminta karena pembulatan | Tinggi | Pembagian memakai sisa terbesar, dan `verify:rakit` kini memeriksanya |
| Redaksi Komparasi terlalu dekat dengan FR; bentuk `1000^x < 10^y` sama persis | Sedang | Kalimat ditulis ulang dan basis 1000 dihapus. Perakit menolak soal dengan kemiripan di atas 50% |
| Contoh operasi biner `4 ⊕ 6` sama dengan FR | Sedang | Contoh kini diacak dari bilangan lain |
| Pengecoh negatif seperti −15% pada jawaban positif | Sedang | Disaring otomatis di pembentuk pengecoh |
| Pengecoh 46,9333 dan 1,3333 jam | Rendah | Diganti atau dibatasi dua desimal |
| Soal sederhana bisa berlabel Sulit | Sedang | 27 famili dibatasi tingkatnya |
| Cara cepat menyebut sudut C pada segitiga KLM | Rendah | Mengikuti nama titik yang dipakai |
| Kalimat diawali angka ("5 pegawai") | Rendah | Ditulis dengan kata |
| Renang pada "lapangan olahraga" | Rendah | Menjadi "gedung olahraga" |

### Pemeriksaan di browser

- Buat paket: tabel stok, profil Latihan bebas, kuota yang bisa disunting, dan status stok berfungsi.
- Hasil paket: tiga kolom tampil di 1440 px, rumus KaTeX tampil tanpa galat, dan layar 464 px tidak bergulir ke samping.
- Referensi FR dan Pustaka soal tampil tanpa galat konsol.

### Yang belum bisa dipastikan

- **Uji impor ke SiAdu sungguhan belum dilakukan.** Struktur DOCX hanya diperiksa terhadap kontrak yang diambil dari proyek UTBK dan SKD. PRD mensyaratkan satu berkas uji diimpor, dan ini perlu dilakukan operator.
- **Mutu akademik belum ditelaah manusia.** Pembacaan di atas memakai satu contoh per famili, bukan seluruh variasi.
- **Label tingkat** masih perkiraan aplikasi.
- **Nama Category SiAdu** masih memakai `TPA Bappenas` (PRD §15 nomor 4).

## M2: Figural (4 November 2026)

Rotasi, Visualisasi, dan Jaring-jaring ditulis baru di `lib/figural/kubus.ts`. The Next Box dan Kotak 3x3 memakai mesin `Tes OJK Generator` yang disalin tanpa perubahan ke `lib/figural/vendor/`, lewat adaptor `lib/figural/ojk.ts`. Kelimanya total 11 famili.

### Pemeriksaan otomatis

| Perintah | Hasil |
|---|---|
| `npm run typecheck` | Lulus |
| `npm run verify:famili` (100 famili × tingkat × 120 seed) | Lulus, termasuk penolakan kunci yang dirusak |
| `npm run verify:figural` | Lulus: 24 putaran, 11 jaring berbeda bentuk, lipatan sama dengan geometri `figural dadu`, simetri tanda sesuai gambarnya, kunci kubus sama pada dua pemeriksa, semua gambar bisa dirender |
| `npm run verify:rakit` (5 paket, 800 soal aktif) | Lulus: kuota tepat, tanpa kembar, kunci 15-25%, 564 ms |
| `npm run verify:ekspor` (2 paket, 320 soal, 532 gambar tertanam) | Lulus |
| `npm run build` | Lulus |

Kunci kubus diperiksa dengan dua cara yang terpisah:

- **Pemeriksa utama** membaca gambar yang tampil dan mencoba ke-24 putaran kubus. Soal hanya lolos bila tepat satu opsi yang mungkin.
- **Pemeriksa kedua** mengulang hitungan itu dengan geometri `figural dadu`, yang tidak dipakai saat soal dibuat.

Next Box dan Kotak 3x3 diperiksa ulang oleh pemeriksa asli OJK, yang menyimpulkan jawaban dari gambar yang tampil. Gambar pada soal juga dibandingkan dengan gambar yang lolos pemeriksa.

Stok terukur (batas bawah pada sampel 200 seed): setiap bentuk kubus dan Kotak 3x3 maupun Next Box jauh di atas target 3 kali kebutuhan 5 paket. Angka persisnya ada di `data/stok-famili.json`.

### Pemeriksaan manual

Lembar gambar setiap famili dan tingkat dilihat langsung, dan satu soal Jaring dilipat dengan tangan untuk mencocokkan kunci.

| Temuan | Tingkat | Tindakan |
|---|---|---|
| Kubus pertama pada Visualisasi hanya tampak satu sisi, karena setiap sisi memakai putaran acak yang berbeda | Tinggi | Satu putaran dipakai untuk seluruh kubus. Bug ini lolos dari pemeriksa kunci dan baru terlihat dari gambar |
| Arah tanda `?` mengikuti arah jawaban, sehingga membocorkan kunci | Tinggi | Tanda `?` selalu tegak dan tidak membawa arah jawaban |
| Tanda `?` di sisi atas sulit dibaca karena ikut miring | Sedang | Sisi atas memakai `?` tegak tanpa proyeksi |
| Pengecoh Visualisasi bisa memakai tanda yang tidak pernah terlihat peserta, sehingga alasannya tidak bisa ditelusuri | Sedang | Pengecoh hanya memakai tanda yang tampil pada kubus pertama atau kedua |
| Alasan pengecoh menyebut sisi "tidak bersebelahan", padahal geometrinya tidak begitu | Sedang | Diganti dengan alasan yang benar: tanda itu berhadapan dengan sisi yang tampak |
| Pembahasan menulis "berpindah dari sisi kanan ke sisi kanan" | Rendah | Menjadi "tetap di sisi kanan, tetapi ikut berputar" |
| Nama tanda "titik hitam dan titik putih" membuat kalimat bertumpuk | Rendah | Menjadi "titik hitam-putih" |
| Opsi bergambar tersusun menurun sehingga sulit dibandingkan, dan gambar soal terlalu besar | Sedang | Opsi berjajar, gambar mengikuti ukuran aslinya |
| Render gambar di CLI sangat lambat karena memuat semua huruf sistem per gambar | Sedang | Satu berkas huruf dan simpanan per gambar, 2 paket kini selesai dalam 9 detik |

### Pemeriksaan di browser

- Paket latihan 13 soal dirakit dari halaman Buat paket. Soal, opsi berjajar, dan pembahasan bergambar tampil di 1440 px tanpa gulir samping.
- Tidak ada galat konsol baru setelah halaman dimuat ulang.
- Semua tombol di halaman Ekspor dijalankan: Word SiAdu, naskah soal, soal dan pembahasan, kunci, CSV, JSON, dan laporan. Gambar tertanam di berkas Word. Unduhan dicegat agar tidak tersimpan ke komputer, jadi isinya diperiksa dari ukuran dan daftar gambarnya.

### Yang belum bisa dipastikan

- **Kemiripan dengan gambar FR belum diuji.** Gambar 40 soal figural FR hanya ada di berkas Google Docs berukuran 39 MB yang gagal diekspor otomatis. Bentuk soal mengikuti teks pembahasan FR. Audit kunci 40 soal itu juga menunggu berkas `.docx` diunduh manual.
- **Jaring cermin:** jaring yang dicerminkan tetap jaring sah dan sudah diuji geometrinya, tetapi bentuk seperti ini belum tentu muncul di ujian sungguhan.
- **Tingkat kesulitan** tetap perkiraan aplikasi, bukan hasil kalibrasi.

## M3: Verbal (4 November 2026)

Stok Verbal sudah penuh: 582 soal disetujui untuk kebutuhan 450, setelah Bacaan dan Analogi lengkapi pasangan dibuat ulang. Bagian di bawah mencatat urutannya. Awalnya kunci API belum tersedia, jadi pilot pertama (75 soal) ditulis di sesi Claude Code lewat jalur `sesi` dan `tempel`, memakai calon kata uji dari data KBBI. Setelah kunci tersedia, soal itu ikut melewati penjawab buta.

### Pemeriksaan otomatis

| Perintah | Hasil |
|---|---|
| `npm run verify:ai` (model tiruan, tanpa API) | Lulus: rencana 594 soal untuk kebutuhan 450, QC, penolakan soal rusak, penyetujuan, perakitan, dan bacaan utuh |
| `npm run ai -- biaya` | Perkiraan US$22 langsung atau US$11 lewat Message Batches untuk 594 soal |
| `npm run ai -- cek` | Gagal sesuai harapan karena kunci API tidak ada, dengan pesan yang menunjukkan langkah berikutnya |

Pemeriksa terbukti menolak: kunci di luar makna KBBI, pengecoh yang juga benar, kata di luar KBBI, kata uji FR, opsi kembar, pembahasan yang menyebut huruf opsi, kunci yang tertebak dari panjangnya, bentuk analogi yang salah, kata uji berulang, jawaban penjawab buta yang berbeda, dan penjawab buta yang ragu. Satu soal bacaan yang gagal menahan seluruh bacaannya.

### Hasil pilot

| Materi | Soal | Lolos QC lokal | Ditolak |
|---|---:|---:|---:|
| Sinonim | 20 | 18 | 2 |
| Antonim | 20 | 20 | 0 |
| Analogi | 20 | 20 | 0 |
| Bacaan pendek (214 kata) | 5 | 5 | 0 |
| Bacaan panjang (913 kata, 20 paragraf) | 10 | 10 | 0 |
| **Jumlah** | **75** | **73** | **2** |

Dua soal yang ditolak adalah `amar` dan `pelik`, karena pengecohnya (`larangan`, `indah`) muncul pada makna KBBI kata terkait. Ini penolakan yang benar: `pelik` memang punya makna kedua, sehingga soalnya bisa punya dua jawaban. Sesuai PRD, keduanya tidak diperbaiki diam-diam dan akan dibuat ulang.

Pada tahap ini semua soal masih berstatus draf.

### Temuan dan perbaikan

| Temuan | Tingkat | Tindakan |
|---|---|---|
| Huruf pada pembahasan AI akan salah setelah perakit memindahkan kunci | Tinggi | Keluaran model memakai teks, bukan huruf. Baris Jawaban dan Pembahasan Opsi Lain disusun ulang setiap kali posisi opsi berubah, dan QC menolak pembahasan yang menyebut huruf |
| Data `semua` di KBBI berisi kata berkaitan apa pun, termasuk lawan kata, sehingga 22 soal ditolak keliru | Tinggi | Hanya daftar kunci dan makna KBBI yang dihitung sebagai dukungan. Kaitan WordNet menjadi peringatan untuk penelaah |
| Makna "tidak ramai" pada `lengang` membuat `ramai` terhitung sinonim | Tinggi | Kata yang didahului tidak, bukan, belum, kurang, tanpa, atau lawan tidak dihitung |
| Cara cepat soal rubela menyebut vaksin MR untuk campak, padahal rubela dan campak berbeda | Sedang | Ditulis ulang menjadi "dikenal juga sebagai campak Jerman". Temuan ini dari baca manual, bukan QC otomatis |
| Soal `syahda` bersandar pada makna yang meragukan | Sedang | Diganti `gundah` |
| Stok antonim hanya 224 kata, habis sebelum rencana selesai bila setiap soal ditawari 4 calon | Sedang | Antonim ditawari 2 calon, dan penulis boleh memakai kata KBBI lain. Kunci di luar data menjadi peringatan penelaah |
| Kata seperti `nonproduktif` dan `noneksakta` terlalu mudah ditebak | Rendah | Disaring dari calon |

### Pemeriksaan di browser

Pilot disetujui sementara untuk uji tampilan, lalu berkas datanya dikembalikan ke keadaan semula.

- Paket latihan 37 soal berisi Verbal terakit. Bacaan dan soal tampil berdampingan.
- Paragraf yang menjadi dasar jawaban disorot. Awalnya paragraf pada alasan pengecoh ikut tersorot, dan sudah diperbaiki.
- Tampilan peserta menyembunyikan kunci, pembahasan, dan sorotan.
- Panel mutu menampilkan "Penjawab buta: Belum" untuk soal yang belum melewatinya.

### Pilot lewat API

Setelah kunci API tersedia, penjawab buta dijalankan pada pilot sesi, lalu 75 soal baru ditulis lewat API dengan `claude-opus-5-5`, effort high.

| Materi | Ditulis API | Lolos QC penuh | Biaya menulis |
|---|---:|---:|---:|
| Sinonim | 20 | 18 | US$0,35 |
| Antonim | 20 | 20 | US$0,39 |
| Analogi lengkapi pasangan | 10 | 10 | US$0,31 |
| Analogi pilih pasangan | 10 | 10 | US$0,30 |
| Bacaan pendek (244 kata) | 5 | 5 | US$0,17 |
| Bacaan panjang (829 kata, 20 paragraf) | 10 | 10 | US$0,41 |
| **Jumlah** | **75** | **73** | **US$1,93** |

- **Penjawab buta:** US$0,23 untuk 150 soal. Pada pilot sesi, ia setuju dengan kunci pada 74 dari 75 soal.
- **Ditolak pada pilot sesi:** `gontai`, karena penjawab buta memilih `tegak`, bukan `laju`.
- **Ditolak pada pilot API:** `akil`, karena `dewasa` juga benar (akil balig), dan `hasyiah`, karena penjawab buta ragu.
- **Biaya total sejauh ini:** US$2,16.
- **Stok sekarang:** 145 soal lolos QC, belum dipindah ke stok disetujui. Sisa rencana 449 soal.
- **Proyeksi jalan penuh:** US$12,30 lewat jalur langsung, sekitar US$6 lewat Message Batches, sudah termasuk pembuatan ulang soal yang gagal. Angka ini jauh di bawah perkiraan PRD US$60-120.
- **Waktu:** sekitar 1,5 menit per panggilan, jadi jalur langsung butuh sekitar 80 menit untuk 53 panggilan.

Semua soal API sudah dibaca manual. Kuncinya masuk akal dan pembahasannya rapi. Catatannya:

- `IJAB : kabul` lebih tepat disebut pasangan daripada lawan makna, jadi perlu dilihat penelaah.
- `NISBI : RELATIF` muncul pada dua soal Analogi yang berbeda bentuk. QC antarsoal hanya memeriksa pasangan pada stem, bukan pasangan pada opsi kunci.
- Pada 9 dari 20 soal Antonim, data KBBI tidak mencatat kuncinya (misalnya `surplus` untuk `defisit`). Kuncinya benar, jadi ini hanya tampil sebagai peringatan untuk penelaah.

Temuan dan perbaikan dari pilot ini:

| Temuan | Tingkat | Tindakan |
|---|---|---|
| Huruf kapital Analogi tidak seragam, misalnya `SITOLOGI : SEL = histologi` | Rendah | Penulisan diseragamkan saat soal dibentuk, dan 23 draf sudah dirapikan |
| Soal bacaan berakhir dengan `....` dan memicu peringatan EYD | Rendah | Diseragamkan menjadi `...` |
| Pasangan analogi yang sudah dipakai tidak dikirim ke model | Sedang | Daftar hindari kini memuat pasangan dan topik, serta diperbarui setiap panggilan |
| Perkiraan biaya hanya satu angka | Rendah | `npm run ai -- biaya` kini memproyeksikan per submateri dari log dan tingkat lolos |

### Jalan penuh

Disetujui pemilik pada 4 November 2026, lewat jalur langsung dengan batas biaya.

| Materi | Kebutuhan 5 paket | Stok disetujui |
|---|---:|---:|
| Sinonim | 175 | 227 |
| Antonim | 75 | 97 |
| Analogi lengkapi pasangan | 65 | 85 |
| Analogi pilih pasangan | 60 | 78 |
| Bacaan pendek | 25 | 35 (7 teks) |
| Bacaan panjang | 50 | 70 (7 teks) |
| **Jumlah** | **450** | **592** |

| Ukuran | Hasil |
|---|---|
| Soal dibuat lewat API, termasuk pilot | 578 |
| Soal dibuat di sesi (pilot) | 75 |
| Lolos QC penuh | 593 dari 653 (91%) |
| Biaya menulis | US$15,15 |
| Biaya penjawab buta | US$1,06 |
| **Total biaya** | **US$16,21**, atau sekitar US$0,03 per soal yang disetujui |

Sebelumnya perkiraan PRD adalah US$60-120. Satu soal, `term`, kemudian ditarik setelah simulasi peserta. Angka stok pada tabel di atas adalah keadaan sebelum pembuatan ulang, yang dicatat di bawah.

Alasan penolakan terbanyak dari 60 soal: pengecoh yang juga benar menurut KBBI (26), penjawab buta ragu (11), pasangan analogi berulang (9), bacaan yang ikut gagal karena satu soalnya (4), dan kunci yang terlalu panjang (4). Sebagian penolakan pengecoh terasa terlalu ketat, tetapi biayanya kecil karena soal itu tinggal dibuat ulang.

Dua panggilan sempat gagal karena server sibuk (503). Prosesnya tetap lanjut, dan kekurangannya terisi pada putaran berikutnya. Satu panggilan hanya mengembalikan 1 dari 8 soal, dan juga terisi otomatis.

Temuan dari membaca sampel 66 soal dan satu bacaan lengkap:

| Temuan | Tingkat | Tindakan |
|---|---|---|
| `KONKRET → abstrak` dan `ABSTRAK → konkret` sama-sama ada di stok, sehingga bisa saling membocorkan bila satu paket | Tinggi | Perakit dan ganti nomor kini menjaga agar kata uji tidak menjadi kunci soal lain dalam satu paket. `verify:rakit` memeriksanya |
| Saran topik bacaan mengulang topik yang sudah dipakai karena model merumuskannya berbeda | Sedang | Topik dibandingkan lewat kata pentingnya |
| Sebagian opsi Analogi tertulis kapital semua | Rendah | Diseragamkan, dan 8 draf dirapikan |
| Kegagalan satu panggilan bisa menghentikan seluruh proses | Sedang | Panggilan yang gagal dilewati dan diisi pada putaran berikutnya, dengan batas biaya dan penghenti setelah 6 kegagalan beruntun |

### Simulasi peserta

`npm run ai -- simulasi` dijalankan pada 120 soal yang sudah disetujui, dengan biaya US$0,48. Peserta awam tidak diberi kata uji, pasangan analogi, atau teks bacaan, jadi tebakan acak bernilai 20%.

| Submateri | n | Awam | Menengah | Mahir |
|---|---:|---:|---:|---:|
| Sinonim | 30 | 30% | 100% | 97% |
| Antonim | 30 | **93%** | 100% | 100% |
| Analogi lengkapi pasangan | 15 | **67%** | 100% | 100% |
| Analogi pilih pasangan | 15 | **60%** | 100% | 100% |
| Bacaan pendek | 10 | **100%** | 100% | 100% |
| Bacaan panjang | 20 | **100%** | 100% | 100% |

Cara membaca angka ini:

- **Peserta awam adalah model, bukan manusia.** Ia punya pengetahuan umum yang luas dan pandai menimbang kewajaran, sehingga angkanya batas atas. Angka menengah dan mahir hampir tidak bermakna untuk alasan yang sama.
- **Belum ada pembanding FR.** Menguji FR dengan cara yang sama berarti mengirim teks FR ke API, dan itu belum dilakukan.
- **Antonim:** pengecoh yang bersinonim dengan kata uji membocorkan makna kata yang disembunyikan. Pola yang sama ada di FR, misalnya `RIGID: Tegas, Kaku, Keras, Tetap`.
- **Soal `term` ditarik dari stok,** karena KBBI juga memberi makna "periode waktu" yang cocok dengan pengecoh `kurun`.
- **Soal `kintaka` tetap dipakai.** Peserta mahir memilih `piagam`, tetapi KBBI jelas memberi makna `arsip`.

Ukuran yang tidak bergantung pada model: **kunci menjadi opsi terpanjang pada 72% soal Bacaan stok, sedangkan FR 40%** (n=15). QC lama tidak menangkap ini, karena hanya menolak bila selisih panjangnya besar. 12 dari 14 teks bacaan di stok gagal aturan baru, yaitu paling banyak 40% per teks.

### Uji kecil aturan baru

Aturan penulisan dan QC diperketat, lalu diuji pada soal yang tidak masuk stok, dengan tiga kali tebakan per kelompok dan biaya US$1,76.

| Submateri | n | Awam sebelum | Awam sesudah | Kunci terpanjang sesudah |
|---|---:|---:|---:|---:|
| Analogi lengkapi pasangan | 8 | 67% | **13%** | 50% |
| Analogi pilih pasangan | 8 | 60% | 54% | 63% |
| Antonim | 10 | 93% | 90% | 20% |
| Bacaan pendek | 5 | 100% | 100% | **20%** |
| Bacaan panjang | 10 | 100% | 100% | **30%** |

Kesimpulannya:

- **Lengkapi pasangan membaik nyata,** dari 67% ke 13%.
- **Kunci terpanjang pada Bacaan membaik nyata,** dari 72% ke sekitar 25%.
- **Peserta awam tetap menjawab Bacaan dengan benar,** walaupun teksnya memuat rincian khusus. Jadi ukuran awam tidak berguna untuk Bacaan, dan perbaikan Bacaan dinilai dari kunci terpanjang serta telaah manusia.
- **Antonim dan pilih pasangan hampir tidak berubah,** dan sampelnya kecil.

### Pembuatan ulang

Disetujui pemilik dengan perkiraan US$6,50. Soal lama dicadangkan lalu ditarik: 12 dari 14 teks bacaan dan seluruh 85 soal Analogi lengkapi pasangan. Dua teks yang sudah memenuhi aturan tetap dipakai.

| Ukuran | Sebelum | Sesudah | FR |
|---|---:|---:|---:|
| Kunci terpanjang, Bacaan (seluruh stok) | 72% | **21%** | 40% |
| Kunci terpanjang, Analogi lengkapi pasangan (seluruh stok) | belum diukur | 31% | belum diukur |
| Tebakan awam, Analogi lengkapi pasangan (15 soal) | 67% | **27%** | belum diuji |
| Tebakan awam, Bacaan (30 soal) | 100% | 100% | belum diuji |

Stok akhir:

| Materi | Kebutuhan 5 paket | Stok disetujui |
|---|---:|---:|
| Sinonim | 175 | 227 |
| Antonim | 75 | 97 |
| Analogi lengkapi pasangan | 65 | 85 |
| Analogi pilih pasangan | 60 | 78 |
| Bacaan pendek | 25 | 35 (7 teks) |
| Bacaan panjang | 50 | 60 (6 teks) |
| **Jumlah** | **450** | **582** |

Biayanya US$9,79, di atas perkiraan US$6,50. Penyebabnya, 4 dari 10 teks panjang gagal QC dan harus diganti: 2 karena kunci masih terlalu sering terpanjang, 1 karena panjangnya hanya 755 kata, dan 1 lagi pada putaran pengisian. Bacaan panjang berhenti di 6 teks, bukan target 7, karena kebutuhan 5 paket sudah terpenuhi.

**Biaya AI total: US$28,24.** Rinciannya: menulis US$23,99, penjawab buta US$1,53, simulasi US$0,96, dan uji kecil US$1,76.

Bacaan baru yang dibaca manual terasa lebih baik. Teksnya memuat temuan, angka, dan tokoh khusus, dan pengecohnya masuk akal walau teks tidak dibaca. Namun peserta awam tetap menjawab 100%. Itu menegaskan ukuran awam memang tidak berguna untuk Bacaan.

Hal yang sengaja tidak diubah:

| Materi | Tebakan awam | Kunci terpanjang | Alasan |
|---|---:|---:|---|
| Antonim | 93% | 28% | Aturan baru tidak terbukti menurunkannya, dan pola sinonim sebagai pengecoh juga ada di FR |
| Analogi pilih pasangan | 67% | 50% | Aturan baru tidak terbukti memperbaikinya pada uji kecil. **Ini kelemahan yang masih tersisa dan perlu dilihat penelaah** |
| Sinonim | 47% | 26% | Naik dari 30% pada simulasi pertama, tetapi sampelnya hanya 30 soal dan satu kali tebakan |

Dua soal ditandai untuk penelaah karena peserta mahir ragu walau memilih kunci: `kintaka` dan `renik`.

### Yang belum bisa dipastikan

- **Message Batches belum pernah dipanggil sungguhan** (`buat --batch` dan `ambil`). Kodenya mengikuti dokumentasi SDK, dan jalan penuh tidak memakainya.
- **Penjawab buta bukan bukti kunci benar.** Penjawab dan penulis memakai model yang sama, jadi keduanya bisa keliru dengan cara yang sama.
- **Baru sebagian kecil yang dibaca manual:** sekitar 66 soal kosakata dan analogi, ditambah beberapa bacaan. Sisanya baru melewati QC otomatis.
- **Belum ada pembanding FR untuk simulasi,** karena menguji FR berarti mengirim teksnya ke API.
- **Kunci antonim:** 44 soal kuncinya tidak tercatat di data KBBI. Kuncinya terlihat benar pada sampel, tetapi perlu dilihat penelaah.
- **Mutu calon kata uji.** Sebagian kata uji tingkat mudah terasa terlalu umum, misalnya `pelit` dan `ketat`.
- **Bacaan pendek sesi 214 kata** masih dalam batas QC (200-320) tetapi di bawah sasaran 250 kata.

## M4: Telaah dan produksi (4 November 2026)

### Yang dibangun

- **Telaah contoh:** 150 contoh, 10 per materi, dengan keputusan Lolos, Perlu revisi, atau Tolak, tanda kunci salah, catatan, dua putaran, dan unduhan berkas keputusan.
- **`npm run telaah`:** menerapkan keputusan, menyimpannya di `data/telaah.json`, dan mengeluarkan soal AI yang ditolak dari stok.
- **Skor estimasi:** halaman kalkulator dengan label estimasi yang selalu tampil.
- **Riwayat dan cadangan:** daftar batch, pakai, hapus, unduh cadangan, dan pulihkan.
- **Matriks paket:** perbandingan jumlah soal per materi di semua paket, sekaligus jalan pintas ke paket itu.

### Pemeriksaan otomatis

| Perintah | Hasil |
|---|---|
| `npm run verify:telaah` | Lulus: 150 contoh tanpa kembar, deterministik, kedua bentuk Analogi dan Bacaan ikut, aturan 9 dari 10 dan kunci salah, skor 244-771, Kuantitatif penuh 73, dan cadangan |
| `npm run generate` sebelum stok Verbal ada | Gagal sesuai harapan: proses berhenti dengan pesan per submateri |
| `npm run generate -- --paket 5 --seed JAGOTPA-2026` | **1.250 soal, kembar 0, kurang 0**, selesai 18 detik: 450 AI, 600 variasi, 200 figural |
| `npm run verify:rakit` pada 1.250 soal | Lulus: kuota tepat, kunci 15-25%, tingkat 32/49/18, semua soal AI lolos penjawab buta, 250 kata uji tidak berulang, 125 pasangan analogi tidak berulang, setiap paket memuat satu bacaan pendek dan satu panjang yang utuh dan tidak berulang, huruf pembahasan benar, ganti nomor Verbal berhasil, dan rakit 542 ms |
| `npm run verify:ekspor` (15 dokumen SiAdu, 1.250 soal, 1.326 gambar) | Lulus |
| `npm run verify` dan `npm run build` | Lulus |

### Pemeriksaan di browser

- **Telaah contoh:** 150 baris tampil. Tolak tanpa catatan ditahan dengan pesan, keputusan tersimpan, dan status materi berubah menjadi Lulus setelah 9 dari 10.
- **Skor estimasi:** 45/45/35 benar menghasilkan 510, dengan label tampil.
- **Cadangan:** 3 batch diunduh, dipulihkan, dan berkas lain ditolak dengan pesan. Unduhan dicegat agar tidak tersimpan ke komputer.
- **Lebar 375 px:** Telaah, Skor, dan Hasil tidak bergulir ke samping.
- Tidak ada galat konsol baru. Data uji di peramban dibersihkan setelah pemeriksaan.

### Yang belum selesai

| Hal | Sebab | Siapa |
|---|---|---|
| Telaah 150 contoh | Selesai 5 November 2026, lihat bagian berikutnya | Claude |
| Uji impor SiAdu sungguhan | Butuh akses operator SiAdu | Operator |
| Gaya gambar dan audit 40 soal figural | Berkas `.docx` FR belum diunduh | Pemilik |

## Telaah 150 contoh oleh Claude (5 November 2026)

Pemilik menyerahkan telaah ke Claude, jadi tidak ada penelaah manusia. Setiap hitungan dikerjakan ulang, logika Penalaran diuji, dan gambar figural dilihat satu per satu. Keputusannya tersimpan di `data/telaah.json`.

### Hasil

| Materi | Putaran | Lolos | Revisi | Tolak | Status |
|---|---:|---:|---:|---:|---|
| Sinonim | 1 | 9 | 1 | 0 | Lulus |
| Antonim | 1 | 10 | 0 | 0 | Lulus |
| Analogi | 1 | 9 | 1 | 0 | Lulus |
| Pemahaman Bacaan | 1 | 10 | 0 | 0 | Lulus |
| Hitung Menghitung | 1 | 10 | 0 | 0 | Lulus |
| Deret Bilangan | 1 | 9 | 0 | 1 | Gagal, kunci salah |
| Deret Bilangan | 2 | 10 | 0 | 0 | Lulus |
| Komparasi Kuantitatif | 1 | 10 | 0 | 0 | Lulus |
| Soal Cerita | 1 | 9 | 1 | 0 | Lulus |
| Verbal Silogisme | 1 | 10 | 0 | 0 | Lulus |
| Verbal Analitis | 1 | 10 | 0 | 0 | Lulus |
| Rotasi Kubus | 1 | 10 | 0 | 0 | Lulus |
| Visualisasi Kubus | 1 | 9 | 1 | 0 | Lulus |
| Jaring-jaring Kubus | 1 | 10 | 0 | 0 | Lulus |
| Kotak 3x3 | 1 | 10 | 0 | 0 | Lulus |
| The Next Box | 1 | 10 | 0 | 0 | Lulus |

### Temuan dan perbaikan

| Temuan | Berat | Perbaikan |
|---|---|---|
| **Kunci salah pada `deret-selang-tambah-kali`.** Barisan 3, 4, 8, 10, 20, 23 berpola +1, ×2, +2, ×2, +3, sehingga suku berikutnya 46, tetapi kuncinya 27. Pemeriksa otomatis lolos karena mengulang logika pembuatnya | Tinggi | Famili dan pemeriksa diperbaiki. `verify:famili` kini memakai penyelesai deret yang hanya membaca barisan dan tidak tahu asal soalnya. Penyelesai ini menangkap contoh lama |
| Penyeragaman huruf mengubah `vitamin D` menjadi `vitamin d` | Sedang | Huruf lain hanya dikecilkan bila seluruh teks kapital. Pemindaian stok hanya menemukan satu soal terdampak, dan soal itu ditarik |
| Pada Visualisasi, kubus ketiga bisa sama kedudukannya dengan kubus sebelumnya, jadi jawaban tinggal disalin | Sedang | Kedudukan itu ditolak oleh pembuat dan pemeriksa |
| `cerita-rata-ulangan` menghasilkan rata-rata 112 dan nilai 192 | Sedang | Nilai tertinggi dibatasi 100 |
| `AI-sinonim-ed04b05941d3` (PERINGGAN): kalimat pembahasan keliru | Rendah | Ditarik dari stok |
| `AI-analogi-55062494ab2d`: kata `kekurangan` hanya ada pada kunci | Rendah | Ditarik dari stok |
| Label tingkat terlalu tinggi | Rendah | `hitung-komposisi` menjadi mudah dan sedang, `deret-selang-tambah-kali` menjadi sedang dan sulit |
| Nama tokoh berulang antarbacaan, misalnya Ratna Wulandari | Rendah | Aturan baru di prompt. Berlaku untuk teks baru, teks yang sudah ada tidak diubah |

Karena kunci salah itu hanya tertangkap setelah masuk sampel, 39 famili yang belum tersampel juga dibaca satu contoh per famili, dan kuncinya dihitung ulang. Semuanya benar. Tiga famili baru dan `cerita-rata-ulangan` juga dibaca setelah dibuat.

### Perubahan untuk kapasitas

- **Famili baru:** `hitung-jumlah-kuadrat`, `hitung-kebalikan-kuadrat`, dan `komparasi-syarat-negatif`. Total sekarang 103 famili.
- **Perakit:** saat famili setingkat habis, soal diambil dari famili lain pada tingkat terdekat, dan labelnya tetap jujur.
- **Hasil uji:** rakitan 10, 15, dan 20 paket tidak lagi kekurangan soal Kuantitatif atau Penalaran. Yang kurang hanya stok Verbal.

### Pemeriksaan setelah perbaikan

| Perintah | Hasil |
|---|---|
| `npm run telaah -- status` | 15 dari 15 materi lulus |
| `npm run verify` | Lulus, termasuk 103 famili dan penyelesai deret mandiri |
| `npm run generate -- --paket 5 --seed JAGOTPA-2026` | 1.250 soal, kembar 0, kurang 0 |
| `npm run verify:ekspor` | Lulus |
| `npm run build` | Lulus |

### Yang perlu diingat

- **Telaah ini bukan pemeriksaan independen.** Soal Verbal ditulis model Claude, dan penelaahnya juga Claude. Kesalahan bahasa yang tidak dikenali penulis bisa juga tidak dikenali penelaah.
- **Sampel tetap sampel.** Stok AI yang dibaca langsung hanya 40 dari 582 soal. Sisanya hanya melewati QC otomatis dan penjawab buta.
- **Tingkat kesulitan belum teruji pada peserta.** Label tetap perkiraan, dan beberapa soal berlabel sulit terasa lebih mudah, misalnya The Next Box yang jawabannya sama dengan kotak pertama.
- **Catatan mutu yang belum diubah:** alasan pengecoh di beberapa famili masih generik, dan pada The Next Box panah kadang menimpa bintang. Keduanya tidak mengubah kunci.

Batch di `output/batch-JAGOTPA-2026` sudah dirakit ulang dengan semua perbaikan ini. Syarat PRD yang tersisa adalah satu berkas berhasil diimpor ke SiAdu.

## 10 tryout + 5 latol (5 November 2026)

Pemilik menyetujui batch produksi 10 tryout + 5 latol, dengan latol 50 soal (18/18/14) dan tidak ada soal berulang di antara 15 paket. Hasilnya ada di `output/batch-JAGOTPA-2026-10to5latol` dan bisa dirakit ulang dengan `npm run generate`.

### Yang dibangun

- **Profil `10to5latol` dan `latol`:** kuota dibaca dari blueprint, dan id paketnya TO1 sampai TO10 serta LT1 sampai LT5.
- **Perakit:** semua paket memakai daftar soal terpakai yang sama, jadi soal tryout tidak muncul lagi di latol. Tingkat latol dibagi per subtes.
- **Aturan baru dalam satu paket:** pasangan pada soal analogi tidak boleh muncul lagi sebagai opsi soal analogi lain.
- **Aplikasi:** Buat paket memakai profil ini sebagai bawaan, dan Matriks paket menampilkan kuota kedua profil, misalnya `35 / 6`.
- **Ekspor:** naskah dan kunci memakai nama Tryout 1 dan Latol 1, dan durasi latol tertulis 12 menit per subtes.

### Stok Verbal

| Submateri | Kebutuhan | Disetujui |
|---|---:|---:|
| Sinonim | 380 | 417 |
| Antonim | 165 | 182 |
| Lengkapi pasangan | 140 | 153 |
| Pilih pasangan | 130 | 143 |
| Bacaan pendek | 75 | 85 |
| Bacaan panjang | 100 | 110 |
| **Jumlah** | **990** | **1.090** |

- **Tingkat lolos:** 512 dari 657 draf baru lolos QC, atau 78%.
- **Biaya tambahan US$11,82:** ini sekitar separuh dari proyeksi jalur langsung US$25,10, karena penulisan soal memakai Message Batches. Total API proyek sekarang US$40,06.
- **Waktu:** batch pilot 75 soal selesai sekitar 9 menit.

### Telaah soal baru

Claude membaca 50 soal baru: 10 Sinonim, 10 Antonim, 10 Analogi, dan 20 soal dari 3 teks Bacaan. Semua kuncinya benar.

| Temuan | Tindakan |
|---|---|
| `Abatoir` pada `AI-analogi-73b0f90ad8c7` tidak baku, karena KBBI menulis `abatoar` | Ditarik dari stok |
| `jahil` pada `AI-sinonim-2e38283222d3` juga bermakna usil, dan `usil` ada di opsi, jadi jawabannya bisa dua. Ditemukan lewat simulasi | Ditarik dari stok |
| Huruf kapital hilang pada 7 soal lama, misalnya `vitamin d` dan `Kunci inggris`. Pemindaian saat telaah putaran 1 ternyata belum lengkap | Dipulihkan langsung di stok |
| 3 nama tokoh lengkap berulang di beberapa teks. Aturan di prompt belum cukup karena penulis tidak melihat teks lain | 5 teks diberi nama lain |
| Pasangan analogi lama bisa muncul sebagai opsi soal lain, 47 kejadian di stok | Dicegah oleh perakit dalam satu paket |

### Simulasi peserta

Sampel 120 soal dari seluruh stok, biaya US$0,48.

| Submateri | Awam | Menengah | Mahir |
|---|---:|---:|---:|
| Sinonim | 47% | 100% | 100% |
| Antonim | 77% | 100% | 100% |
| Lengkapi pasangan | 27% | 100% | 100% |
| Pilih pasangan | 53% | 100% | 100% |
| Bacaan pendek | 100% | 100% | 100% |
| Bacaan panjang | 85% | 100% | 100% |

Peserta awam tidak melihat kata uji, pasangan analogi, atau bacaan, jadi angkanya menunjukkan seberapa mudah kunci ditebak dari opsi saja. Antonim dan Pilih pasangan masih mudah ditebak. Angka 100% pada menengah dan mahir bukan ukuran kesulitan, karena pesertanya model AI.

### Pemeriksaan akhir

| Perintah | Hasil |
|---|---|
| `npm run generate` | 15 paket, 2.750 soal, kembar 0, kurang 0, selesai sekitar 1 menit: 990 AI, 1.320 variasi, 440 figural |
| `npm run verify` | Lulus |
| `npm run verify:ekspor` | Lulus: 45 dokumen SiAdu, 2.750 soal, 2.923 gambar |
| `npm run build` | Lulus |
| Audit langsung `batch.json` | Jumlah soal tiap paket benar, 546 kata uji tidak berulang, 25 teks bacaan masing-masing dipakai sekali, dan semua soal AI lolos penjawab buta |
| Sebaran batch | Tryout 32/49/18, latol 31/48/20. Kunci tiap huruf 19-20% |
| Browser | Rakit 15 paket berhasil, pindah ke LT1 dan Matriks paket benar, halaman Ekspor membaca 2.750 soal, tidak ada galat konsol. Data uji di peramban sudah dihapus. Unduhan dari peramban tidak dicoba, karena ekspor diuji lewat CLI |

### Yang perlu diingat

- **Telaah tetap bukan pemeriksaan independen.** Dari 1.090 soal AI, yang dibaca langsung hanya 90 soal. Temuan `jahil` baru muncul di simulasi, jadi soal lain dengan masalah serupa masih mungkin ada.
- **Kunci antonim di luar data KBBI:** 109 soal di stok berkunci kata yang tidak tercatat di data antonim. Tujuh yang dibaca pada telaah ini semuanya benar, dan semua 109 soal lolos penjawab buta.
- **Rincian materi dan durasi latol masih usulan.** Hanya 18/18/14 yang berasal dari sheet JAGO TPA.
- **Batch lama:** `output/batch-JAGOTPA-2026` berisi 5 tryout dari stok sebelum perbaikan huruf, jadi sudah tidak dipakai.
- **Uji impor SiAdu** dan **audit gambar FR** masih belum dilakukan.

## Tampilan selaras dengan UTBK dan SKD (25 November 2026)

Semua halaman dibangun ulang dengan kerangka UTBK Generator dan warna JagoTPA. Mesin soal, stok, dan batch produksi tidak berubah. Salinan tampilan lama hanya ada di folder sementara, bukan di proyek.

### Yang dibangun

- **Dasbor baru** di `/`, dan Buat paket pindah ke `/buat`.
- **Hasil paket:** baca per soal dan berurutan, daftar berkelompok per materi, ganti beberapa nomor, sunting, salin ke Word beserta gambar, dan matriks per subtes atau per materi.
- **Panel mutu** (`lib/mutu.ts`): opsi, kesesuaian kunci dengan pembahasan, penjawab buta, dan pemeriksa famili.
- **Pustaka:** semua soal AI yang disetujui dan contoh setiap famili, dengan saringan dan pencarian.
- **Ekspor:** satu ZIP untuk semua paket atau satu paket, dan cetak per paket.

### Pemeriksaan

| Pemeriksaan | Hasil |
|---|---|
| `npm run verify` | Lulus, termasuk 3 pemeriksaan baru untuk panel mutu dan suntingan |
| Panel mutu pada 2.750 soal batch produksi | Galat 0, dan kunci yang sengaja dirusak terdeteksi |
| `npm run build` | Lulus, 8 halaman |
| Rakit 10 tryout + 5 latol di browser | 2.750 soal, kembar 0 |
| Ganti satu nomor, ganti dua nomor, sunting, cari, J/K | Berjalan |
| Salin soal figural | 6 gambar ikut dalam format Word. Tempel ke Word sungguhan belum dicoba |
| Ekspor LT1 dari browser | ZIP berisi 8 berkas selesai 1,6 detik. Unduhannya dicegat, tidak disimpan |
| Stok kurang (13 tryout) | Tombol mati dan submateri yang kurang disebutkan |
| Latihan bebas | Jumlah soal sesuai isian |
| Lebar 375 px, 8 halaman | Tidak ada yang bergulir ke samping |
| Konsol | Tidak ada galat |

### Yang ditemukan dan diperbaiki saat pengujian

| Temuan | Perbaikan |
|---|---|
| Baris soal aktif keluar dari daftar saat pindah dengan J/K | Daftar ikut bergulir tanpa menggerakkan halaman |
| Klik cepat pada penghitung jumlah paket hanya terhitung sekali | Penghitung memakai nilai terbaru |
| Panel baca menyisakan ruang kosong di bawah | Tinggi panel disesuaikan |

### Yang belum selesai

- **Revisi soal di Drive:** folder yang dikirim pemilik belum bisa dibuka, jadi belum ada revisi soal yang dikerjakan.
- **Cetak dari browser** belum dicoba, karena dialog cetak tidak bisa dibuka di peramban uji.

## Revisi QC 1 untuk TO1 (26 November 2026)

- **Verbal.** Pembahasan 51, 61, dan 65 diperjelas. Dua pengecoh yang berpotensi ambigu diperbaiki pada 57 dan 68. Alokasi 35/15/25/15 dan kunci A–E masing-masing 18 soal dipertahankan.
- **Kuantitatif.** Nomor 60, 62, dan 84 memakai pola penyelesaian baru dengan submateri dan posisi kunci yang sama. Alasan pengecoh E pada 2 dan B pada 23 diperjelas. Alokasi tetap 25/25/25/15.
- **Penalaran.** Pembahasan silogisme menyesuaikan bentuk ingkaran dan membedakan kesimpulan dari keabsahan penalaran. Soal bergambar 31–70 diperiksa dari hasil impor lokal, termasuk gambar soal, kelima opsi, kunci, dan gambar pembahasan.
- **Ekspor SiAdu.** Persamaan Word mencakup pecahan, akar, pangkat, pertidaksamaan, dan desimal berulang. Parser lokal membaca 250 soal TO1 dengan 506 persamaan dan 282 gambar, termasuk bacaan dan lima opsi per soal. Impor di SiAdu produksi masih perlu diverifikasi.
- **Website.** Dasbor dan layar hasil memakai bilah status batch ala SKD dengan navigasi seperti UTBK. Pembuatan 15 paket, pembacaan soal, matriks, dan unduh ZIP lulus di browser. Delapan halaman diperiksa pada lebar 390 px.

Paket TO1 dalam batch revisi memuat 90 soal Verbal, 90 Kuantitatif, dan 70 Penalaran. Pemeriksaan struktur ekspor lulus untuk 45 DOCX batch produksi. [Hasil QC 1](https://docs.google.com/document/d/1bAM9Zh938nZjyV_nptDnGXmwKx6oBU9HPgAKEJXJPA0)

## Hasil QC 1 untuk seluruh paket (27 November 2026)

Temuan [Hasil QC 1](https://docs.google.com/document/d/1bAM9Zh938nZjyV_nptDnGXmwKx6oBU9HPgAKEJXJPA0) dibaca ulang per tab dan diterapkan ke mesin, bukan hanya ke TO1. Revisi wajib TO1 dari 26 November tetap berlaku.

| Temuan | Tindakan |
|---|---|
| Verbal 51, 61, 65: pembahasan terlalu mutlak atau menyederhanakan | Sudah diperbaiki 26 November. Pola yang sama dicari di seluruh 1.090 soal Verbal. Klaim sebab-akibat yang tidak selalu terjadi diperhalus di 16 soal analogi, misalnya kekurangan yodium **dapat** menyebabkan gondok dan gempa bumi **dapat** menyebabkan tsunami. Kalimat "tertawa adalah senyum yang lebih kuat" juga muncul di soal lain dan sudah diganti. Kunci, opsi, dan stem tidak berubah |
| Kuantitatif 52/62, 59/60, 81/84: pengulangan soal | Aturan perakit diperluas. Dalam satu paket, satu famili Kuantitatif atau Penalaran muncul paling banyak sebanyak jumlah soal submateri dibagi jumlah familinya. Kelebihan diganti dengan famili lain dari submateri, tingkat, dan posisi kunci yang sama. Bila tingkat membatasi, perakit memindahkan satu soal lain lebih dulu sehingga label tingkat tetap benar |
| Kuantitatif 68/69/75, 80/83, 82/89, 6/15, 8/11/25: pola mirip | Tercakup oleh aturan di atas pada semua paket |
| Kuantitatif 2 dan 23: alasan "variabel tertukar" padahal hasilnya simetris | Semua alasan pengecoh famili persamaan ditulis ulang sesuai hitungannya, misalnya "yang dihitung $(p + q)^2$, padahal $p^2 + q^2 = (p + q)^2 - 2pq$" dan "nilai $p$ keliru dihitung 5, padahal $p = 4$" |
| Penalaran 8, 12, 13: konsep ingkaran dan keabsahan | Konsep ingkaran sudah per bentuk sejak 26 November. Setiap pola silogisme yang tidak valid kini punya alasan sendiri, misalnya "dua kelompok yang sama-sama termasuk penulis jurnal belum tentu saling mencakup". Kesimpulan yang bertentangan dengan premis dibedakan dari kesimpulan yang hanya tidak mengikuti premis |
| Persamaan di SiAdu | Persamaan Word sudah ada sejak 26 November dan diperiksa ulang pada batch baru |
| Stok geometri komparasi kecil | Sisi-sudut hanya punya 10 soal unik dan titik-ruas 12, sehingga pola geometri sempat berulang di beberapa paket. Nama segitiga, nama titik, dan rasio sisi ditambah |

**Hasil pada batch produksi.** 15 paket dan 2.750 soal dirakit ulang tanpa soal kembar dan tanpa kekurangan stok. Soal Kuantitatif yang mengulang pola dalam paketnya turun dari 328 menjadi 157. Sisanya masih dalam batas, misalnya Deret Angka berisi 17 soal dengan 10 famili sehingga satu famili boleh muncul dua kali. Sebelumnya 35 famili pernah muncul tiga kali atau lebih dalam satu paket; sekarang tidak ada. Pada Penalaran, Verbal Analitis, Kotak 3x3, dan The Next Box juga tersebar. Silogisme dan kubus tetap 5 soal per bentuk sesuai FR. Ekspor SiAdu memuat 5.445 persamaan Word dan 2.976 gambar tertanam. Ketujuh pemeriksaan `npm run verify`, pemeriksaan ekspor, dan build lulus. Di website, perakitan 15 paket memberi kunci TO1 yang sama dengan CLI, dan ganti nomor tetap mengikuti batas pola.

**Nomor TO1 yang berubah dibanding versi 26 November** (`output/revisi-qc1/TO1`). Penelaah cukup memeriksa ulang nomor berikut.

| Subtes | Nomor | Perubahan |
|---|---|---|
| Verbal | 52, 64, 65 | Redaksi pembahasan atau alasan pengecoh saja. Soal, opsi, dan kunci sama |
| Kuantitatif | 2 | Stem dan kunci sama. Pengecoh dan alasannya diganti agar sesuai hitungan |
| Kuantitatif | 11, 15, 19, 21, 23, 25, 31, 35, 44, 48, 58, 69, 71, 72, 75, 83, 87, 89 | Soal baru dari pola lain, dengan submateri, tingkat, dan posisi kunci yang sama |
| Kuantitatif | 56, 60, 62, 84 | Pola sama dengan versi 26 November, angka atau nama titiknya berbeda |
| Penalaran | 11, 12, 13, 15 | Soal sama, pembahasan silogisme diperjelas |
| Penalaran | 19, 23, 25, 27, 28, 29, 56, 57, 60, 69 | Soal baru dari pola Analitis, Kotak 3x3, atau The Next Box lain, dengan tingkat dan posisi kunci yang sama |

Impor ke SiAdu produksi tetap perlu dicoba langsung.

## Hasil QC 2 (11 Desember 2026)

[Hasil QC 2](https://docs.google.com/document/d/1LcO47zaJOq83L-AWjgW5D87U_Bfd2S35ss4oK5zRZ9o) memeriksa TO1 versi 27 November. Verbal dan Penalaran dinyatakan sesuai: revisi 51, 61, 65 serta 8, 12, 13 diterima, dan gambar nomor 31–70 lengkap tanpa opsi kembar. Pada Kuantitatif, nomor 2, 60, 62, dan 84 diterima, dan kelompok 68/69/75, 80/83, serta 82/89 dinyatakan sudah berbeda konsep.

Satu revisi wajib tersisa: **Kuantitatif nomor 23**. Opsi B bernilai 4, yaitu nilai diskriminan D, tetapi alasannya ditulis "akar diskriminan tidak dibagi dengan a dengan benar". Akarnya ada di famili `hitung-jarak-akar`. Pengecoh itu dibuat dari jawaban × 2, dan pada $x^2 - 1 = 0$ angkanya kebetulan sama dengan D.

Perbaikan di mesin, berlaku untuk semua paket:

- Pengecoh famili jarak akar kini dibuat dari kesalahan nyata dan alasannya menyebut asal angkanya:
  - $D$ dipakai tanpa diakarkan. Untuk TO1 nomor 23 alasannya menjadi "pilihan ini memakai nilai $D = 4$ secara langsung, padahal jarak kedua akar adalah $\frac{\sqrt{D}}{|a|} = 2$".
  - Penyebut $2a$ dipakai.
  - $\sqrt{D}$ belum dibagi $|a|$.
  - Yang dihitung jumlah akar, hasil kali akar, salah satu akar, atau titik tengah kedua akar.
- Pengecoh cadangan ("nilai … tidak diperoleh dari langkah hitung yang benar") pada famili ini turun dari 25% menjadi 10% pada 600 sampel.
- Famili lain yang pengecohnya berupa jawaban dikali, dibagi, atau ditambah konstanta sudah diperiksa. Alasannya sesuai hitungannya.

Rakit ulang 15 paket hanya mengubah 13 nomor, semuanya soal jarak akar: TO1-23, TO2-16, TO3-13, TO4-4, TO5-14, TO6-2, TO7-4, TO8-23, TO9-22, TO10-20, LT1-4, LT2-5, dan LT5-5. Stem dan kunci tetap sama.
- **TO1-23 dan TO6-2:** nilai opsinya juga sama, hanya alasan pengecoh yang berubah.
- **Sebelas nomor lainnya:** satu pengecoh bernilai jawaban × 2 diganti dengan pengecoh dari salah satu kesalahan di atas.

Hasil pemeriksaan:
- 15 paket, 2.750 soal, tanpa kembar dan tanpa kekurangan stok.
- Ketujuh pemeriksaan `npm run verify` lulus, begitu juga pemeriksaan ekspor (5.526 persamaan Word, 2.976 gambar) dan build.
- Yang belum, sesuai catatan penelaah: tampilan persamaan, simbol, dan gambar setelah input ke SiAdu.

## QC ulang menyeluruh (11 Desember 2026)

Setelah Hasil QC 2, seluruh 15 paket diperiksa ulang. Pemeriksaan dikerjakan beberapa agen secara paralel: telaah TO1 per subtes, perbaikan per berkas famili, dan perbaikan stok Verbal. Hasil kerja setiap agen dicek ulang dengan menghitung contoh soalnya.

### Kesesuaian dengan QC 1 dan QC 2

36 dari 36 temuan QC 1 dan QC 2 masih terpenuhi di batch baru, baik di `batch.json` maupun di berkas Word SiAdu. Yang dicek:
- Verbal 51, 61, 65 dan Penalaran 8, 12, 13.
- Kuantitatif 2 dan 23, serta pemisahan pola 52/62, 59/60, dan 81/84.
- Sebaran materi dan kunci.
- Tidak ada penanda `$`, rumus menjadi persamaan Word, dan gambar figural lengkap.

### Temuan

Telaah TO1 tidak menemukan kunci salah atau soal berjawaban ganda. Temuannya ada pada alasan pengecoh dan beberapa template.

Catatan di Hasil QC 2 bahwa alasan famili lain "sudah sesuai hitungannya" ternyata terlalu luas.

**Kuantitatif**
- **Alasan karangan:** sekitar 45 famili (19 hitung, 15 deret, 10 cerita, dan 2 komparasi) masih membuat pengecoh dari jawaban ±1, ×2, atau +konstanta dengan alasan yang tidak menghasilkan angka itu. Contohnya "hasil hitung akhir kurang teliti", "pola dilanjutkan satu langkah terlalu jauh", dan "konstanta tidak ikut dikalikan" pada angka yang sebenarnya berasal dari kesalahan lain.
- **Opsi bernilai sama:** 11 soal `hitung-selisih-persen` punya dua opsi dengan nilai sama, misalnya 135% dan 1,35.
- **TO1 nomor 25** (`hitung-pecahan-silang`) memuat pecahan $\frac{5}{5}$.
- **TO1 nomor 64** (`komparasi-rasio-banding`) menulis perbandingan 2 : 4 yang belum disederhanakan.
- **TO1 nomor 82** (`cerita-tiang-keliling`): sisi 17 m tidak habis dibagi jarak tiang 2 m.
- **TO1 nomor 63 dan 74** (`komparasi-kebalikan`, `komparasi-urut-tanda`): kuncinya $a + b > 0$, yang sudah benar hanya dari tanda bilangan, sehingga syarat urutan di stem tidak terpakai.

**Verbal**
- Klaim sebab-akibat yang terlalu mutlak: wajib diperbaiki di TO4-V65 dan TO10-V71, dan disarankan di 10 soal lain.
- Alasan atau pembahasan yang tipis di 22 soal TO1, misalnya nomor 33 dan 71.
- Kunci analogi berulang dalam satu paket di 5 kasus: TO1 "canting" (53 dan 60), TO2 "menambatkan", TO2 "iktiologi : ikan", serta "menyimpan" di TO3 dan TO6.

**Penalaran**
- **TO1 nomor 2:** langkah menyebut "peneliti" sebagai istilah penghubung, padahal kata itu tidak ada di premis kedua.
- **Silogisme kuantor dan ekuivalen:** alasan masih umum ("tidak selalu berlaku").
- **Analitis:** alasan tidak menyebut ketentuan yang dilanggar.
- **Kubus:** alasan "tertukar" tidak menyebut pembandingnya.

### Perbaikan

Semua perbaikan dibuat di mesin atau stok, jadi berlaku untuk seluruh paket.

- **Pengecoh Kuantitatif** di hitung, deret, cerita, dan komparasi dibuat dari kesalahan nyata. Alasannya menyebut angkanya. Contohnya:
  - "hasil kali tetap 14 × 8 = 112 belum dibagi 10";
  - "simpanan 2 dari jumlah angka satuan 21 tidak ditambahkan ke jumlah angka puluhan 10";
  - "lebar dihitung 90 − 27 = 63, padahal seharusnya 45 − 27 = 18".
- **Template:**
  - Pecahan dalam soal pecahan bertingkat tidak boleh bernilai bilangan bulat.
  - Perbandingan disederhanakan, dan stem rasio berbunyi "m : n = a : b".
  - Sisi kebun selalu habis dibagi jarak tiang.
  - Kunci soal "selalu benar" harus memakai syarat urutan.
  - Redaksi stem diperjelas: "pasti benar", "dua angka", "Suku pertama", "bunga majemuk tahunan", "masing-masing", dan "klub mana pun".
- **Alasan Penalaran** kini menyebut fakta pada opsi itu:
  - premis yang dilanggar, atau "belum tentu: bisa saja …" untuk silogisme;
  - nomor ketentuan dan orangnya untuk analitis;
  - letak serta arah putaran dibanding opsi yang benar untuk kubus.
- **Stok Verbal** (`data/ai-disetujui.json`): alasan dan pembahasan 35 soal serta satu paragraf bacaan diperbaiki. Stem, opsi, dan kunci tidak berubah.
- **Perakit:** satu paket tidak boleh memuat dua analogi berkunci sama. Aturan ini juga berlaku saat ganti nomor.
- **Pemeriksaan baru di `npm run verify:rakit`:**
  - opsi Kuantitatif tidak boleh bernilai sama;
  - tidak ada alasan "tanpa alasan" atau "kurang tepat";
  - TO1 nomor 23 tetap sesuai QC 2;
  - kunci analogi tidak berulang dalam satu paket.

  Pemeriksaan opsi bernilai sama menangkap 11 kasus lama dan 0 kasus di batch baru.

### Dampak pada batch

Dibanding batch setelah QC 2, dari 2.750 soal:

| Subtes | Sama | Hanya alasan atau pembahasan | Hanya redaksi stem | Kunci berubah | Soal baru |
|---|---|---|---|---|---|
| Verbal (990) | 884 | 31 | 0 | 0 | 75 analogi |
| Kuantitatif (990) | 281 | 548 | 117 | 15 | 29 |
| Penalaran (770) | 368 | 402 | 0 | 0 | 0 |

Penjelasan kolom:
- **Kunci berubah:** hanya famili `komparasi-urut-tanda` dan `komparasi-kebalikan`. Stemnya sama, dan kunci baru memakai syarat urutan.
- **Soal baru Kuantitatif:**
  - 10 `cerita-tiang-keliling`, 9 `hitung-pecahan-silang`, dan 1 `komparasi-kebalikan` berasal dari template yang diperbaiki;
  - 9 sisanya bergeser ke famili lain karena aturan sebaran pola.
- **Soal baru Verbal:** 75 analogi berganti karena aturan kunci analogi. Pemilihan stok berurutan, jadi melewati satu soal menggeser pilihan sesudahnya. Bacaan, sinonim, dan antonim tidak berubah.

Perubahan di TO1:
- **Verbal:**
  - nomor 60 kini soal abatoar (sebelumnya di nomor 63), sehingga "canting" tidak lagi muncul dua kali;
  - nomor 63 menjadi "KAPAS : KATUN = Minyak bumi : poliester";
  - nomor 51, 61, dan 65 yang diterima QC tetap sama.
- **Kuantitatif:**
  - nomor 25 dan 82 menjadi soal baru dari famili yang sama;
  - kunci nomor 63 dan 74 berubah menjadi $-a < -b$ dan $a^2 < b^2$;
  - kunci nomor 62 berubah dari $\frac{1}{m} > \frac{1}{n}$ menjadi $m^2 > n^2$, sebagai efek samping perbaikan famili yang sama. Kunci baru benar, hurufnya tetap E, dan polanya tetap yang diterima QC 2;
  - nomor 3, 19, 20, 34, 55, 59, 64, 68, 70, 73, 76, 83, dan 90 hanya berubah redaksi stemnya.

Angka audit seluruh batch, sebelum → sesudah:
- Pengecoh cadangan Kuantitatif: 411 → 32.
- Opsi bernilai sama: 11 → 0.
- Bentuk aljabar janggal: 4 → 0.
- Kunci analogi berulang dalam satu paket: 5 → 0.
- Soal dengan dua pengecoh beralasan sama: 684 → 424. Sisanya umumnya sah, misalnya satu contoh penyangkal yang menggugurkan beberapa pernyataan, atau dua opsi figural dengan kesalahan yang memang sama.

### Hasil pemeriksaan

- `npx tsc --noEmit`, ketujuh pemeriksaan `npm run verify`, dan `npm run build` lulus. Ke-103 famili lulus pemeriksa independen dengan kapasitas di atas kebutuhan.
- 15 paket, 2.750 soal, tanpa kembar dan tanpa kekurangan stok.
- Pemeriksaan ekspor lulus: 6.348 persamaan Word dan 2.976 gambar.

### Yang belum

- Dua kasus kunci analogi yang muncul sebagai pengecoh analogi lain di paket yang sama: TO4 "bercangkang" (63 dan 51) dan TO5 "naskah" (62 dan 58). Mencegahnya di perakit akan menggeser puluhan analogi lagi.
- Alasan pengecoh figural Kotak 3x3 dan The Next Box masih sering sama untuk beberapa opsi.
- 32 pengecoh cadangan Kuantitatif tersisa. Semuanya muncul karena kesalahan nyata famili itu menghasilkan angka yang sudah dipakai opsi lain.
- Tingkat soal masih ditentukan oleh slot, bukan oleh isi soal.
- Tampilan persamaan, simbol, dan gambar setelah input ke SiAdu belum diuji.

## Pembahasan gaya FR dan silogisme kondisional (14 Desember 2026)

Masukan tim akademik:
1. Pembahasan dibuat seperti FR, berupa beberapa kalimat dan paragraf, bukan langkah singkat.
2. Penyelesaian Kuantitatif diperbanyak dalam bentuk baris matematika, bukan kalimat.
3. Penalaran memakai pemisalan P dan Q seperti FR, dan modus ponens serta modus tollens dikembangkan.

Pemilik memilih dua hal: menambah soal kondisional selain mengubah pembahasan, dan menulis ulang pembahasan Verbal di sesi ini tanpa biaya API. Pekerjaan dibagi ke 14 agen paralel, satu agen per berkas famili atau per bagian stok Verbal. Hasil setiap agen dicek ulang sebelum dipakai.

### Perubahan

- **Mesin:** `Draf` punya kolom baru `penyelesaian`, ditampilkan di bawah judul **Penyelesaian** menggantikan Langkah bernomor.
- **Kuantitatif (82 famili):**
  - Semua famili hitung, deret, komparasi, dan soal cerita kini punya penyelesaian 6 sampai 14 baris: "Diketahui" atau "Misalkan", persamaan satu per baris dengan hitungan antara, lalu "Jadi, …". Sebagian besar famili juga memuat baris "Periksa".
  - Pada soal "pasti benar", setiap opsi salah punya contoh penyangkal sendiri lengkap dengan hitungannya. Sebelumnya empat opsi bisa berbagi kalimat yang sama.
  - Alasan cadangan yang generik di famili hitung, deret, dan cerita sebagian besar diganti dengan uji balik ke soal.
  - Agen menghitung ulang persamaan numerik di pembahasan secara otomatis: 24.112 di hitung, 49.844 di deret, dan 6.629 di cerita, tanpa ada yang salah.
- **Silogisme:**
  - Pembahasan memakai pemisalan "Misalkan: P = …, Q = …, R = …", premis dalam simbol, nama pola, dan "Jadi, …".
  - Tiga famili baru: `silogisme-kondisional`, `silogisme-ekuivalen-kondisional`, dan `silogisme-periksa-kondisional`. Isinya modus ponens, modus tollens, silogisme hipotetis, silogisme disjungtif, bentuk setara dan ingkaran implikasi, serta bentuk tidak sah. Kunci diturunkan pemeriksa dari tabel kebenaran.
  - Karena berbagi submateri dengan famili lama, sekitar separuh soal silogisme per paket kini berbentuk kondisional (81 dari 165 soal silogisme di batch).
- **Analitis:** ketentuan diringkas, lalu kemungkinan disusun langkah demi langkah sampai tersisa satu.
- **Verbal (1.090 soal stok):**
  - Konsep diperluas, Langkah bernomor diganti 2 sampai 3 paragraf **Penjelasan** (sekitar 90 sampai 170 kata), dan setiap alasan opsi lain kini 1 sampai 2 kalimat lengkap.
  - Soal, opsi, kunci, Jebakan, dan Cara Cepat tidak diubah.
  - Huruf opsi di kalimat penutup dibuang otomatis, karena perakit mengacak ulang posisi opsi Verbal.
  - Kalimat yang diterima QC 1 dan QC 2 pada analogi vaksinasi dan malnutrisi dipertahankan ("memicu respons imun" dan "salah satu faktor").
  - Prompt jalur API juga meminta format ini untuk soal baru.
- **Perakit:** dua soal silogisme dengan tema yang sama tidak boleh berada dalam satu paket (PRD F7.7).
  - Temuan ini muncul pada rakitan pertama. Di TO1 nomor 2 dan 12, premis tentang posyandu sama persis, dan kesimpulan sah nomor 2 tertulis utuh sebagai kesimpulan nomor 12.
  - Aturan yang sama berlaku saat variasi pola dan ganti nomor.

### Dampak pada batch

- Untuk seed yang sama, stem, opsi, dan kunci semua famili lama identik dengan sebelumnya. Ini dicek dengan membandingkan 13.020 seed sebelum dan sesudah.
- Tidak ada kunci soal lama yang berubah.
- 990 soal Verbal dan 990 soal Kuantitatif hanya berubah pembahasan dan alasan pengecoh.
- Pada Penalaran:
  - 226 soal hanya berubah pembahasan;
  - 81 soal silogisme diganti soal kondisional;
  - 23 soal silogisme lama berganti soal karena aturan sebaran dan tema;
  - 440 soal figural tidak berubah.
- **TO1 Penalaran:** nomor 2, 5, 7, 10, 12, 13, dan 14 menjadi soal kondisional, dan nomor 15 menjadi soal periksa kebenaran yang lain. Nomor lain di TO1 hanya berubah pembahasannya.

### Hasil pemeriksaan

- `npx tsc --noEmit`, ketujuh pemeriksaan `npm run verify` (106 famili), dan `npm run build` lulus.
- 15 paket, 2.750 soal, tanpa kembar dan tanpa kekurangan stok. Tidak ada paket dengan tema silogisme berulang.
- Pemeriksaan ekspor lulus: 21.139 persamaan Word dan 2.976 gambar. Semua perintah LaTeX di batch dikenali pengekspor.
- Kesesuaian QC 1 dan QC 2: 33 dari 36 pemeriksaan per nomor lulus. Tiga sisanya menunjuk soal yang kini sudah diganti, yaitu TO1 Penalaran 12 dan 13 versi lama. Prinsip yang diminta tetap dicek di seluruh batch dan terpenuhi: semua 32 soal periksa yang tidak sah menyebut "tidak valid" tanpa "kesimpulannya salah", dan frasa "belum tentu saling mencakup" dipakai pada pola yang sama.

### Yang belum

- Pembahasan Verbal ditulis ulang oleh agen dan dicek secara otomatis (struktur, huruf opsi, markdown) serta lewat sampel. Isinya belum dibaca satu per satu oleh manusia. Agen menandai beberapa soal untuk dicek: sinonim HALIMUN, KERAKAL, TAJUK, SEMI, dan antonim AKUT, OPTIMIS. Semua kuncinya dinilai tetap benar.
- Soal kondisional di luar pola FR. Porsinya (sekitar separuh soal silogisme) bisa diubah bila tim menginginkan porsi lain.
- Pembahasan figural (kubus, Kotak 3x3, The Next Box) tidak diubah, karena sudah berupa uraian bergambar.
- Tampilan persamaan, simbol, dan gambar setelah input ke SiAdu belum diuji.

## Revisi kedua tim akademik (14 Desember 2026)

Tim akademik mencoba generator dan memberi empat masukan:
1. Konteks soal Verbal yang maknanya ambigu perlu diperjelas.
2. Pembahasan Kuantitatif masih banyak berupa kalimat, padahal hitungan perlu pengerjaan matematis.
3. Sebagian alasan jawaban Penalaran kurang, dan aturan logika (modus ponens, modus tollens, silogisme berantai, ingkaran) belum tertulis.
4. Urutan Penalaran harus The Next Box dulu, baru Kotak 3x3.

Pekerjaan dibagi ke 15 agen paralel, masing-masing pada berkasnya sendiri. Untuk semua famili, stem, opsi, dan kunci dibuktikan identik dengan sebelumnya pada 9.490 seed, termasuk gambar figural.

### Perubahan

- **Urutan:** The Next Box kini nomor 46–55 dan Kotak 3x3 nomor 56–70. Jumlah soalnya tetap.
- **Kuantitatif (82 famili):**
  - Penyelesaian dibuka "Diketahui:", lalu satu persamaan per baris. Kalimat penjelas diganti label pendek.
  - Rata-rata kata di luar rumus per soal: hitung turun dari 31 menjadi 9, deret dari 52 menjadi 14, komparasi dari 37 menjadi 9, dan cerita dari 47 menjadi 13.
  - Baris berisi lebih dari 10 kata teks: 0.
  - Setiap alasan opsi lain dibuka dengan nilai dan hitungannya, misalnya "B. $D = 4$ dipakai secara langsung sebagai jarak, padahal harus diakarkan: $\sqrt{4} = 2$". Awalan "Tidak tepat karena" tidak dipakai lagi di Kuantitatif.
  - Agen menghitung ulang semua persamaan numerik di pembahasan secara otomatis, dan tidak ada yang salah.
- **Silogisme:**
  - Setiap soal kini memuat bagian **Aturan Logika** berisi rumus baku, misalnya modus tollens $p \rightarrow q$; $\sim q$; $\therefore \sim p$. Bagian ini juga mencakup silogisme hipotetis (berantai), silogisme disjungtif, kontraposisi, ingkaran implikasi, bentuk tidak sah, silogisme kategoris, dan ingkaran kuantor.
  - Sesudahnya ada baris "Penerapan" yang menyubstitusikan premis soal ke aturan itu.
  - Sebelumnya ada 443 dari 8.400 alasan opsi yang kurang dari 12 kata. Sekarang tidak ada.
- **Analitis:** alasan opsi untuk soal jadwal, mata kuliah, dan tempat duduk dilengkapi.
- **Figural:**
  - Alasan pengecoh kini menyebut nilai pada opsi itu, nilai yang benar, dan sebabnya. Contoh: "Segitiga ada 9, padahal seharusnya ada 10 karena bertambah 2 dari 8 pada kotak ke-5."
  - Di Next Box dan Kotak 3x3, soal yang punya dua alasan identik turun dari 600 menjadi 0 (sampel 900 soal).
  - Klaim di alasan dicocokkan otomatis dengan data gambar: 13.500 klaim diperiksa, tidak ada yang salah.
- **Verbal:**
  - 114 dari 1.090 soal ditandai ambigu, misalnya kata uji polisemi atau homonim seperti SEMI, KIKIR, BURAM, AKUT, MODUS, dan HULU, atau analogi yang bisa dibaca dengan dua hubungan.
  - Konsep soal-soal itu kini menyebut semua makna yang relevan, dan Penjelasannya menunjukkan cara menentukan makna yang diuji.
  - Pada 11 soal, satu atau dua pengecoh juga benar menurut makna lain, sehingga pengecoh itu diganti. Kunci tidak berubah. Soalnya:
    - AKUT: ringan → ganas
    - MONOTEISME: ateisme → teisme
    - SERONG: bengkok → datar
    - KISUT: kusut → kikuk
    - MODUS: mode → akibat
    - BASIS: basa → ujung
    - KUSUMA: pahlawan dan putri → daun dan ranting
    - KUSAM: kumal → lembap
    - ASPIRASI: pendapat dan tuntutan → kenangan dan kebiasaan
    - FAAL: firasat → fadilah
    - SEMI: separuh → akar

### Hasil pemeriksaan

- Lulus: `npx tsc --noEmit`, ketujuh pemeriksaan `npm run verify`, dan `npm run build`.
- Batch berisi 15 paket dan 2.750 soal, tanpa kembar.
- Pemeriksaan ekspor lulus: 28.138 persamaan Word.
- Kesesuaian QC 1 dan QC 2 tetap 33 dari 36. Tiga yang tidak lulus menunjuk soal TO1 Penalaran 12 dan 13 versi lama yang sudah diganti, dan prinsipnya tetap terpenuhi di seluruh batch.
- Satu alasan yang sudah diterima QC 2 (TO1 Kuantitatif 23, "dipakai secara langsung") sempat hilang saat ditulis ulang. Alasan itu sudah dikembalikan.

### Jawaban di awal pembahasan

Atas permintaan pemilik, setiap pembahasan kini dibuka dengan baris **Jawaban** (huruf dan teks kunci), baru kemudian Konsep, Penyelesaian atau Penjelasan, dan alasan opsi lain. Perubahan ini berlaku untuk ke-2.750 soal di batch, dan huruf jawabannya cocok dengan kunci pada semua soal. Pemeriksaan verify, ekspor, dan build lulus setelah perubahan ini.

### Untuk dicek tim akademik

- **Kata yang maknanya perlu dicocokkan dengan KBBI:** real, gering, vakansi, tonil, syahdu, mujur, lantang, apriori, inklusif, mortir, teropong, ketam, benak, turus, perca, bianglala, sotong, juring, rancak, carik, dan pandega.
- **Kata langka:** pastikan BELOH, MENGOT, AWAH, GANYAR, dan ZAKIAH ada di KBBI.
- **SYAMSI:** kata ujinya adjektiva, tetapi semua opsinya nomina. Kuncinya tetap benar. Tim perlu memutuskan apakah kata uji ini diganti.
- **Alasan cadangan:** sekitar 2% alasan Kuantitatif (94 dari 3.960) masih berbentuk "hitungan benar = X, bukan Y". Bentuk ini dipakai bila semua kesalahan nyata menghasilkan angka yang sama dengan opsi lain.

## Revisi judul dan simbol (17 Desember 2026)

- Judul "Penjelasan" pada pembahasan Verbal diganti menjadi "Pembahasan" di 1.090 soal stok dan di jalur AI.
- Simbol ingkaran ∼ (`\sim`) diganti menjadi ¬ (`\neg`) di semua pembahasan silogisme. Bagian laporan di atas masih memakai simbol lama sebagai catatan riwayat.
- Di ekspor SiAdu, judul dalam isi ditulis "Uraian pembahasan:", karena importir memakai baris "Pembahasan:" sebagai penanda awal pembahasan.
- Soal, opsi, kunci, dan susunan ke-15 paket tidak berubah. Pembahasan juga tidak berubah di luar dua hal di atas (dibandingkan pada 2.750 soal).
- Ketujuh pemeriksaan `npm run verify`, pemeriksaan ekspor Word, dan `npm run build` lulus.

## Dua format rumus di ekspor SiAdu (17 Desember 2026)

- Ekspor SiAdu kini punya dua format yang dipilih pengguna, mengikuti UTBK Generator: equation Word (`siadu-equation/`) dan teks `$$LaTeX$$` (`siadu-latex/`).
- Rumus yang isinya satu angka saja ditulis sebagai teks biasa di kedua format. Naskah dan kunci tidak berubah.
- Pada percobaan pertama, pasangan angka seperti "64, 73" ikut dianggap satu angka dan menjadi "64,73". Aturannya sudah diperbaiki, dan `verify:ekspor` kini membandingkan teks tiap opsi dengan sumbernya.
- `verify:ekspor` lulus untuk kedua format: 2.750 soal, 25.634 rumus, dan 2.976 gambar per format. Soal dan pembahasan di batch tidak berubah.
- Belum diuji: impor kedua format ke SiAdu.
