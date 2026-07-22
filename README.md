# Sistem Administrasi Guru — SD Negeri (Migrasi ke React + Firebase)

## Status: Fase 11 — Cetak PDF + Siap Deploy

Semua modul fungsional sudah selesai:
- Login (pilih nama) & Dashboard
- Sidebar & routing sesuai role
- Pengaturan (profil sekolah, jadwal absen masuk, master data kelas/mapel/guru)
- Data Siswa (import massal, generate & cetak kartu barcode QR)
- Absen Masuk (scan webcam QR + rekap harian, auto-alpa tanpa Cloud Functions)
- Absensi Mapel (input per pertemuan + laporan rekap bulanan, upsert-safe)
- Penilaian (input nilai + leger dinamis, upsert-safe)
- Agenda (jurnal mengajar)
- Guru Wali (siswa bimbingan + catatan konseling)
- Cetak PDF di semua laporan (Absen Masuk, Absensi, Nilai, Agenda, Wali)

## Cara Menjalankan (Development)

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Isi data guru

Untuk data dummy (uji coba awal):
```bash
npm run seed
```

Untuk data guru & staf **asli** SD Negeri 106817 Sidodadi (menghapus dulu semua user lama, lalu isi 19 guru + 1 admin/Kepala Sekolah):
```bash
npm run seed:asli
```

> Jalankan salah satu saja sesuai kebutuhan. `seed:asli` akan **menghapus semua user yang ada** sebelum menulis data baru — jangan dijalankan kalau sudah ada data guru manual yang ingin dipertahankan.

### 3. Jalankan mode development

```bash
npm run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`).

## Cara Deploy ke Firebase Hosting (Production)

Dikerjakan dari folder **root** project (bukan dari dalam `frontend/`):

### 1. Login Firebase CLI (kalau belum)

```bash
firebase login
```

### 2. Build frontend untuk production

```bash
cd frontend
npm run build
cd ..
```

Ini menghasilkan folder `frontend/dist` — inilah yang akan di-upload ke Hosting (sudah diatur di `firebase.json`).

### 3. Deploy rules + hosting

```bash
firebase deploy --only firestore:rules,hosting
```

Setelah selesai, terminal akan menampilkan URL publik seperti:
```
Hosting URL: https://sdn-absensi-sekolah.web.app
```

Itulah alamat yang bisa dibuka guru-guru dari laptop/HP mereka.

### Kalau ada perubahan kode setelah ini

Ulangi langkah 2 dan 3 saja (build lalu deploy) — tidak perlu ulang `firebase login` atau `firebase init`.

## Struktur Project

```
sdn-absensi-sekolah/
├── firebase.json          # config Hosting & Firestore rules
├── .firebaserc             # penunjuk ke project Firebase (sdn-absensi-sekolah)
├── firestore.rules         # aturan akses (masih terbuka, lihat catatan di dalam file)
├── firestore.indexes.json
│
└── frontend/
    ├── scripts/
    │   ├── seed.mjs             # data dummy
    │   └── seed-data-asli.mjs   # data guru & staf asli
    └── src/
        ├── firebase.ts
        ├── types/index.ts
        ├── context/AuthContext.tsx
        ├── hooks/useNamaSekolah.ts
        ├── services/            # satu file per modul (configService, siswaService, dst.)
        ├── utils/printPdf.ts    # cetak laporan ke PDF (jsPDF + autoTable)
        ├── components/          # Sidebar, Layout, LoginScreen, Placeholder
        └── pages/                # satu file per halaman/menu
```

## Catatan Keamanan (masih berlaku)

`firestore.rules` saat ini mengizinkan baca/tulis bebas karena aplikasi belum
pakai Firebase Auth sungguhan (kesepakatan sementara sampai pihak sekolah
memutuskan soal login berpassword). Jangan sebarkan URL aplikasi secara
publik dulu — terutama sekarang datanya sudah berisi data guru/staf asli.
