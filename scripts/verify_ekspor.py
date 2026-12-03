"""Pemakaian: python -I scripts/verify_ekspor.py output/batch-X [--persamaan-word]"""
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
wajib_omml = "--persamaan-word" in sys.argv[2:]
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

berkas = sorted((folder / "siadu").rglob("*-siadu.docx"))
cek("Ada dokumen SiAdu", len(berkas) > 0, str(len(berkas)))

masalah = []
total_soal = 0
total_media = 0
total_rumus = 0
for jalur in berkas:
    baris, paragraf, media = baris_dokumen(jalur)
    total_media += len(media)
    paket = jalur.parent.name
    subtes = jalur.stem.split("-")[1]
    ids = next(p for p in batch["paket"] if p["id"] == paket)["soal"][subtes]
    awal = [i for i, b in enumerate(baris) if re.fullmatch(r"Soal \d+", b.strip())]
    nomor = [baris[i].strip() for i in awal]
    jawaban = [b for b in baris if re.fullmatch(r"Jawaban: [A-E]", b.strip())]
    total_soal += len(nomor)
    if nomor != [f"Soal {i + 1}" for i in range(len(ids))]:
        masalah.append(f"{jalur.name}: penomoran tidak berurutan atau jumlahnya salah")
    if len(jawaban) != len(ids):
        masalah.append(f"{jalur.name}: jawaban {len(jawaban)}, seharusnya {len(ids)}")
    for kata, n in (("Category: ", len(ids)), ("Lesson: ", len(ids)), ("Chapter: ", len(ids)), ("Bentuk Soal: Option New", len(ids)), ("Tingkat Kesulitan: ", len(ids)), ("Pembahasan:", len(ids))):
        d = sum(1 for b in baris if b.startswith(kata))
        if d != n:
            masalah.append(f"{jalur.name}: '{kata}' {d}, seharusnya {n}")
    # Kunci di dokumen harus sama dengan batch.
    for i, b in enumerate(jawaban):
        soal = batch["soal"][ids[i]]
        if b.strip() != "Jawaban: " + "ABCDE"[soal["kunci"]]:
            masalah.append(f"{jalur.name} nomor {i + 1}: {b}, seharusnya {'ABCDE'[soal['kunci']]}")
    # Baris "Jawaban:" di dalam pembahasan akan terbaca importir sebagai kunci kedua.
    lain = [b for b in baris if re.match(r"\W*jawaban\s*:", b, re.I) and not re.fullmatch(r"Jawaban: [A-E]", b.strip())]
    if lain:
        masalah.append(f"{jalur.name}: baris jawaban ganda: {lain[0][:50]}")
    gabung = "\n".join(baris)
    if wajib_omml or any(p.find(".//" + M + "oMath") is not None for p in paragraf):
        if "$$" in gabung:
            masalah.append(f"{jalur.name}: penanda LaTeX masih tampil sebagai teks")
        for id_soal, kiri, kanan in zip(ids, awal, awal[1:] + [len(baris)]):
            soal = batch["soal"][id_soal]
            stimulus = batch["stimulus"].get(soal.get("stimulusId"), {}).get("isi", [])
            blok = stimulus + soal["stem"] + soal["pembahasan"]
            teks = "\n".join([*teks_blok(blok), *(o.get("teks", "") for o in soal["opsi"])])
            rumus = re.findall(r"(?<!\\)\$([^$]+?)(?<!\\)\$", teks)
            jumlah = sum(len(p.findall(".//" + M + "oMath")) for p in paragraf[kiri:kanan])
            total_rumus += jumlah
            if jumlah != len(rumus):
                masalah.append(f"{id_soal}: {jumlah} persamaan Word, seharusnya {len(rumus)}")
            if any("\\overline" in s for s in rumus) and not any(p.find(".//" + M + "bar") is not None for p in paragraf[kiri:kanan]):
                masalah.append(f"{id_soal}: garis desimal berulang hilang")
            harapan = sum(b["t"] == "svg" for b in blok) + sum(bool(o.get("svg")) for o in soal["opsi"])
            jumlah_gambar = sum(len(p.findall(".//" + W + "drawing")) for p in paragraf[kiri:kanan])
            if jumlah_gambar != harapan:
                masalah.append(f"{id_soal}: {jumlah_gambar} gambar, seharusnya {harapan}")
    elif gabung.count("$$") % 2 or re.search(r"(?<!\$)\$(?!\$)", gabung.replace("$$", "")):
        masalah.append(f"{jalur.name}: penanda rumus lama tidak berpasangan")
for m in masalah[:15]:
    print("  -", m)
cek("Struktur dan kunci semua dokumen SiAdu sesuai", not masalah, f"{len(masalah)} masalah, {total_soal} soal")
print("Gambar tertanam:", total_media)
if total_rumus:
    print("Persamaan Word:", total_rumus)
for nama in ("kunci.docx", "soal.csv", "batch.json", "laporan.txt"):
    cek(f"Berkas {nama} ada", (folder / nama).exists())
print(f"RINGKASAN -> verify:ekspor {'lulus' if gagal == 0 else f'gagal {gagal}'}")
sys.exit(1 if gagal else 0)
