"""
Data awal (hardcoded) untuk aplikasi Laundry Express Hub.
Sesuai ketentuan Tugas 9-11: tidak menggunakan database,
seluruh data disimpan di memori dalam struktur Python List of Dict (JSON-like).
"""

INITIAL_USERS = [
    {
        "user_id": "USR-001",
        "nama": "Restu Bagas",
        "email": "user@laundry.com",
        "password": "user123",
        "no_hp": "081234567890",
        "alamat": "Jl. Telekomunikasi No. 1, Bandung",
        "role": "USER",
    },
    {
        "user_id": "USR-002",
        "nama": "Admin Awan",
        "email": "admin@laundry.com",
        "password": "admin123",
        "no_hp": "081298765432",
        "alamat": "Laundry Express Hub Center, Bandung",
        "role": "ADMIN",
    },
]

INITIAL_SERVICES = [
    {
        "service_id": "SRV-001",
        "nama_layanan": "Dry Clean",
        "harga_per_unit": 30000,
        "satuan": "pcs",
        "kategori": "Dry Clean",
    },
    {
        "service_id": "SRV-002",
        "nama_layanan": "Dry Clean Jas",
        "harga_per_unit": 25000,
        "satuan": "pcs",
        "kategori": "Dry Clean",
    },
    {
        "service_id": "SRV-003",
        "nama_layanan": "Cuci Express",
        "harga_per_unit": 8000,
        "satuan": "kg",
        "kategori": "Express",
    },
    {
        "service_id": "SRV-004",
        "nama_layanan": "Cuci Regular",
        "harga_per_unit": 5000,
        "satuan": "kg",
        "kategori": "Reguler",
    },
    {
        "service_id": "SRV-005",
        "nama_layanan": "Setrika",
        "harga_per_unit": 3000,
        "satuan": "kg",
        "kategori": "Reguler",
    },
]

INITIAL_ORDERS = [
    {
        "order_id": "ORD-000030",
        "user_id": "USR-001",
        "customer": "user",
        "service_id": "SRV-004",
        "nama_layanan": "Cuci Regular",
        "satuan": "kg",
        "jumlah": 3,
        "harga_satuan": 5000,
        "subtotal": 15000,
        "metode_pengambilan": "PICKUP",
        "biaya_pickup": 3000,
        "total": 18000,
        "alamat_pickup": "Jl. Telekomunikasi No. 1, Bandung",
        "email_pengingat": "user@laundry.com",
        "status_pembayaran": "UNPAID",
        "status_pesanan": "DIPESAN",
        "catatan": "Pesanan awal contoh wireframe",
    }
]
