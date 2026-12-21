const { z } = require('zod');
const prisma = require('../db');
const p = require('../services/payroll');

const tgl = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const minggu = (q) => {
  const r = tgl.safeParse(q);
  return p.senin(r.success ? r.data : p.mingguLalu());
};
const kosongBuang = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== ''));

exports.halaman = async (req, res) => {
  const m = minggu(req.query.minggu);
  const [rows, rules, karyawan] = await Promise.all([
    prisma.payroll.findMany({
      where: { mingguMulai: new Date(m) },
      include: { user: { select: { nama: true } } },
      orderBy: { user: { nama: 'asc' } },
    }),
    prisma.payrollRule.findMany({ orderBy: [{ jenis: 'asc' }, { id: 'asc' }] }),
    prisma.user.findMany({ where: { role: 'karyawan', aktif: true }, select: { id: true, nama: true } }),
  ]);
  const nama = Object.fromEntries(karyawan.map((k) => [k.id, k.nama]));
  res.render('admin-gaji', { m, selesai: p.geser(m, 6), rows, rules, karyawan, nama });
};

exports.hitung = async (req, res) => {
  const m = minggu(req.body.minggu);
  await p.hitungMinggu(m);
  res.redirect('/admin/gaji?minggu=' + m);
};

const ov = z.object({ potongan: z.coerce.number().min(0), alasan: z.string().min(3).max(200) });
exports.override = async (req, res) => {
  const id = Number(req.params.id);
  const v = ov.safeParse(req.body);
  if (!Number.isInteger(id) || !v.success) return res.status(400).send('Input tidak valid');
  const row = await prisma.payroll.findUnique({ where: { id } });
  if (!row) return res.status(404).send('Tidak ditemukan');

  const pot = Math.min(Math.round(v.data.potongan), Number(row.gajiPokok));
  await prisma.$transaction([
    prisma.payroll.update({
      where: { id },
      data: { potongan: pot, gajiBersih: Number(row.gajiPokok) - pot, manual: true },
    }),
    prisma.auditLog.create({
      data: {
        userId: req.user.id,
        aksi: 'override_potongan',
        detail: { payrollId: id, lama: Number(row.potongan), baru: pot, alasan: v.data.alasan },
      },
    }),
  ]);
  res.redirect('/admin/gaji?minggu=' + row.mingguMulai.toISOString().slice(0, 10));
};

const rl = z.object({
  jenis: z.enum(['telat', 'alfa']),
  persen: z.coerce.number().min(0).max(100),
  role: z.enum(['karyawan']).optional(),
  userId: z.coerce.number().int().positive().optional(),
});
exports.aturan = async (req, res) => {
  const v = rl.safeParse(kosongBuang(req.body));
  if (!v.success) return res.status(400).send('Input tidak valid');
  const { persen, ...kunci } = v.data;
  const key = { jenis: kunci.jenis, role: kunci.role ?? null, userId: kunci.userId ?? null };
  const ada = await prisma.payrollRule.findFirst({ where: key });
  if (ada) await prisma.payrollRule.update({ where: { id: ada.id }, data: { persen } });
  else await prisma.payrollRule.create({ data: { ...key, persen } });
  await prisma.auditLog.create({
    data: { userId: req.user.id, aksi: 'set_aturan', detail: { ...key, persen } },
  });
  res.redirect('/admin/gaji');
};