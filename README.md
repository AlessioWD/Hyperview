# Hyperview — Prototipe Web App & Web Desktop (47 Layar)

Prototipe interaktif berbasis **React 18 + Vite + TypeScript + Tailwind CSS + React Router v6 + Recharts + Lucide Icons** dengan *shared state* persisten di `localStorage`.

Seluruh peran berbagi data tiket, aset, notifikasi, antrean offline, dan `audit_log` secara real-time di browser yang sama:
`OCC-07` → `MGR-02` → `MGR-03/04` → `MGR-05` → `TEC-01..06` (atau offline `TEC-07/08`) → `MGR-06/07` → `OCC-12` (Rating).

## Cara Menjalankan

```bash
npm install
npm run dev
```

Untuk build produksi:

```bash
npm run build
npm run preview
```

## Kredensial Demo (Sandi semua akun: `password123`)

| Peran | Email | Route Utama |
|---|---|---|
| Penghuni (`A-01`) | `penghuni@hyperview.id` | `/app/splash` |
| Manajer Gedung (`A-02`) | `manajer@hyperview.id` | `/dashboard/manager` |
| Teknisi Lapangan (`A-03`) | `teknisi@hyperview.id` | `/tech/tasks` |
| Admin Gedung (`A-04`) | `gedung@hyperview.id` | `/dashboard/building` |
| Admin IT (`A-05`) | `adminit@hyperview.id` *(OTP 2FA: `123456`)* | `/dashboard/it/login` |
| Pimpinan Gedung (`A-06`) | `pimpinan@hyperview.id` | `/dashboard/exec` |

## Cakupan 47 Layar & Aturan Bisnis (`ATR-01`–`ATR-10`)

- **Penghuni (`OCC-01`–`OCC-13`)**: Splash, onboarding, login (kunci 15 menit setelah 5× gagal / `ATR-07`), beranda, denah SVG interaktif, scan QR + fallback manual, formulir laporan (validasi ≥ 20 karakter & 1–3 foto / `ATR-02`), nomor tiket unik `TK-YYYYMMDD-XXXX` (`ATR-01`), daftar & detail linimasa, rating 1–5 (1× per tiket; skor 1–2 memicu alert ke Manajer / `ATR-09`), notifikasi.
- **Teknisi (`TEC-01`–`TEC-09`)**: Daftar tugas terfilter prioritas & sisa SLA, detail tugas, verifikasi QR aset + state gagal tidak cocok (`ATR-03`), timer kerja & opsi menunggu suku cadang, unggah bukti perbaikan, mode offline & antrean sinkronisasi persisten (`ATR-10`), riwayat tugas.
- **Manajer Gedung (`MGR-01`–`MGR-10`)**: Dashboard KPI & alert rating rendah, antrean validasi, detail & modal tolak laporan, penugasan prioritas SLA otomatis `2/6/24 jam` (`ATR-05`) + flag jalur cepat, perbandingan foto sebelum/sesudah & modal revisi, live monitoring denah sensor IoT, simulasi alarm tiket darurat otomatis, analitik MTTR & ekspor CSV/PDF.
- **Admin Gedung (`ADG-01`–`ADG-06`)**: Daftar gedung/lantai/versi, unggah denah & simulasi AI Vision, editor label ruangan, penempatan koordinat aset `(x, y)`, checklist & publikasi denah, grid label QR siap cetak PDF.
- **Admin IT (`ADT-01`–`ADT-06`)**: Login 2FA TOTP (`ATR-06`), tabel pengguna/RBAC & modal tambah dengan cek duplikasi email, pemindaian subnet jaringan, konfigurasi API Key & uji koneksi, `audit_log` *append-only* (`ATR-08`).
- **Pimpinan Gedung (`PMP-01`–`PMP-03`)**: Ringkasan eksekutif read-only, laporan kinerja & energi antar-gedung, modal unduh PDF/Excel yang tercatat otomatis di `audit_log`.
