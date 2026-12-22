# Valika Wedding Organizer - Landing Page

Aplikasi landing page & admin panel menggunakan **React 19**, **Node.js (node:sqlite)**, dan **Vite**.

## Prasyarat
- Node.js >= 22 (menggunakan fitur bawaan `node:sqlite`)

## Instalasi
```bash
npm install
```

## Cara Menjalankan

### Mode Produksi (Single Server)
```bash
npm run build
npm start
```
Buka browser di `http://localhost:3000`.

### Mode Development
Jalankan server backend (SQLite API):
```bash
node server.js
```
Di terminal lain, jalankan Vite dev server:
```bash
npm run dev
```
Buka browser di `http://localhost:5173`.

## Kredensial Admin
- **URL Admin**: `http://localhost:3000/admin` (bisa langsung tanpa `#`)
- **Username**: `admin`
Tetapkan VALIKA_ADMIN_PASSWORD sebelum menjalankan server untuk membuat akun admin pada database baru. Akun yang sudah ada tidak berubah.

## Fitur
- **Landing Page**: Menampilkan data real-time dari SQLite (`/api/data`).
- **Form Konsultasi (Leads)**: Calon pengantin mengisi formulir, otomatis tersimpan ke SQLite (`leads`) dan menghubungkan ke WhatsApp.
- **Admin Dashboard (CRUD)**: Akses langsung via URL `http://localhost:3000/admin` (dilindungi sistem login).
  - **Ringkasan & Leads**: KPI metrik, filter pencarian, ubah status *Baru/Dihubungi*, direct chat WhatsApp, dan hapus riwayat.
  - **Data Karyawan**: CRUD staf/kru WO (nama, posisi/jabatan, kontak WA, toggle status aktif/cuti/non-aktif).
  - **Paket Pernikahan**: Tambah, edit harga/fasilitas, set paket unggulan, dan hapus.
  - **Layanan Unggulan**: Tambah, edit, dan hapus jenis layanan.
  - **Portofolio Galeri**: Tambah, edit foto & venue, dan hapus.
  - **Testimoni Klien**: Tambah, edit ulasan, dan hapus.
  - **Konten Umum**: Edit nomor WhatsApp, hero banner, teks tentang kami, dan angka statistik.

## Pengujian
```bash
npm test
```
