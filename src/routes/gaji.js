const r = require('express').Router();
const { auth, role } = require('../middleware/auth');
const c = require('../controllers/gaji');

const staf = [auth, role('admin', 'subadmin')];

r.get('/admin/gaji', staf, c.halaman);
r.get('/admin/gaji/export', staf, c.ekspor);
r.post('/admin/gaji/pokok/:id', staf, c.simpanGaji);

module.exports = r;