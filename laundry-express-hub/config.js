const path = require('node:path');
const fs = require('node:fs');

// Gunakan file yang sama walaupun npm dijalankan dari direktori berbeda.
// Variabel yang sudah ditetapkan oleh sistem tetap diutamakan.
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

function readPort(name, fallback) {
  const value = process.env[name] ?? String(fallback);
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
    throw new Error(`${name} harus berupa bilangan bulat dari 1 hingga 65535.`);
  }
  return Number(value);
}

function httpUrl(name, value) {
  const url = URL.parse(value);
  if (!url || !['http:', 'https:'].includes(url.protocol) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error(`${name} harus berupa URL HTTP(S) tanpa kredensial, query, atau fragmen.`);
  }
  return url;
}

const apiUrl = process.env.API_BASE_URL?.trim();
const origin = process.env.CORS_ORIGIN?.trim() || '*';
const corsUrl = origin === '*' ? null : httpUrl('CORS_ORIGIN', origin);
if (corsUrl && corsUrl.pathname !== '/') {
  throw new Error('CORS_ORIGIN hanya boleh berisi protokol, host, dan port.');
}

module.exports = {
  host: process.env.HOST?.trim() || '0.0.0.0',
  backendPort: readPort('PORT', 3001),
  frontendPort: readPort('FRONTEND_PORT', 3000),
  apiBaseUrl: apiUrl ? httpUrl('API_BASE_URL', apiUrl).href.replace(/\/+$/, '') : null,
  corsOrigin: corsUrl?.origin ?? '*',
};
