const express = require('express');
const { state, generateUserId, sanitizeUser } = require('../store');

const router = express.Router();

/**
 * POST /api/auth/login
 * Authenticate user (Pelanggan or Admin) using hardcoded/in-memory JSON users.
 */
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email dan password wajib diisi.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = state.users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.password === String(password)
  );

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Email atau password salah.',
    });
  }

  return res.json({
    success: true,
    message: 'Login berhasil.',
    data: {
      user: sanitizeUser(user),
    },
  });
});

/**
 * POST /api/auth/register
 * Register a new customer account (role: USER) in memory.
 */
router.post('/register', (req, res) => {
  const { nama, email, no_hp, alamat, password } = req.body || {};

  if (!nama || !email || !no_hp || !alamat || !password) {
    return res.status(400).json({
      success: false,
      message: 'Semua field (nama, email, no_hp, alamat, password) wajib diisi.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const duplicate = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: 'Email sudah terdaftar. Silakan login atau gunakan email lain.',
    });
  }

  const newUser = {
    user_id: generateUserId(),
    nama: String(nama).trim(),
    email: normalizedEmail,
    password: String(password),
    no_hp: String(no_hp).trim(),
    alamat: String(alamat).trim(),
    role: 'USER',
  };

  state.users.push(newUser);

  return res.status(201).json({
    success: true,
    message: 'Registrasi akun berhasil.',
    data: {
      user: sanitizeUser(newUser),
    },
  });
});

module.exports = router;
