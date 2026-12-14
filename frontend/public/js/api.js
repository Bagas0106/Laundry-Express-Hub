let apiConfig;

async function getApiBaseUrl() {
  if (!apiConfig) {
    apiConfig = fetch('/config.json').then(async (response) => {
      if (!response.ok) throw new Error('Konfigurasi API tidak dapat dimuat.');
      const { apiBaseUrl, backendPort } = await response.json();
      if (apiBaseUrl) return apiBaseUrl;
      const url = new URL('/api', window.location.origin);
      url.port = backendPort;
      return url.href;
    }).catch((error) => {
      apiConfig = undefined;
      throw error;
    });
  }
  return apiConfig;
}

const SESSION_KEY = 'laundry_express_user';

function getSessionUser() {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSessionUser(user) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function clearSessionUser() {
  window.localStorage.removeItem(SESSION_KEY);
}

function logoutAndRedirect() {
  clearSessionUser();
  window.location.href = '/login.html';
}

function requireAuth(expectedRole) {
  const user = getSessionUser();
  if (!user) {
    window.location.href = '/login.html';
    return null;
  }
  if (expectedRole && user.role !== expectedRole) {
    window.location.href = user.role === 'ADMIN' ? '/admin.html' : '/customer.html';
    return null;
  }
  return user;
}

async function apiRequest(endpoint, options = {}) {
  const baseUrl = await getApiBaseUrl();
  const response = await fetch(`${baseUrl}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({
    success: false,
    message: 'Respons server tidak valid.',
  }));

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || `HTTP Error ${response.status}`);
  }
  return payload;
}

function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return `Rp. ${num.toLocaleString('id-ID')}`;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function orderStatusBadgeClass(status) {
  if (status === 'SELESAI') return 'badge-selesai';
  if (status === 'DIPESAN') return 'badge-dipesan';
  return 'badge-progress';
}

function paymentBadgeClass(status) {
  return status === 'PAID' ? 'badge-paid' : 'badge-unpaid';
}

function showToast(message, isError = false) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.className = `toast show${isError ? ' error' : ''}`;
  window.clearTimeout(window.__toastTimer);
  window.__toastTimer = window.setTimeout(() => {
    toastEl.className = 'toast';
  }, 3200);
}
