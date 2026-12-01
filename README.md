# Laundry Express Hub — Tugas 11 IaaS (CAK3EAB3)

**Kelompok Awan — Kelas IF-48-09 — Fakultas Informatika, Universitas Telkom**

Aplikasi web pengelolaan jasa laundry (**Laundry Express Hub**) berbasis arsitektur *client-server* yang berkomunikasi melalui protokol **HTTP** (`frontend` + `backend` Express.js) dengan penyimpanan data **in-memory JSON** (tanpa database eksternal) sesuai ketentuan Tugas 9, 10, dan 11.

## Struktur Proyek

```text
laundry-express-hub/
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
│   └── public/               # login.html, register.html, customer.html, admin.html
├── scripts/
│   ├── server_check.sh       # Script bash monitoring Linux OS, disk, & layanan HTTP
│   └── ec2_bootstrap.sh      # Script instalasi & menjalankan app di Ubuntu EC2
└── diagrams/
    ├── arsitektur_soal_3.png # Diagram arsitektur kondisi awal (Single EC2)
    └── arsitektur_soal_5.png # Diagram arsitektur usulan Three-Tier Multi-AZ
```

## Menjalankan Aplikasi Secara Lokal / EC2

### 1. Jalankan Backend (HTTP Port 3001)
```bash
cd backend
npm install
npm start
```

### 2. Jalankan Frontend (HTTP Port 3000)
```bash
cd frontend
npm start
```
Akses di browser melalui `http://localhost:3000` (atau `http://<EC2_PUBLIC_IP>:3000`).

### 3. Akun Uji Coba (Hardcoded JSON)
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
cd backend
npm test
```

## Monitoring Linux (Soal No. 3)
```bash
chmod +x scripts/server_check.sh
./scripts/server_check.sh
```
