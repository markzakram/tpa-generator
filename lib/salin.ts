import { potong } from './richtext';
import type { Blok, Soal, Stimulus } from './types';

/**
 * Salinan soal untuk ditempel ke Word atau Google Docs: HTML (tebal, miring, tabel, gambar) dan teks polos cadangan.
 * Salinan clipboard membawa rumus sebagai LaTeX. Ekspor DOCX menulisnya sebagai persamaan Word.
 */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function sebarisHtml(teks: string): string {
  return potong(teks).map((p) => {
    if (p.t === 'math') return esc('$' + p.s + '$');
    if (p.t === 'img') return '';
    let h = esc(p.s);
    if (p.coret) h = `<s>${h}</s>`;
    if (p.i) h = `<i>${h}</i>`;
    if (p.b) h = `<b>${h}</b>`;
    return h;
  }).join('');
}
const sebarisTeks = (teks: string) => potong(teks).map((p) => (p.t === 'math' ? '$' + p.s + '$' : p.t === 'img' ? '' : p.s)).join('');

export type IsiSalinan = { soal: Soal; nomor: number; stimulus?: Stimulus };
/** Mengubah SVG menjadi alamat gambar PNG yang bisa ditempel. */
export type UbahGambar = (svg: string) => Promise<string>;

async function blokHtml(isi: Blok[], gambar: UbahGambar): Promise<string> {
  const hasil: string[] = [];
  for (const b of isi) {
    if (b.t === 'p') hasil.push(`<p>${sebarisHtml(b.teks)}</p>`);
    else if (b.t === 'svg') hasil.push(`<p><img src="${await gambar(b.svg)}" alt="${esc(b.alt)}"></p>`);
    else hasil.push(`<table border="1" cellpadding="4" style="border-collapse:collapse">${b.baris.map((r, i) => `<tr>${r.map((c) => (i || b.kepala === false ? `<td>${sebarisHtml(c)}</td>` : `<th>${sebarisHtml(c)}</th>`)).join('')}</tr>`).join('')}</table>`);
  }
  return hasil.join('');
}
const blokTeks = (isi: Blok[]) => isi.map((b) => (b.t === 'p' ? sebarisTeks(b.teks) : b.t === 'svg' ? `[gambar: ${b.alt}]` : b.baris.map((r) => r.join(' | ')).join('\n'))).join('\n');

/** HTML dan teks untuk satu atau beberapa soal; bacaan bersama hanya ditulis sekali per kelompok. */
export async function salinan(daftar: IsiSalinan[], kunciDanPembahasan: boolean, gambar: UbahGambar): Promise<{ html: string; teks: string }> {
  const html: string[] = [];
  const teks: string[] = [];
  let stimSebelum: string | undefined;
  for (const { soal: s, nomor, stimulus } of daftar) {
    if (stimulus && stimulus.id !== stimSebelum) { html.push(await blokHtml(stimulus.isi, gambar)); teks.push(blokTeks(stimulus.isi)); }
    stimSebelum = stimulus?.id;
    html.push(`<p><b>${nomor}.</b></p>${await blokHtml(s.stem, gambar)}`);
    teks.push(`${nomor}.\n${blokTeks(s.stem)}`);
    const opsi: string[] = [];
    for (const [i, o] of s.opsi.entries()) opsi.push(`${'ABCDE'[i]}. ${o.svg ? `<img src="${await gambar(o.svg)}" alt="${esc(o.alt ?? '')}">` : sebarisHtml(o.teks ?? '')}`);
    html.push(`<p>${opsi.join('<br>')}</p>`);
    teks.push(s.opsi.map((o, i) => `${'ABCDE'[i]}. ${o.svg ? `[gambar: ${o.alt ?? ''}]` : sebarisTeks(o.teks ?? '')}`).join('\n'));
    if (kunciDanPembahasan) {
      const k = 'ABCDE'[s.kunci];
      html.push(`<p><b>Kunci:</b> ${k}</p><p><b>Pembahasan:</b></p>${await blokHtml(s.pembahasan, gambar)}`);
      teks.push(`Kunci: ${k}\nPembahasan:\n${blokTeks(s.pembahasan)}`);
    }
  }
  return { html: html.join(''), teks: teks.join('\n\n') };
}

/** Tulis ke clipboard sebagai HTML + teks; bila browser menolak HTML, salin teksnya saja. */
export async function keClipboard(siapkan: Promise<{ html: string; teks: string }>): Promise<'html' | 'teks'> {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      // Isi diberikan sebagai janji supaya izin dari klik pengguna tidak hangus selama gambar disiapkan.
      const html = siapkan.then((x) => new Blob([x.html], { type: 'text/html' }));
      const teks = siapkan.then((x) => new Blob([x.teks], { type: 'text/plain' }));
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': html, 'text/plain': teks })]);
      return 'html';
    }
  } catch { /* jatuh ke teks */ }
  await navigator.clipboard.writeText((await siapkan).teks);
  return 'teks';
}
