# Laundry Express Hub

Aplikasi web pengelolaan laundry (Front-End & Back-End) menggunakan protokol HTTP tanpa database (data disimpan di memori Python).

## Cara Menjalankan

### 1. Back-End (Port 5000)
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 app.py
```

### 2. Front-End (Port 3000)
```bash
cd Frontend
python3 -m http.server 3000
```
Buka `http://localhost:3000/index.html` di browser.

## Status Fitur (Tahap Awal)
- **Berjalan:** Login dasar, lihat & tambah layanan, buat pesanan, lihat daftar & detail pesanan, pencarian pesanan.
- **Belum selesai (tahap berikutnya):** Register akun, edit/hapus layanan, ubah status pembayaran/pesanan, hapus pesanan, dan kelola user.

## Akun Demo
- User: `user@laundry.com` / `user123`
- Admin: `admin@laundry.com` / `admin123`
