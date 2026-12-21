const { z } = require('zod');
const QRCode = require('qrcode');
const prisma = require('../db');
const s = require('../services/absen');

const schema = z.object({
  t: z.string().min(1).max(64),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

const gagal = (res, pesan) => res.status(400).render('absen-error', { pesan });

exports.qr = async (_req, res) => {
  const url = `${process.env.BASE_URL}/absen?t=${s.tokenHariIni()}`;
  res.render('qr', { img: await QRCode.toDataURL(url, { width: 360 }), url, tanggal: s.tanggalWib() });
};

exports.form = async (req, res) => {
  const t = String(req.query.t || '');
  if (!s.tokenValid(t)) return gagal(res, 'QR tidak valid atau kedaluwarsa. Scan QR hari ini.');
  const sudah = await prisma.attendance.findUnique({
    where: { userId_tanggal: { userId: req.user.id, tanggal: new Date(s.tanggalWib()) } },
  });
  res.render('absen', { user: req.user, t, waktu: s.waktuWib(), sudah });
};

exports.kirim = async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return gagal(res, 'Data tidak valid. Izinkan lokasi lalu coba lagi.');
  if (!s.tokenValid(p.data.t)) return gagal(res, 'QR tidak valid atau kedaluwarsa.');

  try {
    const a = await s.catatAbsen(req.user.id, p.data.lat, p.data.lng);
    req.app.get('io').to('admin').emit('absen:baru', {
      nama: req.user.nama, role: req.user.role, jam: a.jamMasuk, status: a.status,
    });
    res.render('absen-ok', { status: a.status, waktu: s.waktuWib(a.jamMasuk) });
  } catch (e) {
    if (e instanceof s.AbsenError) return gagal(res, e.message);
    throw e;
  }
};