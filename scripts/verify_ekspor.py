"""Pemakaian: python -I scripts/verify_ekspor.py output/batch-X"""
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
M = "{http://schemas.openxmlformats.org/officeDocument/2006/math}"
folder = Path(sys.argv[1])
batch = json.loads((folder / "batch.json").read_text(encoding="utf-8"))

gagal = 0
def cek(nama, lulus, rincian=""):
    global gagal
    print(("LULUS" if lulus else "GAGAL"), nama, f"({rincian})" if rincian else "")
    if not lulus:
        gagal += 1

def baris_dokumen(jalur):
    with zipfile.ZipFile(jalur) as z:
        akar = ET.fromstring(z.read("word/document.xml"))
        media = [n for n in z.namelist() if n.startswith("word/media/")]
    paragraf = list(akar.iter(W + "p"))
    baris = ["".join(t.text or "" for t in p.iter(W + "t")) for p in paragraf]
    return baris, paragraf, media

def teks_blok(blok):
    for b in blok:
        if b["t"] == "p":
            yield b["teks"]
        if b["t"] == "tabel":
            for row in b["baris"]:
                yield from row

def polos_angka(latex):
    """Sama dengan angkaSaja di lib/ekspor/word.ts: satu angka ditulis sebagai teks biasa. Daftar seperti "64, 73" tetap rumus."""
    return re.fullmatch(r"[-−]?\s*\d+(?:(?:\.|\{\.\})\d{3})*(?:\{,\}\d+)?\s*(?:\\?%)?", latex.strip()) is not None


def tanpa_angka(teks):
    """Teks sumber dengan angka tunggal dilepas dari penanda rumus, rumus lain dibuang, dan penanda gaya dihapus."""
    def lepas(m):
        return re.sub(r"[{}\\\s]", "", m[1]).replace("−", "-") if polos_angka(m[1]) else ""
    return re.sub(r"(?<!\\)\$([^$]+?)(?<!\\)\$", lepas, teks)


def periksa_siadu(cara, berkas):
    """Satu keluaran SiAdu. 'equation' memuat persamaan Word tanpa $$, 'latex' memuat teks $$LaTeX$$ tanpa persamaan Word."""
    masalah = []
    total = {"soal": 0, "gambar": 0, "rumus": 0}
    for jalur in berkas:
        baris, paragraf, media = baris_dokumen(jalur)
        total["gambar"] += len(media)
        paket = jalur.parent.name
        subtes = jalur.stem.split("-")[1]
        ids = next(p for p in batch["paket"] if p["id"] == paket)["soal"][subtes]
        awal = [i for i, b in enumerate(baris) if re.fullmatch(r"Soal \d+", b.strip())]
        nomor = [baris[i].strip() for i in awal]
        jawaban = [b for b in baris if re.fullmatch(r"Jawaban: [A-E]", b.strip())]
        total["soal"] += len(nomor)
        if nomor != [f"Soal {i + 1}" for i in range(len(ids))]:
            masalah.append(f"{jalur.name}: penomoran tidak berurutan atau jumlahnya salah")
        if len(jawaban) != len(ids):
            masalah.append(f"{jalur.name}: jawaban {len(jawaban)}, seharusnya {len(ids)}")
        for kata in ("Category: ", "Lesson: ", "Chapter: ", "Bentuk Soal: Option New", "Tingkat Kesulitan: ", "Pembahasan:"):
            d = sum(1 for b in baris if b.startswith(kata))
            if d != len(ids):
                masalah.append(f"{jalur.name}: '{kata}' {d}, seharusnya {len(ids)}")
        # Kunci di dokumen harus sama dengan batch.
        for i, (b, id_soal) in enumerate(zip(jawaban, ids)):
            benar = "ABCDE"[batch["soal"][id_soal]["kunci"]]
            if b.strip() != "Jawaban: " + benar:
                masalah.append(f"{jalur.name} nomor {i + 1}: {b}, seharusnya {benar}")
        # Baris "Jawaban:" di dalam pembahasan akan terbaca importir sebagai kunci kedua.
        lain = [b for b in baris if re.match(r"\W*jawaban\s*:", b, re.I) and not re.fullmatch(r"Jawaban: [A-E]", b.strip())]
        if lain:
            masalah.append(f"{jalur.name}: baris jawaban ganda: {lain[0][:50]}")
        for id_soal, kiri, kanan in zip(ids, awal, awal[1:] + [len(baris)]):
            soal = batch["soal"][id_soal]
            stimulus = batch["stimulus"].get(soal.get("stimulusId"), {}).get("isi", [])
            # Urutan dokumen: bacaan, soal, opsi, pembahasan.
            teks = "\n".join([*teks_blok(stimulus + soal["stem"]), *(o.get("teks") or "" for o in soal["opsi"]), *teks_blok(soal["pembahasan"])])
            rumus = [r.strip() for r in re.findall(r"(?<!\\)\$([^$]+?)(?<!\\)\$", teks) if not polos_angka(r)]
            isi = paragraf[kiri:kanan]
            # Teks opsi di dokumen, termasuk angka yang ditulis tanpa rumus, harus sama dengan sumbernya.
            for j, o in enumerate(soal["opsi"]):
                if o.get("teks") and "*" not in o["teks"]:
                    harap = ("ABCDE"[j] + ". " + tanpa_angka(o["teks"])).strip()
                    if harap not in {re.sub(r"\$\$[^$]+\$\$", "", b).strip() for b in baris[kiri:kanan]}:
                        masalah.append(f"{id_soal}: teks opsi {'ABCDE'[j]} berbeda dari sumber")
            omml = sum(len(p.findall(".//" + M + "oMath")) for p in isi)
            tulisan = "\n".join(baris[kiri:kanan])
            if cara == "equation":
                total["rumus"] += omml
                if omml != len(rumus):
                    masalah.append(f"{id_soal}: {omml} persamaan Word, seharusnya {len(rumus)}")
                if "$" in tulisan:
                    masalah.append(f"{id_soal}: penanda LaTeX masih tampil sebagai teks")
                if any("\\overline" in r for r in rumus) and not any(p.find(".//" + M + "bar") is not None for p in isi):
                    masalah.append(f"{id_soal}: garis desimal berulang hilang")
            else:
                dalam = re.findall(r"\$\$([^$]+)\$\$", tulisan)
                total["rumus"] += len(dalam)
                if omml:
                    masalah.append(f"{id_soal}: masih ada {omml} persamaan Word")
                if dalam != rumus:
                    masalah.append(f"{id_soal}: {len(dalam)} rumus LaTeX, seharusnya {len(rumus)} dengan isi dan urutan yang sama")
                if "$" in re.sub(r"\$\$[^$]+\$\$", "", tulisan):
                    masalah.append(f"{id_soal}: penanda $$ tidak berpasangan")
            blok = stimulus + soal["stem"] + soal["pembahasan"]
            harapan = sum(b["t"] == "svg" for b in blok) + sum(bool(o.get("svg")) for o in soal["opsi"])
            gambar = sum(len(p.findall(".//" + W + "drawing")) for p in isi)
            if gambar != harapan:
                masalah.append(f"{id_soal}: {gambar} gambar, seharusnya {harapan}")
    harap_soal = sum(len(x) for p in batch["paket"] for x in p["soal"].values())
    if total["soal"] != harap_soal:
        masalah.append(f"jumlah soal {total['soal']}, seharusnya {harap_soal}")
    for m in masalah[:15]:
        print("  -", m)
    cek(f"SiAdu {cara}: struktur, kunci, rumus, dan gambar sesuai", not masalah, f"{len(masalah)} masalah, {len(berkas)} berkas, {total['soal']} soal, {total['rumus']} rumus, {total['gambar']} gambar")


# Pengguna bisa memilih satu atau dua keluaran, jadi yang diperiksa adalah folder yang ada.
keluaran = {c: sorted((folder / f"siadu-{c}").rglob(f"*-siadu-{c}.docx")) for c in ("equation", "latex") if (folder / f"siadu-{c}").exists()}
cek("Ada dokumen SiAdu", any(keluaran.values()), ", ".join(keluaran) or "tidak ada folder siadu-equation atau siadu-latex")
for c, berkas in keluaran.items():
    periksa_siadu(c, berkas)
for nama in ("kunci.docx", "soal.csv", "batch.json", "laporan.txt"):
    cek(f"Berkas {nama} ada", (folder / nama).exists())
print(f"RINGKASAN -> verify:ekspor {'lulus' if gagal == 0 else f'gagal {gagal}'}")
sys.exit(1 if gagal else 0)
