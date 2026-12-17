import { kemiripan, kataUjiDipakai, normalisasi } from '../kemiripan';
import { polos } from '../richtext';
import type { Blok, Soal, Stimulus } from '../types';
import { dukunganAntonim, dukunganSinonim, pengecohBerkaitan, pengecohDidukung, type Kosakata } from './kosakata';

export const BATAS_MIRIP_FR = 0.5;
export const BATAS_MIRIP_BACAAN = 0.2;

export const teksBlok = (xs: Blok[]) => xs.map((b) => (b.t === 'p' ? polos(b.teks) : b.t === 'tabel' ? b.baris.flat().join(' ') : '')).join(' ');
const kata = (s: string) => normalisasi(s);

/** Kemiripan Jaccard 3 kata, dipakai antarsesama bacaan. */
export function kemiripanTeks(a: string, b: string): number {
  const g = (s: string) => { const w = kata(s); const h = new Set<string>(); for (let i = 0; i + 2 < w.length; i++) h.add(w.slice(i, i + 3).join(' ')); return h; };
  const A = g(a), B = g(b);
  if (!A.size || !B.size) return 0;
  let irisan = 0;
  for (const x of A) if (B.has(x)) irisan += 1;
  return irisan / (A.size + B.size - irisan);
}

/** Kata fungsi yang wajar muncul di mana saja, sehingga bukan petunjuk kunci. */
const KATA_FUNGSI = new Set('dengan mereka tersebut adalah karena sebelum sesudah setelah kepada terhadap sebagai antara sehingga menjadi setiap beberapa berikut tetapi apabila paling selama sedangkan daripada terdapat merupakan banyak sangat secara bahkan kemudian hingga namun penulis bacaan paragraf'.split(' '));

/** Kata bermakna dari soal yang hanya muncul di opsi kunci: petunjuk bagi peserta yang menebak. */
function kataKhas(s: Soal): string[] {
  const stem = new Set(kata(teksBlok(s.stem)).filter((w) => w.length >= 6 && !KATA_FUNGSI.has(w)));
  return [...new Set(kata(s.opsi[s.kunci]?.teks ?? '').filter((w) => stem.has(w) && s.opsi.every((o, i) => i === s.kunci || !kata(o.teks ?? '').includes(w))))];
}

/** Bentuk tidak baku yang sering muncul. Bukan pemeriksa EYD lengkap. */
const TIDAK_BAKU: Record<string, string> = {
  aktifitas: 'aktivitas', praktek: 'praktik', resiko: 'risiko', nasehat: 'nasihat', apotik: 'apotek', sistim: 'sistem', kwalitas: 'kualitas', kwantitas: 'kuantitas',
  analisa: 'analisis', hipotesa: 'hipotesis', merubah: 'mengubah', dirubah: 'diubah', perubah: 'pengubah', menyolok: 'mencolok', ijin: 'izin', jaman: 'zaman', standarisasi: 'standardisasi',
  kreatifitas: 'kreativitas', efektifitas: 'efektivitas', produktifitas: 'produktivitas', sekedar: 'sekadar', nampak: 'tampak', mensukseskan: 'menyukseskan', memperhatikan_: 'memperhatikan',
  rubah: 'ubah', ketimbang: 'daripada', gak: 'tidak', nggak: 'tidak', banget: 'sekali', karna: 'karena', tehnik: 'teknik', tehnologi: 'teknologi', ekstrim: 'ekstrem', obyek: 'objek', subyek: 'subjek', propinsi: 'provinsi',
};

export function cekEyd(teks: string): string[] {
  const m: string[] = [];
  if (/ {2,}/.test(teks)) m.push('ada spasi ganda');
  if (/\s[,.;:!?](\s|$)/.test(teks.replace(/\s:\s/g, ' ').replace(/\.{3,}/g, ''))) m.push('ada spasi sebelum tanda baca');
  if (/[,;:!?]{2,}/.test(teks)) m.push('ada tanda baca ganda');
  for (const w of kata(teks)) if (TIDAK_BAKU[w]) m.push(`kata tidak baku "${w}", seharusnya "${TIDAK_BAKU[w]}"`);
  return [...new Set(m)];
}

const hitungKata = (t: string) => t.split(/\s+/).filter(Boolean).length;
const RUJUK_HURUF = /\b(opsi|pilihan|jawaban)\s+[A-E]\b/;

export type KonteksQc = {
  kamus?: Kosakata;
  sidikFr?: ReadonlySet<number>;
  kataUjiFr?: ReadonlySet<number>;
};

export type HasilQc = { masalah: string[]; peringatan: string[] };

/** Pemeriksaan satu soal tanpa memanggil model. */
export function qcLokal(s: Soal, stim: Stimulus | undefined, k: KonteksQc = {}): HasilQc {
  const m: string[] = [];
  const w: string[] = [];
  const teksOpsi = s.opsi.map((o) => o.teks?.trim() ?? '');

  if (s.opsi.length !== 5) m.push(`opsi ${s.opsi.length}, seharusnya 5`);
  if (teksOpsi.some((t) => !t)) m.push('ada opsi kosong');
  if (new Set(teksOpsi.map((t) => t.toLowerCase())).size !== s.opsi.length) m.push('ada opsi kembar');
  if (s.kunci < 0 || s.kunci > 4) m.push('kunci di luar opsi');

  // Pembahasan
  const isiPembahasan = s.pembahasan.map((b) => (b.t === 'p' ? b.teks : '')).join('\n');
  if (!/\*\*Konsep:\*\*/.test(isiPembahasan)) m.push('pembahasan tanpa Konsep');
  if (!/\*\*(Langkah|Pembahasan|Penyelesaian):\*\*/.test(isiPembahasan)) m.push('pembahasan tanpa uraian Pembahasan');
  if (!/\*\*Jawaban:\*\*/.test(isiPembahasan)) m.push('pembahasan tanpa Jawaban');
  if (s.opsi.some((o, i) => i !== s.kunci && !o.alasan?.trim())) m.push('ada pengecoh tanpa alasan');
  const tanpaHuruf = isiPembahasan.split('\n').filter((l) => !/^[A-E]\. /.test(l) && !l.startsWith('**Jawaban:**')).join(' ');
  if (RUJUK_HURUF.test(tanpaHuruf)) m.push('pembahasan menyebut huruf opsi, padahal posisi opsi bisa berubah');
  if (s.opsi.some((o) => o.alasan && RUJUK_HURUF.test(o.alasan))) m.push('alasan pengecoh menyebut huruf opsi');

  // Kunci tertebak dari ciri permukaan
  const pj = teksOpsi.map((t) => t.length);
  const kj = pj[s.kunci] ?? 0;
  const lain = pj.filter((_, i) => i !== s.kunci);
  if (Math.max(...pj) > 20 && kj > Math.max(...lain) && kj > 1.5 * (lain.reduce((a, b) => a + b, 0) / 4)) m.push('kunci tertebak: opsi kunci jauh lebih panjang dari opsi lain');
  const khas = kataKhas(s);
  if (khas.length >= 2) m.push(`kunci tertebak: kata dari soal (${khas.slice(0, 3).join(', ')}) hanya muncul di opsi kunci`);
  else if (khas.length === 1) w.push(`kata "${khas[0]}" dari soal hanya muncul di opsi kunci`);

  // Sinonim dan Antonim
  if (s.materi === 'sinonim' || s.materi === 'antonim') {
    const uji = s.asal.kataUji ?? '';
    const kunci = teksOpsi[s.kunci]?.toLowerCase() ?? '';
    if (!uji) m.push('kata uji kosong');
    if (k.kataUjiFr && uji && kataUjiDipakai(uji, k.kataUjiFr)) m.push(`kata uji "${uji}" sudah dipakai FR`);
    if (uji && kunci.includes(uji)) m.push('kunci memuat kata uji');
    if (teksOpsi.some((t) => hitungKata(t) > 4)) m.push('opsi kosakata terlalu panjang');
    if (k.kamus) {
      if (uji && !k.kamus.lema.has(uji)) m.push(`kata uji "${uji}" tidak ada di KBBI`);
      if (s.materi === 'sinonim' && !dukunganSinonim(k.kamus, uji, kunci)) m.push(`kunci "${kunci}" tidak didukung makna KBBI untuk "${uji}"`);
      if (s.materi === 'antonim' && !dukunganAntonim(k.kamus, uji, kunci)) w.push(`kunci antonim "${kunci}" tidak tercatat di data KBBI, perlu dicek penelaah`);
      teksOpsi.forEach((t, i) => {
        if (i !== s.kunci && pengecohDidukung(k.kamus!, s.materi as 'sinonim' | 'antonim', uji, t)) m.push(`pengecoh "${t}" juga benar menurut KBBI`);
        else if (i !== s.kunci && s.materi === 'sinonim' && pengecohBerkaitan(k.kamus!, uji, t)) w.push(`pengecoh "${t}" berkaitan makna dengan "${uji}" menurut WordNet`);
        if (hitungKata(t) === 1 && !k.kamus!.lema.has(t.toLowerCase())) w.push(`opsi "${t}" tidak ditemukan sebagai lema KBBI`);
      });
    }
  }

  // Analogi
  if (s.materi === 'analogi') {
    const baris = s.stem.length > 1 && s.stem[1].t === 'p' ? s.stem[1].teks : '';
    if (!s.asal.hubungan) m.push('jenis hubungan analogi kosong');
    const dua = teksOpsi.every((t) => / : /.test(t));
    if (s.submateri === 'lengkapi-pasangan') {
      if (!/^[^:=]+ : [^:=]+ = [^:=]+ : \.\.\.$/.test(baris)) m.push('bentuk stem lengkapi pasangan harus "A : B = C : ..."');
      if (teksOpsi.some((t) => t.includes(':'))) m.push('opsi lengkapi pasangan harus satu kata atau frasa');
    } else if (s.submateri === 'pilih-pasangan') {
      if (!/^[^:=]+ : [^:=]+ = \.\.\.$/.test(baris)) m.push('bentuk stem pilih pasangan harus "A : B = ..."');
      if (!dua) m.push('opsi pilih pasangan harus berbentuk "X : Y"');
    } else m.push('submateri analogi tidak dikenal');
  }

  // Bacaan
  if (s.materi === 'bacaan') {
    if (!stim) m.push('soal bacaan tanpa teks bacaan');
    else {
      const par = stim.isi.filter((b) => b.t === 'p' && /^\d+\) /.test(b.teks));
      const jml = hitungKata(teksBlok(par));
      if (s.submateri === 'bacaan-pendek' && (jml < 200 || jml > 320)) m.push(`bacaan pendek ${jml} kata, seharusnya sekitar 250`);
      if (s.submateri === 'bacaan-panjang') {
        if (jml < 760 || jml > 960) m.push(`bacaan panjang ${jml} kata, seharusnya sekitar 860`);
        if (par.length < 18 || par.length > 22) m.push(`bacaan panjang ${par.length} paragraf, seharusnya sekitar 20`);
      }
      if (k.sidikFr && kemiripan(teksBlok(stim.isi), k.sidikFr) > BATAS_MIRIP_FR) m.push('bacaan terlalu mirip FR');
    }
    if (!s.submateri) m.push('submateri bacaan kosong');
  }

  // Kemiripan FR dan bahasa
  const isi = `${teksBlok(s.stem)} ${teksOpsi.join(' ')}`;
  if (k.sidikFr && kemiripan(isi, k.sidikFr) > BATAS_MIRIP_FR) m.push('soal terlalu mirip FR');
  for (const x of cekEyd(`${teksBlok(s.stem)} ${teksOpsi.join(' ')} ${isiPembahasan.replace(/\*\*/g, '')}`)) w.push(`EYD: ${x}`);

  return { masalah: m, peringatan: w };
}

export const BATAS_KUNCI_TERPANJANG = 0.4;

export function kunciTerpanjang(s: Pick<Soal, 'opsi' | 'kunci'>): boolean {
  const pj = s.opsi.map((o) => (o.teks ?? '').length);
  return pj[s.kunci] === Math.max(...pj);
}

/** Pemeriksaan antarsoal: kata uji, pasangan analogi, tema bacaan, dan pola kunci pada satu bacaan. */
export function qcAntarSoal(semua: Soal[], stimulus: Record<string, Stimulus>): Map<string, string[]> {
  const hasil = new Map<string, string[]>();
  const tambah = (id: string, x: string) => hasil.set(id, [...(hasil.get(id) ?? []), x]);
  const pakaiKata = new Map<string, string>();
  const pakaiPasangan = new Map<string, string>();
  for (const s of semua) {
    if (s.status === 'ditolak') continue;
    if ((s.materi === 'sinonim' || s.materi === 'antonim') && s.asal.kataUji) {
      const ada = pakaiKata.get(s.asal.kataUji);
      if (ada) tambah(s.id, `kata uji "${s.asal.kataUji}" sudah dipakai soal ${ada}`);
      else pakaiKata.set(s.asal.kataUji, s.id);
    }
    if (s.materi === 'analogi' && s.stem[1]?.t === 'p') {
      const pasangan = s.stem[1].teks.split('=')[0].toLowerCase().replace(/\s+/g, ' ').trim();
      const ada = pakaiPasangan.get(pasangan);
      if (ada) tambah(s.id, `pasangan "${pasangan}" sudah dipakai soal ${ada}`);
      else pakaiPasangan.set(pasangan, s.id);
    }
  }
  // Bila kunci hampir selalu opsi terpanjang, peserta bisa menjawab tanpa membaca. Pada FR angkanya 40%.
  const perTeks = new Map<string, Soal[]>();
  for (const s of semua) if (s.stimulusId && s.status !== 'ditolak') perTeks.set(s.stimulusId, [...(perTeks.get(s.stimulusId) ?? []), s]);
  for (const xs of perTeks.values()) {
    const n = xs.filter(kunciTerpanjang).length;
    if (n / xs.length > BATAS_KUNCI_TERPANJANG) for (const s of xs) tambah(s.id, `kunci menjadi opsi terpanjang pada ${n} dari ${xs.length} soal bacaan`);
  }
  const bacaan = Object.values(stimulus);
  for (let i = 0; i < bacaan.length; i++) {
    for (let j = 0; j < i; j++) {
      const skor = kemiripanTeks(teksBlok(bacaan[i].isi), teksBlok(bacaan[j].isi));
      if (skor > BATAS_MIRIP_BACAAN) {
        for (const s of semua) if (s.stimulusId === bacaan[i].id) tambah(s.id, `bacaan mirip dengan "${bacaan[j].judul ?? bacaan[j].id}" (${Math.round(skor * 100)}%)`);
      }
    }
  }
  return hasil;
}

/** Jawaban penjawab buta dibandingkan dengan huruf kunci. */
export function cocokPenjawab(s: Soal, huruf: string): boolean {
  return huruf.toUpperCase().replace(/[^A-E]/g, '').charAt(0) === 'ABCDE'[s.kunci];
}
