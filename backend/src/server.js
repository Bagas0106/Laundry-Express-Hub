const http = require('http');
const { backendPort: PORT, host: HOST } = require('../../config');
const app = require('./app');

const server = http.createServer(app);

server.listen(PORT, HOST, () => {
  console.log(`Laundry Express Hub Backend (HTTP) berjalan di http://${HOST}:${PORT}`);
});
