import os
import json
import sqlite3
from datetime import datetime, date, timedelta
from http.server import HTTPServer, SimpleHTTPRequestHandler
import urllib.parse

PORT = 8088
DB_PATH = os.path.join(os.path.dirname(__file__), "weton.db")
STATIC_DIR = os.path.dirname(__file__)

DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
NEPTU_HARI = [4, 3, 7, 8, 6, 9, 5]

PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"]
NEPTU_PASARAN = [5, 9, 7, 4, 8]

ANCHOR_DATE = date(1945, 8, 17) # Jumat Legi

# Makna Watak Neptu Pribadi (Primbon Betaljemur Adammakna)
MAKNA_NEPTU = {
    7: "Pendito Sakti: Suka menyendiri, gemar menuntut ilmu kebatinan, pendiam namun tutur katanya tajam berwibawa.",
    8: "Lakuning Geni: Memiliki ambisi tinggi, temperamental jika tersinggung, namun pemberani dan pekerja gigih.",
    9: "Lakuning Angin: Mudah bergaul, luwes beradaptasi, berjiwa petualang, namun terkadang pendiriannya goyah.",
    10: "Pendito Mbangun Tapa: Sabar, suka menasehati kebaikan, memiliki empati sosial tinggi, pemikir mendalam.",
    11: "Lakuning Setan: Berani mengambil risiko, tidak suka diperintah orang lain, berjiwa perintis, dermawan jika dihargai.",
    12: "Lakuning Kembang: Berparas menawan, tutur kata manis memikat kawan, cinta damai, pembawa ketenangan.",
    13: "Lakuning Lintang: Suka merendah, tidak gemar pamer kekayaan, memancarkan pesona karismatik alami.",
    14: "Lakuning Mbulan: Pengayom handal, menjadi tempat curhat banyak orang, cerdas, pemecah masalah ulung.",
    15: "Lakuning Srengenge: Berjiwa pemimpin agung, tegas, menerangi sesama saat buntu, pantang tunduk pada ketidakadilan.",
    16: "Lakuning Bumi: Pengasih, lapang dada menampung berbagai cobaan hidup, murah rezeki, pelindung keluarga.",
    17: "Lakuning Gunung: Teguh pada pendirian, tenang pembawaannya, berbobot tinggi, tidak mudah goyah oleh hasutan.",
    18: "Paripurna / Dhandhang Gula: Angka kesempurnaan puncak, berwibawa tinggi, disegani kawan maupun lawan, magnet keberuntungan."
}

# 8 Kategori Gandeng Jodoh Jawa (Total Neptu % 8)
KATEGORI_JODOH = {
    1: {
        "nama": "PEGAT (Sisa 1)",
        "status": "buruk",
        "makna_angka": "Total neptu dibagi 8 bersisa 1. Angka ini menandakan ujian kerikil tajam dalam kesabaran.",
        "desc": "Sering timbul perselisihan paham mengenai hal kecil maupun besar. Solusi adat: harus ada pihak yang mengalah dan perbanyak sedekah."
    },
    2: {
        "nama": "RATU (Sisa 2)",
        "status": "baik",
        "makna_angka": "Total neptu dibagi 8 bersisa 2. Angka kemuliaan kedudukan dan martabat.",
        "desc": "Sangat dihormati keluarga dan tetangga. Hubungan serasi, berwibawa, dan disegani lingkungan sekitar."
    },
    3: {
        "nama": "JODOH (Sisa 3)",
        "status": "baik",
        "makna_angka": "Total neptu dibagi 8 bersisa 3. Angka harmoni dan ketetapan takdir.",
        "desc": "Sangat cocok luar dan dalam, saling melengkapi kekurangan, rezeki lancar mengalir, rumah tangga langgeng."
    },
    4: {
        "nama": "TOPO (Sisa 4)",
        "status": "waspada",
        "makna_angka": "Total neptu dibagi 8 bersisa 4. Angka tirakat dan tempaan mental.",
        "desc": "Di awal pernikahan sering menghadapi ujian ekonomi atau perjuangan berat, namun jika tabah kelak hidup makmur sejahtera."
    },
    5: {
        "nama": "TINARI (Sisa 5)",
        "status": "baik",
        "makna_angka": "Total neptu dibagi 8 bersisa 5. Angka lumbung pangan dan kemudahan rezeki.",
        "desc": "Mudah mencari sandang pangan, rezeki kerap datang dari arah tak disangka, rumah tangga dipenuhi keberkahan."
    },
    6: {
        "nama": "PADU (Sisa 6)",
        "status": "waspada",
        "makna_angka": "Total neptu dibagi 8 bersisa 6. Angka adu argumen dan gesekan lidah.",
        "desc": "Kerap berdebat dan berbeda pendapat karena hal sepele, namun tidak sampai berujung perceraian asalkan pandai menahan ego."
    },
    7: {
        "nama": "SUJANAN (Sisa 7)",
        "status": "buruk",
        "makna_angka": "Total neptu dibagi 8 bersisa 7. Angka kerawanan rasa saling curiga.",
        "desc": "Rentan perselisihan akibat kecemburuan atau campur tangan pihak ketiga. Perlu komitmen kesetiaan dan komunikasi transparan."
    },
    0: {
        "nama": "PESTHI (Sisa 8 / 0)",
        "status": "baik",
        "makna_angka": "Total neptu dibagi 8 habis bersisa 0 (genap 8). Angka kedamaian abadi.",
        "desc": "Rumah tangga adem ayem, rukun sentosa hingga masa tua tanpa rintangan besar yang menggoyahkan ikatan cinta."
    }
}

# 12 Khodam Jawa Otentik (Deterministik)
KHODAM_LIST = [
    {"nama": "Singa Barong Putih", "elemen": "Bumi & Wibawa", "sifat": "Pengayom & Tegas", "desc": "Kewibawaan tinggi, marwah terjaga, dan perlindungan tangguh dari marabahaya nyata maupun batin."},
    {"nama": "Kera Putih Hanoman", "elemen": "Angin & Kecerdasan", "sifat": "Cekatan & Berani", "desc": "Gerak cepat, tanggap dalam situasi sulit, pemikir taktis, dan pantang menyerah sebelum tuntas."},
    {"nama": "Naga Emas Jawa", "elemen": "Cahaya & Logam", "sifat": "Pemimpin & Magnet Rezeki", "desc": "Daya pikat kepemimpinan, auranya mengundang rezeki, dan pembawa jalan kesuksesan besar."},
    {"nama": "Kyai Semar Bodronoyo", "elemen": "Air & Rasa", "sifat": "Bijaksana & Pengasih", "desc": "Ketentraman jiwa, tutur kata menyejukkan hati yang panas, serta membawa berkah perdamaian."},
    {"nama": "Harimau Kumbang", "elemen": "Api Hitam", "sifat": "Setia & Pelindung", "desc": "Keberanian luar biasa, setia pada komitmen dan janji, serta pelindung keluarga dari fitnah."},
    {"nama": "Garuda Kencana", "elemen": "Langit & Emas", "sifat": "Visioner & Adil", "desc": "Wawasan luas melampaui zaman, pandangan jauh ke depan, dan ketegasan dalam menegakkan kebenaran."},
    {"nama": "Ksatria Pringgondani", "elemen": "Batu Karang", "sifat": "Kuat & Tahan Banting", "desc": "Ketabahan tanpa batas dalam menghadapi ujian hidup, pekerja keras tanpa mengeluh."},
    {"nama": "Maung Bodas", "elemen": "Kabut Suci", "sifat": "Peka & Waspada", "desc": "Insting tajam membaca gelagat lawan, kepekaan batin alami, serta menjunjung tinggi kejujuran."},
    {"nama": "Kebo Landoh", "elemen": "Tanah Gemah", "sifat": "Sabar & Kokoh", "desc": "Daya tahan mental prima, berlapang dada, dan tidak mudah terprovokasi provokasi pihak lain."},
    {"nama": "Cakrawati Pinilih", "elemen": "Bunga Melati", "sifat": "Kasih & Welas Asih", "desc": "Aura pengasihan murni, disegani dengan kelembutan, dan menjadi pendamai kala suasana ricuh."},
    {"nama": "Banteng Wulung", "elemen": "Baja Hitam", "sifat": "Prinsipil & Gigih", "desc": "Pantang mundur dalam memperjuangkan hak, kokoh membela keadilan, dan tidak gentar pada intimidasi."},
    {"nama": "Kuntara Jenar", "elemen": "Fajar Surya", "sifat": "Solutif & Cemerlang", "desc": "Aura kecerahan akal, pembuka jalan dari kebuntuan persoalan, dan membawa solusi nyata."}
]

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS riwayat_cek (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tipe TEXT DEFAULT 'weton',
            tgl_p1 TEXT NOT NULL,
            weton_p1 TEXT NOT NULL,
            neptu_p1 INTEGER NOT NULL,
            khodam_p1 TEXT,
            tgl_p2 TEXT,
            weton_p2 TEXT,
            neptu_p2 INTEGER,
            khodam_p2 TEXT,
            total_neptu INTEGER,
            kategori_jodoh TEXT,
            status_jodoh TEXT,
            keterangan TEXT,
            tgl_nikah_rekomendasi TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # Pastikan kolom tipe dan tgl_nikah_rekomendasi ada jika database sudah ada sebelumnya
    cols = [col[1] for col in cur.execute("PRAGMA table_info(riwayat_cek)").fetchall()]
    if "tipe" not in cols:
        cur.execute("ALTER TABLE riwayat_cek ADD COLUMN tipe TEXT DEFAULT 'weton'")
    if "tgl_nikah_rekomendasi" not in cols:
        cur.execute("ALTER TABLE riwayat_cek ADD COLUMN tgl_nikah_rekomendasi TEXT")
    conn.commit()
    conn.close()

def hitung_weton(date_str):
    d = datetime.strptime(date_str, "%Y-%m-%d").date()
    day_idx = d.weekday()
    hari = DAYS[day_idx]
    neptu_h = NEPTU_HARI[day_idx]

    diff_days = (d - ANCHOR_DATE).days
    pasaran_idx = diff_days % 5
    pasaran = PASARAN[pasaran_idx]
    neptu_p = NEPTU_PASARAN[pasaran_idx]

    total_neptu = neptu_h + neptu_p
    weton = f"{hari} {pasaran}"

    # Makna Watak Neptu Tunggal
    watak = MAKNA_NEPTU.get(total_neptu, "Watak berkepribadian seimbang, pekerja keras, dan memiliki prinsip hidup kokoh.")

    # Khodam deterministik 100% konsisten berdasar tanggal lahir & neptu
    hash_val = (total_neptu * 7 + d.day * 13 + d.month * 5 + d.year) % len(KHODAM_LIST)
    khodam = KHODAM_LIST[hash_val]

    return {
        "tanggal": date_str,
        "hari": hari,
        "neptu_hari": neptu_h,
        "pasaran": pasaran,
        "neptu_pasaran": neptu_p,
        "weton": weton,
        "neptu": total_neptu,
        "watak": watak,
        "khodam": khodam
    }

def cari_hari_baik_nikah(neptu_gabungan, base_date=None, range_days=60):
    if base_date is None:
        start_d = date.today()
    else:
        start_d = datetime.strptime(base_date, "%Y-%m-%d").date()

    rekomendasi = []
    for i in range(7, 7 + range_days):
        target = start_d + timedelta(days=i)
        w = hitung_weton(target.strftime("%Y-%m-%d"))
        neptu_hari_akad = w["neptu"]
        total_semua = neptu_gabungan + neptu_hari_akad

        sisa_panca = total_semua % 5
        sisa_catur = total_semua % 4

        if sisa_panca in [1, 2, 3] and sisa_catur in [1, 2]:
            makna_panca = {
                1: "Sri: Membawa kemuliaan, kehormatan keluarga, dan welas asih sesama.",
                2: "Rejeki: Pintu rezeki terbuka luas, usaha lancar tanpa kesulitan sandang pangan.",
                3: "Gedhong: Berpotensi mengumpulkan harta benda, rumah tangga mapan dan makmur."
            }[sisa_panca]

            rekomendasi.append({
                "tanggal": target.strftime("%Y-%m-%d"),
                "weton": w["weton"],
                "neptu_hari": neptu_hari_akad,
                "total_bobot": total_semua,
                "makna_hari": makna_panca
            })
            if len(rekomendasi) >= 4:
                break

    return rekomendasi

def simpan_dan_proses(payload):
    tipe = payload.get("tipe", "weton") # "weton", "jodoh", atau "khodam"
    tgl1 = payload.get("dob1")
    tgl2 = payload.get("dob2")

    if not tgl1:
        raise ValueError("Tanggal pertama wajib diisi!")

    p1 = hitung_weton(tgl1)
    p2 = hitung_weton(tgl2) if tgl2 else None

    gandeng = None
    hari_baik = []

    if tipe == "jodoh" and p2:
        total = p1["neptu"] + p2["neptu"]
        sisa = total % 8
        kat = KATEGORI_JODOH[sisa]
        hari_baik = cari_hari_baik_nikah(total)

        gandeng = {
            "total_neptu": total,
            "sisa_bagi": sisa,
            "kategori": kat["nama"],
            "status": kat["status"],
            "makna_angka": kat["makna_angka"],
            "desc": kat["desc"],
            "rekomendasi_tanggal": hari_baik
        }

    # Simpan diam-diam ke SQLite internal (backend saja, tidak dipamerkan di UI)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO riwayat_cek (
            tipe, tgl_p1, weton_p1, neptu_p1, khodam_p1,
            tgl_p2, weton_p2, neptu_p2, khodam_p2,
            total_neptu, kategori_jodoh, status_jodoh, keterangan, tgl_nikah_rekomendasi
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        tipe,
        p1["tanggal"], p1["weton"], p1["neptu"], p1["khodam"]["nama"],
        p2["tanggal"] if p2 else None,
        p2["weton"] if p2 else None,
        p2["neptu"] if p2 else None,
        p2["khodam"]["nama"] if p2 else None,
        gandeng["total_neptu"] if gandeng else None,
        gandeng["kategori"] if gandeng else None,
        gandeng["status"] if gandeng else None,
        gandeng["desc"] if gandeng else None,
        json.dumps([h["tanggal"] for h in hari_baik]) if hari_baik else None
    ))
    conn.commit()
    inserted_id = cur.lastrowid
    conn.close()

    return {
        "status": "success",
        "id": inserted_id,
        "tipe": tipe,
        "p1": p1,
        "p2": p2,
        "gandeng": gandeng
    }

def ambil_riwayat(limit=15):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute("""
        SELECT id, tipe, tgl_p1, weton_p1, neptu_p1, khodam_p1,
               tgl_p2, weton_p2, neptu_p2, khodam_p2,
               total_neptu, kategori_jodoh, status_jodoh, created_at
        FROM riwayat_cek
        ORDER BY id DESC LIMIT ?
    """, (limit,))
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows

class WetonHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/riwayat":
            data = ambil_riwayat()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(json.dumps(data).encode("utf-8"))
            return
        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/hitung":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length).decode("utf-8")
            try:
                payload = json.loads(body)
                hasil = simpan_dan_proses(payload)
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps(hasil).encode("utf-8"))
            except Exception as e:
                self.send_response(400)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": str(e)}).encode("utf-8"))
            return
        self.send_response(404)
        self.end_headers()

if __name__ == "__main__":
    init_db()
    print(f"Backend Weton Aktif di: http://127.0.0.1:{PORT}")
    server = HTTPServer(("127.0.0.1", PORT), WetonHandler)
    server.serve_forever()
