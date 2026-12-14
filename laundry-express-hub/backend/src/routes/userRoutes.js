const express = require('express');
const { state, generateUserId, sanitizeUser, VALID_ROLES } = require('../store');

const router = express.Router();

/**
 * GET /api/users
 * Read all users (optional ?search= and ?role= filters).
 */
router.get('/', (req, res) => {
  const { search, role } = req.query;
  let result = state.users;

  if (role && VALID_ROLES.includes(String(role).toUpperCase())) {
    const targetRole = String(role).toUpperCase();
    result = result.filter((u) => u.role === targetRole);
  }

  if (search) {
    const q = String(search).trim().toLowerCase();
    result = result.filter(
      (u) =>
        u.user_id.toLowerCase().includes(q) ||
        u.nama.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }

  return res.json({
    success: true,
    data: result.map(sanitizeUser),
  });
});

/**
 * GET /api/users/:id
 * Read a single user profile by user_id.
 */
router.get('/:id', (req, res) => {
  const user = state.users.find((u) => u.user_id === req.params.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: `Pengguna dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  return res.json({
    success: true,
    data: sanitizeUser(user),
  });
});

/**
 * POST /api/users
 * Create a user directly (CRUD Create for User entity).
 */
router.post('/', (req, res) => {
  const { nama, email, password, no_hp, alamat, role = 'USER' } = req.body || {};
  if (!nama || !email || !password || !no_hp || !alamat) {
    return res.status(400).json({
      success: false,
      message: 'Field nama, email, password, no_hp, dan alamat wajib diisi.',
    });
  }

  const normalizedRole = String(role).toUpperCase();
  if (!VALID_ROLES.includes(normalizedRole)) {
    return res.status(400).json({
      success: false,
      message: `Role tidak valid. Gunakan: ${VALID_ROLES.join(', ')}.`,
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({
      success: false,
      message: 'Email sudah digunakan.',
    });
  }

  const newUser = {
    user_id: generateUserId(),
    nama: String(nama).trim(),
    email: normalizedEmail,
    password: String(password),
    no_hp: String(no_hp).trim(),
    alamat: String(alamat).trim(),
    role: normalizedRole,
  };

  state.users.push(newUser);

  return res.status(201).json({
    success: true,
    message: 'Pengguna berhasil ditambahkan.',
    data: sanitizeUser(newUser),
  });
});

/**
 * PUT /api/users/:id
 * Update user profile fields (nama, no_hp, alamat, optional password).
 */
router.put('/:id', (req, res) => {
  const user = state.users.find((u) => u.user_id === req.params.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: `Pengguna dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  const { nama, no_hp, alamat, password } = req.body || {};

  if (nama !== undefined) user.nama = String(nama).trim();
  if (no_hp !== undefined) user.no_hp = String(no_hp).trim();
  if (alamat !== undefined) user.alamat = String(alamat).trim();
  if (password !== undefined && String(password).length > 0) {
    user.password = String(password);
  }

  return res.json({
    success: true,
    message: 'Profil pengguna berhasil diperbarui.',
    data: sanitizeUser(user),
  });
});

/**
 * DELETE /api/users/:id
 * Delete a user from in-memory store (Admin action).
 */
router.delete('/:id', (req, res) => {
  const idx = state.users.findIndex((u) => u.user_id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: `Pengguna dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  if (state.users[idx].role === 'ADMIN') {
    const adminCount = state.users.filter((u) => u.role === 'ADMIN').length;
    if (adminCount <= 1) {
      return res.status(400).json({
        success: false,
        message: 'Akun Admin terakhir tidak dapat dihapus.',
      });
    }
  }

  const [removed] = state.users.splice(idx, 1);
  return res.json({
    success: true,
    message: 'Pengguna berhasil dihapus.',
    data: sanitizeUser(removed),
  });
});

module.exports = router;
