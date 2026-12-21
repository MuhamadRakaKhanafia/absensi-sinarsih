const crypto = require('crypto');
const prisma = require('../db');

const TZ = 'Asia/Jakarta';
class AbsenError extends Error {}

const tanggalWib = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: TZ });

const waktuWib = (d = new Date()) => ({
  hari: d.toLocaleDateString('id-ID', { weekday: 'long', timeZone: TZ }),
  tanggal: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }),
  jam: d.toLocaleTimeString('id-ID', { hour12: false, timeZone: TZ }),
});

const tokenHariIni = () =>
  crypto.createHmac('sha256', process.env.JWT_SECRET).update('qr:' + tanggalWib()).digest('hex').slice(0, 24);

const tokenValid = (t) => {
  const a = Buffer.from(String(t));
  const b = Buffer.from(tokenHariIni());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const jarakM = (lat1, lng1, lat2, lng2) => {
  const rad = (x) => (x * Math.PI) / 180;
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(h));
};

const catatAbsen = async (userId, lat, lng) => {
  const jarak = jarakM(lat, lng, +process.env.OFFICE_LAT, +process.env.OFFICE_LNG);
  if (jarak > +process.env.OFFICE_RADIUS_M)
    throw new AbsenError(`Di luar radius kantor (${Math.round(jarak)} m).`);

  const now = new Date();
  const jam = now.toLocaleTimeString('sv-SE', { timeZone: TZ }).slice(0, 5);
  const status = jam > process.env.JAM_MASUK ? 'telat' : 'hadir';

  try {
    return await prisma.attendance.create({
      data: { userId, tanggal: new Date(tanggalWib(now)), jamMasuk: now, lat, lng, status },
    });
  } catch (e) {
    if (e.code === 'P2002') throw new AbsenError('Sudah absen hari ini.');
    throw e;
  }
};

module.exports = { AbsenError, tanggalWib, waktuWib, tokenHariIni, tokenValid, catatAbsen };