// Kalkulator Weton, Primbon Jawa, Gandeng Jodoh & Khodam
// Logika komputasi client-side murni (berjalan langsung via file:/// maupun web server)
// Riwayat otomatis tersimpan di Database (IndexedDB & SQLite backend) tanpa ditampilkan di UI depan.

// Konstanta Kalender Jawa & Pasaran
const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const NEPTU_HARI = [5, 4, 3, 7, 8, 6, 9]; // Minggu=5, Senin=4, Selasa=3, dst.

const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
const NEPTU_PASARAN = [5, 9, 7, 4, 8];

// Patokan Anchor: 17 Agustus 1945 = Jumat Legi
const ANCHOR_UTC = Date.UTC(1945, 7, 17);

// Makna Watak Neptu Tunggal (Primbon Betaljemur Adammakna)
const MAKNA_NEPTU = {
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
};

// 8 Kategori Gandeng Jodoh Jawa (Total Neptu % 8)
const KATEGORI_JODOH = {
  1: {
    nama: "PEGAT (Sisa 1)",
    status: "buruk",
    makna_angka: "Total neptu dibagi 8 bersisa 1. Angka ini menandakan ujian kerikil tajam dalam kesabaran.",
    desc: "Sering timbul perselisihan paham mengenai hal kecil maupun besar. Solusi adat: harus ada pihak yang mengalah dan perbanyak sedekah."
  },
  2: {
    nama: "RATU (Sisa 2)",
    status: "baik",
    makna_angka: "Total neptu dibagi 8 bersisa 2. Angka kemuliaan kedudukan dan martabat.",
    desc: "Sangat dihormati keluarga dan tetangga. Hubungan serasi, berwibawa, dan disegani lingkungan sekitar."
  },
  3: {
    nama: "JODOH (Sisa 3)",
    status: "baik",
    makna_angka: "Total neptu dibagi 8 bersisa 3. Angka harmoni dan ketetapan takdir.",
    desc: "Sangat cocok luar dan dalam, saling melengkapi kekurangan, rezeki lancar mengalir, rumah tangga langgeng."
  },
  4: {
    nama: "TOPO (Sisa 4)",
    status: "waspada",
    makna_angka: "Total neptu dibagi 8 bersisa 4. Angka tirakat dan tempaan mental.",
    desc: "Di awal pernikahan sering menghadapi ujian ekonomi atau perjuangan berat, namun jika tabah kelak hidup makmur sejahtera."
  },
  5: {
    nama: "TINARI (Sisa 5)",
    status: "baik",
    makna_angka: "Total neptu dibagi 8 bersisa 5. Angka lumbung pangan dan kemudahan rezeki.",
    desc: "Mudah mencari sandang pangan, rezeki kerap datang dari arah tak disangka, rumah tangga dipenuhi keberkahan."
  },
  6: {
    nama: "PADU (Sisa 6)",
    status: "waspada",
    makna_angka: "Total neptu dibagi 8 bersisa 6. Angka adu argumen dan gesekan lidah.",
    desc: "Kerap berdebat dan berbeda pendapat karena hal sepele, namun tidak sampai berujung perceraian asalkan pandai menahan ego."
  },
  7: {
    nama: "SUJANAN (Sisa 7)",
    status: "buruk",
    makna_angka: "Total neptu dibagi 8 bersisa 7. Angka kerawanan rasa saling curiga.",
    desc: "Rentan perselisihan akibat kecemburuan atau campur tangan pihak ketiga. Perlu komitmen kesetiaan dan komunikasi transparan."
  },
  0: {
    nama: "PESTHI (Sisa 8 / 0)",
    status: "baik",
    makna_angka: "Total neptu dibagi 8 habis bersisa 0 (genap 8). Angka kedamaian abadi.",
    desc: "Rumah tangga adem ayem, rukun sentosa hingga masa tua tanpa rintangan besar yang menggoyahkan ikatan cinta."
  }
};

// 12 Khodam Jawa Otentik (Deterministik)
const KHODAM_LIST = [
  { nama: "Singa Barong Putih", elemen: "Bumi & Wibawa", sifat: "Pengayom & Tegas", desc: "Kewibawaan tinggi, marwah terjaga, dan perlindungan tangguh dari marabahaya nyata maupun batin." },
  { nama: "Kera Putih Hanoman", elemen: "Angin & Kecerdasan", sifat: "Cekatan & Berani", desc: "Gerak cepat, tanggap dalam situasi sulit, pemikir taktis, dan pantang menyerah sebelum tuntas." },
  { nama: "Naga Emas Jawa", elemen: "Cahaya & Logam", sifat: "Pemimpin & Magnet Rezeki", desc: "Daya pikat kepemimpinan, auranya mengundang rezeki, dan pembawa jalan kesuksesan besar." },
  { nama: "Kyai Semar Bodronoyo", elemen: "Air & Rasa", sifat: "Bijaksana & Pengasih", desc: "Ketentraman jiwa, tutur kata menyejukkan hati yang panas, serta membawa berkah perdamaian." },
  { nama: "Harimau Kumbang", elemen: "Api Hitam", sifat: "Setia & Pelindung", desc: "Keberanian luar biasa, setia pada komitmen dan janji, serta pelindung keluarga dari fitnah." },
  { nama: "Garuda Kencana", elemen: "Langit & Emas", sifat: "Visioner & Adil", desc: "Wawasan luas melampaui zaman, pandangan jauh ke depan, dan ketegasan dalam menegakkan kebenaran." },
  { nama: "Ksatria Pringgondani", elemen: "Batu Karang", sifat: "Kuat & Tahan Banting", desc: "Ketabahan tanpa batas dalam menghadapi ujian hidup, pekerja keras tanpa mengeluh." },
  { nama: "Maung Bodas", elemen: "Kabut Suci", sifat: "Peka & Waspada", desc: "Insting tajam membaca gelagat lawan, kepekaan batin alami, serta menjunjung tinggi kejujuran." },
  { nama: "Kebo Landoh", elemen: "Tanah Gemah", sifat: "Sabar & Kokoh", desc: "Daya tahan mental prima, berlapang dada, dan tidak mudah terprovokasi provokasi pihak lain." },
  { nama: "Cakrawati Pinilih", elemen: "Bunga Melati", sifat: "Kasih & Welas Asih", desc: "Aura pengasihan murni, disegani dengan kelembutan, dan menjadi pendamai kala suasana ricuh." },
  { nama: "Banteng Wulung", elemen: "Baja Hitam", sifat: "Prinsipil & Gigih", desc: "Pantang mundur dalam memperjuangkan hak, kokoh membela keadilan, dan tidak gentar pada intimidasi." },
  { nama: "Kuntara Jenar", elemen: "Fajar Surya", sifat: "Solutif & Cemerlang", desc: "Aura kecerahan akal, pembuka jalan dari kebuntuan persoalan, dan membawa solusi nyata." }
];

// Helper: Format Tanggal Indonesia
function formatTanggalIndo(tglStr) {
  if (!tglStr) return "-";
  const [y, m, d] = tglStr.split("-");
  const bulan = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  return `${parseInt(d, 10)} ${bulan[parseInt(m, 10) - 1]} ${y}`;
}

// Fungsi Hitung Weton Tunggal
function hitungWeton(dateStr) {
  if (!dateStr) return null;
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  const targetUtc = Date.UTC(year, month - 1, day);
  const dateObj = new Date(targetUtc);

  const dayIdx = dateObj.getUTCDay();
  const hari = DAYS[dayIdx];
  const neptuH = NEPTU_HARI[dayIdx];

  const diffDays = Math.round((targetUtc - ANCHOR_UTC) / (24 * 60 * 60 * 1000));
  const pasaranIdx = ((diffDays % 5) + 5) % 5;
  const pasaran = PASARAN[pasaranIdx];
  const neptuP = NEPTU_PASARAN[pasaranIdx];

  const totalNeptu = neptuH + neptuP;
  const weton = `${hari} ${pasaran}`;

  const watak = MAKNA_NEPTU[totalNeptu] || "Watak berkepribadian seimbang, pekerja keras, dan memiliki prinsip hidup kokoh.";

  // Khodam deterministik 100% konsisten berdasar tanggal lahir & neptu
  const hashVal = Math.abs((totalNeptu * 7 + day * 13 + month * 5 + year) % KHODAM_LIST.length);
  const khodam = KHODAM_LIST[hashVal];

  return {
    tanggal: dateStr,
    hari,
    neptu_hari: neptuH,
    pasaran,
    neptu_pasaran: neptuP,
    weton,
    neptu: totalNeptu,
    watak,
    khodam
  };
}

// Fungsi Rekomendasi Hari Baik Nikah (Petung Salokantara)
function cariHariBaikNikah(neptuGabungan, startDateStr = null, rangeDays = 60) {
  let start = startDateStr ? new Date(startDateStr) : new Date();
  if (isNaN(start.getTime())) start = new Date();

  const rekomendasi = [];
  for (let i = 7; i < 7 + rangeDays; i++) {
    const target = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, "0");
    const d = String(target.getDate()).padStart(2, "0");
    const targetStr = `${y}-${m}-${d}`;

    const w = hitungWeton(targetStr);
    const neptuHariAkad = w.neptu;
    const totalSemua = neptuGabungan + neptuHariAkad;

    const sisaPanca = totalSemua % 5;
    const sisaCatur = totalSemua % 4;

    if ([1, 2, 3].includes(sisaPanca) && [1, 2].includes(sisaCatur)) {
      const maknaPanca = {
        1: "Sri: Membawa kemuliaan, kehormatan keluarga, dan welas asih sesama.",
        2: "Rejeki: Pintu rezeki terbuka luas, usaha lancar tanpa kesulitan sandang pangan.",
        3: "Gedhong: Berpotensi mengumpulkan harta benda, rumah tangga mapan dan makmur."
      }[sisaPanca];

      rekomendasi.push({
        tanggal: targetStr,
        weton: w.weton,
        neptu_hari: neptuHariAkad,
        total_bobot: totalSemua,
        makna_hari: maknaPanca
      });

      if (rekomendasi.length >= 4) break;
    }
  }

  return rekomendasi;
}

// ==========================================
// DATABASE STORAGE ENGINE (Lokal & Silen)
// Disimpan di Database, TIDAK diperlihatkan di UI depan
// ==========================================
const DB_NAME = "BejoWetonDB";
const STORE_NAME = "riwayat_cek";

function initIndexedDB() {
  return new Promise((resolve) => {
    if (!window.indexedDB) {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
        store.createIndex("tipe", "tipe", { unique: false });
        store.createIndex("created_at", "created_at", { unique: false });
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = () => resolve(null);
  });
}

async function simpanKeDatabase(record) {
  record.created_at = new Date().toISOString();

  // 1. Simpan ke IndexedDB browser
  try {
    const db = await initIndexedDB();
    if (db) {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).add(record);
    }
  } catch (err) {
    // fallback localStorage
    try {
      const existing = JSON.parse(localStorage.getItem(STORE_NAME) || "[]");
      existing.unshift(record);
      if (existing.length > 50) existing.pop();
      localStorage.setItem(STORE_NAME, JSON.stringify(existing));
    } catch (lsErr) {}
  }

  // 2. Simpan juga ke SQLite backend jika dibuka lewat HTTP server (silent background)
  if (window.location.protocol.startsWith("http")) {
    const endpoints = ["/api/hitung"];
    for (const ep of endpoints) {
      fetch(ep, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record)
      }).catch(() => {});
    }
  }
}

// ==========================================
// INTERAKSI UI & EVENT HANDLERS
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  // 1. Tab Navigasi
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-tab");

      tabBtns.forEach((b) => b.classList.remove("active"));
      tabPanels.forEach((p) => p.classList.remove("active"));

      btn.classList.add("active");
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) targetPanel.classList.add("active");
    });
  });

  // 2. Tombol Cek Weton Tunggal
  const btnCekWeton = document.getElementById("btnCekWeton");
  const singleDob = document.getElementById("singleDob");
  const resWeton = document.getElementById("resWeton");

  if (btnCekWeton && singleDob && resWeton) {
    btnCekWeton.addEventListener("click", () => {
      const tgl = singleDob.value;
      if (!tgl) {
        alert("Silakan pilih tanggal lahir Anda terlebih dahulu!");
        singleDob.focus();
        return;
      }

      const hasil = hitungWeton(tgl);
      if (!hasil) return;

      document.getElementById("wetonBadge").textContent = hasil.weton;
      document.getElementById("neptuBadge").textContent = `Neptu: ${hasil.neptu}`;
      document.getElementById("infoHari").textContent = `${hasil.hari} (${hasil.neptu_hari})`;
      document.getElementById("infoPasaran").textContent = `${hasil.pasaran} (${hasil.neptu_pasaran})`;
      document.getElementById("infoBobot").textContent = `${hasil.neptu_hari} + ${hasil.neptu_pasaran} = ${hasil.neptu}`;
      document.getElementById("watakTitle").textContent = `Makna Angka Watak Neptu ${hasil.neptu}`;
      document.getElementById("watakDesc").textContent = hasil.watak;

      resWeton.style.display = "block";
      resWeton.scrollIntoView({ behavior: "smooth", block: "start" });

      // Simpan riwayat di database saja (tidak ditampilkan di depan)
      simpanKeDatabase({
        tipe: "weton",
        dob1: tgl,
        weton: hasil.weton,
        neptu: hasil.neptu,
        watak: hasil.watak
      });
    });
  }

  // 3. Tombol Gandeng Jodoh
  const btnCekJodoh = document.getElementById("btnCekJodoh");
  const jodohDob1 = document.getElementById("jodohDob1");
  const jodohDob2 = document.getElementById("jodohDob2");
  const resJodoh = document.getElementById("resJodoh");

  if (btnCekJodoh && jodohDob1 && jodohDob2 && resJodoh) {
    btnCekJodoh.addEventListener("click", () => {
      const tgl1 = jodohDob1.value;
      const tgl2 = jodohDob2.value;

      if (!tgl1 || !tgl2) {
        alert("Silakan lengkapi tanggal lahir kedua pasangan!");
        if (!tgl1) jodohDob1.focus();
        else jodohDob2.focus();
        return;
      }

      const p1 = hitungWeton(tgl1);
      const p2 = hitungWeton(tgl2);
      if (!p1 || !p2) return;

      const totalNeptu = p1.neptu + p2.neptu;
      const sisa = totalNeptu % 8;
      const kat = KATEGORI_JODOH[sisa];
      const hariBaik = cariHariBaikNikah(totalNeptu, tgl1);

      document.getElementById("jodohWeton1").textContent = `P1: ${p1.weton} (${p1.neptu})`;
      document.getElementById("jodohWeton2").textContent = `P2: ${p2.weton} (${p2.neptu})`;
      document.getElementById("jodohTotal").textContent = `Total Neptu: ${totalNeptu}`;

      const cardStatus = document.getElementById("statusJodohCard");
      cardStatus.className = `status-card ${kat.status}`;
      document.getElementById("jodohKategori").textContent = `Kategori: ${kat.nama}`;
      document.getElementById("jodohMaknaAngka").textContent = kat.makna_angka;
      document.getElementById("jodohPenjelasan").textContent = kat.desc;

      const daftarHariBaik = document.getElementById("daftarHariBaik");
      if (daftarHariBaik) {
        daftarHariBaik.innerHTML = hariBaik.map((hb) => `
          <div class="date-row">
            <div class="date-head">
              <span>${formatTanggalIndo(hb.tanggal)} (${hb.weton})</span>
              <span class="badge badge-gold">Neptu ${hb.neptu_hari}</span>
            </div>
            <p style="font-size:0.85rem; color:#94a3b8; margin:0;">${hb.makna_hari}</p>
          </div>
        `).join("");
      }

      resJodoh.style.display = "block";
      resJodoh.scrollIntoView({ behavior: "smooth", block: "start" });

      // Simpan riwayat di database saja
      simpanKeDatabase({
        tipe: "jodoh",
        dob1: tgl1,
        dob2: tgl2,
        weton_p1: p1.weton,
        weton_p2: p2.weton,
        total_neptu: totalNeptu,
        kategori: kat.nama,
        status: kat.status
      });
    });
  }

  // 4. Tombol Cek Khodam Pendamping
  const btnCekKhodam = document.getElementById("btnCekKhodam");
  const khodamDob = document.getElementById("khodamDob");
  const resKhodam = document.getElementById("resKhodam");

  if (btnCekKhodam && khodamDob && resKhodam) {
    btnCekKhodam.addEventListener("click", () => {
      const tgl = khodamDob.value;
      if (!tgl) {
        alert("Silakan masukkan tanggal lahir untuk membuka tabir khodam!");
        khodamDob.focus();
        return;
      }

      const hasil = hitungWeton(tgl);
      if (!hasil) return;

      const kh = hasil.khodam;
      document.getElementById("khodamNama").textContent = kh.nama;
      document.getElementById("khodamElemen").textContent = `Elemen: ${kh.elemen}`;
      document.getElementById("khodamSifat").textContent = `Sifat: ${kh.sifat}`;
      document.getElementById("khodamKeterangan").textContent = kh.desc;

      resKhodam.style.display = "block";
      resKhodam.scrollIntoView({ behavior: "smooth", block: "start" });

      // Simpan riwayat di database saja
      simpanKeDatabase({
        tipe: "khodam",
        dob1: tgl,
        khodam: kh.nama,
        elemen: kh.elemen,
        sifat: kh.sifat
      });
    });
  }
});
