const { z } = require('zod');
const ExcelJS = require('exceljs');
const prisma = require('../db');
const p = require('../services/payroll');

const tgl = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const minggu = (q) => {
  const r = tgl.safeParse(q);
  return p.senin(r.success ? r.data : p.mingguIni());
};
const kosongBuang = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== ''));

exports.halaman = async (req, res) => {
  const m = minggu(req.query.minggu);
  await p.hitungMinggu(m);
  const rows = await prisma.payroll.findMany({
    where: { mingguMulai: new Date(m) },
    include: { user: { select: { nama: true, role: true } } },
    orderBy: { user: { nama: 'asc' } },
  });
  const total = rows.reduce(
    (acc, r) => ({
      pokok: acc.pokok + Number(r.gajiPokok),
      potongan: acc.potongan + Number(r.potongan),
      bersih: acc.bersih + Number(r.gajiBersih),
    }),
    { pokok: 0, potongan: 0, bersih: 0 }
  );
  res.render('admin-gaji', { m, selesai: p.geser(m, 6), rows, total, user: req.user });
};

const gp = z.object({ gaji: z.coerce.number().min(0).max(999999999) });
exports.simpanGaji = async (req, res) => {
  const id = Number(req.params.id);
  const v = gp.safeParse(req.body);
  if (!Number.isInteger(id) || !v.success) return res.status(400).send('Input tidak valid');
  const u = await prisma.user.findFirst({ where: { id, role: 'karyawan', aktif: true } });
  if (!u) return res.status(404).send('Karyawan tidak ditemukan');

  const m = minggu(req.body.minggu);
  const baru = Math.round(v.data.gaji);
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { gajiPokok: baru } }),
    prisma.auditLog.create({
      data: { userId: req.user.id, aksi: 'ubah_gaji_mingguan', detail: { karyawanId: id, lama: Number(u.gajiPokok), baru } },
    }),
  ]);
  await p.hitungMinggu(m);
  res.redirect('/admin/gaji?minggu=' + m);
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
  const m = minggu(req.body.minggu);
  await prisma.auditLog.create({
    data: { userId: req.user.id, aksi: 'set_aturan', detail: { ...key, persen } },
  });
  await p.hitungMinggu(m);
  res.redirect('/admin/gaji?minggu=' + m);
};

exports.ekspor = async (req, res) => {
  const m = minggu(req.query.minggu);
  await p.hitungMinggu(m);
  const rows = await prisma.payroll.findMany({
    where: { mingguMulai: new Date(m) },
    include: { user: { select: { nama: true } } },
    orderBy: { user: { nama: 'asc' } },
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Gaji Mingguan');
  ws.columns = [
    { header: 'No', key: 'no', width: 6 },
    { header: 'Nama', key: 'nama', width: 24 },
    { header: 'Gaji Pokok', key: 'pokok', width: 16 },
    { header: 'Telat', key: 'telat', width: 8 },
    { header: 'Alfa', key: 'alfa', width: 8 },
    { header: 'Potongan', key: 'potongan', width: 16 },
    { header: 'Gaji Bersih', key: 'bersih', width: 16 },
    { header: 'Keterangan', key: 'ket', width: 12 },
  ];
  rows.forEach((r, i) =>
    ws.addRow({
      no: i + 1,
      nama: r.user.nama,
      pokok: Number(r.gajiPokok),
      telat: r.telat,
      alfa: r.alfa,
      potongan: Number(r.potongan),
      bersih: Number(r.gajiBersih),
      ket: r.manual ? 'Manual' : 'Otomatis',
    })
  );

  const h = ws.getRow(1);
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  h.alignment = { horizontal: 'center' };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: 'A1', to: 'H1' };
  const tipis = { style: 'thin' };
  ws.eachRow((row) =>
    row.eachCell((c) => { c.border = { top: tipis, left: tipis, bottom: tipis, right: tipis }; })
  );

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="gaji_${m}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
};