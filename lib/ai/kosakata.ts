/** Data kosakata untuk prompt dan QC. Hanya dipakai CLI, karena sumbernya tidak ikut deploy. */
export type Calon = { kata: string; kelas: string; freq: number; tingkat: 'mudah' | 'sedang' | 'sulit'; arti: string; kunci: string[]; semua: string[] };

export type Kosakata = {
  sinonim: Calon[];
  antonim: Calon[];
  lema: ReadonlySet<string>;
  makna: Record<string, string>;
  petaSinonim: Map<string, Calon>;
  petaAntonim: Map<string, Calon>;
};

export type DataKosakata = { sinonim: Calon[]; antonim: Calon[]; lema: string[]; makna: Record<string, string> };

export function susunKosakata(d: DataKosakata): Kosakata {
  return {
    sinonim: d.sinonim,
    antonim: d.antonim,
    lema: new Set(d.lema),
    makna: d.makna,
    petaSinonim: new Map(d.sinonim.map((x) => [x.kata, x])),
    petaAntonim: new Map(d.antonim.map((x) => [x.kata, x])),
  };
}

const kecil = (t: string) => t.toLowerCase().trim();

/** Kata muncul pada makna secara positif. "tidak ramai" pada makna lengang tidak berarti ramai adalah sinonimnya. */
function adaKataPositif(teks: string, kata: string): boolean {
  const pola = new RegExp(`(^|[^\\p{L}])${kata.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'gu');
  const t = kecil(teks);
  for (const m of t.matchAll(pola)) {
    const sebelum = t.slice(0, m.index + m[1].length);
    if (!/(tidak|bukan|belum|kurang|tanpa|lawan)\s+$/.test(sebelum)) return true;
  }
  return false;
}

/**
 * Dukungan kamus untuk kunci sinonim: kunci tercatat sebagai padanan, muncul pada makna kata uji,
 * atau kata uji muncul pada makna kunci. Null berarti kamus tidak mendukung.
 * Daftar `semua` berisi kata yang berkaitan dalam hubungan apa pun, termasuk lawan kata, jadi tidak dihitung sebagai dukungan.
 */
export function dukunganSinonim(k: Kosakata, kata: string, kunci: string): 'relasi' | 'makna' | null {
  const w = kecil(kata), j = kecil(kunci);
  if (k.petaSinonim.get(w)?.kunci.includes(j)) return 'relasi';
  if (k.makna[w] && adaKataPositif(k.makna[w], j)) return 'makna';
  if (k.makna[j] && adaKataPositif(k.makna[j], w)) return 'makna';
  return null;
}

export function dukunganAntonim(k: Kosakata, kata: string, kunci: string): 'relasi' | null {
  return k.petaAntonim.get(kecil(kata))?.kunci.includes(kecil(kunci)) ? 'relasi' : null;
}

/** Pengecoh yang ternyata benar menurut kamus membuat soal punya dua jawaban. */
export function pengecohDidukung(k: Kosakata, materi: 'sinonim' | 'antonim', kata: string, pengecoh: string): boolean {
  const w = kecil(kata), j = kecil(pengecoh);
  return materi === 'sinonim' ? dukunganSinonim(k, w, j) !== null : dukunganAntonim(k, w, j) !== null;
}

/** Pengecoh sinonim yang berkaitan makna menurut WordNet belum tentu salah, tetapi perlu dilihat penelaah. */
export function pengecohBerkaitan(k: Kosakata, kata: string, pengecoh: string): boolean {
  return !!k.petaSinonim.get(kecil(kata))?.semua.includes(kecil(pengecoh));
}
