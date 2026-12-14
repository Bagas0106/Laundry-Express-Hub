const currentUser = requireAuth('USER');
let services = [];
let selectedServiceId = null;
let myOrders = [];

if (currentUser) {
  initCustomerPage();
}

async function initCustomerPage() {
  document.getElementById('customerBadge').textContent = `${currentUser.nama} (${currentUser.role})`;
  document.getElementById('pickupAddress').value = currentUser.alamat || '';
  document.getElementById('registeredEmailHint').textContent =
    `Notifikasi dikirim ke ${currentUser.email}`;

  // Populate profile fields
  document.getElementById('profNama').value = currentUser.nama || '';
  document.getElementById('profEmail').value = currentUser.email || '';
  document.getElementById('profHp').value = currentUser.no_hp || '';
  document.getElementById('profAlamat').value = currentUser.alamat || '';

  setupNavigation();
  setupOrderControls();
  setupProfileForm();

  await Promise.all([loadServices(), loadMyOrders()]);
}

function setupNavigation() {
  document.getElementById('logoutBtn').addEventListener('click', logoutAndRedirect);

  const navButtons = document.querySelectorAll('.topbar-link[data-tab]');
  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.tab;
      navButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      ['orderSection', 'historySection', 'profileSection'].forEach((secId) => {
        document.getElementById(secId).classList.toggle('hidden', secId !== targetId);
      });

      if (targetId === 'historySection') {
        loadMyOrders();
      }
    });
  });

  document.getElementById('closeCustomerModal').addEventListener('click', () => {
    document.getElementById('orderDetailModal').classList.remove('open');
  });
}

function setupOrderControls() {
  document.getElementById('orderQty').addEventListener('input', updateTransactionSummary);

  document.querySelectorAll('input[name="pickupMethod"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const isPickup = radio.value === 'PICKUP' && radio.checked;
      document.getElementById('pickupOptionCard').classList.toggle('selected', isPickup);
      document.getElementById('selfOptionCard').classList.toggle('selected', !isPickup);
      document.getElementById('pickupAddressGroup').classList.toggle('hidden', !isPickup);
      updateTransactionSummary();
    });
  });

  document.querySelectorAll('input[name="emailMode"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const isCustom = radio.value === 'CUSTOM' && radio.checked;
      document.getElementById('regEmailCard').classList.toggle('selected', !isCustom);
      document.getElementById('customEmailCard').classList.toggle('selected', isCustom);
      document.getElementById('customEmailGroup').classList.toggle('hidden', !isCustom);
    });
  });

  document.getElementById('submitOrderBtn').addEventListener('click', submitOrder);
  document.getElementById('historySearch').addEventListener('input', renderHistoryTable);
  document.getElementById('historyStatusFilter').addEventListener('change', renderHistoryTable);
}

async function loadServices() {
  try {
    const res = await apiRequest('/services');
    services = res.data;
    if (services.length > 0 && !selectedServiceId) {
      selectedServiceId = services[0].service_id;
    }
    renderServiceGrid();
    updateTransactionSummary();
  } catch (err) {
    showToast(`Gagal memuat layanan: ${err.message}`, true);
  }
}

function renderServiceGrid() {
  const grid = document.getElementById('serviceGrid');
  if (services.length === 0) {
    grid.innerHTML = '<p style="color: var(--text-muted);">Belum ada layanan tersedia.</p>';
    return;
  }

  grid.innerHTML = services
    .map((s) => {
      const isSelected = s.service_id === selectedServiceId;
      return `
        <div class="service-card ${isSelected ? 'selected' : ''}" data-id="${escapeHtml(s.service_id)}">
          <div class="service-icon">&#128085;</div>
          <div class="service-name">${escapeHtml(s.nama_layanan)}</div>
          <div class="service-price">${formatRupiah(s.harga_per_unit)}/${escapeHtml(s.satuan)}</div>
          <div class="service-cat">${escapeHtml(s.kategori)}</div>
        </div>
      `;
    })
    .join('');

  grid.querySelectorAll('.service-card').forEach((card) => {
    card.addEventListener('click', () => {
      selectedServiceId = card.dataset.id;
      renderServiceGrid();
      updateTransactionSummary();
    });
  });
}

function updateTransactionSummary() {
  const service = services.find((s) => s.service_id === selectedServiceId);
  const qty = Math.max(1, Number(document.getElementById('orderQty').value) || 1);
  const pickupMethod = document.querySelector('input[name="pickupMethod"]:checked').value;
  const pickupFee = pickupMethod === 'PICKUP' ? 3000 : 0;

  if (!service) {
    document.getElementById('summarySubtotal').textContent = formatRupiah(0);
    document.getElementById('summaryPickupFee').textContent = formatRupiah(pickupFee);
    document.getElementById('summaryTotal').textContent = formatRupiah(pickupFee);
    return;
  }

  document.getElementById('unitLabel').textContent = service.satuan;
  document.getElementById('summaryServiceLabel').textContent =
    `Total Pesanan (${service.nama_layanan} x ${qty} ${service.satuan})`;

  const subtotal = service.harga_per_unit * qty;
  document.getElementById('summarySubtotal').textContent = formatRupiah(subtotal);
  document.getElementById('summaryPickupFee').textContent = pickupFee === 0 ? 'Free' : formatRupiah(pickupFee);
  document.getElementById('summaryTotal').textContent = formatRupiah(subtotal + pickupFee);
}

async function submitOrder() {
  if (!selectedServiceId) {
    showToast('Pilih layanan laundry terlebih dahulu.', true);
    return;
  }

  const qty = Number(document.getElementById('orderQty').value);
  if (!Number.isFinite(qty) || qty <= 0) {
    showToast('Jumlah pesanan harus minimal 1.', true);
    return;
  }

  const method = document.querySelector('input[name="pickupMethod"]:checked').value;
  const alamatPickup = document.getElementById('pickupAddress').value.trim();
  if (method === 'PICKUP' && !alamatPickup) {
    showToast('Alamat pickup wajib diisi untuk Pickup Service.', true);
    return;
  }

  const emailMode = document.querySelector('input[name="emailMode"]:checked').value;
  const customEmail = document.getElementById('customEmailInput').value.trim();
  const notifEmail = emailMode === 'CUSTOM' && customEmail ? customEmail : currentUser.email;

  const btn = document.getElementById('submitOrderBtn');
  btn.disabled = true;
  btn.textContent = 'Membuat Pesanan...';

  try {
    const res = await apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify({
        user_id: currentUser.user_id,
        service_id: selectedServiceId,
        jumlah: qty,
        metode_pengambilan: method,
        alamat_pickup: alamatPickup,
        email_notifikasi: notifEmail,
        catatan: document.getElementById('orderNotes').value.trim(),
      }),
    });

    if (method === 'PICKUP' && alamatPickup) {
      currentUser.alamat = alamatPickup;
      setSessionUser(currentUser);
      document.getElementById('profAlamat').value = alamatPickup;
    }

    showToast(`Pesanan ${res.data.order_id} berhasil dibuat!`);
    document.getElementById('orderNotes').value = '';
    await loadMyOrders();
    document.querySelector('.topbar-link[data-tab="historySection"]').click();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Buat Pesanan';
  }
}

async function loadMyOrders() {
  try {
    const res = await apiRequest(`/orders?user_id=${encodeURIComponent(currentUser.user_id)}`);
    myOrders = res.data;
    renderHistoryTable();
  } catch (err) {
    showToast(`Gagal memuat riwayat pesanan: ${err.message}`, true);
  }
}

function renderHistoryTable() {
  const tbody = document.getElementById('historyTableBody');
  const query = document.getElementById('historySearch').value.trim().toLowerCase();
  const statusFilter = document.getElementById('historyStatusFilter').value;

  const filtered = myOrders.filter((o) => {
    const matchStatus = !statusFilter || o.status_pesanan === statusFilter;
    const matchQuery =
      !query ||
      o.order_id.toLowerCase().includes(query) ||
      o.nama_layanan.toLowerCase().includes(query);
    return matchStatus && matchQuery;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; color: var(--text-muted);">
          Belum ada riwayat pesanan yang sesuai.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered
    .map((o) => {
      const canCancel = o.status_pesanan === 'DIPESAN' && o.status_pembayaran === 'UNPAID';
      return `
        <tr>
          <td><strong>${escapeHtml(o.order_id)}</strong></td>
          <td>${escapeHtml(o.nama_layanan)}</td>
          <td>${escapeHtml(o.jumlah)} ${escapeHtml(o.satuan)}</td>
          <td>${escapeHtml(o.metode_pengambilan)}</td>
          <td class="price-text">${formatRupiah(o.total_harga)}</td>
          <td><span class="badge ${paymentBadgeClass(o.status_pembayaran)}">${escapeHtml(o.status_pembayaran)}</span></td>
          <td><span class="badge ${orderStatusBadgeClass(o.status_pesanan)}">${escapeHtml(o.status_pesanan)}</span></td>
          <td>
            <div class="action-group">
              <button type="button" class="btn btn-outline-dark btn-sm detail-btn" data-id="${escapeHtml(o.order_id)}">Detail</button>
              ${
                canCancel
                  ? `<button type="button" class="btn btn-danger-outline btn-sm cancel-btn" data-id="${escapeHtml(o.order_id)}">Batalkan</button>`
                  : ''
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.detail-btn').forEach((btn) => {
    btn.addEventListener('click', () => openOrderDetail(btn.dataset.id));
  });
  tbody.querySelectorAll('.cancel-btn').forEach((btn) => {
    btn.addEventListener('click', () => cancelOrder(btn.dataset.id));
  });
}

function openOrderDetail(orderId) {
  const o = myOrders.find((item) => item.order_id === orderId);
  if (!o) return;
  document.getElementById('customerModalBody').innerHTML = `
    <div class="summary-row"><span>ID Pesanan</span><strong>${escapeHtml(o.order_id)}</strong></div>
    <div class="summary-row"><span>Layanan</span><span>${escapeHtml(o.nama_layanan)} (${escapeHtml(o.jumlah)} ${escapeHtml(o.satuan)})</span></div>
    <div class="summary-row"><span>Metode Pengambilan</span><span>${escapeHtml(o.metode_pengambilan)}</span></div>
    <div class="summary-row"><span>Alamat</span><span>${escapeHtml(o.alamat_pickup || '-')}</span></div>
    <div class="summary-row"><span>Email Notifikasi</span><span>${escapeHtml(o.email_notifikasi)}</span></div>
    <div class="summary-row"><span>Catatan</span><span>${escapeHtml(o.catatan || '-')}</span></div>
    <div class="summary-row"><span>Status Pengerjaan</span><span class="badge ${orderStatusBadgeClass(o.status_pesanan)}">${escapeHtml(o.status_pesanan)}</span></div>
    <div class="summary-row"><span>Status Pembayaran</span><span class="badge ${paymentBadgeClass(o.status_pembayaran)}">${escapeHtml(o.status_pembayaran)}</span></div>
    <div class="summary-row total"><span>Total Tagihan</span><span class="summary-price">${formatRupiah(o.total_harga)}</span></div>
  `;
  document.getElementById('orderDetailModal').classList.add('open');
}

async function cancelOrder(orderId) {
  try {
    await apiRequest(`/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' });
    showToast(`Pesanan ${orderId} dibatalkan.`);
    await loadMyOrders();
  } catch (err) {
    showToast(err.message, true);
  }
}

function setupProfileForm() {
  const alertEl = document.getElementById('profileAlert');
  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    alertEl.className = 'alert';

    try {
      const res = await apiRequest(`/users/${encodeURIComponent(currentUser.user_id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          nama: document.getElementById('profNama').value.trim(),
          no_hp: document.getElementById('profHp').value.trim(),
          alamat: document.getElementById('profAlamat').value.trim(),
        }),
      });
      Object.assign(currentUser, res.data);
      setSessionUser(currentUser);
      document.getElementById('customerBadge').textContent = `${currentUser.nama} (${currentUser.role})`;
      alertEl.textContent = 'Profil berhasil diperbarui.';
      alertEl.className = 'alert alert-success show';
      showToast('Profil tersimpan.');
    } catch (err) {
      alertEl.textContent = err.message;
      alertEl.className = 'alert alert-error show';
    }
  });
}
