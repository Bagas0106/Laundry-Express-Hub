const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { once } = require('node:events');
const { spawnSync } = require('node:child_process');

process.env.PORT = '4101';
process.env.FRONTEND_PORT = '4100';
process.env.API_BASE_URL = 'https://api.example.org/api/';
process.env.CORS_ORIGIN = 'http://localhost:4100';
const server = require('../server');

test('Server frontend hanya mengirim konfigurasi publik dan menolak akses .env', async (t) => {
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(base + '/config.json');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), {
    apiBaseUrl: 'https://api.example.org/api',
    backendPort: 4101,
  });
  assert.equal((await fetch(base + '/.env')).status, 404);
  assert.equal((await fetch(base + '/login.html')).status, 200);
});

const client = fs.readFileSync(path.join(__dirname, '../public/js/api.js'), 'utf8');
for (const [apiBaseUrl, expected] of [
  [null, 'http://localhost:4101/api'],
  ['https://api.example.org/api', 'https://api.example.org/api'],
]) {
  test(`Browser menggunakan ${expected} dan memuat konfigurasi sekali`, async () => {
    const requests = [];
    const context = {
      URL,
      window: { location: { origin: 'http://localhost:4100' } },
      fetch: async (url) => {
        requests.push(url);
        const data = url === '/config.json' ? { apiBaseUrl, backendPort: 4101 } : { success: true };
        return Response.json(data);
      },
    };
    vm.runInNewContext(client, context);
    await Promise.all([context.apiRequest('/services'), context.apiRequest('/orders')]);
    assert.deepEqual(requests, ['/config.json', expected + '/services', expected + '/orders']);
  });
}

test('Konfigurasi yang tidak valid ditolak sebelum server berjalan', () => {
  for (const [key, value] of [['PORT', '0'], ['FRONTEND_PORT', '65536'],
    ['API_BASE_URL', 'file:///api'], ['CORS_ORIGIN', 'http://localhost/path']]) {
    const result = spawnSync(process.execPath, [require.resolve('../../config')], {
      env: { ...process.env, [key]: value }, encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(key));
  }
});
