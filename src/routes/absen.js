const r = require('express').Router();
const rateLimit = require('express-rate-limit');
const { auth, role } = require('../middleware/auth');
const c = require('../controllers/absen');

r.get('/admin/qr', auth, role('admin'), c.qr);
r.get('/absen', auth, role('karyawan'), c.form);
r.post('/absen', auth, role('karyawan'), rateLimit({ windowMs: 60 * 1000, limit: 10 }), c.kirim);

module.exports = r;