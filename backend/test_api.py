"""Pengujian dasar endpoint HTTP REST API (Tahap Minggu 11)."""

import unittest

from app import app, reset_store


class LaundryApiMilestone11Test(unittest.TestCase):
    """Memastikan fitur Tahap Minggu 11 berjalan dan fitur lanjutan berstatus 501."""

    def setUp(self):
        reset_store()
        self.client = app.test_client()

    def test_health_endpoint(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertEqual(body["status"], "ok")
        self.assertEqual(body["counts"]["services"], 5)

    def test_login_valid_and_invalid(self):
        ok_res = self.client.post(
            "/api/auth/login",
            json={"email": "user@laundry.com", "password": "user123"},
        )
        self.assertEqual(ok_res.status_code, 200)
        self.assertEqual(ok_res.get_json()["user"]["role"], "USER")
        self.assertNotIn("password", ok_res.get_json()["user"])

        bad_res = self.client.post(
            "/api/auth/login",
            json={"email": "user@laundry.com", "password": "salah"},
        )
        self.assertEqual(bad_res.status_code, 401)

    def test_services_read_and_create(self):
        list_res = self.client.get("/api/services")
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.get_json()), 5)

        create_res = self.client.post(
            "/api/services",
            json={
                "nama_layanan": "Cuci Bedcover",
                "harga_per_unit": 20000,
                "satuan": "pcs",
                "kategori": "Reguler",
            },
        )
        self.assertEqual(create_res.status_code, 201)
        self.assertEqual(create_res.get_json()["service"]["service_id"], "SRV-006")

    def test_create_order_multi_entity_calculation(self):
        res = self.client.post(
            "/api/orders",
            json={
                "user_id": "USR-001",
                "customer": "Restu Bagas",
                "service_id": "SRV-003",  # Cuci Express Rp 8.000/kg
                "jumlah": 2,
                "metode_pengambilan": "PICKUP",
                "alamat_pickup": "Jl. Telekomunikasi No. 1",
            },
        )
        self.assertEqual(res.status_code, 201)
        order = res.get_json()["order"]
        self.assertEqual(order["order_id"], "ORD-000031")
        self.assertEqual(order["subtotal"], 16000)
        self.assertEqual(order["biaya_pickup"], 3000)
        self.assertEqual(order["total"], 19000)
        self.assertEqual(order["status_pembayaran"], "UNPAID")

    def test_search_orders(self):
        res = self.client.get("/api/orders?q=ORD-000030")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.get_json()), 1)

    def test_unfinished_endpoints_return_501(self):
        stubs = [
            self.client.post("/api/auth/register", json={}),
            self.client.put("/api/services/SRV-001", json={}),
            self.client.delete("/api/services/SRV-001"),
            self.client.patch("/api/orders/ORD-000030/status", json={}),
            self.client.delete("/api/orders/ORD-000030"),
            self.client.get("/api/users"),
        ]
        for res in stubs:
            self.assertEqual(res.status_code, 501)
            self.assertEqual(res.get_json()["status"], "todo")


if __name__ == "__main__":
    unittest.main()
