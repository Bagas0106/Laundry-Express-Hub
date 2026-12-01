/**
 * Helper komunikasi HTTP Front-End <-> Back-End (Laundry Express Hub).
 * Menggunakan protokol HTTP standar (Fetch API) ke Flask REST API.
 */

function resolveApiBaseUrl() {
  const params = new URLSearchParams(window.location.search);
  const queryApi = params.get("api");
  if (queryApi) {
    localStorage.setItem("laundry_api_url", queryApi.replace(/\/$/, ""));
  }

  const saved = localStorage.getItem("laundry_api_url");
  if (saved) return saved;

  const host = window.location.hostname || "localhost";
  return `http://${host}:5000/api`;
}

const API_BASE_URL = resolveApiBaseUrl();

async function apiRequest(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(url, config);
  let data = null;
  try {
    data = await response.json();
  } catch (_) {
    data = null;
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}

function formatRupiah(amount) {
  return "Rp" + Number(amount || 0).toLocaleString("id-ID");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getSessionUser() {
  try {
    const raw = localStorage.getItem("laundry_user");
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function setSessionUser(user) {
  localStorage.setItem("laundry_user", JSON.stringify(user));
}

function logoutUser() {
  localStorage.removeItem("laundry_user");
}
