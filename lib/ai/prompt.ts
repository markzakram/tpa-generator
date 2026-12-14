import { polos } from '../richtext';
import type { Blok, Soal, Tingkat } from '../types';
import type { Calon } from './kosakata';

/** Bagian tetap prompt, ditaruh di awal agar bisa di-cache. */
export const SISTEM = `Anda penulis soal Tes Potensi Akademik (TPA) Bappenas untuk tim akademik JagoTPA. Tugas Anda menulis soal subtes Verbal yang baru dan orisinal.

Aturan umum:
1. Orisinal. Jangan menyalin atau menyadur soal TPA yang sudah beredar, buku latihan, atau artikel yang ada.
2. Bahasa Indonesia baku sesuai EYD V dan KBBI. Kata slang dan kasar tidak dipakai.
3. Setiap soal tepat satu jawaban benar yang bisa dipertanggungjawabkan.
4. Pengecoh berasal dari kekeliruan yang wajar, bukan pilihan yang jelas konyol. Setiap pengecoh punya alasan spesifik.
5. Opsi seimbang: panjang dan bentuknya sebanding, kelas katanya sama, dan kunci tidak boleh tertebak dari ciri permukaan.
6. Jangan menyebut huruf opsi di mana pun, karena posisi opsi akan diacak. Sebut opsi lewat katanya.
7. Tulis jawaban pada kolom "jawaban" dan empat pengecoh pada kolom "pengecoh".
8. Pembahasan berisi: konsep, kata_kunci, langkah, jebakan, dan cara_cepat. Kolom langkah berisi 2 sampai 3 paragraf penjelasan gaya FR (sekitar 90 sampai 170 kata): makna kata uji atau hubungan pasangan kata, mengapa jawaban paling tepat, mengapa pengecoh yang paling menjebak tidak tepat, lalu kalimat penutup "Jadi, ...". Setiap alasan pengecoh 1 sampai 2 kalimat lengkap yang menyebut makna opsi itu.

Materi:
- Sinonim: opsi berupa satu kata, sebagian boleh frasa pendek. Kunci harus sesuai makna KBBI. Pengecoh bisa berupa kata yang bentuknya mirip atau konteksnya berdekatan, tetapi maknanya berbeda. Pada konsep, tulis makna kata uji dan asal katanya bila relevan.
- Antonim: tepat satu opsi berlawanan makna. Paling banyak dua pengecoh bersinonim dengan kata uji. Pengecoh lainnya kata yang kelas dan tingkat keumumannya sama tetapi maknanya tidak berkerabat, sehingga kunci tidak terlihat sebagai satu-satunya yang berbeda.
- Analogi: bentuk "lengkapi-pasangan" memakai stem "A : B = C : ..." dengan opsi satu kata. Bentuk "pilih-pasangan" memakai stem "A : B = ..." dengan opsi "X : Y". Hubungan mencakup cabang ilmu dan objeknya, kelompok dan cirinya, kategori dan anggotanya, alat dan fungsinya, sebab dan akibat, kesamaan, serta lawan kata. Tepat satu opsi berbagi hubungan yang sama. Huruf kapital dipakai pada kata A dan B. Pada pilih-pasangan, setiap opsi harus pasangan yang wajar dengan hubungan yang jelas, hanya saja hubungannya berbeda dari soal, dan pasangan berurutan terbalik paling banyak satu. Pada lengkapi-pasangan, semua opsi satu kategori. Tidak boleh ada opsi yang bisa dicoret tanpa melihat pasangan pada soal.
- Bacaan: teks orisinal, faktanya masuk akal, dan pertanyaan bisa dijawab dari teks. Pengecoh salah karena salah cakupan, menambah informasi, sebab-akibat yang tidak didukung, atau salah rujukan. Bila teks tidak dibaca, semua opsi harus terasa sama masuk akalnya: pengecoh adalah pernyataan wajar yang kebetulan tidak didukung teks, bukan pernyataan yang jelas keliru. Pakai rincian khusus dalam teks, seperti temuan, urutan, angka, atau tokoh rekaan yang masuk akal, supaya jawaban tidak bisa diperoleh dari pengetahuan umum. Nama tokoh rekaan harus beragam, dan satu nama tidak dipakai lagi pada teks lain. Panjang opsi hampir sama, dan kunci paling banyak sepertiga kali menjadi opsi terpanjang dalam satu bacaan. Kunci tidak boleh selalu menjadi pernyataan yang paling moderat, dan kata mutlak seperti selalu, hanya, atau seluruh tidak boleh dipakai pada pengecoh saja.

Tingkat kesulitan:
- mudah: kata atau hubungan yang cukup dikenal, atau informasi tersurat.
- sedang: kata serapan atau istilah yang kurang umum, atau menghubungkan dua informasi.
- sulit: kata jarang atau ilmiah, hubungan yang lebih halus, atau penyimpulan.

Kembalikan hanya JSON sesuai skema.`;

export const PENJAWAB_SISTEM = 'Anda peserta tes yang teliti. Jawab setiap soal hanya dari soal dan bacaan yang diberikan. Pilih satu huruf. Isi "yakin" dengan false bila ada lebih dari satu jawaban yang masuk akal, bila tidak ada jawaban yang benar, atau bila soalnya ambigu.';

export type Butir = { materi: 'sinonim' | 'antonim' | 'analogi' | 'bacaan'; submateri?: string; tingkat: Tingkat; hubungan?: string };

export type Permintaan = {
  materi: Butir['materi'];
  submateri?: string;
  butir: Butir[];
  /** Calon kata uji beserta makna KBBI. */
  calon?: Calon[];
  /** Kata uji, pasangan, atau topik yang sudah dipakai. */
  hindari?: string[];
  bacaan?: { kata: number; paragraf?: number; topikSaran: string };
};

export const JENIS_HUBUNGAN = [
  'cabang ilmu dan objek kajiannya', 'kelompok dan cirinya', 'kategori dan anggotanya', 'alat dan fungsinya', 'pelaku dan alat kerjanya',
  'sebab dan akibat', 'bagian dan keseluruhan', 'bahan dan hasil olahannya', 'tempat dan kegiatannya', 'kesamaan makna', 'lawan makna', 'tingkatan intensitas',
];

export const JENIS_PERTANYAAN_PENDEK = ['detail', 'alasan', 'dampak', 'simpulan', 'lawan kata dalam konteks'];
export const JENIS_PERTANYAAN_PANJANG = ['topik', 'detail', 'fungsi bagian', 'parafrasa', 'makna kontekstual', 'sikap penulis', 'gagasan utama', 'kesesuaian isi', 'letak paragraf', 'simpulan'];

export const TOPIK_PENDEK = ['fisiologi tidur siang', 'cara kerja vaksin mRNA', 'pembentukan awan badai', 'daur ulang baterai litium', 'komunikasi kimiawi tumbuhan', 'mikroplastik di perairan', 'adaptasi hewan gurun', 'teknologi desalinasi air', 'navigasi burung migran', 'bioplastik dari rumput laut', 'gempa bumi dan likuefaksi', 'efek pulau panas perkotaan', 'fermentasi pada pembuatan tempe', 'pemutihan terumbu karang', 'pembentukan stalaktit di gua kapur', 'cara kerja sensor sidik jari', 'peran lebah dalam penyerbukan', 'pendinginan pasif pada bangunan', 'pemetaan dasar laut dengan sonar', 'hutan mangrove sebagai penahan abrasi', 'cara kerja panel surya', 'ingatan jangka pendek pada manusia', 'jamur mikoriza dan akar tanaman', 'pergerakan lempeng tektonik', 'pengawetan pangan dengan pengasapan', 'aliran lahar dingin pascaerupsi'];
export const TOPIK_PANJANG = ['etika dalam penulisan biografi', 'arsip keluarga sebagai sumber sejarah', 'seni merawat bahasa daerah', 'makna ruang publik di kota tua', 'perpustakaan keliling dan budaya baca', 'kritik sastra di era digital', 'tradisi lisan sebagai ingatan kolektif', 'museum dan cara kita mengenang', 'kerajinan tangan dan harga diri perajin', 'humor dalam kebudayaan Nusantara', 'musik tradisional di ruang modern', 'etos kerja dalam karya sastra', 'penerjemahan karya sastra asing', 'naskah kuno dan cara merawatnya', 'pasar rakyat sebagai ruang budaya', 'dongeng pengantar tidur dalam keluarga', 'arsitektur rumah adat dan iklim setempat', 'surat kabar lokal dan ingatan kota', 'batik dalam perubahan zaman', 'kuliner daerah sebagai identitas'];

const ringkasCalon = (c: Calon) => `- ${c.kata} [${c.kelas || '-'}; ${c.tingkat}]: ${c.arti.replace(/\s+/g, ' ').slice(0, 130)} | padanan tercatat: ${c.kunci.slice(0, 4).join(', ')}`;

/** Bagian tugas yang berubah pada setiap panggilan. */
export function promptTugas(r: Permintaan): string {
  const bagian: string[] = [`Tulis ${r.butir.length} soal materi ${r.materi}${r.submateri ? ` bentuk ${r.submateri}` : ''}.`];
  bagian.push(['Daftar soal, ikuti urutan dan tingkatnya:', ...r.butir.map((b, i) => `${i + 1}. materi ${b.materi}; submateri ${b.submateri ?? '(kosong)'}; tingkat ${b.tingkat}${b.hubungan ? `; jenis ${b.hubungan}` : ''}`)].join('\n'));
  if (r.calon?.length) {
    const istilah = r.materi === 'sinonim' ? 'sinonim' : 'antonim';
    bagian.push(`Pilih kata uji dari daftar berikut. Pilih kata yang pantas diujikan: istilah serapan, ilmiah, atau kata jarang yang tetap baku. Lewati kata daerah, kata yang terlalu umum, dan kata yang maknanya meragukan. Kunci harus sesuai makna KBBI atau padanan ${istilah} yang tercatat. Isi kolom kata_uji dengan huruf kecil.`);
    bagian.push(r.calon.map(ringkasCalon).join('\n'));
  }
  if (r.materi === 'antonim') bagian.push('Stok data antonim terbatas. Bila calon di atas kurang layak, Anda boleh memilih kata lain yang ada di KBBI, selama lawan katanya jelas dan tidak diperdebatkan.');
  if (r.materi === 'analogi') bagian.push('Pakai kata yang dikenal orang berpendidikan menengah, atau istilah ilmu yang umum. Isi kolom hubungan dengan jenis hubungannya.');
  if (r.bacaan) {
    bagian.push(`Tulis SATU teks bacaan orisinal sekitar ${r.bacaan.kata} kata${r.bacaan.paragraf ? `, terbagi ${r.bacaan.paragraf} paragraf pendek` : ''}. Topik yang disarankan: ${r.bacaan.topikSaran}. Semua soal di atas merujuk teks ini. Tulis paragraf tanpa nomor, karena nomor ditambahkan sistem. Sebut paragraf dengan nomor urutnya bila pertanyaan membutuhkannya. Untuk pertanyaan letak paragraf, opsi berupa daftar nomor paragraf, misalnya "Paragraf 3 dan 7". Isi kolom hubungan dengan jenis pertanyaannya.`);
  } else {
    bagian.push('Kolom bacaan diisi kosong karena soal ini tidak memakai bacaan.');
  }
  if (r.hindari?.length) bagian.push(`Jangan memakai kata uji, pasangan, atau topik berikut karena sudah dipakai: ${r.hindari.slice(0, 400).join('; ')}.`);
  return bagian.join('\n\n');
}

const teksBlok = (xs: Blok[]) => xs.map((b) => (b.t === 'p' ? polos(b.teks) : '')).filter(Boolean).join('\n');

/** Soal tanpa kunci, pembahasan, dan alasan pengecoh. */
export function promptPenjawab(isiBacaan: Blok[] | undefined, xs: Soal[]): string {
  const bagian: string[] = [];
  if (isiBacaan?.length) bagian.push(`Bacaan:\n${teksBlok(isiBacaan)}`);
  xs.forEach((s, i) => bagian.push(`Soal ${i + 1}:\n${teksBlok(s.stem)}\n${s.opsi.map((o, j) => `${'ABCDE'[j]}. ${o.teks}`).join('\n')}`));
  bagian.push('Isi jawaban setiap nomor. Kembalikan hanya JSON sesuai skema.');
  return bagian.join('\n\n');
}
