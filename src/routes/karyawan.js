const r = require('express').Router();
const { auth, role } = require('../middleware/auth');
const c = require('../controllers/karyawan');

const admin = [auth, role('admin')];

r.get('/admin/karyawan', admin, c.halaman);
r.post('/admin/karyawan', admin, c.tambah);
r.post('/admin/karyawan/:id/ubah', admin, c.ubah);
r.post('/admin/karyawan/:id/status', admin, c.status);
r.post('/admin/karyawan/:id/hapus', admin, c.hapus);

module.exports = r;
