const http = require('http');
const app = require('./app');

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const server = http.createServer(app);

server.listen(PORT, HOST, () => {
  console.log(`Laundry Express Hub Backend (HTTP) berjalan di http://${HOST}:${PORT}`);
});
