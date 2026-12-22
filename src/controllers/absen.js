const { z } = require('zod');
const QRCode = require('qrcode');
const prisma = require('../db');
const s = require('../services/absen');

const schema = z.object({
  t: z.string().min(1).max(64),
  userId: z.coerce.number().int().positive(),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

const gagal = (res, pesan, t = '') => res.status(400).render('absen-error', { pesan, t });

exports.qr = async (req, res) => {
  const base = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  const url = `${base}/absen?t=${s.tokenHariIni()}`;
  res.render('qr', { img: await QRCode.toDataURL(url, { width: 360 }), url, tanggal: s.tanggalWib() });
};

exports.form = async (req, res) => {
  const t = String(req.query.t || '');
  if (!s.tokenValid(t)) return gagal(res, 'QR tidak valid atau kedaluwarsa. Scan QR hari ini.');
  const karyawan = await prisma.user.findMany({
    where: { role: 'karyawan', aktif: true },
    select: { id: true, nama: true, role: true, profesi: true },
    orderBy: { nama: 'asc' },
  });
  const kantor = {
    lat: +process.env.OFFICE_LAT,
    lng: +process.env.OFFICE_LNG,
    radius: +process.env.OFFICE_RADIUS_M,
  };
  res.render('absen', { karyawan, t, waktu: s.waktuWib(), kantor });
};

exports.kirim = async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return gagal(res, 'Data tidak valid. Pilih nama dan izinkan lokasi.', String(req.body.t || ''));
  if (!s.tokenValid(p.data.t)) return gagal(res, 'QR tidak valid atau kedaluwarsa.');

  const u = await prisma.user.findFirst({
    where: { id: p.data.userId, role: 'karyawan', aktif: true },
    select: { id: true, nama: true, role: true, profesi: true },
  });
  if (!u) return gagal(res, 'Karyawan tidak ditemukan atau tidak aktif.', p.data.t);

  try {
    const a = await s.catatAbsen(u.id, p.data.lat, p.data.lng);
    req.app.get('io').to('admin').emit('absen:baru', {
      nama: u.nama, role: u.role, profesi: u.profesi, jam: a.jamMasuk, status: a.status,
    });
    res.render('absen-ok', { t: p.data.t, nama: u.nama, role: u.role, profesi: u.profesi, status: a.status, waktu: s.waktuWib(a.jamMasuk) });
  } catch (e) {
    if (e instanceof s.AbsenError) return gagal(res, e.message, p.data.t);
    throw e;
  }
};