const { z } = require('zod');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../db');

const schema = z.object({
  username: z.string().min(1).max(50),
  password: z.string().min(1).max(100),
});

exports.login = async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return res.status(400).render('login', { error: 'Input tidak valid' });

  const u = await prisma.user.findUnique({ where: { username: p.data.username } });
  const ok = u && u.aktif && (await bcrypt.compare(p.data.password, u.password));
  if (!ok) return res.status(401).render('login', { error: 'Username atau password salah' });

  const token = jwt.sign({ id: u.id, role: u.role, nama: u.nama }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 3600 * 1000,
  });
  const tujuan = /^\/[^/\\]/.test(req.body.next || '') ? req.body.next : '/dashboard';
res.redirect(tujuan);
};

exports.logout = (_req, res) => {
  res.clearCookie('token');
  res.redirect('/login');
};