"""Impor soal FR TPA Bappenas (PRD F2).

Masukan (tidak ikut git dan deploy):
  references/fr/verbal-penalaran.md  teks Google Doc FR dari konektor Drive
  references/fr/kuantitatif.pdf      PDF FR Kuantitatif

Keluaran:
  references/fr/soal.json   soal lengkap untuk audit, hanya lokal
  data/fr-indeks.json       metadata dan status audit, tanpa teks soal
  data/fr-sidik.json        hash potongan kata untuk cek kemiripan
  data/fr-sumber.json       link dokumen dan hash berkas sumber

Jalankan: npm run impor:fr
"""
import hashlib
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

AKAR = Path(__file__).resolve().parent.parent
REF = AKAR / "references" / "fr"
DATA = AKAR / "data"

UKURAN_POTONGAN = 5
HURUF = "ABCDE"
FIGURAL_MULAI = 31  # Penalaran nomor 31-70 bergantung pada gambar

INSTRUKSI = [
    "Carilah kata yang memiliki makna SETARA dengan kata yang dicetak dengan huruf KAPITAL",
    "Carilah kata yang memiliki makna BERKEBALIKAN dengan kata yang dicetak dengan huruf KAPITAL",
    "Carilah kata atau pasangan kata yang memiliki hubungan paling serupa dengan kata atau pasangan kata pada soal",
    "Jawablah pertanyaan berdasarkan bacaan yang disediakan",
    "Pilihlah jawaban yang paling tepat sebagai kesimpulan dari semua premis yang diberikan.",
    "Pilihlah jawaban yang paling tepat sebagai kesimpulan dari semua informasi yang diberikan.",
    "Pilihlah satu jawaban berdasarkan pola pada gambar.",
    "Manakah bilangan yang dapat melengkapi bagian yang kosong di bawah ini?",
]

PETA_MATERI_KUANTITATIF = {
    "Hitung Berhitung": "Hitung Menghitung",
    "Berhitung": "Hitung Menghitung",
    "Deret Bilangan": "Deret Bilangan",
    "Komparasi Kuantitatif": "Komparasi Kuantitatif",
    "Soal Cerita": "Soal Cerita",
    "Soal": "Soal Cerita",
}
PETA_SUBMATERI_KUANTITATIF = {
    "Matrisk Deret": "Matriks Deret",
    "Analitis – Perbandingan": "Analitis - Perbandingan",
    "Cerita": "Aljabar",
}
SUBMATERI_SILOGISME = ["Logika Kuantor", "Bentuk Ekuivalen dan Ingkaran", "Periksa Kebenaran"]


def normalisasi(teks):
    """Sama dengan normalisasi() di lib/kemiripan.ts."""
    t = unicodedata.normalize("NFKC", teks).lower()
    t = "".join(c if unicodedata.category(c)[0] in "LN" else " " for c in t)
    return t.split()


def fnv1a(teks):
    h = 0x811C9DC5
    for b in teks.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def potongan(teks):
    kata = normalisasi(teks)
    if not kata:
        return []
    if len(kata) < UKURAN_POTONGAN:
        return [fnv1a(" ".join(kata))]
    return [fnv1a(" ".join(kata[i : i + UKURAN_POTONGAN])) for i in range(len(kata) - UKURAN_POTONGAN + 1)]


def bersihkan(teks):
    teks = re.sub(r"\\+([\[\]\*#_.\-+<>()|!~`])", r"\1", teks)
    return teks.replace("&#10;", "\n").replace("**", "").replace("&amp;", "&")


def urut_mundur(kepala, pola_penanda, label):
    """Mencari penanda opsi dari belakang, supaya teks soal sebelumnya tidak ikut terbaca."""
    batas = len(kepala)
    posisi = []
    for lab in reversed(label):
        terakhir = None
        for m in re.finditer(pola_penanda.format(lab=lab), kepala[:batas]):
            terakhir = m
        if terakhir is None:
            return None
        posisi.append((terakhir.start(), terakhir.end()))
        batas = terakhir.start()
    posisi.reverse()
    opsi = []
    for i, (_, akhir) in enumerate(posisi):
        ujung = posisi[i + 1][0] if i + 1 < len(posisi) else len(kepala)
        opsi.append(re.sub(r"\s+", " ", kepala[akhir:ujung]).strip())
    return posisi[0][0], opsi


def ambil_opsi(kepala):
    calon = []
    bernomor = urut_mundur(kepala, r"(?<![\d,.]){lab}\.\s+", "12345")
    if bernomor and all(bernomor[1]):
        calon.append(bernomor)
    berhuruf = urut_mundur(kepala, r"{lab}\.\s*", HURUF)
    if berhuruf and all(berhuruf[1]):
        calon.append(berhuruf)
    if calon:
        return max(calon, key=lambda c: c[0])
    # Penomoran opsi di sumber bisa rusak, misalnya 1, 1, 2, 3, 4.
    penanda = list(re.finditer(r"(?<![\d,.])[1-5]\.\s+", kepala))
    if len(penanda) >= 5:
        akhir = penanda[-5:]
        opsi = []
        for i, m in enumerate(akhir):
            ujung = akhir[i + 1].start() if i + 1 < len(akhir) else len(kepala)
            opsi.append(re.sub(r"\s+", " ", kepala[m.end() : ujung]).strip())
        return akhir[0].start(), opsi
    return len(kepala), []


def buang_instruksi(teks):
    for kalimat in INSTRUKSI:
        teks = teks.replace(kalimat, " ")
    return teks


def materi_dari_rentang(subtes_blueprint, nomor):
    for m in subtes_blueprint["materi"]:
        if m["rentang"][0] <= nomor <= m["rentang"][1]:
            return m
    raise ValueError(f"Nomor {nomor} di luar blueprint {subtes_blueprint['kode']}")


def parse_doc(isi, subtes_blueprint):
    """Verbal dan Penalaran dari Google Doc."""
    hasil = []
    kode = subtes_blueprint["kode"]
    for blok in re.split(r"(?=SOAL\s+\d+\s*\[)", isi):
        m = re.match(r"SOAL\s+(\d+)\s*\[([^\]]+)\]", blok)
        if not m:
            continue
        nomor = int(m.group(1))
        badan = re.sub(r"[\s|]+$", "", blok[m.end():])
        kunci, kunci_teks, pembahasan = None, "", ""
        j = re.search(r"Jawaban\s*:", badan)
        if j:
            kepala, ekor = badan[: j.start()], badan[j.start() :]
            # Kunci bisa menempel pada kata berikutnya, misalnya "Jawaban: EPembahasan:".
            mk = re.match(r"Jawaban\s*:\s*([A-Ea-e])(?![a-z])\s*\.?\s*(.*?)\s*(?=Pembahasan|$)", ekor, re.S)
            if mk:
                kunci, kunci_teks = mk.group(1).upper(), re.sub(r"\s+", " ", mk.group(2)).strip().rstrip(".").strip()
            pb = ekor.find("Pembahasan")
            pembahasan = ekor[pb + len("Pembahasan") :].lstrip(": ") if pb >= 0 else ""
        else:
            kepala = badan
        awal, opsi = ambil_opsi(kepala)
        stem_mentah = re.sub(r"#+", " ", kepala[:awal])
        # Baris Materi/Submateri bukan bagian soal.
        mulai_instruksi = re.search(r"Carilah|Jawablah|Pilihlah", stem_mentah)
        if mulai_instruksi:
            stem_mentah = stem_mentah[mulai_instruksi.start() :]
        stem_mentah = re.sub(r"Materi\s*:\s*\w+", " ", stem_mentah)
        materi = materi_dari_rentang(subtes_blueprint, nomor)
        hasil_soal = {
            "subtes": kode,
            "nomor": nomor,
            "labelFr": m.group(2).strip(),
            "materi": materi["nama"],
            "materiKode": materi["kode"],
            "submateri": None,
            "labelAsli": None,
            "stem": re.sub(r"[ \t]+", " ", stem_mentah).strip(),
            "opsi": opsi,
            "kunci": kunci,
            "kunciTeks": kunci_teks,
            "pembahasan": pembahasan.strip(),
            "kataUji": None,
            "bacaan": None,
        }
        if materi["kode"] in ("sinonim", "antonim"):
            i = stem_mentah.rfind("huruf KAPITAL")
            if i >= 0:
                kata = re.split(r"\d\.", stem_mentah[i + len("huruf KAPITAL") :])[0]
                hasil_soal["kataUji"] = re.sub(r"\s+", " ", kata).strip()
        if materi["kode"] == "bacaan":
            k = re.search(r"Kutipan\s*(\d)", stem_mentah)
            hasil_soal["bacaan"] = int(k.group(1)) if k else None
            hasil_soal["submateri"] = "Bacaan pendek" if hasil_soal["bacaan"] == 1 else "Bacaan panjang"
        if materi["kode"] == "silogisme":
            hasil_soal["submateri"] = SUBMATERI_SILOGISME[(nomor - 1) // 5]
        if materi["kode"] == "analogi":
            pola = re.search(r"pada soal\s*(.*)$", stem_mentah, re.S)
            bentuk = pola.group(1).strip() if pola else ""
            hasil_soal["submateri"] = "Lengkapi pasangan" if re.search(r"=\s*\S.*:\s*$", bentuk, re.S) else "Pilih pasangan"
        hasil.append(hasil_soal)
    return hasil


def parse_pdf(jalur):
    import pypdf

    teks = "\n".join((h.extract_text() or "") for h in pypdf.PdfReader(str(jalur)).pages)
    hasil = []
    for blok in re.split(r"(?=SOAL\s+\d+\b)", teks):
        m = re.match(r"SOAL\s+(\d+)", blok)
        if not m:
            continue
        nomor = int(m.group(1))
        ma = re.search(r"Materi\s*:\s*(.+?)(?:\s*Submateri|\n)", blok)
        sb = re.search(r"Submateri\s*:\s*(.+?)(?:\n|$)", blok)
        materi_asli = ma.group(1).strip() if ma else ""
        sub_asli = sb.group(1).strip() if sb else ""
        materi = PETA_MATERI_KUANTITATIF.get(materi_asli, materi_asli)
        sub = PETA_SUBMATERI_KUANTITATIF.get(sub_asli, sub_asli)
        label_asli = None
        if materi != materi_asli and materi_asli != "Hitung Berhitung":
            label_asli = f"{materi_asli}: {sub_asli}"
        elif sub != sub_asli:
            label_asli = f"{materi_asli}: {sub_asli}"
        mulai = sb.end() if sb else (ma.end() if ma else m.end())
        badan = blok[mulai:]
        j = re.search(r"Jawaban\s*:", badan)
        kunci, pembahasan = None, ""
        if j:
            kepala, ekor = badan[: j.start()], badan[j.start() :]
            mk = re.match(r"Jawaban\s*:\s*([A-Ea-e])\b", ekor)
            kunci = mk.group(1).upper() if mk else None
            pb = ekor.find("Pembahasan")
            pembahasan = ekor[pb + len("Pembahasan") :].lstrip(": ") if pb >= 0 else ""
        else:
            # Tanpa baris Jawaban, pembahasan langsung menyambung sesudah opsi.
            putus = re.search(r"\n\s*(•|Diketahui)", badan)
            kepala = badan[: putus.start()] if putus else badan
            pembahasan = badan[putus.start() :] if putus else ""
        awal, opsi = ambil_opsi(kepala)
        hasil.append({
            "subtes": "kuantitatif",
            "nomor": nomor,
            "labelFr": materi_asli,
            "materi": materi,
            "materiKode": None,
            "submateri": sub,
            "labelAsli": label_asli,
            "stem": re.sub(r"[ \t]+", " ", kepala[:awal]).strip(),
            "opsi": opsi,
            "kunci": kunci,
            "kunciTeks": "",
            "pembahasan": pembahasan.strip(),
            "kataUji": None,
            "bacaan": None,
        })
    return hasil


def audit_otomatis(s):
    if s["subtes"] == "penalaran" and s["nomor"] >= FIGURAL_MULAI:
        return "perlu-cek", "Gambar belum terbaca, kunci belum bisa diperiksa."
    if s["kunci"] is None:
        return "tanpa-kunci", "Tidak ada baris jawaban."
    if len(s["opsi"]) != 5:
        return "perlu-cek", f"Opsi terbaca {len(s['opsi'])} dari 5."
    if s["kunciTeks"]:
        kt = " ".join(normalisasi(s["kunciTeks"]))
        teks_opsi = [" ".join(normalisasi(o)) for o in s["opsi"]]
        cocok = [i for i, o in enumerate(teks_opsi) if o == kt]
        if not cocok and kt:
            cocok = [i for i, o in enumerate(teks_opsi) if o.startswith(kt) or kt.startswith(o)]
        if len(cocok) == 1 and HURUF[cocok[0]] != s["kunci"]:
            return "kunci-janggal", f"Kunci tertulis {s['kunci']}, tetapi teks kuncinya berada di urutan {HURUF[cocok[0]]}."
        if not cocok:
            return "perlu-cek", "Teks kunci tidak cocok dengan opsi mana pun."
    return "ok", None


def main():
    blueprint = json.loads((DATA / "tpa-blueprint.json").read_text(encoding="utf-8"))
    per_kode = {s["kode"]: s for s in blueprint["subtes"]}

    teks_doc = bersihkan((REF / "verbal-penalaran.md").read_text(encoding="utf-8"))
    tab = re.split(r"(?m)^# (Verbal|Kuantitatif|Penalaran)\s*$", teks_doc)
    bagian = {tab[i]: tab[i + 1] for i in range(1, len(tab) - 1, 2)}

    soal = parse_doc(bagian["Verbal"], per_kode["verbal"])
    soal += parse_pdf(REF / "kuantitatif.pdf")
    soal += parse_doc(bagian["Penalaran"], per_kode["penalaran"])

    koreksi_berkas = json.loads((DATA / "fr-koreksi.json").read_text(encoding="utf-8"))
    koreksi = {(k["subtes"], k["nomor"]): k for k in koreksi_berkas["koreksi"]}

    # Soal kembar di dalam FR dicatat, tidak dianggap salah.
    sidik_soal = defaultdict(list)
    for s in soal:
        sidik_soal[(s["subtes"], " ".join(normalisasi(buang_instruksi(s["stem"]) + " " + " ".join(s["opsi"]))))].append(s["nomor"])

    entri = []
    for s in soal:
        status, catatan = audit_otomatis(s)
        kembar = sidik_soal[(s["subtes"], " ".join(normalisasi(buang_instruksi(s["stem"]) + " " + " ".join(s["opsi"]))))]
        if s["subtes"] != "penalaran" or s["nomor"] < FIGURAL_MULAI:
            lain = [n for n in kembar if n != s["nomor"]]
            if lain:
                catatan = " ".join(x for x in [catatan, f"Sama dengan nomor {lain[0]}."] if x)
        k = koreksi.get((s["subtes"], s["nomor"]))
        if k:
            status, catatan = k["status"], k["catatan"]
        s["status"], s["catatan"] = status, catatan
        baris = {"subtes": s["subtes"], "nomor": s["nomor"], "materi": s["materi"], "kunci": s["kunci"], "status": status}
        if s["submateri"]:
            baris["submateri"] = s["submateri"]
        if s["labelAsli"]:
            baris["labelAsli"] = s["labelAsli"]
        if catatan:
            baris["catatan"] = catatan
        entri.append(baris)

    potongan_semua, kata_uji = set(), set()
    for s in soal:
        opsi_berisi = [o for o in s["opsi"] if len(o) > 1]
        s["teksSidik"] = buang_instruksi(s["stem"]) + " " + " ".join(opsi_berisi)
        potongan_semua.update(potongan(s["teksSidik"]))
        if s["kataUji"]:
            kata_uji.add(fnv1a(" ".join(normalisasi(s["kataUji"]))))

    ringkasan = Counter(e["status"] for e in entri)
    hari_ini = date.today().isoformat()
    (REF / "soal.json").write_text(json.dumps(soal, ensure_ascii=False, indent=1), encoding="utf-8")
    (DATA / "fr-indeks.json").write_text(
        json.dumps(
            {
                "versi": 1,
                "dibuat": hari_ini,
                "jumlah": len(entri),
                "ringkasan": {k: ringkasan.get(k, 0) for k in ("ok", "kunci-janggal", "tanpa-kunci", "perlu-cek")},
                "entri": entri,
            },
            ensure_ascii=False,
            indent=1,
        ),
        encoding="utf-8",
    )
    (DATA / "fr-sidik.json").write_text(
        json.dumps(
            {"versi": 1, "ukuranPotongan": UKURAN_POTONGAN, "potongan": sorted(potongan_semua), "kataUji": sorted(kata_uji)},
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    (DATA / "fr-sumber.json").write_text(
        json.dumps(
            {
                "dicek": hari_ini,
                "subtes": {
                    "verbal": {
                        "judul": "FR TPA Bappenas 2026, tab Verbal",
                        "url": "https://docs.google.com/document/d/1CVVgJk9XlUdVR2fes1hKBo7Hew1q40M6-A0VuRnVvo4/edit?tab=t.0",
                        "catatan": "Teks terbaca.",
                    },
                    "kuantitatif": {
                        "judul": "FR TPA Bappenas - Kuantitatif.pdf",
                        "url": "https://drive.google.com/file/d/1aVkJCNFPxE8sAojwXg2JX0owj8N-Z5cl/view",
                        "catatan": "Tab Kuantitatif di Google Doc kosong; FR hanya ada di PDF.",
                    },
                    "penalaran": {
                        "judul": "FR TPA Bappenas 2026, tab Penalaran",
                        "url": "https://docs.google.com/document/d/1CVVgJk9XlUdVR2fes1hKBo7Hew1q40M6-A0VuRnVvo4/edit?tab=t.8m77vk2o5079",
                        "catatan": "Teks terbaca; gambar nomor 31-70 menunggu berkas .docx.",
                    },
                },
                "hash": {
                    "verbal-penalaran.md": hashlib.sha256((REF / "verbal-penalaran.md").read_bytes()).hexdigest(),
                    "kuantitatif.pdf": hashlib.sha256((REF / "kuantitatif.pdf").read_bytes()).hexdigest(),
                },
            },
            ensure_ascii=False,
            indent=1,
        ),
        encoding="utf-8",
    )

    per_subtes = Counter(s["subtes"] for s in soal)
    print(f"RINGKASAN -> {len(soal)} soal FR: verbal {per_subtes['verbal']}, kuantitatif {per_subtes['kuantitatif']}, penalaran {per_subtes['penalaran']}")
    print(f"RINGKASAN -> status {dict(ringkasan)}")
    print(f"RINGKASAN -> sidik {len(potongan_semua)} potongan, {len(kata_uji)} kata uji")
    print(f"BERKAS -> {DATA / 'fr-indeks.json'}")


if __name__ == "__main__":
    main()
