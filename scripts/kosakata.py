"""Menyusun calon kata uji Sinonim dan Antonim dari data KBBI ke references/ai/kosakata.json.

Pemakaian: python -I scripts/kosakata.py [--kbbi-soal JALUR] [--db JALUR]

Sumber makna adalah kbbi.db (dibuka hanya baca). Kunci sinonim dan antonim datang dari kbbi-soal.json
milik KBBI Generator, yang sudah menyaring relasi WordNet. Hasilnya tidak ikut deploy.
"""
import argparse
import json
import re
import sqlite3
import sys
from collections import Counter
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
p = argparse.ArgumentParser()
p.add_argument("--kbbi-soal", default="G:/Ali/code/KBBI Generator/public/data/kbbi-soal.json")
p.add_argument("--db", default="G:/Ali/code/Scrape KBBI/data/kbbi.db")
a = p.parse_args()

AKAR = Path(__file__).resolve().parent.parent
KELUAR = AKAR / "references" / "ai" / "kosakata.json"
KELUAR.parent.mkdir(parents=True, exist_ok=True)

data = json.loads(Path(a.kbbi_soal).read_text(encoding="utf-8"))
kata = data["kata"]
frek = data["freq"]
kelas_kode = data["kelasKode"]
kelas = data["kelas"]
arti = data["arti"]

jalur = Path(a.db).resolve().as_posix()
db = sqlite3.connect(f"file:{jalur}?mode=ro", uri=True)

# Label yang tidak cocok untuk ujian: ragam cakapan, kasar, kependekan, dan bentuk terikat.
LABEL_DILARANG = {"cak", "kas", "hor", "vul", "kependekan", "bentukterikat", "akr", "sing"}
BAHASA_DAERAH = {"jw", "mk", "jk", "sd", "bl", "mnd", "mdr", "dy"}
label = {}
for slug, kode in db.execute("select e.word, l.code from entry_labels l join entries e on e.slug = l.entry_slug"):
    label.setdefault(slug.lower(), set()).add(kode)

makna = {}
for word, kls, teks in db.execute("select word, word_class, definition_text from entries"):
    w = word.lower().strip()
    t = re.sub(r"\s+", " ", teks or "")
    if w not in makna or len(t) > len(makna[w]["teks"]):
        makna[w] = {"kelas": kls or "", "teks": t[:600]}


def bersih(w):
    return w.lower().strip()


def layak(w, f):
    if not re.fullmatch(r"[a-z][a-z\- ]{3,24}", w):
        return False
    if w.count(" ") > 1 or w not in makna:
        return False
    lb = label.get(w, set())
    if lb & LABEL_DILARANG:
        return False
    # Kata daerah yang belum umum tidak adil diujikan, kecuali frekuensinya cukup.
    if lb & BAHASA_DAERAH and f < 3:
        return False
    return True


def tingkat(f):
    # Frekuensi rendah berarti kata lebih jarang ditemui. Ini perkiraan, bukan kalibrasi.
    if f <= 2:
        return "sulit"
    if f <= 6:
        return "sedang"
    return "mudah"


def susun(daftar):
    hasil = []
    for baris in daftar:
        i, kunci, semua = baris[0], baris[1], baris[2]
        w = bersih(kata[i])
        f = frek[i]
        if not layak(w, f) or f > 30:
            continue
        kunci_kata = [bersih(kata[x]) for x in kunci]
        kunci_kata = [x for x in kunci_kata if x != w and x[:4] != w[:4] and "non" + x != w and "non" + w != x and w not in x and x not in w]
        if not kunci_kata or w.startswith("non"):
            continue
        hasil.append({
            "kata": w,
            "kelas": kelas_kode[kelas[i]] if isinstance(kelas[i], int) and kelas[i] < len(kelas_kode) else "",
            "freq": f,
            "tingkat": tingkat(f),
            "arti": (arti[i] or makna[w]["teks"])[:220],
            "kunci": kunci_kata[:6],
            "semua": sorted({bersih(kata[x]) for x in semua})[:60],
        })
    return hasil


sinonim = susun(data["sinonim"])
antonim = susun(data["antonim"])

# Daftar seluruh lema, untuk memastikan opsi memakai kata yang ada di kamus.
lema = sorted(set(makna) | {bersih(k) for k in kata})
# Makna seluruh kata uji dan kuncinya, untuk pemeriksaan kesesuaian makna.
perlu = {x["kata"] for x in sinonim + antonim}
for x in sinonim + antonim:
    perlu.update(x["kunci"])
ringkas = {w: makna[w]["teks"][:400] for w in sorted(perlu) if w in makna}

KELUAR.write_text(json.dumps({
    "sumber": {"kbbiSoal": data.get("dibuat"), "db": "kbbi.db"},
    "sinonim": sinonim,
    "antonim": antonim,
    "lema": lema,
    "makna": ringkas,
}, ensure_ascii=False), encoding="utf-8")

for nama, xs in (("sinonim", sinonim), ("antonim", antonim)):
    print(nama, len(xs), dict(Counter(x["tingkat"] for x in xs)))
print(f"RINGKASAN -> sinonim {len(sinonim)}, antonim {len(antonim)}, lema {len(lema)}")
print(f"BERKAS -> {KELUAR}")
