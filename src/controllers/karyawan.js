const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../db');
const { mingguIni, hitungMinggu } = require('../services/payroll');

const tambahSchema = z.object({
  nama: z.string().trim().min(2).max(100),
  profesi: z.string().trim().max(100).default(''),
  gajiHarian: z.coerce.number().min(0).max(99999999).default(0),
});

const ubahSchema = z.object({
  nama: z.string().trim().min(2).max(100),
  profesi: z.string().trim().max(100).default(''),
  gajiPokok: z.coerce.number().min(0).max(999999999).default(0),
});

exports.halaman = async (_req, res) => {
  const karyawan = await prisma.user.findMany({
    where: { role: 'karyawan' },
    select: { id: true, nama: true, profesi: true, gajiPokok: true, aktif: true },
    orderBy: [{ aktif: 'desc' }, { nama: 'asc' }],
  });
  res.render('admin-karyawan', { karyawan });
};

exports.tambah = async (req, res) => {
  const v = tambahSchema.safeParse(req.body);
  if (!v.success) return res.status(400).send('Input tidak valid');

  const username = `kar_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
  const password = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
  const gajiHarian = Math.round(v.data.gajiHarian);
  const gajiPokok = gajiHarian * 6;

  const u = await prisma.user.create({
    data: { nama: v.data.nama, profesi: v.data.profesi, username, password, role: 'karyawan', gajiPokok, aktif: true },
  });
  await prisma.auditLog.create({
    data: { userId: req.user.id, aksi: 'tambah_karyawan', detail: { karyawanId: u.id, nama: u.nama, profesi: u.profesi, gajiHarian, gajiPokok } },
  });
  await hitungMinggu(mingguIni());
  res.redirect('/admin/karyawan');
};

exports.hapus = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).send('Input tidak valid');

  const u = await prisma.user.findFirst({ where: { id, role: 'karyawan' } });
  if (!u) return res.status(404).send('Karyawan tidak ditemukan');
  if (u.aktif) return res.status(400).send('Nonaktifkan karyawan terlebih dahulu sebelum menghapus');

  await prisma.$transaction([
    prisma.attendance.deleteMany({ where: { userId: id } }),
    prisma.payroll.deleteMany({ where: { userId: id } }),
    prisma.payrollRule.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
    prisma.auditLog.create({
      data: { userId: req.user.id, aksi: 'hapus_karyawan', detail: { karyawanId: id, nama: u.nama } },
    }),
  ]);
  res.redirect('/admin/karyawan');
};

exports.ubah = async (req, res) => {
  const id = Number(req.params.id);
  const v = ubahSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !v.success) return res.status(400).send('Input tidak valid');

  const u = await prisma.user.findFirst({ where: { id, role: 'karyawan' } });
  if (!u) return res.status(404).send('Karyawan tidak ditemukan');

  const gajiPokok = Math.round(v.data.gajiPokok);
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { nama: v.data.nama, profesi: v.data.profesi, gajiPokok } }),
    prisma.auditLog.create({
      data: { userId: req.user.id, aksi: 'ubah_karyawan', detail: { karyawanId: id, lama: u.nama, baru: v.data.nama, profesi: v.data.profesi, gajiPokok } },
    }),
  ]);
  res.redirect('/admin/karyawan');
};

exports.hapus = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).send('Input tidak valid');

  const u = await prisma.user.findFirst({ where: { id, role: 'karyawan' } });
  if (!u) return res.status(404).send('Karyawan tidak ditemukan');
  if (u.aktif) return res.status(400).send('Nonaktifkan karyawan terlebih dahulu sebelum menghapus');

  await prisma.$transaction([
    prisma.attendance.deleteMany({ where: { userId: id } }),
    prisma.payroll.deleteMany({ where: { userId: id } }),
    prisma.payrollRule.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
    prisma.auditLog.create({
      data: { userId: req.user.id, aksi: 'hapus_karyawan', detail: { karyawanId: id, nama: u.nama } },
    }),
  ]);
  res.redirect('/admin/karyawan');
};

exports.status = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).send('Input tidak valid');

  const u = await prisma.user.findFirst({ where: { id, role: 'karyawan' } });
  if (!u) return res.status(404).send('Karyawan tidak ditemukan');

  const aktif = !u.aktif;
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { aktif } }),
    prisma.auditLog.create({
      data: { userId: req.user.id, aksi: 'status_karyawan', detail: { karyawanId: id, aktif } },
    }),
  ]);
  res.redirect('/admin/karyawan');
};

exports.hapus = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).send('Input tidak valid');

  const u = await prisma.user.findFirst({ where: { id, role: 'karyawan' } });
  if (!u) return res.status(404).send('Karyawan tidak ditemukan');
  if (u.aktif) return res.status(400).send('Nonaktifkan karyawan terlebih dahulu sebelum menghapus');

  await prisma.$transaction([
    prisma.attendance.deleteMany({ where: { userId: id } }),
    prisma.payroll.deleteMany({ where: { userId: id } }),
    prisma.payrollRule.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
    prisma.auditLog.create({
      data: { userId: req.user.id, aksi: 'hapus_karyawan', detail: { karyawanId: id, nama: u.nama } },
    }),
  ]);
  res.redirect('/admin/karyawan');
};
