const r = require('express').Router();
const { auth, role } = require('../middleware/auth');
const c = require('../controllers/gaji');

r.use('/admin/gaji', auth, role('admin'));
r.get('/admin/gaji', c.halaman);
r.post('/admin/gaji/hitung', c.hitung);
r.post('/admin/gaji/aturan', c.aturan);
r.post('/admin/gaji/:id/override', c.override);

module.exports = r;