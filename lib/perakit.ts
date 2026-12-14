import { tataPembahasan } from './ai/skema';
import { bagianPaket, BLUEPRINT, kuotaSubmateri, type Kuota } from './blueprint';
import { kemiripan } from './kemiripan';
import { hashTeks, rng } from './rng';
import type { Batch, KodeSubtes, LaporanBatch, Paket, Pengaturan, Soal, Stimulus, Tingkat } from './types';
import { buatDariFamili, type Famili } from './variasi/dasar';

export const BATAS_KEMIRIPAN_FR = 0.5;
const TINGKAT: Tingkat[] = ['mudah', 'sedang', 'sulit'];

export type SumberStok = {
  famili: Famili[];
  /** Soal AI yang sudah disetujui. */
  ai: Soal[];
  stimulus: Record<string, Stimulus>;
  /** Himpunan sidik FR; kosong berarti cek kemiripan dilewati. */
  sidikFr?: ReadonlySet<number>;
};

export const teksSoal = (s: Pick<Soal, 'stem' | 'opsi'>) =>
  s.stem.map((b) => (b.t === 'p' ? b.teks : b.t === 'tabel' ? b.baris.flat().join(' ') : '')).join(' ') + ' ' + s.opsi.map((o) => (o.teks && o.teks.length > 1 ? o.teks : '')).join(' ');

/** Membagi kuota ke tiap tingkat sesuai persen, jumlahnya tetap sama dengan kuota. */
export function bagiTingkat(jumlah: number, persen: Record<Tingkat, number>): Tingkat[] {
  const total = TINGKAT.reduce((n, t) => n + persen[t], 0) || 100;
  const dasar = TINGKAT.map((t) => (jumlah * persen[t]) / total);
  const bulat = dasar.map(Math.floor);
  const sisa = jumlah - bulat.reduce((a, b) => a + b, 0);
  const urut = dasar.map((v, i) => ({ i, f: v - bulat[i] })).sort((a, b) => b.f - a.f);
  for (let k = 0; k < sisa; k++) bulat[urut[k % 3].i] += 1;
  return TINGKAT.flatMap((t, i) => Array.from({ length: bulat[i] }, () => t));
}

function posisiKunciBerikut(hitung: number[], r: ReturnType<typeof rng>): number {
  const min = Math.min(...hitung);
  const calon = hitung.map((n, i) => (n === min ? i : -1)).filter((i) => i >= 0);
  return r.pick(calon);
}

type Keadaan = {
  sidikTerpakai: Set<string>;
  aiTerpakai: Set<string>;
  stimulusTerpakai: Set<string>;
  /** Kata uji dan kunci kosakata pada paket yang sedang dirakit. */
  kataPaket: Set<string>;
  /** Tema soal variasi (misalnya pernyataan pada silogisme kondisional) pada paket yang sedang dirakit. */
  temaPaket?: Set<string>;
  sumber: SumberStok;
};

/**
 * Telaah 14 Desember 2026: dua soal silogisme kondisional bertema sama dalam satu paket saling membocorkan jawaban
 * (kesimpulan sah satu soal muncul sebagai kesimpulan soal lain). Tema dibaca dari `asal.bukti.tema`.
 */
export function temaSoal(s: Pick<Soal, 'asal'>): string[] {
  const tema = (s.asal.bukti as { tema?: unknown } | undefined)?.tema;
  const hasil: string[] = [];
  const kumpul = (x: unknown) => {
    if (typeof x === 'string') hasil.push(x.trim().toLowerCase());
    else if (Array.isArray(x)) x.forEach(kumpul);
  };
  kumpul(tema);
  return hasil;
}
const temaBentrok = (s: Soal, terpakai?: ReadonlySet<string>) => !!terpakai?.size && temaSoal(s).some((t) => terpakai.has(t));

const kunciKata = (s: Soal) => (s.opsi[s.kunci]?.teks ?? '').trim().toLowerCase();

const rapiPasangan = (t: string) => t.trim().toLowerCase().replace(/\s+/g, ' ');
const pasanganStem = (s: Soal) => (s.materi === 'analogi' && s.stem[1]?.t === 'p' ? rapiPasangan(s.stem[1].teks.split('=')[0]) : '');
const pasanganOpsi = (s: Soal) => (s.materi === 'analogi' ? s.opsi.map((o) => rapiPasangan(o.teks ?? '')).filter((t) => t.includes(' : ')) : []);

/**
 * Soal KONKRET berkunci abstrak dan ABSTRAK berkunci konkret tidak boleh satu paket, karena saling membocorkan.
 * Pasangan pada soal analogi juga tidak boleh muncul lagi sebagai opsi soal analogi lain dalam paket yang sama.
 */
function kataBentrok(s: Soal, terpakai: ReadonlySet<string>): boolean {
  if (s.asal.kataUji && (terpakai.has(s.asal.kataUji) || terpakai.has(kunciKata(s)))) return true;
  // Telaah ulang 11 Desember 2026: dua soal analogi berkunci sama dalam satu paket saling membocorkan jawaban.
  if (s.materi === 'analogi' && terpakai.has(`kunci-analogi:${kunciKata(s)}`)) return true;
  const stem = pasanganStem(s);
  return (!!stem && terpakai.has(`opsi:${stem}`)) || pasanganOpsi(s).some((x) => terpakai.has(`stem:${x}`));
}

function catatKata(s: Soal, terpakai: Set<string>) {
  if (s.asal.kataUji) {
    terpakai.add(s.asal.kataUji);
    terpakai.add(kunciKata(s));
  }
  if (s.materi === 'analogi') terpakai.add(`kunci-analogi:${kunciKata(s)}`);
  const stem = pasanganStem(s);
  if (stem) terpakai.add(`stem:${stem}`);
  for (const x of pasanganOpsi(s)) terpakai.add(`opsi:${x}`);
}

/** Soal variasi atau figural untuk satu slot. Kunci selalu diperiksa ulang sebelum dipakai. */
export function soalDariFamili(daftar: Famili[], seedDasar: string, t: Tingkat, posisi: number, k: Pick<Keadaan, 'sidikTerpakai' | 'sumber' | 'temaPaket'>): Soal | null {
  const r = rng(seedDasar + '|famili');
  const coba = (kelompok: Famili[], awal: number, akhir: number) => {
    if (!kelompok.length) return null;
    const urut = r.shuffle(kelompok);
    for (let i = awal; i < akhir; i++) {
      const f = urut[i % urut.length];
      const s = buatDariFamili(f, `${seedDasar}/${i}`, tingkatTerdekat(f, t), posisi);
      if (!s || k.sidikTerpakai.has(s.sidik)) continue;
      if (temaBentrok(s, k.temaPaket)) continue;
      if (f.periksa(s) !== null) continue;
      if (k.sumber.sidikFr?.size && kemiripan(teksSoal(s), k.sumber.sidikFr) > BATAS_KEMIRIPAN_FR) continue;
      return s;
    }
    return null;
  };
  // Saat famili setingkat habis, soal diambil dari tingkat terdekat. Label soal tetap mengikuti tingkat aslinya.
  return coba(daftar.filter((f) => f.tingkat.includes(t)), 0, 60) ?? coba(daftar.filter((f) => !f.tingkat.includes(t)), 60, 100);
}

function tingkatTerdekat(f: Famili, t: Tingkat): Tingkat {
  if (f.tingkat.includes(t)) return t;
  return t === 'sulit' ? f.tingkat[f.tingkat.length - 1] : f.tingkat[0];
}

function pasangOpsi(s: Soal, posisi: number, r: ReturnType<typeof rng>): Soal {
  // Kunci soal AI dipindah ke posisi yang dibutuhkan agar sebaran kunci tetap rata.
  const lain = r.shuffle(s.opsi.filter((_, i) => i !== s.kunci));
  const opsi = [...lain.slice(0, posisi), s.opsi[s.kunci], ...lain.slice(posisi)];
  // Baris yang menyebut huruf opsi harus ikut berubah, kalau tidak pembahasan menunjuk opsi yang salah.
  return { ...s, opsi, kunci: posisi, pembahasan: tataPembahasan({ pembahasan: s.pembahasan, opsi, kunci: posisi }) };
}

function isiKuota(q: Kuota, seed: string, tingkat: Tingkat[], hitungKunci: number[], k: Keadaan, kurang: LaporanBatch['kurang']): Soal[] {
  const hasil: Soal[] = [];
  const r = rng(seed + '|kuota');
  if (q.sumber === 'ai') {
    const stok = k.sumber.ai.filter((s) => s.subtes === q.subtes && s.materi === q.materi && (!q.submateri || s.submateri === q.submateri) && !k.aiTerpakai.has(s.id) && !k.sidikTerpakai.has(s.sidik));
    if (q.materi === 'bacaan') {
      // Satu bacaan dipakai utuh. Bacaan yang belum terpakai dipilih sampai kuota terpenuhi.
      const perStimulus = new Map<string, Soal[]>();
      for (const s of stok) if (s.stimulusId && !k.stimulusTerpakai.has(s.stimulusId)) perStimulus.set(s.stimulusId, [...(perStimulus.get(s.stimulusId) ?? []), s]);
      for (const id of r.shuffle([...perStimulus.keys()])) {
        const anggota = perStimulus.get(id)!;
        if (hasil.length + anggota.length > q.soal) continue;
        for (const s of anggota) {
          const posisi = posisiKunciBerikut(hitungKunci, r);
          hasil.push(pasangOpsi(s, posisi, r));
          hitungKunci[posisi] += 1;
          k.aiTerpakai.add(s.id);
          k.sidikTerpakai.add(s.sidik);
        }
        k.stimulusTerpakai.add(id);
        if (hasil.length === q.soal) break;
      }
    } else {
      const perTingkat = new Map<Tingkat, Soal[]>(TINGKAT.map((t) => [t, r.shuffle(stok.filter((s) => s.tingkat === t))]));
      for (const t of tingkat) {
        const antre = perTingkat.get(t)!;
        const semuaSisa = TINGKAT.flatMap((x) => perTingkat.get(x)!);
        // Tingkat yang sama lebih diutamakan, lalu tingkat lain, dan soal yang bentrok hanya dipakai bila tidak ada pilihan.
        const s = antre.find((x) => !kataBentrok(x, k.kataPaket)) ?? semuaSisa.find((x) => !kataBentrok(x, k.kataPaket)) ?? semuaSisa[0];
        if (!s) continue;
        for (const lain of perTingkat.values()) { const i = lain.indexOf(s); if (i >= 0) lain.splice(i, 1); }
        const posisi = posisiKunciBerikut(hitungKunci, r);
        hasil.push(pasangOpsi(s, posisi, r));
        hitungKunci[posisi] += 1;
        k.aiTerpakai.add(s.id);
        k.sidikTerpakai.add(s.sidik);
        catatKata(s, k.kataPaket);
      }
    }
  } else {
    const daftar = k.sumber.famili.filter((f) => f.subtes === q.subtes && f.materi === q.materi && (!q.submateri || f.submateri === q.submateri));
    tingkat.forEach((t, i) => {
      const posisi = posisiKunciBerikut(hitungKunci, r);
      const s = soalDariFamili(daftar, `${seed}/${i}`, t, posisi, k);
      if (!s) return;
      hasil.push(s);
      hitungKunci[posisi] += 1;
      k.sidikTerpakai.add(s.sidik);
      for (const x of temaSoal(s)) k.temaPaket?.add(x);
    });
  }
  if (hasil.length < q.soal) kurang.push({ subtes: q.subtes, materi: q.materi, submateri: q.submateri, butuh: q.soal, dapat: hasil.length });
  return hasil;
}

const sekelompok = (f: Famili, s: Pick<Soal, 'subtes' | 'materi' | 'submateri'>) => f.subtes === s.subtes && f.materi === s.materi && f.submateri === s.submateri;

function familiPengganti(s: Soal, dipakai: ReadonlySet<string>, sumber: SumberStok) {
  return sumber.famili.filter((f) => sekelompok(f, s) && (!f.sekaliPerPaket || !dipakai.has(f.id)));
}

/**
 * Batas kemunculan satu famili dalam satu paket. Famili bertanda sekaliPerPaket hanya boleh sekali.
 * Famili lain dibagi serata mungkin: banyak soal pada submateri itu dibagi banyak familinya, dibulatkan ke atas.
 */
function batasFamili(f: Famili, banyakSoal: number, banyakFamili: number) {
  return f.sekaliPerPaket ? 1 : Math.max(1, Math.ceil(banyakSoal / Math.max(1, banyakFamili)));
}

/**
 * Hasil QC 1: soal dengan pola penyelesaian yang sama tidak boleh menumpuk dalam satu paket.
 * Setelah penomoran, kemunculan awal dipertahankan dan kelebihannya diganti dengan famili lain dari submateri,
 * tingkat, dan posisi kunci yang sama, tanpa menggeser nomor lain.
 */
function variasikanPola(paket: Paket[], soal: Record<string, Soal>, keadaan: Keadaan, catatan: string[]) {
  const peta = new Map(keadaan.sumber.famili.map((f) => [f.id, f]));
  for (const pk of paket) {
    for (const sub of ['kuantitatif', 'penalaran'] as const) {
      const ids = pk.soal[sub];
      const kelompok = new Map<string, string[]>();
      for (const id of ids) {
        const s = soal[id];
        if (!s.asal.famili || !peta.has(s.asal.famili)) continue;
        const kunci = `${s.materi}/${s.submateri ?? '-'}`;
        kelompok.set(kunci, [...(kelompok.get(kunci) ?? []), id]);
      }
      for (const anggota of kelompok.values()) {
        const calon = keadaan.sumber.famili.filter((f) => sekelompok(f, soal[anggota[0]]));
        const batas = (f: Famili) => batasFamili(f, anggota.length, calon.length);
        const famili = (id: string) => peta.get(soal[id].asal.famili!)!;
        const hitung = () => {
          const m = new Map<string, number>();
          for (const id of anggota) m.set(famili(id).id, (m.get(famili(id).id) ?? 0) + 1);
          return m;
        };
        const buat = (g: Famili, s: Soal, tanda: string) => {
          // Tema soal lain dalam paket tidak boleh dipakai ulang oleh pengganti.
          const temaPaket = new Set(ids.filter((x) => soal[x] !== s).flatMap((x) => temaSoal(soal[x])));
          const baru = soalDariFamili([g], `${s.asal.seed}|variasi-paket/${tanda}`, s.tingkat, s.kunci, { ...keadaan, temaPaket });
          if (baru) keadaan.sidikTerpakai.add(baru.sidik);
          return baru;
        };
        const gagal = new Set<string>();
        for (let putaran = 0; putaran < anggota.length * 2; putaran++) {
          const total = hitung();
          const n = (g: Famili) => total.get(g.id) ?? 0;
          // Kelebihan diambil dari kemunculan paling akhir, jadi nomor awal tetap.
          const id = [...anggota].reverse().find((x) => !gagal.has(x) && n(famili(x)) > batas(famili(x)));
          if (!id) break;
          const lama = soal[id], f = famili(id);
          // Pengganti langsung: famili lain yang masih di bawah batas dan mendukung tingkat soal lama.
          const longgar = calon.filter((g) => g.id !== f.id && n(g) < batas(g) && g.tingkat.includes(lama.tingkat))
            .sort((a, b) => n(a) - n(b));
          const langsung = longgar.reduce<Soal | null>((hasil, g) => hasil ?? buat(g, lama, g.id), null);
          if (langsung) {
            soal[id] = { ...langsung, id };
            continue;
          }
          // Pengganti berantai: soal lain berfamili h pindah ke famili g yang kosong, lalu h dipakai di nomor ini.
          // Label tingkat kedua soal tetap benar karena setiap famili hanya dipakai pada tingkat yang didukungnya.
          let berhasil = false;
          for (const h of calon) {
            if (berhasil) break;
            if (h.id === f.id || !h.tingkat.includes(lama.tingkat) || n(h) === 0) continue;
            for (const y of [...anggota].reverse()) {
              if (berhasil) break;
              if (y === id || famili(y).id !== h.id) continue;
              const g = calon.filter((x) => x.id !== f.id && x.id !== h.id && n(x) < batas(x) && x.tingkat.includes(soal[y].tingkat))
                .sort((a, b) => n(a) - n(b))[0];
              if (!g) continue;
              const sy = buat(g, soal[y], `${g.id}/rantai`);
              const sx = sy ? buat(h, lama, `${h.id}/rantai`) : null;
              if (!sy || !sx) continue;
              soal[y] = { ...sy, id: y };
              soal[id] = { ...sx, id };
              berhasil = true;
            }
          }
          if (!berhasil) {
            gagal.add(id);
            if (f.sekaliPerPaket) catatan.push(`${id} memakai pola yang sama karena stok variasi ${lama.submateri ?? lama.materi} terbatas.`);
          }
        }
      }
    }
  }
}

export function buatBatch(pengaturan: Pengaturan, sumber: SumberStok, waktu = new Date().toISOString()): Batch {
  const kurang: LaporanBatch['kurang'] = [];
  const catatan: string[] = [];
  const soal: Record<string, Soal> = {};
  const stimulus: Record<string, Stimulus> = {};
  const paket: Paket[] = [];
  const keadaan: Keadaan = { sidikTerpakai: new Set(), aiTerpakai: new Set(), stimulusTerpakai: new Set(), kataPaket: new Set(), temaPaket: new Set(), sumber };
  let nomorPaket = 0;

  // Semua bagian memakai keadaan yang sama, jadi soal tryout tidak terulang di latol.
  for (const bagian of bagianPaket(pengaturan)) {
    const kuota = kuotaSubmateri(bagian.profil === pengaturan.profil ? pengaturan : { profil: bagian.profil });
    const kuotaKecil = !!BLUEPRINT.profil.find((x) => x.kode === bagian.profil)?.kuota;
    for (let n = 1; n <= bagian.jumlah; n++) {
      const idPaket = `${bagian.awalan}${n}`;
      nomorPaket += 1;
      keadaan.kataPaket.clear();
      keadaan.temaPaket?.clear();
      const isi: Record<KodeSubtes, string[]> = { verbal: [], kuantitatif: [], penalaran: [] };
      for (const sub of BLUEPRINT.subtes) {
        const hitungKunci = [0, 0, 0, 0, 0];
        const perMateri = new Map<string, Soal[]>();
        const kuotaSubtes = kuota.filter((x) => x.subtes === sub.kode);
        // Kuota kecil selalu jatuh ke tingkat sedang bila dibagi per submateri, jadi profil berkuota kecil membagi tingkat per subtes.
        const antreTingkat = kuotaKecil
          ? rng(`${pengaturan.seed}/${idPaket}/${sub.kode}|tingkat`).shuffle(bagiTingkat(kuotaSubtes.reduce((n, x) => n + x.soal, 0), pengaturan.tingkat))
          : [];
        for (const q of kuotaSubtes) {
          const seed = `${pengaturan.seed}/${idPaket}/${q.subtes}/${q.materi}/${q.submateri ?? '-'}`;
          const tingkat = kuotaKecil ? antreTingkat.splice(0, q.soal) : rng(seed + '|tingkat').shuffle(bagiTingkat(q.soal, pengaturan.tingkat));
          const hasil = isiKuota(q, seed, tingkat, hitungKunci, keadaan, kurang);
          perMateri.set(q.materi, [...(perMateri.get(q.materi) ?? []), ...hasil]);
        }
        let nomor = 0;
        for (const m of sub.materi) {
          const daftar = perMateri.get(m.kode) ?? [];
          // Submateri dicampur di dalam materi, kecuali materi yang FR-nya berurutan per bagian.
          const urut = ['silogisme', 'bacaan', 'analogi'].includes(m.kode) ? daftar : rng(`${pengaturan.seed}/${idPaket}/${m.kode}|acak`).shuffle(daftar);
          for (const s of urut) {
            nomor += 1;
            const id = `${idPaket}-${sub.kode[0].toUpperCase()}${nomor}`;
            soal[id] = { ...s, id };
            isi[sub.kode].push(id);
            if (s.stimulusId && sumber.stimulus[s.stimulusId]) stimulus[s.stimulusId] = sumber.stimulus[s.stimulusId];
          }
        }
      }
      paket.push({ id: idPaket, nomor: nomorPaket, soal: isi, profil: bagian.profil, ...(bagian.nama ? { nama: `${bagian.nama} ${n}` } : {}) });
    }
  }
  variasikanPola(paket, soal, keadaan, catatan);

  return {
    id: hashTeks(`${pengaturan.seed}|${pengaturan.jumlahPaket}|${pengaturan.profil}|${waktu}`).slice(0, 10),
    dibuat: waktu,
    versi: BLUEPRINT.versi,
    pengaturan,
    paket,
    soal,
    stimulus,
    laporan: { kurang, catatan },
  };
}

export type HasilGanti = { ok: true; soal: Soal } | { ok: false; alasan: string };

/** Mengganti satu nomor dengan soal lain dari submateri dan tingkat yang sama, tanpa kembar di batch. */
export function gantiSoal(batch: Batch, id: string, sumber: SumberStok, percobaan = 1): HasilGanti {
  const lama = batch.soal[id];
  if (!lama) return { ok: false, alasan: 'Soal tidak ditemukan.' };
  if (lama.stimulusId && lama.materi === 'bacaan') return { ok: false, alasan: 'Soal bacaan tidak bisa diganti satu per satu karena bacaan dipakai utuh.' };
  const sidikTerpakai = new Set(Object.values(batch.soal).map((s) => s.sidik));
  const paket = batch.paket.find((p) => p.soal[lama.subtes].includes(id));
  const rekan = (paket?.soal[lama.subtes] ?? []).filter((x) => x !== id).map((x) => batch.soal[x]);
  if (lama.sumber === 'ai') {
    const stok = sumber.ai.filter((s) => s.subtes === lama.subtes && s.materi === lama.materi && s.submateri === lama.submateri && !sidikTerpakai.has(s.sidik));
    // Kata pada nomor yang diganti tidak dihitung, karena soalnya akan keluar dari paket.
    const terpakai = new Set<string>();
    for (const s of rekan) catatKata(s, terpakai);
    const aman = stok.filter((s) => !kataBentrok(s, terpakai));
    const sama = aman.filter((s) => s.tingkat === lama.tingkat);
    const r = rng(`${id}|ganti|${percobaan}`);
    const pilih = sama.length ? r.pick(sama) : aman.length ? r.pick(aman) : stok.length ? r.pick(stok) : null;
    if (!pilih) return { ok: false, alasan: 'Stok soal untuk submateri ini sudah habis.' };
    return { ok: true, soal: { ...pasangOpsi(pilih, lama.kunci, r), id } };
  }
  const daftar = familiPengganti(lama, new Set(rekan.flatMap((s) => s.asal.famili ?? [])), sumber);
  // Famili yang sudah mencapai batasnya di paket ini baru dipakai bila tidak ada pilihan lain.
  const serekan = rekan.filter((s) => s.materi === lama.materi && s.submateri === lama.submateri);
  const semua = sumber.famili.filter((f) => sekelompok(f, lama));
  const longgar = daftar.filter((f) => serekan.filter((s) => s.asal.famili === f.id).length < batasFamili(f, serekan.length + 1, semua.length));
  const seedGanti = `ganti/${id}/${percobaan}/${lama.sidik}`;
  const temaPaket = new Set(rekan.flatMap(temaSoal));
  const s = soalDariFamili(longgar, seedGanti, lama.tingkat, lama.kunci, { sidikTerpakai, sumber, temaPaket })
    ?? soalDariFamili(daftar, seedGanti, lama.tingkat, lama.kunci, { sidikTerpakai, sumber, temaPaket });
  if (!s) return { ok: false, alasan: 'Tidak ditemukan soal pengganti yang lolos pemeriksaan.' };
  return { ok: true, soal: { ...s, id } };
}

/** Audit batch: dipakai panel mutu, CLI, dan verifikasi. */
export function auditBatch(b: Batch) {
  const sidik = new Map<string, string>();
  const kembar: string[] = [];
  for (const s of Object.values(b.soal)) {
    if (sidik.has(s.sidik)) kembar.push(`${sidik.get(s.sidik)} = ${s.id}`);
    sidik.set(s.sidik, s.id);
  }
  const perPaket = b.paket.map((p) => {
    const kunci: Record<KodeSubtes, number[]> = { verbal: [0, 0, 0, 0, 0], kuantitatif: [0, 0, 0, 0, 0], penalaran: [0, 0, 0, 0, 0] };
    for (const sub of BLUEPRINT.subtes) for (const id of p.soal[sub.kode]) kunci[sub.kode][b.soal[id].kunci] += 1;
    return { id: p.id, jumlah: BLUEPRINT.subtes.map((sub) => p.soal[sub.kode].length), kunci };
  });
  return { jumlahSoal: Object.keys(b.soal).length, kembar, perPaket, kurang: b.laporan.kurang };
}
