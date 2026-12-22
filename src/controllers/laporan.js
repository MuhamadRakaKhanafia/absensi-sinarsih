const ExcelJS = require('exceljs');
const prisma = require('../db');
const l = require('../services/laporan');
const { catatAlfaHariIni } = require('../services/absen');

exports.halaman = async (req, res) => {
  const f = l.parse(req.query);
  if (!f) return res.status(400).send('Filter tidak valid');
  await catatAlfaHariIni();
  const [rows, karyawan] = await Promise.all([
    l.cari(f),
    prisma.user.findMany({
      where: { role: 'karyawan', aktif: true },
      select: { id: true, nama: true },
      orderBy: { nama: 'asc' },
    }),
  ]);
  res.render('admin-absensi', { rows, karyawan, f, l });
};

exports.ekspor = async (req, res) => {
  const f = l.parse(req.query);
  if (!f) return res.status(400).send('Filter tidak valid');
  await catatAlfaHariIni();
  const rows = await l.cari(f);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Absensi');
  ws.columns = [
    { header: 'No', key: 'no', width: 6 },
    { header: 'Nama', key: 'nama', width: 24 },
    { header: 'Profesi', key: 'profesi', width: 18 },
    { header: 'Role', key: 'role', width: 12 },
    { header: 'Hari', key: 'hari', width: 12 },
    { header: 'Tanggal', key: 'tanggal', width: 14 },
    { header: 'Jam Masuk (WIB)', key: 'jam', width: 16 },
    { header: 'Status', key: 'status', width: 10 },
    { header: 'Lokasi (lat, lng)', key: 'lokasi', width: 28 },
  ];
  rows.forEach((r, i) =>
    ws.addRow({
      no: i + 1,
      nama: r.user.nama,
      profesi: r.user.profesi || '-',
      role: r.user.role,
      hari: l.hari(r.tanggal),
      tanggal: l.tanggal(r.tanggal),
      jam: l.jam(r.jamMasuk),
      status: r.status,
      lokasi: r.status === 'alfa' ? '-' : `${r.lat}, ${r.lng}`,
    })
  );

  const h = ws.getRow(1);
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  h.alignment = { horizontal: 'center' };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: 'A1', to: 'I1' };
  const tipis = { style: 'thin' };
  ws.eachRow((row) =>
    row.eachCell((c) => { c.border = { top: tipis, left: tipis, bottom: tipis, right: tipis }; })
  );

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="absensi_${f.dari}_${f.sampai}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
};