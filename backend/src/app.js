const { corsOrigin } = require('../../config');
const express = require('express');
const cors = require('cors');
const { state } = require('./store');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();

app.use(cors({ origin: corsOrigin }));
app.use(express.json());

// Basic HTTP request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/api/health', (_req, res) => {
  return res.json({
    success: true,
    service: 'laundry-express-hub-backend',
    protocol: 'HTTP/1.1',
    storage_mode: 'in-memory-json',
    uptime_seconds: Math.round(process.uptime()),
    counts: {
      users: state.users.length,
      services: state.services.length,
      orders: state.orders.length,
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/orders', orderRoutes);

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled backend error:', err);
  return res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan internal pada server backend.',
  });
});

module.exports = app;
