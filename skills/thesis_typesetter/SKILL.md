# Thesis & Academic Manuscript Typesetter Skill (Penata Skripsi Docu)

## Mission Objective
Membekali **Docu (Document Architect - Lantai 3)** dengan kemampuan menyusun, menata tata letak (typesetting), dan memformat dokumen akademik tingkat tinggi: **Skripsi (S1)**, **Tesis (S2)**, **Disertasi (S3)**, serta **Jurnal Ilmiah** sesuai standar baku perguruan tinggi di Indonesia (Kemendikbudristek & Buku Panduan Skripsi Universitas).

## Standar Baku Penataan Skripsi Indonesia

### 1. Tata Letak Halaman & Margin Baku (Aturan 4-4-3-3)
- **Ukuran Kertas**: A4 (210 x 297 mm)
- **Batas Kiri (Left Margin)**: 4 cm (1.58 inch) - ruang penjilidan
- **Batas Atas (Top Margin)**: 4 cm (1.58 inch)
- **Batas Kanan (Right Margin)**: 3 cm (1.18 inch)
- **Batas Bawah (Bottom Margin)**: 3 cm (1.18 inch)

### 2. Tipografi & Hirarki Teks
- **Font Utama**: Times New Roman / Arial (default: Times New Roman)
- **Ukuran Font**:
  - Judul Sampul & Judul Bab: 14 pt, **Bold**, Huruf Kapital (Uppercase), Rata Tengah (Center)
  - Sub-bab (Heading 2): 12 pt, **Bold**, Title Case, Rata Kiri
  - Anak Sub-bab (Heading 3): 12 pt, **Bold / Italic**, Rata Kiri
  - Teks Isi / Paragraf: 12 pt, Normal, Rata Kanan-Kiri (Justified)
  - Judul Tabel & Keterangan Gambar: 10 - 11 pt
  - Catatan Kaki (Footnote) / Abstrak: 10 - 11 pt, 1 Spasi
- **Spasi Antar-Baris (Line Spacing)**:
  - Teks Isi Bab: 1.5 spasi atau 2.0 spasi (double) sesuai panduan kampus
  - Abstrak, Kutipan Langsung > 4 baris, Daftar Pustaka, Judul Tabel/Gambar: 1.0 spasi (single)
- **Indentasi Paragraf**: Baris pertama menjorok ke dalam 1 cm (0.5 inch / tab 1.27 cm).

### 3. Struktur Anatomi Skripsi Lengkap
1. **Bagian Awal (Halaman Romawi Kecil: i, ii, iii...)**:
   - Halaman Judul Luar & Judul Dalam
   - Halaman Pengesahan Pembimbing & Penguji
   - Halaman Pernyataan Keaslian Skripsi (Bebas Plagiasi)
   - Kata Pengantar & Ucapan Terima Kasih
   - Abstrak (Bahasa Indonesia & Bahasa Inggris)
   - Daftar Isi, Daftar Tabel, Daftar Gambar, Daftar Lampiran
2. **Bagian Utama (Angka Arab: 1, 2, 3...)**:
   - **BAB I: PENDAHULUAN** (Latar Belakang, Rumusan Masalah, Tujuan, Manfaat, Batasan Masalah)
   - **BAB II: TINJAUAN PUSTAKA / LANDASAN TEORI** (Penelitian Terdahulu, Teori Dasar, Kerangka Pikir, Hipotesis)
   - **BAB III: METODOLOGI PENELITIAN** (Desain Penelitian, Waktu & Tempat, Populasi/Sampel, Pengumpulan Data, Analisis Data)
   - **BAB IV: HASIL PENELITIAN DAN PEMBAHASAN** (Deskripsi Data, Analisis Pengujian, Pembahasan Hasil)
   - **BAB V: KESIMPULAN DAN SARAN** (Simpulan Inti, Saran Aplikatif & Akademik)
3. **Bagian Akhir**:
   - **Daftar Pustaka** (Standar APA 7th Edition atau IEEE, diurutkan abjad, hanging indent 1.27 cm)
   - **Lampiran-Lampiran** (Kuesioner, Surat Izin Riset, Logbook, Kode Program, Output SPSS/Python)
   - **Biodata / Riwayat Hidup Penulis**

### 4. Sistem Penomoran Halaman (Page Numbering)
- **Bagian Awal**: Angka romawi kecil (`i, ii, iii, iv...`) di bagian tengah bawah.
- **Bagian Bab**:
  - Halaman pertama setiap Bab (halaman judul bab): Angka arab di **tengah bawah**.
  - Halaman lanjutan dalam bab yang sama: Angka arab di **sudut kanan atas**.

### 5. Format Sitasi & Daftar Pustaka
- Mendukung format **APA 7th** (Author-Date) dan **IEEE** (Numeric [1]).
- Menggunakan gantung indent (hanging indent) untuk referensi.

## Implementasi Kode Docu (Python-docx & ReportLab)
Docu siap membuatkan template instan, mengonversi draft kasar menjadi skripsi berformat rapi, atau menyusun template skripsi Microsoft Word (.docx) siap pakai dengan satu kali perintah.