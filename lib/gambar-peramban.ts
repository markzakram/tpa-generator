import type { Gambar } from './ekspor/word';

/** Gambar yang sama dipakai beberapa dokumen, jadi hasilnya disimpan selama halaman terbuka. */
const SIMPANAN = new Map<string, Gambar>();

export async function svgKePng(svg: string): Promise<Gambar> {
  const ada = SIMPANAN.get(svg);
  if (ada) return ada;
  const g = await render(svg);
  SIMPANAN.set(svg, g);
  return g;
}

/** SVG menjadi PNG lewat canvas. Kegagalan menghentikan ekspor, karena soal figural tanpa gambar tidak bisa dikerjakan. */
async function render(svg: string): Promise<Gambar> {
  const skala = 2;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise((ok, gagal) => { img.onload = ok; img.onerror = () => gagal(new Error('Gambar soal gagal dimuat.')); img.src = url; });
    const lebar = img.naturalWidth || 240, tinggi = img.naturalHeight || 240;
    const c = document.createElement('canvas');
    c.width = lebar * skala;
    c.height = tinggi * skala;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
    if (!blob) throw new Error('Gambar soal gagal diubah menjadi PNG.');
    return { data: new Uint8Array(await blob.arrayBuffer()), lebar, tinggi };
  } finally { URL.revokeObjectURL(url); }
}

export function unduh(nama: string, data: BlobPart, jenis: string) {
  const url = URL.createObjectURL(new Blob([data], { type: jenis }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
