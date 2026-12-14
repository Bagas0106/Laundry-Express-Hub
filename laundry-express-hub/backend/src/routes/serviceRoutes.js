const express = require('express');
const { state, generateServiceId, VALID_UNITS } = require('../store');

const router = express.Router();

/**
 * GET /api/services
 * Read all laundry service items (optional ?search= and ?kategori= filters).
 */
router.get('/', (req, res) => {
  const { search, kategori } = req.query;
  let result = state.services;

  if (kategori) {
    const targetKat = String(kategori).trim().toLowerCase();
    result = result.filter((s) => s.kategori.toLowerCase() === targetKat);
  }

  if (search) {
    const q = String(search).trim().toLowerCase();
    result = result.filter(
      (s) =>
        s.service_id.toLowerCase().includes(q) ||
        s.nama_layanan.toLowerCase().includes(q) ||
        s.kategori.toLowerCase().includes(q)
    );
  }

  return res.json({
    success: true,
    data: result,
  });
});

/**
 * GET /api/services/:id
 * Read a single service item by service_id.
 */
router.get('/:id', (req, res) => {
  const service = state.services.find((s) => s.service_id === req.params.id);
  if (!service) {
    return res.status(404).json({
      success: false,
      message: `Layanan dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  return res.json({
    success: true,
    data: service,
  });
});

/**
 * POST /api/services
 * Create a new laundry service item (Admin action).
 */
router.post('/', (req, res) => {
  const { nama_layanan, harga_per_unit, satuan, kategori } = req.body || {};

  if (!nama_layanan || harga_per_unit === undefined || !satuan || !kategori) {
    return res.status(400).json({
      success: false,
      message: 'Field nama_layanan, harga_per_unit, satuan, dan kategori wajib diisi.',
    });
  }

  const parsedPrice = Number(harga_per_unit);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return res.status(400).json({
      success: false,
      message: 'harga_per_unit harus berupa angka lebih dari 0.',
    });
  }

  const normalizedUnit = String(satuan).trim().toLowerCase();
  if (!VALID_UNITS.includes(normalizedUnit)) {
    return res.status(400).json({
      success: false,
      message: `Satuan harus salah satu dari: ${VALID_UNITS.join(', ')}.`,
    });
  }

  const newService = {
    service_id: generateServiceId(),
    nama_layanan: String(nama_layanan).trim(),
    harga_per_unit: parsedPrice,
    satuan: normalizedUnit,
    kategori: String(kategori).trim(),
  };

  state.services.push(newService);

  return res.status(201).json({
    success: true,
    message: 'Layanan laundry berhasil ditambahkan.',
    data: newService,
  });
});

/**
 * PUT /api/services/:id
 * Update an existing laundry service item.
 */
router.put('/:id', (req, res) => {
  const service = state.services.find((s) => s.service_id === req.params.id);
  if (!service) {
    return res.status(404).json({
      success: false,
      message: `Layanan dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  const { nama_layanan, harga_per_unit, satuan, kategori } = req.body || {};

  if (nama_layanan !== undefined) {
    service.nama_layanan = String(nama_layanan).trim();
  }
  if (harga_per_unit !== undefined) {
    const parsedPrice = Number(harga_per_unit);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'harga_per_unit harus berupa angka lebih dari 0.',
      });
    }
    service.harga_per_unit = parsedPrice;
  }
  if (satuan !== undefined) {
    const normalizedUnit = String(satuan).trim().toLowerCase();
    if (!VALID_UNITS.includes(normalizedUnit)) {
      return res.status(400).json({
        success: false,
        message: `Satuan harus salah satu dari: ${VALID_UNITS.join(', ')}.`,
      });
    }
    service.satuan = normalizedUnit;
  }
  if (kategori !== undefined) {
    service.kategori = String(kategori).trim();
  }

  return res.json({
    success: true,
    message: 'Layanan laundry berhasil diperbarui.',
    data: service,
  });
});

/**
 * DELETE /api/services/:id
 * Delete a service item by service_id.
 */
router.delete('/:id', (req, res) => {
  const idx = state.services.findIndex((s) => s.service_id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: `Layanan dengan ID ${req.params.id} tidak ditemukan.`,
    });
  }

  const [removed] = state.services.splice(idx, 1);
  return res.json({
    success: true,
    message: 'Layanan laundry berhasil dihapus.',
    data: removed,
  });
});

module.exports = router;
