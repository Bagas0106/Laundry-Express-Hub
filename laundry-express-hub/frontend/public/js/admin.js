const adminUser = requireAuth('ADMIN');
let allServices = [];
let allOrders = [];
let allUsers = [];

if (adminUser) {
  initAdminPage();
}

async function initAdminPage() {
  document.getElementById('adminBadge').textContent = `${adminUser.nama} (ADMIN)`;
  setupAdminEvents();
  await refreshAllData();
}

function setupAdminEvents() {
  document.getElementById('logoutBtn').addEventListener('click', logoutAndRedirect);

  const navButtons = document.querySelectorAll('.sidebar-nav .nav-item');
  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      navButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      switchAdminView(btn.dataset.view);
    });
  });

  document.getElementById('globalSearchInput').addEventListener('input', () => {
    renderServicesTable();
    renderOrdersTable();
    renderUsersTable();
  });

  document.getElementById('orderStatusFilter').addEventListener('change', renderOrdersTable);
  document.getElementById('paymentFilter').addEventListener('change', renderOrdersTable);

  document.getElementById('serviceForm').addEventListener('submit', handleSaveService);
  document.getElementById('cancelEditServiceBtn').addEventListener('click', resetServiceForm);

  document.getElementById('closeAdminModal').addEventListener('click', () => {
    document.getElementById('adminOrderModal').classList.remove('open');
  });
  document.getElementById('updateOrderStatusForm').addEventListener('submit', handleUpdateOrderStatus);
}

function switchAdminView(view) {
  const showAll = view === 'all';
  document.getElementById('summarySection').classList.toggle('hidden', !showAll);
  document.getElementById('servicesSection').classList.toggle('hidden', !(showAll || view === 'services'));
  document.getElementById('ordersSection').classList.toggle('hidden', !(showAll || view === 'orders'));
  document.getElementById('usersSection').classList.toggle('hidden', view !== 'users');
}

async function refreshAllData() {
  try {
    const [srvRes, ordRes, usrRes] = await Promise.all([
      apiRequest('/services'),
      apiRequest('/orders'),
      apiRequest('/users'),
    ]);
    allServices = srvRes.data;
    allOrders = ordRes.data;
    allUsers = usrRes.data;

    updateSummaryStats();
    renderServicesTable();
    renderOrdersTable();
    renderUsersTable();
  } catch (err) {
    showToast(`Gagal memuat data dashboard: ${err.message}`, true);
  }
}

function updateSummaryStats() {
  const totalRevenue = allOrders.reduce((acc, o) => acc + Number(o.total_harga || 0), 0);
  const unpaidCount = allOrders.filter((o) => o.status_pembayaran === 'UNPAID').length;
  const paidCount = allOrders.filter((o) => o.status_pembayaran === 'PAID').length;

  document.getElementById('statTotalRevenue').textContent = formatRupiah(totalRevenue);
  document.getElementById('statUnpaid').textContent = `${unpaidCount} UNPAID`;
  document.getElementById('statPaid').textContent = `${paidCount} PAID`;
  document.getElementById('statOrderCount').textContent = String(allOrders.length);
  document.getElementById('statServiceCount').textContent = String(allServices.length);
}

function renderServicesTable() {
  const q = document.getElementById('globalSearchInput').value.trim().toLowerCase();
  const tbody = document.getElementById('servicesTableBody');
  const filtered = allServices.filter(
    (s) =>
      !q ||
      s.nama_layanan.toLowerCase().includes(q) ||
      s.kategori.toLowerCase().includes(q) ||
      s.satuan.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">Tidak ada layanan.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (s) => `
      <tr>
        <td>${escapeHtml(s.nama_layanan)}</td>
        <td class="price-text">${formatRupiah(s.harga_per_unit)}</td>
        <td>${escapeHtml(s.satuan)}</td>
        <td>${escapeHtml(s.kategori)}</td>
        <td>
          <div class="action-group">
            <button type="button" class="btn btn-outline-dark btn-sm edit-srv-btn" data-id="${escapeHtml(s.service_id)}">Edit</button>
            <button type="button" class="btn btn-danger-outline btn-sm del-srv-btn" data-id="${escapeHtml(s.service_id)}">Hapus</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');

  tbody.querySelectorAll('.edit-srv-btn').forEach((btn) => {
    btn.addEventListener('click', () => startEditService(btn.dataset.id));
  });
  tbody.querySelectorAll('.del-srv-btn').forEach((btn) => {
    btn.addEventListener('click', () => deleteService(btn.dataset.id));
  });
}

function startEditService(serviceId) {
  const srv = allServices.find((s) => s.service_id === serviceId);
  if (!srv) return;
  document.getElementById('editingServiceId').value = srv.service_id;
  document.getElementById('srvNama').value = srv.nama_layanan;
  document.getElementById('srvHarga').value = srv.harga_per_unit;
  document.getElementById('srvSatuan').value = srv.satuan;
  document.getElementById('srvKategori').value = srv.kategori;
  document.getElementById('saveServiceBtn').textContent = 'Update Layanan';
  document.getElementById('cancelEditServiceBtn').classList.remove('hidden');
}

function resetServiceForm() {
  document.getElementById('editingServiceId').value = '';
  document.getElementById('serviceForm').reset();
  document.getElementById('saveServiceBtn').textContent = 'Simpan Layanan';
  document.getElementById('cancelEditServiceBtn').classList.add('hidden');
}

async function handleSaveService(e) {
  e.preventDefault();
  const editId = document.getElementById('editingServiceId').value;
  const payload = {
    nama_layanan: document.getElementById('srvNama').value.trim(),
    harga_per_unit: Number(document.getElementById('srvHarga').value),
    satuan: document.getElementById('srvSatuan').value,
    kategori: document.getElementById('srvKategori').value.trim(),
  };

  try {
    if (editId) {
      await apiRequest(`/services/${encodeURIComponent(editId)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast('Layanan berhasil diperbarui.');
    } else {
      await apiRequest('/services', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('Layanan baru berhasil ditambahkan.');
    }
    resetServiceForm();
    await refreshAllData();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function deleteService(serviceId) {
  try {
    await apiRequest(`/services/${encodeURIComponent(serviceId)}`, { method: 'DELETE' });
    showToast('Layanan dihapus.');
    await refreshAllData();
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderOrdersTable() {
  const q = document.getElementById('globalSearchInput').value.trim().toLowerCase();
  const statusFilter = document.getElementById('orderStatusFilter').value;
  const payFilter = document.getElementById('paymentFilter').value;
  const tbody = document.getElementById('ordersTableBody');

  const filtered = allOrders.filter((o) => {
    const matchStatus = !statusFilter || o.status_pesanan === statusFilter;
    const matchPay = !payFilter || o.status_pembayaran === payFilter;
    const matchQuery =
      !q ||
      o.order_id.toLowerCase().includes(q) ||
      o.customer_nama.toLowerCase().includes(q) ||
      o.nama_layanan.toLowerCase().includes(q);
    return matchStatus && matchPay && matchQuery;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">Tidak ada pesanan.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (o) => `
      <tr>
        <td><strong>${escapeHtml(o.order_id)}</strong></td>
        <td>${escapeHtml(o.customer_nama)}</td>
        <td>${escapeHtml(o.nama_layanan)} (${escapeHtml(o.jumlah)} ${escapeHtml(o.satuan)})</td>
        <td class="price-text">${formatRupiah(o.total_harga)}</td>
        <td><span class="badge ${paymentBadgeClass(o.status_pembayaran)}">${escapeHtml(o.status_pembayaran)}</span></td>
        <td><span class="badge ${orderStatusBadgeClass(o.status_pesanan)}">${escapeHtml(o.status_pesanan)}</span></td>
        <td>
          <div class="action-group">
            <button type="button" class="btn btn-outline-dark btn-sm detail-ord-btn" data-id="${escapeHtml(o.order_id)}">Detail</button>
            <button type="button" class="btn btn-primary btn-sm status-ord-btn" data-id="${escapeHtml(o.order_id)}">Ubah Status</button>
            <button type="button" class="btn btn-danger-outline btn-sm del-ord-btn" data-id="${escapeHtml(o.order_id)}">Hapus</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');

  tbody.querySelectorAll('.detail-ord-btn, .status-ord-btn').forEach((btn) => {
    btn.addEventListener('click', () => openAdminOrderModal(btn.dataset.id));
  });
  tbody.querySelectorAll('.del-ord-btn').forEach((btn) => {
    btn.addEventListener('click', () => deleteOrder(btn.dataset.id));
  });
}

function openAdminOrderModal(orderId) {
  const o = allOrders.find((item) => item.order_id === orderId);
  if (!o) return;

  document.getElementById('modalOrderTitle').textContent = `Pesanan ${o.order_id}`;
  document.getElementById('modalOrderId').value = o.order_id;
  document.getElementById('modalStatusPesanan').value = o.status_pesanan;
  document.getElementById('modalStatusPembayaran').value = o.status_pembayaran;

  document.getElementById('modalOrderDetails').innerHTML = `
    <div class="summary-row"><span>Pelanggan</span><strong>${escapeHtml(o.customer_nama)}</strong></div>
    <div class="summary-row"><span>Email Notifikasi</span><span>${escapeHtml(o.email_notifikasi)}</span></div>
    <div class="summary-row"><span>Layanan</span><span>${escapeHtml(o.nama_layanan)} (${escapeHtml(o.jumlah)} ${escapeHtml(o.satuan)})</span></div>
    <div class="summary-row"><span>Metode</span><span>${escapeHtml(o.metode_pengambilan)}</span></div>
    <div class="summary-row"><span>Alamat</span><span>${escapeHtml(o.alamat_pickup || '-')}</span></div>
    <div class="summary-row"><span>Catatan</span><span>${escapeHtml(o.catatan || '-')}</span></div>
    <div class="summary-row total"><span>Total Tagihan</span><span class="summary-price">${formatRupiah(o.total_harga)}</span></div>
  `;

  document.getElementById('adminOrderModal').classList.add('open');
}

async function handleUpdateOrderStatus(e) {
  e.preventDefault();
  const orderId = document.getElementById('modalOrderId').value;
  try {
    await apiRequest(`/orders/${encodeURIComponent(orderId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        status_pesanan: document.getElementById('modalStatusPesanan').value,
        status_pembayaran: document.getElementById('modalStatusPembayaran').value,
      }),
    });
    document.getElementById('adminOrderModal').classList.remove('open');
    showToast(`Status pesanan ${orderId} diperbarui.`);
    await refreshAllData();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function deleteOrder(orderId) {
  try {
    await apiRequest(`/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' });
    showToast(`Pesanan ${orderId} dihapus.`);
    await refreshAllData();
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderUsersTable() {
  const q = document.getElementById('globalSearchInput').value.trim().toLowerCase();
  const tbody = document.getElementById('usersTableBody');
  const filtered = allUsers.filter(
    (u) =>
      !q ||
      u.user_id.toLowerCase().includes(q) ||
      u.nama.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
  );

  tbody.innerHTML = filtered
    .map(
      (u) => `
      <tr>
        <td>${escapeHtml(u.user_id)}</td>
        <td>${escapeHtml(u.nama)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>${escapeHtml(u.no_hp)}</td>
        <td>${escapeHtml(u.alamat)}</td>
        <td><span class="badge ${u.role === 'ADMIN' ? 'badge-progress' : 'badge-dipesan'}">${escapeHtml(u.role)}</span></td>
        <td>
          ${
            u.role === 'ADMIN'
              ? '<span style="color:var(--text-muted);font-size:12px;">Dilindungi</span>'
              : `<button type="button" class="btn btn-danger-outline btn-sm del-usr-btn" data-id="${escapeHtml(u.user_id)}">Hapus</button>`
          }
        </td>
      </tr>
    `
    )
    .join('');

  tbody.querySelectorAll('.del-usr-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiRequest(`/users/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
        showToast('Pengguna dihapus.');
        await refreshAllData();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}
