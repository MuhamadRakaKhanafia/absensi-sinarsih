const { z } = require('zod');
const ExcelJS = require('exceljs');
const prisma = require('../db');
const p = require('../services/payroll');
const { warnaProfesi } = require('../services/laporan');

const tgl = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const rentang = (q) => {
  const defDari = p.mingguIni();
  const defSampai = p.geser(defDari, 5);
  const d = tgl.safeParse(q.dari);
  const s = tgl.safeParse(q.sampai);
  const dari = d.success ? d.data : defDari;
  const sampai = s.success ? s.data : (d.success ? p.geser(dari, 5) : defSampai);
  return dari <= sampai ? { dari, sampai } : { dari: sampai, sampai: dari };
};

exports.halaman = async (req, res) => {
  const { dari, sampai } = rentang(req.query);
  const rows = await p.hitungRentang(dari, sampai);
  const total = rows.reduce(
    (acc, r) => ({
      pokok: acc.pokok + r.gajiPokok,
      potongan: acc.potongan + r.potongan,
      bersih: acc.bersih + r.gajiBersih,
    }),
    { pokok: 0, potongan: 0, bersih: 0 }
  );
  res.render('admin-gaji', { dari, sampai, rows, total, warnaProfesi, user: req.user });
};

const gp = z.object({ gaji: z.coerce.number().min(0).max(999999999) });
exports.simpanGaji = async (req, res) => {
  const id = Number(req.params.id);
  const v = gp.safeParse(req.body);
  if (!Number.isInteger(id) || !v.success) return res.status(400).send('Input tidak valid');
  const u = await prisma.user.findFirst({ where: { id, role: 'karyawan', aktif: true } });
  if (!u) return res.status(404).send('Karyawan tidak ditemukan');

  const baru = Math.round(v.data.gaji);
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { gajiPokok: baru } }),
    prisma.auditLog.create({
      data: { userId: req.user.id, aksi: 'ubah_gaji_mingguan', detail: { karyawanId: id, lama: Number(u.gajiPokok), baru } },
    }),
  ]);
  const { dari, sampai } = rentang(req.body);
  res.redirect(`/admin/gaji?dari=${dari}&sampai=${sampai}`);
};

exports.ekspor = async (req, res) => {
  const { dari, sampai } = rentang(req.query);
  const rows = await p.hitungRentang(dari, sampai);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Gaji Mingguan');
  ws.columns = [
    { header: 'No', key: 'no', width: 6 },
    { header: 'Nama', key: 'nama', width: 24 },
    { header: 'Profesi', key: 'profesi', width: 18 },
    { header: 'Gaji Mingguan', key: 'pokok', width: 16 },
    { header: 'Alfa (Hari)', key: 'alfa', width: 12 },
    { header: 'Potongan / Hari', key: 'perHari', width: 16 },
    { header: 'Total Potongan', key: 'potongan', width: 16 },
    { header: 'Gaji Bersih', key: 'bersih', width: 16 },
  ];
  rows.forEach((r, i) =>
    ws.addRow({
      no: i + 1,
      nama: r.nama,
      profesi: r.profesi,
      pokok: r.gajiPokok,
      alfa: r.alfa,
      perHari: r.perHari,
      potongan: r.potongan,
      bersih: r.gajiBersih,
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
  res.setHeader('Content-Disposition', `attachment; filename="gaji_${dari}_${sampai}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
};
