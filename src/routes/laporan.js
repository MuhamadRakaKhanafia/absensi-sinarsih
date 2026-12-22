const r = require('express').Router();
const { auth, role } = require('../middleware/auth');
const c = require('../controllers/laporan');

r.get('/admin/absensi', auth, role('admin', 'subadmin'), c.halaman);
r.get('/admin/absensi/export', auth, role('admin', 'subadmin'), c.ekspor);

module.exports = r;