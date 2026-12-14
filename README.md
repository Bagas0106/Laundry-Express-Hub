# Laundry Express Hub — Tugas 13 SaaS nomor 4

**Kelompok Awan — Kelas IF-48-09 — Fakultas Informatika, Universitas Telkom**

[Kode sumber di GitHub](https://github.com/Donzelll/laundry-express-hub) · CAK3EAB3 Komputasi Awan dan Terdistribusi

Laundry Express Hub melanjutkan proyek Tugas 9–11. Pelanggan dapat memilih layanan, membuat pesanan, dan melihat riwayat. Admin mengelola layanan, pengguna, status pesanan, dan pembayaran. Browser mengirim permintaan HTTP ke REST API Express.js. Saat backend dimulai ulang, perubahan data hilang karena aplikasi memuat kembali data awal dari JSON ke memori.

## Penerapan tiga prinsip Twelve-Factor App

| Prinsip | Penerapan pada proyek |
| --- | --- |
| **Codebase** | Satu repositori Git mencatat versi frontend, backend, dan konfigurasi bersama. Kedua server berjalan sebagai proses terpisah. Versi kode yang sama dapat dijalankan di laptop atau EC2 dengan pengaturan lingkungan yang berbeda. |
| **Dependencies** | [Backend](backend/package.json) mendeklarasikan Express dan CORS. [Frontend](frontend/package.json) menggunakan modul bawaan Node.js untuk HTTP dan berkas statis. Setiap direktori memiliki `package-lock.json` agar `npm ci` memasang versi yang terkunci tanpa memerlukan pustaka global. |
| **Development Configuration** | [config.js](config.js) membaca variabel lingkungan dan berkas lokal `.env`. [Server frontend](frontend/server.js) menyediakan alamat API melalui `/config.json`. [Klien](frontend/public/js/api.js) memakai alamat tersebut untuk semua permintaan. Backend menggunakan port dan kebijakan CORS dari konfigurasi yang sama. |

## Menjalankan di komputer lokal

Gunakan **Node.js 22 atau lebih baru** dan npm. Jalankan perintah berikut dari akar proyek setelah mengekstrak ZIP atau melakukan clone.

```sh
npm --prefix backend ci
npm --prefix frontend ci
```

Salin [`.env.example`](.env.example) menjadi `.env` di akar proyek. Di PowerShell gunakan `Copy-Item .env.example .env`, di Linux atau macOS gunakan `cp .env.example .env`. Pertahankan berkas yang sudah ada jika sebelumnya sudah dikonfigurasi.

Jalankan masing-masing perintah di terminal terpisah dari akar proyek.

```sh
# Terminal 1
npm --prefix backend run dev

# Terminal 2
npm --prefix frontend run dev
```

Buka [aplikasi](http://127.0.0.1:3000), [konfigurasi publik](http://127.0.0.1:3000/config.json), dan [status API](http://127.0.0.1:3001/api/health). Gunakan `npm --prefix backend start` dan `npm --prefix frontend start` untuk menjalankan server tanpa pemantauan perubahan kode.

### Konfigurasi pengembangan

| Variabel | Contoh lokal | Fungsi |
| --- | --- | --- |
| `NODE_ENV` | `development` | Mode aplikasi Express. |
| `HOST` | `127.0.0.1` | Alamat kedua server. Tanpa pengaturan, server mendengarkan di `0.0.0.0` agar tetap mendukung skenario EC2. |
| `FRONTEND_PORT` | `3000` | Port server halaman web. |
| `PORT` | `3001` | Port REST API. |
| `API_BASE_URL` | kosong | Jika kosong, browser menggunakan protokol dan nama host halaman, port backend, serta jalur `/api`. Untuk API terpisah, isi URL lengkap seperti `https://api.example.org/api`. |
| `CORS_ORIGIN` | `*` | Origin frontend yang diizinkan membaca respons API. Gunakan origin spesifik seperti `http://127.0.0.1:3000` jika ingin membatasi akses browser. |

Variabel dari sistem operasi didahulukan atas isi `.env`. Setelah mengubah konfigurasi, mulai ulang kedua proses dan muat ulang halaman. Git mengabaikan `.env`. Hanya `apiBaseUrl` dan `backendPort` yang dikirim ke browser melalui `/config.json`.

**Contoh verifikasi.** Ubah `FRONTEND_PORT` menjadi `4100`, `PORT` menjadi `4101`, dan `CORS_ORIGIN` menjadi `http://127.0.0.1:4100`. Biarkan `API_BASE_URL` kosong. Setelah kedua server dimulai ulang, buka `http://127.0.0.1:4100` lalu masuk sebagai pelanggan. Di tab Network pada DevTools, permintaan login akan menuju `http://127.0.0.1:4101/api/auth/login` tanpa perubahan kode.

Gunakan data demonstrasi saja. Aplikasi ini menyimpan akun contoh dalam JSON dan membatasi halaman berdasarkan peran di browser. API belum menerapkan otorisasi per pengguna.

## Struktur Proyek

```text
laundry-express-hub/
├── .env.example              # Contoh konfigurasi lokal
├── config.js                 # Konfigurasi kedua proses Node.js
├── backend/                  # REST API Express.js (HTTP :3001)
│   ├── data/seedData.json    # Data awal hardcoded (User, ServiceItem, Order)
│   ├── src/
│   │   ├── app.js            # Konfigurasi Express, CORS, routing, error handler
│   │   ├── server.js         # HTTP server entry point
│   │   ├── store.js          # In-memory store & helper kalkulasi/enrichment
│   │   └── routes/           # authRoutes, userRoutes, serviceRoutes, orderRoutes
│   └── tests/api.test.js     # Automated HTTP REST API integration tests
├── frontend/                 # Static HTTP Web App (:3000)
│   ├── server.js             # Node.js HTTP server untuk frontend
│   ├── tests/config.test.js  # Pengujian konfigurasi server dan klien
│   └── public/               # login.html, register.html, customer.html, admin.html
├── scripts/
│   ├── server_check.sh       # Script bash monitoring Linux OS, disk, & layanan HTTP
│   └── ec2_bootstrap.sh      # Script instalasi & menjalankan app di Ubuntu EC2
└── diagrams/
    ├── arsitektur_soal_3.png # Diagram arsitektur kondisi awal (Single EC2)
    └── arsitektur_soal_5.png # Diagram arsitektur usulan Three-Tier Multi-AZ
```

## Akun Uji Coba (Hardcoded JSON)
- **Admin**: `admin@laundryexpress.id` / `admin123`
- **Pelanggan**: `user@example.com` / `user123` atau `restu@example.com` / `user123`

## Endpoint REST API (HTTP)

| Entitas | Method & Endpoint | Fungsi |
|---|---|---|
| Health | `GET /api/health` | Status server & jumlah data in-memory |
| Auth | `POST /api/auth/login`, `POST /api/auth/register` | Login & registrasi akun pelanggan |
| User | `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id` | CRUD penuh entitas User |
| ServiceItem | `GET/POST /api/services`, `GET/PUT/DELETE /api/services/:id` | CRUD penuh layanan laundry |
| Order | `GET/POST /api/orders`, `GET/PUT/DELETE /api/orders/:id` | CRUD pesanan & transaksi multi-entitas |

## Pengujian Otomatis
```bash
npm --prefix backend test
npm --prefix frontend test
```

## Monitoring Linux (Tugas 11)
```bash
chmod +x scripts/server_check.sh
./scripts/server_check.sh
```
