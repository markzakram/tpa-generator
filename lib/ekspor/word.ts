import type * as Docx from 'docx';
import { BLUEPRINT, menitSubtes, namaMateri, namaSubtes } from '../blueprint';
import { potong } from '../richtext';
import type { Batch, Blok, KodeSubtes, Paket, Soal, Stimulus } from '../types';
import { latexKeDocx } from './latex-docx';

export type Gambar = { data: Uint8Array; lebar: number; tinggi: number };
/** Mengubah SVG menjadi PNG. Browser memakai canvas, CLI memakai resvg. */
export type UbahSvg = (svg: string) => Promise<Gambar | null>;
export type IsiDokumen = 'soal' | 'soal-kunci' | 'pembahasan';

export const CATEGORY_SIADU = 'TPA Bappenas';
const HURUF = 'ABCDE';
const TINGKAT: Record<string, string> = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };

/**
 * Cara menulis rumus di Word SiAdu, dipilih pengguna (sama dengan UTBK Generator):
 * - 'equation': persamaan Word. Importir SiAdu mengubahnya menjadi $$LaTeX$$ saat input.
 * - 'latex': teks $$LaTeX$$ apa adanya, tanpa persamaan Word.
 * Di kedua cara, rumus yang isinya hanya angka ditulis sebagai teks biasa.
 */
export type CaraRumus = 'equation' | 'latex';
export const CARA_RUMUS: readonly CaraRumus[] = ['equation', 'latex'];

/** `siadu-equation/TO1/TO1-KUAN-siadu-equation.docx` atau `siadu-latex/TO1/TO1-KUAN-siadu-latex.docx`. */
export const berkasSiadu = (pk: Pick<Paket, 'id'>, subtes: KodeSubtes, cara: CaraRumus) => `siadu-${cara}/${pk.id}/${pk.id}-${subtes}-siadu-${cara}.docx`;

/**
 * Isi rumus yang hanya satu angka (36, -2, 2{,}5, 1.250, 40\%) sebagai teks biasa; rumus lain menghasilkan null.
 * Koma desimal selalu ditulis {,}. Koma biasa memisahkan daftar ("64, 73"), jadi daftar tetap menjadi rumus.
 */
export function angkaSaja(latex: string): string | null {
  const s = latex.trim();
  if (!/^[-−]?\s*\d+(?:(?:\.|\{\.\})\d{3})*(?:\{,\}\d+)?\s*(?:\\?%)?$/.test(s)) return null;
  return s.replace(/[{}\\\s]/g, '').replace('−', '-');
}

/** `siadu` hanya diisi untuk dokumen SiAdu. Naskah selalu memakai persamaan Word untuk semua rumus. */
type Opsi = { D: typeof Docx; svg: UbahSvg; siadu?: CaraRumus };

function runs(o: Opsi, teks: string, tebal = false): Docx.ParagraphChild[] {
  const { D } = o;
  const hasil: Docx.ParagraphChild[] = [];
  for (const p of potong(teks)) {
    if (p.t === 'teks') hasil.push(new D.TextRun({ text: p.s, bold: tebal || p.b, italics: p.i, strike: p.coret }));
    else if (p.t === 'math') {
      const angka = o.siadu ? angkaSaja(p.s) : null;
      if (angka !== null) hasil.push(new D.TextRun({ text: angka, bold: tebal }));
      else if (o.siadu === 'latex') hasil.push(new D.TextRun({ text: `$$${p.s}$$`, bold: tebal }));
      else hasil.push(new D.Math({ children: latexKeDocx(D, p.s) }));
    }
  }
  return hasil;
}

async function gambarRun(o: Opsi, svg: string, alt: string, maks = 420) {
  const g = await o.svg(svg);
  if (!g || !g.data.length || g.lebar < 1 || g.tinggi < 1) throw new Error(`Gambar gagal diekspor. ${alt}`);
  const skala = Math.min(1, maks / g.lebar);
  return new o.D.ImageRun({
    type: 'png',
    data: g.data,
    transformation: { width: Math.max(1, Math.round(g.lebar * skala)), height: Math.max(1, Math.round(g.tinggi * skala)) },
    altText: { name: alt, title: alt, description: alt },
  });
}

async function para(o: Opsi, teks: string, tebal = false) {
  return new o.D.Paragraph({ spacing: { after: 100 }, children: runs(o, teks, tebal) });
}

async function tabel(o: Opsi, baris: string[][], kepala = true) {
  const { D } = o;
  const lebar = Math.max(...baris.map((r) => r.length));
  const border = { style: D.BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
  return new D.Table({
    width: { size: 100, type: D.WidthType.PERCENTAGE },
    rows: await Promise.all(baris.map(async (r, i) => new D.TableRow({
      tableHeader: kepala && i === 0,
      children: await Promise.all(Array.from({ length: lebar }, async (_, j) => new D.TableCell({
        borders: { top: border, bottom: border, left: border, right: border },
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [await para(o, r[j] ?? '', kepala && i === 0)],
      }))),
    }))),
  });
}

async function blok(o: Opsi, xs: Blok[]): Promise<(Docx.Paragraph | Docx.Table)[]> {
  const hasil: (Docx.Paragraph | Docx.Table)[] = [];
  for (const b of xs) {
    if (b.t === 'p') hasil.push(await para(o, b.teks));
    else if (b.t === 'tabel') hasil.push(await tabel(o, b.baris, b.kepala !== false));
    else hasil.push(new o.D.Paragraph({ spacing: { after: 120 }, children: [await gambarRun(o, b.svg, b.alt)] }));
  }
  return hasil;
}

export const hurufKunci = (s: Soal) => HURUF[s.kunci];

async function badanSoal(o: Opsi, s: Soal, stim: Stimulus | undefined, ulangStimulus: boolean) {
  const isi: (Docx.Paragraph | Docx.Table)[] = [];
  if (stim && ulangStimulus) isi.push(...await blok(o, stim.isi));
  isi.push(...await blok(o, s.stem));
  for (const [i, x] of s.opsi.entries()) {
    if (x.svg) {
      const gambar = await gambarRun(o, x.svg, x.alt || `Opsi ${HURUF[i]}`, 160);
      isi.push(new o.D.Paragraph({ spacing: { after: 100 }, children: [new o.D.TextRun(`${HURUF[i]}. `), gambar] }));
    } else isi.push(await para(o, `${HURUF[i]}. ${x.teks ?? ''}`));
  }
  return isi;
}

/** Dokumen format input SiAdu: Soal N, Category, Lesson, Chapter, Bentuk Soal, Tingkat, isi, Jawaban, Pembahasan. */
export async function dokumenSiadu(D: typeof Docx, svg: UbahSvg, b: Batch, pk: Paket, subtes: KodeSubtes, cara: CaraRumus = 'equation', denganPembahasan = true) {
  const o: Opsi = { D, svg, siadu: cara };
  const ids = pk.soal[subtes];
  const anak: (Docx.Paragraph | Docx.Table)[] = [
    await para(o, `${BLUEPRINT.nama}, ${pk.id}, ${namaSubtes(subtes)}`, true),
    await para(o, `Format input SiAdu, rumus ${cara === 'latex' ? 'teks LaTeX' : 'equation Word'}. ${ids.length} soal. Seed ${b.pengaturan.seed}. Blueprint versi ${b.versi}.`),
  ];
  if (!denganPembahasan) anak.push(await para(o, 'Isi dokumen: Soal + jawaban tanpa pembahasan'));
  for (const [i, id] of ids.entries()) {
    const s = b.soal[id];
    anak.push(new D.Paragraph({ style: 'SiaduSoal', keepNext: true, children: [new D.TextRun('Soal ' + (i + 1))] }));
    anak.push(await para(o, 'Category: ' + CATEGORY_SIADU, true), await para(o, 'Lesson: ' + namaSubtes(subtes), true), await para(o, 'Chapter: ' + namaMateri(s.subtes, s.materi, s.submateri), true));
    anak.push(await para(o, 'Bentuk Soal: Option New'), await para(o, 'Tingkat Kesulitan: ' + TINGKAT[s.tingkat]));
    anak.push(...await badanSoal(o, s, s.stimulusId ? b.stimulus[s.stimulusId] : undefined, true));
    anak.push(new D.Paragraph({ style: 'SiaduJawaban', children: [new D.TextRun('Jawaban: ' + hurufKunci(s))] }));
    if (denganPembahasan) {
      anak.push(await para(o, 'Pembahasan:', true));
      // Importir membaca baris "Jawaban:" sebagai kunci dan "Pembahasan:" sebagai awal pembahasan; baris serupa di dalam isi diganti kata pengantarnya.
      anak.push(...await blok(o, s.pembahasan.map((x) => (x.t !== 'p' ? x
        : /^\W*jawaban\W*:/i.test(x.teks) ? { ...x, teks: x.teks.replace(/jawaban/i, 'Kesimpulan jawaban') }
        : /^\W*pembahasan\W*:/i.test(x.teks) ? { ...x, teks: x.teks.replace(/pembahasan/i, 'Uraian pembahasan') } : x))));
    }
  }
  return new D.Document({
    creator: 'TPA Generator',
    title: `${pk.id} ${subtes} SiAdu`,
    styles: {
      default: { document: { run: { font: 'Times New Roman', size: 24 }, paragraph: { spacing: { line: 320 } } } },
      paragraphStyles: [
        { id: 'SiaduSoal', name: 'Nomor soal SiAdu', basedOn: 'Normal', run: { bold: true } },
        { id: 'SiaduJawaban', name: 'Jawaban SiAdu', basedOn: 'Normal', run: { bold: true } },
      ],
    },
    sections: [{ properties: { page: { margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 } } }, children: anak }],
  });
}

/** Naskah untuk dibaca atau dicetak: rumus OMML, bacaan sekali per kelompok. */
export async function dokumenNaskah(D: typeof Docx, svg: UbahSvg, b: Batch, paket: Paket[], isi: IsiDokumen) {
  const o: Opsi = { D, svg };
  const bagian: Docx.ISectionOptions[] = [];
  for (const pk of paket) {
    const anak: (Docx.Paragraph | Docx.Table)[] = [new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [new D.TextRun(`${BLUEPRINT.nama}, ${pk.nama ?? pk.id}`)] })];
    for (const sub of BLUEPRINT.subtes) {
      const ids = pk.soal[sub.kode];
      if (!ids.length) continue;
      anak.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: [new D.TextRun(`${sub.nama}, ${ids.length} soal, ${menitSubtes(pk.profil, sub)} menit`)] }));
      let stimTerakhir: string | undefined;
      for (const [i, id] of ids.entries()) {
        const s = b.soal[id];
        const stim = s.stimulusId ? b.stimulus[s.stimulusId] : undefined;
        if (stim && s.stimulusId !== stimTerakhir) {
          const ujung = ids.slice(i).findIndex((x) => b.soal[x].stimulusId !== s.stimulusId);
          const sampai = ujung < 0 ? ids.length : i + ujung;
          anak.push(await para(o, `Teks berikut untuk soal nomor ${i + 1} sampai ${sampai}.`, true));
          anak.push(...await blok(o, stim.isi));
        }
        stimTerakhir = s.stimulusId;
        anak.push(new D.Paragraph({ keepNext: true, spacing: { before: 160, after: 60 }, children: [new D.TextRun({ text: `${i + 1}.`, bold: true })] }));
        anak.push(...await badanSoal(o, s, stim, false));
        // Pembahasan sudah dibuka dengan baris Jawaban, jadi baris kunci terpisah hanya untuk naskah berkunci.
        if (isi === 'soal-kunci' || (isi === 'pembahasan' && !s.pembahasan.some((x) => x.t === 'p' && x.teks.startsWith('**Jawaban:**')))) anak.push(await para(o, '**Jawaban:** ' + hurufKunci(s)));
        if (isi === 'pembahasan') anak.push(...await blok(o, s.pembahasan));
      }
    }
    bagian.push({ properties: { page: { margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 } } }, children: anak });
  }
  return new D.Document({ creator: 'TPA Generator', title: `Naskah ${BLUEPRINT.nama}`, styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } }, sections: bagian });
}

/** Lembar kunci: satu tabel per paket dan subtes. */
export async function dokumenKunci(D: typeof Docx, b: Batch, paket: Paket[]) {
  const o: Opsi = { D, svg: async () => null };
  const anak: (Docx.Paragraph | Docx.Table)[] = [];
  for (const pk of paket) {
    anak.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [new D.TextRun(`Kunci ${pk.nama ?? pk.id}`)] }));
    for (const sub of BLUEPRINT.subtes) {
      const ids = pk.soal[sub.kode];
      if (!ids.length) continue;
      anak.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: [new D.TextRun(sub.nama)] }));
      anak.push(await tabel(o, [['No', 'Kunci', 'Materi', 'Tingkat', 'Sumber'], ...ids.map((id, i) => {
        const s = b.soal[id];
        return [String(i + 1), hurufKunci(s), namaMateri(s.subtes, s.materi, s.submateri), TINGKAT[s.tingkat], s.sumber];
      })]));
    }
  }
  return new D.Document({ creator: 'TPA Generator', title: 'Kunci TPA', sections: [{ children: anak }] });
}
