"""
Back-end REST API untuk aplikasi Laundry Express Hub (Tugas 11 - No. 2).

Catatan progress (sesuai ketentuan dicicil maksimal hingga Minggu 13):
- Sudah jalan (Minggu 11): Health check, Login dasar, Read & Create layanan,
  Read & Create pesanan (multi-entitas User + ServiceItem + Order via HTTP).
- Belum selesai (TODO Minggu 12-13): Register akun baru, Edit/Hapus layanan,
  Update status pengerjaan & pembayaran (UNPAID -> PAID), Hapus pesanan,
  serta Manajemen User & Edit Profil.
"""

from copy import deepcopy
from flask import Flask, jsonify, request
from flask_cors import CORS

from seed_data import INITIAL_ORDERS, INITIAL_SERVICES, INITIAL_USERS

PICKUP_FEE = 3000

app = Flask(__name__)
CORS(app)

# Penyimpanan sementara in-memory menggunakan List of Dict (tanpa database)
users = []
services = []
orders = []
_next_order_num = 31
_next_service_num = 6


def reset_store():
    """Mengembalikan data in-memory ke kondisi awal dari seed_data."""
    global _next_order_num, _next_service_num
    users[:] = deepcopy(INITIAL_USERS)
    services[:] = deepcopy(INITIAL_SERVICES)
    orders[:] = deepcopy(INITIAL_ORDERS)
    _next_order_num = 31
    _next_service_num = len(INITIAL_SERVICES) + 1


reset_store()


def _safe_user(user):
    """Mengembalikan data user tanpa field password."""
    return {k: v for k, v in user.items() if k != "password"}


def _not_implemented(feature_name, target_week):
    """Respons standar HTTP 501 untuk fitur yang belum selesai."""
    return (
        jsonify(
            {
                "status": "todo",
                "target": target_week,
                "message": f"Fitur {feature_name} belum tersedia.",
            }
        ),
        501,
    )


def _find_service(service_id=None, service_name=None):
    """Mencari ServiceItem berdasarkan service_id atau nama_layanan."""
    for item in services:
        if service_id and item["service_id"] == service_id:
            return item
        if service_name and item["nama_layanan"].lower() == service_name.lower():
            return item
    return None


def _normalize_pickup_method(raw_method):
    """Menormalisasi metode pengambilan menjadi PICKUP atau SELF."""
    value = (raw_method or "SELF").strip().upper()
    if value in ("PICKUP", "PICKUP SERVICE"):
        return "PICKUP"
    if value in ("SELF", "SELF SERVICE"):
        return "SELF"
    return None


@app.route("/api/health", methods=["GET"])
def health_check():
    """Memeriksa status layanan HTTP back-end dan progres fitur."""
    return (
        jsonify(
            {
                "status": "ok",
                "app": "Laundry Express Hub",
                "milestone": "Minggu 11 (Tahap 1 - Sebagian Fitur)",
                "counts": {
                    "users": len(users),
                    "services": len(services),
                    "orders": len(orders),
                },
                "implemented": [
                    "GET /api/health",
                    "POST /api/auth/login",
                    "GET /api/services",
                    "POST /api/services",
                    "GET /api/orders",
                    "GET /api/orders/<order_id>",
                    "POST /api/orders",
                ],
                "pending_todo": [
                    "POST /api/auth/register (Minggu 12)",
                    "PUT/DELETE /api/services/<service_id> (Minggu 12)",
                    "PATCH /api/orders/<order_id>/status (Minggu 12)",
                    "DELETE /api/orders/<order_id> (Minggu 13)",
                    "GET/PUT/DELETE /api/users (Minggu 13)",
                ],
            }
        ),
        200,
    )


# ==============================================================================
# ENTITAS 1: USER & AUTENTIKASI
# ==============================================================================


@app.route("/api/auth/login", methods=["POST"])
def login():
    """Memverifikasi login pengguna berdasarkan email dan password in-memory."""
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"message": "Email dan password wajib diisi."}), 400

    for user in users:
        if user["email"].lower() == email and user["password"] == password:
            return (
                jsonify(
                    {
                        "message": "Login berhasil.",
                        "user": _safe_user(user),
                    }
                ),
                200,
            )

    return jsonify({"message": "Email atau password salah."}), 401


@app.route("/api/auth/register", methods=["POST"])
def register():
    """Stub endpoint registrasi akun baru (belum selesai)."""
    # TODO (Minggu 12): Validasi input, cek email duplikat, buat USR-xxx,
    # simpan ke list `users`, dan kembalikan HTTP 201.
    return _not_implemented("Registrasi Akun Baru", "Minggu 12")


@app.route("/api/users", methods=["GET"])
def get_users():
    """Stub endpoint daftar pengguna untuk Admin (belum selesai)."""
    # TODO (Minggu 13): Kembalikan daftar user tanpa password untuk halaman Admin.
    return _not_implemented("Daftar Pengguna Admin", "Minggu 13")


@app.route("/api/users/<user_id>", methods=["PUT", "DELETE"])
def manage_user(user_id):
    """Stub endpoint edit profil & hapus user (belum selesai)."""
    # TODO (Minggu 13): Implementasi update profil (nama, no_hp, alamat) & hapus user.
    return _not_implemented(f"Kelola User ({user_id})", "Minggu 13")


# ==============================================================================
# ENTITAS 2: SERVICE ITEM (KATALOG LAYANAN)
# ==============================================================================


@app.route("/api/services", methods=["GET"])
def get_services():
    """Mengembalikan seluruh katalog layanan laundry."""
    return jsonify(services), 200


@app.route("/api/services", methods=["POST"])
def create_service():
    """Menambahkan paket layanan laundry baru ke katalog in-memory."""
    global _next_service_num
    data = request.get_json(silent=True) or {}
    nama = (data.get("nama_layanan") or "").strip()
    satuan = (data.get("satuan") or "kg").strip()
    kategori = (data.get("kategori") or "Reguler").strip()

    try:
        harga = int(data.get("harga_per_unit", 0))
    except (TypeError, ValueError):
        return jsonify({"message": "Harga layanan harus berupa angka."}), 400

    if not nama or harga <= 0:
        return (
            jsonify({"message": "Nama layanan dan harga positif wajib diisi."}),
            400,
        )

    new_service = {
        "service_id": f"SRV-{_next_service_num:03d}",
        "nama_layanan": nama,
        "harga_per_unit": harga,
        "satuan": satuan,
        "kategori": kategori,
    }
    _next_service_num += 1
    services.append(new_service)
    return (
        jsonify({"message": "Layanan berhasil ditambahkan.", "service": new_service}),
        201,
    )


@app.route("/api/services/<service_id>", methods=["PUT"])
def update_service(service_id):
    """Stub endpoint ubah layanan laundry (belum selesai)."""
    # TODO (Minggu 12): Cari service_id di `services` dan perbarui harga/detailnya.
    return _not_implemented(f"Edit Layanan ({service_id})", "Minggu 12")


@app.route("/api/services/<service_id>", methods=["DELETE"])
def delete_service(service_id):
    """Stub endpoint hapus layanan laundry (belum selesai)."""
    # TODO (Minggu 12): Hapus layanan berdasarkan service_id dari list `services`.
    return _not_implemented(f"Hapus Layanan ({service_id})", "Minggu 12")


# ==============================================================================
# ENTITAS 3: ORDER (MULTI-ENTITAS USER + SERVICE ITEM + ORDER)
# ==============================================================================


@app.route("/api/orders", methods=["GET"])
def get_orders():
    """Mengembalikan daftar pesanan dengan dukungan pencarian (?q=) dan filter status."""
    query = (request.args.get("q") or "").strip().lower()
    status_filter = (request.args.get("status") or "").strip().upper()

    filtered = orders
    if status_filter in ("UNPAID", "PAID"):
        filtered = [o for o in filtered if o["status_pembayaran"] == status_filter]

    if query:
        filtered = [
            o
            for o in filtered
            if query in o["order_id"].lower()
            or query in o["customer"].lower()
            or query in o["nama_layanan"].lower()
        ]

    return jsonify(filtered), 200


@app.route("/api/orders/<order_id>", methods=["GET"])
def get_order_detail(order_id):
    """Mengembalikan detail satu pesanan berdasarkan order_id."""
    for order in orders:
        if order["order_id"] == order_id:
            return jsonify(order), 200
    return jsonify({"message": f"Pesanan {order_id} tidak ditemukan."}), 404


@app.route("/api/orders", methods=["POST"])
def create_order():
    """
    Membuat pesanan baru dengan menghubungkan User, ServiceItem, dan Order.
    Total harga dihitung oleh back-end berdasarkan harga layanan + biaya pickup.
    """
    global _next_order_num
    data = request.get_json(silent=True) or {}

    service = _find_service(
        service_id=data.get("service_id"),
        service_name=data.get("service"),
    )
    if not service:
        return jsonify({"message": "Layanan laundry tidak ditemukan."}), 404

    try:
        jumlah = int(data.get("jumlah", 1))
    except (TypeError, ValueError):
        return jsonify({"message": "Jumlah pesanan harus berupa angka."}), 400

    if jumlah <= 0:
        return jsonify({"message": "Jumlah pesanan minimal 1."}), 400

    metode = _normalize_pickup_method(
        data.get("metode_pengambilan") or data.get("pickup")
    )
    if not metode:
        return (
            jsonify({"message": "Metode pengambilan harus PICKUP atau SELF."}),
            400,
        )

    user_id = data.get("user_id")
    matched_user = next((u for u in users if u["user_id"] == user_id), None)
    customer_name = (
        (data.get("customer") or "").strip()
        or (matched_user["nama"] if matched_user else "")
        or "user"
    )

    alamat_pickup = (data.get("alamat_pickup") or "").strip()
    if not alamat_pickup and matched_user:
        alamat_pickup = matched_user["alamat"]

    email_pengingat = (data.get("email_pengingat") or "").strip()
    if not email_pengingat and matched_user:
        email_pengingat = matched_user["email"]

    subtotal = service["harga_per_unit"] * jumlah
    biaya_pickup = PICKUP_FEE if metode == "PICKUP" else 0
    total = subtotal + biaya_pickup

    new_order = {
        "order_id": f"ORD-{_next_order_num:06d}",
        "user_id": matched_user["user_id"] if matched_user else "GUEST",
        "customer": customer_name,
        "service_id": service["service_id"],
        "nama_layanan": service["nama_layanan"],
        "satuan": service["satuan"],
        "jumlah": jumlah,
        "harga_satuan": service["harga_per_unit"],
        "subtotal": subtotal,
        "metode_pengambilan": metode,
        "biaya_pickup": biaya_pickup,
        "total": total,
        "alamat_pickup": alamat_pickup,
        "email_pengingat": email_pengingat,
        "status_pembayaran": "UNPAID",
        "status_pesanan": "DIPESAN",
        "catatan": (data.get("catatan") or "").strip(),
    }
    _next_order_num += 1
    orders.append(new_order)

    return (
        jsonify({"message": "Pesanan berhasil dibuat.", "order": new_order}),
        201,
    )


@app.route("/api/orders/<order_id>/status", methods=["PATCH"])
def update_order_status(order_id):
    """Stub endpoint ubah status pengerjaan & pembayaran (belum selesai)."""
    # TODO (Minggu 12): Admin memperbarui status_pesanan
    # (DIPESAN -> DIJEMPUT -> DICUCI -> DIKIRIM -> SELESAI)
    # dan status_pembayaran (UNPAID -> PAID).
    return _not_implemented(f"Ubah Status Pesanan ({order_id})", "Minggu 12")


@app.route("/api/orders/<order_id>", methods=["DELETE"])
def delete_order(order_id):
    """Stub endpoint batalkan/hapus pesanan (belum selesai)."""
    # TODO (Minggu 13): Hapus pesanan dari list `orders` jika belum diproses.
    return _not_implemented(f"Hapus Pesanan ({order_id})", "Minggu 13")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
