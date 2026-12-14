const express = require('express');
const {
  state,
  generateOrderId,
  calculateOrderPricing,
  enrichOrder,
  VALID_PICKUP_METHODS,
  VALID_PAYMENT_STATUSES,
  VALID_ORDER_STATUSES,
} = require('../store');

const router = express.Router();

/**
 * GET /api/orders
 * List orders enriched with User and ServiceItem info (multi-entity Read).
 */
router.get('/', (req, res) => {
  const { user_id, status_pesanan, status_pembayaran, search } = req.query;
  let enriched = state.orders.map(enrichOrder);

  if (user_id) {
    enriched = enriched.filter((o) => o.user_id === String(user_id));
  }
  if (status_pesanan) {
    const targetStatus = String(status_pesanan).toUpperCase();
    enriched = enriched.filter((o) => o.status_pesanan === targetStatus);
  }
  if (status_pembayaran) {
    const targetPayment = String(status_pembayaran).toUpperCase();
    enriched = enriched.filter((o) => o.status_pembayaran === targetPayment);
  }
  if (search) {
    const q = String(search).trim().toLowerCase();
    enriched = enriched.filter(
      (o) =>
        o.order_id.toLowerCase().includes(q) ||
        o.customer_nama.toLowerCase().includes(q) ||
        o.nama_layanan.toLowerCase().includes(q)
    );
  }

  return res.json({
    success: true,
    data: enriched,
  });
});

/**
 * GET /api/orders/:id
 * Get single enriched order details.
 */
router.get('/:id', (req, res) => {
  const order = state.orders.find((o) => o.order_id === req.params.id);
  if (!order) {
    return res.status(404).json({
      success: false,
      message: `Pesanan dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  return res.json({
    success: true,
    data: enrichOrder(order),
  });
});

/**
 * POST /api/orders
 * Multi-entity operation combining User, ServiceItem, and Order:
 * verifies user and service, calculates total price, and stores order in memory.
 */
router.post('/', (req, res) => {
  const {
    user_id,
    service_id,
    jumlah,
    metode_pengambilan,
    alamat_pickup,
    email_notifikasi,
    catatan = '',
  } = req.body || {};

  if (!user_id || !service_id || jumlah === undefined || !metode_pengambilan) {
    return res.status(400).json({
      success: false,
      message: 'Field user_id, service_id, jumlah, dan metode_pengambilan wajib diisi.',
    });
  }

  const user = state.users.find((u) => u.user_id === String(user_id));
  if (!user) {
    return res.status(404).json({
      success: false,
      message: `Pengguna dengan ID ${user_id} tidak ditemukan.`,
    });
  }

  const service = state.services.find((s) => s.service_id === String(service_id));
  if (!service) {
    return res.status(404).json({
      success: false,
      message: `Layanan dengan ID ${service_id} tidak ditemukan.`,
    });
  }

  const parsedQty = Number(jumlah);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Jumlah pesanan harus berupa angka lebih dari 0.',
    });
  }

  const method = String(metode_pengambilan).trim().toUpperCase();
  if (!VALID_PICKUP_METHODS.includes(method)) {
    return res.status(400).json({
      success: false,
      message: `Metode pengambilan harus salah satu dari: ${VALID_PICKUP_METHODS.join(', ')}.`,
    });
  }

  const resolvedAddress =
    alamat_pickup && String(alamat_pickup).trim().length > 0
      ? String(alamat_pickup).trim()
      : user.alamat;

  if (method === 'PICKUP' && !resolvedAddress) {
    return res.status(400).json({
      success: false,
      message: 'Alamat pickup wajib diisi untuk metode Pickup Service.',
    });
  }

  if (method === 'PICKUP' && alamat_pickup && String(alamat_pickup).trim().length > 0) {
    user.alamat = resolvedAddress;
  }

  const { biaya_pickup, total_harga } = calculateOrderPricing(service, parsedQty, method);

  const newOrder = {
    order_id: generateOrderId(),
    user_id: user.user_id,
    service_id: service.service_id,
    jumlah: parsedQty,
    metode_pengambilan: method,
    biaya_pickup,
    alamat_pickup: resolvedAddress,
    email_notifikasi:
      email_notifikasi && String(email_notifikasi).trim().length > 0
        ? String(email_notifikasi).trim().toLowerCase()
        : user.email,
    total_harga,
    status_pembayaran: 'UNPAID',
    status_pesanan: 'DIPESAN',
    catatan: String(catatan || '').trim(),
    created_at: new Date().toISOString(),
  };

  state.orders.unshift(newOrder);

  return res.status(201).json({
    success: true,
    message: `Pesanan ${newOrder.order_id} berhasil dibuat.`,
    data: enrichOrder(newOrder),
  });
});

/**
 * PUT /api/orders/:id
 * Update order status, payment status (UNPAID -> PAID), or order parameters.
 */
router.put('/:id', (req, res) => {
  const order = state.orders.find((o) => o.order_id === req.params.id);
  if (!order) {
    return res.status(404).json({
      success: false,
      message: `Pesanan dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  const { status_pesanan, status_pembayaran, catatan, jumlah, metode_pengambilan } = req.body || {};

  if (status_pesanan !== undefined) {
    const nextOrderStatus = String(status_pesanan).trim().toUpperCase();
    if (!VALID_ORDER_STATUSES.includes(nextOrderStatus)) {
      return res.status(400).json({
        success: false,
        message: `status_pesanan tidak valid. Pilihan: ${VALID_ORDER_STATUSES.join(', ')}.`,
      });
    }
    order.status_pesanan = nextOrderStatus;
  }

  if (status_pembayaran !== undefined) {
    const nextPayStatus = String(status_pembayaran).trim().toUpperCase();
    if (!VALID_PAYMENT_STATUSES.includes(nextPayStatus)) {
      return res.status(400).json({
        success: false,
        message: `status_pembayaran tidak valid. Pilihan: ${VALID_PAYMENT_STATUSES.join(', ')}.`,
      });
    }
    order.status_pembayaran = nextPayStatus;
  }

  if (catatan !== undefined) {
    order.catatan = String(catatan).trim();
  }

  if (jumlah !== undefined || metode_pengambilan !== undefined) {
    const nextQty = jumlah !== undefined ? Number(jumlah) : order.jumlah;
    const nextMethod =
      metode_pengambilan !== undefined
        ? String(metode_pengambilan).trim().toUpperCase()
        : order.metode_pengambilan;

    if (!Number.isFinite(nextQty) || nextQty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'jumlah harus berupa angka lebih dari 0.',
      });
    }
    if (!VALID_PICKUP_METHODS.includes(nextMethod)) {
      return res.status(400).json({
        success: false,
        message: `metode_pengambilan harus: ${VALID_PICKUP_METHODS.join(', ')}.`,
      });
    }

    const service = state.services.find((s) => s.service_id === order.service_id);
    if (service) {
      const pricing = calculateOrderPricing(service, nextQty, nextMethod);
      order.jumlah = nextQty;
      order.metode_pengambilan = nextMethod;
      order.biaya_pickup = pricing.biaya_pickup;
      order.total_harga = pricing.total_harga;
    }
  }

  return res.json({
    success: true,
    message: `Pesanan ${order.order_id} berhasil diperbarui.`,
    data: enrichOrder(order),
  });
});

/**
 * DELETE /api/orders/:id
 * Cancel / delete an order from in-memory store.
 */
router.delete('/:id', (req, res) => {
  const idx = state.orders.findIndex((o) => o.order_id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: `Pesanan dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  const [removed] = state.orders.splice(idx, 1);
  return res.json({
    success: true,
    message: `Pesanan ${removed.order_id} berhasil dihapus.`,
    data: enrichOrder(removed),
  });
});

module.exports = router;
