const fs = require('fs');
const path = require('path');

const SEED_PATH = path.join(__dirname, '..', 'data', 'seedData.json');
const PICKUP_FEE = 3000;
const VALID_ROLES = ['USER', 'ADMIN'];
const VALID_UNITS = ['kg', 'pcs'];
const VALID_PICKUP_METHODS = ['PICKUP', 'SELF'];
const VALID_PAYMENT_STATUSES = ['UNPAID', 'PAID'];
const VALID_ORDER_STATUSES = ['DIPESAN', 'DIJEMPUT', 'DICUCI', 'DIKIRIM', 'SELESAI'];

/**
 * Load hardcoded seed JSON and initialize in-memory JavaScript arrays.
 * No database is used: all CRUD changes live strictly in process memory.
 */
function loadSeedData() {
  const raw = fs.readFileSync(SEED_PATH, 'utf-8');
  return JSON.parse(raw);
}

const state = {
  users: [],
  services: [],
  orders: [],
  nextOrderSeq: 33,
  nextUserSeq: 4,
  nextServiceSeq: 6,
};

/**
 * Reset in-memory store back to initial hardcoded JSON values.
 */
function resetStore() {
  const seed = loadSeedData();
  state.users = seed.users.map((u) => ({ ...u }));
  state.services = seed.services.map((s) => ({ ...s }));
  state.orders = seed.orders.map((o) => ({ ...o }));
  state.nextUserSeq = state.users.length + 1;
  state.nextServiceSeq = state.services.length + 1;
  state.nextOrderSeq = 33;
}

resetStore();

function generateUserId() {
  const id = `USR-${String(state.nextUserSeq).padStart(3, '0')}`;
  state.nextUserSeq += 1;
  return id;
}

function generateServiceId() {
  const id = `SRV-${String(state.nextServiceSeq).padStart(3, '0')}`;
  state.nextServiceSeq += 1;
  return id;
}

function generateOrderId() {
  const id = `ORD-${String(state.nextOrderSeq).padStart(6, '0')}`;
  state.nextOrderSeq += 1;
  return id;
}

/**
 * Strip sensitive password field before returning user data over HTTP.
 */
function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

/**
 * Calculate pricing for an order from ServiceItem price, quantity, and pickup method.
 */
function calculateOrderPricing(service, jumlah, metodePengambilan) {
  const qty = Number(jumlah);
  const biayaPickup = metodePengambilan === 'PICKUP' ? PICKUP_FEE : 0;
  const subtotalLayanan = service.harga_per_unit * qty;
  return {
    biaya_pickup: biayaPickup,
    subtotal_layanan: subtotalLayanan,
    total_harga: subtotalLayanan + biayaPickup,
  };
}

/**
 * Combine Order with User and ServiceItem entities for rich API responses.
 */
function enrichOrder(order) {
  const user = state.users.find((u) => u.user_id === order.user_id);
  const service = state.services.find((s) => s.service_id === order.service_id);
  return {
    ...order,
    customer_nama: user ? user.nama : 'Pengguna Dihapus',
    customer_email: user ? user.email : '-',
    customer_no_hp: user ? user.no_hp : '-',
    nama_layanan: service ? service.nama_layanan : 'Layanan Dihapus',
    harga_per_unit: service ? service.harga_per_unit : 0,
    satuan: service ? service.satuan : '-',
    kategori_layanan: service ? service.kategori : '-',
  };
}

module.exports = {
  state,
  resetStore,
  generateUserId,
  generateServiceId,
  generateOrderId,
  sanitizeUser,
  calculateOrderPricing,
  enrichOrder,
  PICKUP_FEE,
  VALID_ROLES,
  VALID_UNITS,
  VALID_PICKUP_METHODS,
  VALID_PAYMENT_STATUSES,
  VALID_ORDER_STATUSES,
};
