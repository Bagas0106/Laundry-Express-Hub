const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
process.env.CORS_ORIGIN = 'http://127.0.0.1:4100';
const app = require('../src/app');
const { resetStore } = require('../src/store');

describe('Laundry Express Hub HTTP REST API', () => {
  let server;
  let baseUrl;

  beforeEach(async () => {
    resetStore();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  async function requestJson(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const body = await res.json();
    return { status: res.status, body };
  }

  it('uses the frontend origin configured for CORS', async () => {
    const response = await fetch(baseUrl + '/api/health', {
      headers: { Origin: process.env.CORS_ORIGIN },
    });
    assert.equal(response.headers.get('access-control-allow-origin'), process.env.CORS_ORIGIN);
  });

  it('GET /api/health returns in-memory status and initial counts', async () => {
    const { status, body } = await requestJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.storage_mode, 'in-memory-json');
    assert.equal(body.counts.users, 3);
    assert.equal(body.counts.services, 5);
    assert.equal(body.counts.orders, 3);
  });

  it('Auth register & login work over HTTP and reject invalid credentials', async () => {
    const regRes = await requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        nama: 'Raihan Haryo',
        email: 'raihan@example.com',
        no_hp: '081211112222',
        alamat: 'Jl. Sukabirus No. 5, Bandung',
        password: 'secret',
      }),
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.data.user.role, 'USER');
    assert.equal(regRes.body.data.user.password, undefined);

    const dupRes = await requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        nama: 'Raihan Dup',
        email: 'raihan@example.com',
        no_hp: '081211112222',
        alamat: 'Jl. Test',
        password: 'secret',
      }),
    });
    assert.equal(dupRes.status, 409);

    const loginOk = await requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'raihan@example.com', password: 'secret' }),
    });
    assert.equal(loginOk.status, 200);
    assert.equal(loginOk.body.data.user.nama, 'Raihan Haryo');

    const loginBad = await requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'raihan@example.com', password: 'wrong' }),
    });
    assert.equal(loginBad.status, 401);
  });

  it('User entity supports full CRUD', async () => {
    const createRes = await requestJson('/api/users', {
      method: 'POST',
      body: JSON.stringify({
        nama: 'Arthur Paliling',
        email: 'arthur@example.com',
        password: 'pass',
        no_hp: '081344445555',
        alamat: 'Bandung',
        role: 'USER',
      }),
    });
    assert.equal(createRes.status, 201);
    const userId = createRes.body.data.user_id;

    const readRes = await requestJson(`/api/users/${userId}`);
    assert.equal(readRes.status, 200);
    assert.equal(readRes.body.data.email, 'arthur@example.com');

    const updateRes = await requestJson(`/api/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ nama: 'Arthur Donzel', alamat: 'Jl. Dayeuhkolot' }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.nama, 'Arthur Donzel');
    assert.equal(updateRes.body.data.alamat, 'Jl. Dayeuhkolot');

    const delRes = await requestJson(`/api/users/${userId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const afterDel = await requestJson(`/api/users/${userId}`);
    assert.equal(afterDel.status, 404);
  });

  it('ServiceItem entity supports full CRUD', async () => {
    const createRes = await requestJson('/api/services', {
      method: 'POST',
      body: JSON.stringify({
        nama_layanan: 'Cuci Hemat',
        harga_per_unit: 7000,
        satuan: 'kg',
        kategori: 'Reguler',
      }),
    });
    assert.equal(createRes.status, 201);
    const serviceId = createRes.body.data.service_id;

    const listRes = await requestJson('/api/services?search=Hemat');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);

    const updateRes = await requestJson(`/api/services/${serviceId}`, {
      method: 'PUT',
      body: JSON.stringify({ harga_per_unit: 7500 }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.harga_per_unit, 7500);

    const delRes = await requestJson(`/api/services/${serviceId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
  });

  it('Order entity supports multi-entity CRUD (User + ServiceItem + Order)', async () => {
    const createRes = await requestJson('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        user_id: 'USR-002',
        service_id: 'SRV-003',
        jumlah: 4,
        metode_pengambilan: 'PICKUP',
        alamat_pickup: 'Jl. Telekomunikasi No. 99, Bandung',
        email_notifikasi: 'notif@example.com',
        catatan: 'Ambil jam 14:00',
      }),
    });
    assert.equal(createRes.status, 201);
    const order = createRes.body.data;
    // 4 * 8000 + 3000 pickup fee = 35000
    assert.equal(order.total_harga, 35000);
    assert.equal(order.biaya_pickup, 3000);
    assert.equal(order.customer_nama, 'Restu Bagas');
    assert.equal(order.nama_layanan, 'Cuci Express');
    assert.equal(order.status_pembayaran, 'UNPAID');
    assert.equal(order.status_pesanan, 'DIPESAN');

    const updateRes = await requestJson(`/api/orders/${order.order_id}`, {
      method: 'PUT',
      body: JSON.stringify({
        status_pesanan: 'SELESAI',
        status_pembayaran: 'PAID',
      }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.status_pesanan, 'SELESAI');
    assert.equal(updateRes.body.data.status_pembayaran, 'PAID');

    const delRes = await requestJson(`/api/orders/${order.order_id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
  });
});
