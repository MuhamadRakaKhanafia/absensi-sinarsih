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
  crypto.createHmac('sha256', process.env.JWT_SECRET).update('qr:sinarsih-static').digest('hex').slice(0, 24);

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
    throw new AbsenError(`Anda diluar lokasi PT Sinarsih Mukti (${Math.round(jarak)} m).`);

  const now = new Date();
  const jam = now.toLocaleTimeString('sv-SE', { timeZone: TZ }).slice(0, 5);
  const jamBuka = process.env.JAM_MASUK || '08:00';
  const jamTutup = process.env.JAM_TUTUP || '17:00';
  if (jam < jamBuka || jam > jamTutup)
    throw new AbsenError(`Absen hanya dibuka pukul ${jamBuka} - ${jamTutup} WIB.`);
  const status = 'hadir';

  const tgl = new Date(tanggalWib(now));
  const ada = await prisma.attendance.findUnique({ where: { userId_tanggal: { userId, tanggal: tgl } } });
  if (ada && ada.status === 'hadir') throw new AbsenError('Sudah absen hari ini.');

  return prisma.attendance.upsert({
    where: { userId_tanggal: { userId, tanggal: tgl } },
    update: { jamMasuk: now, lat, lng, status },
    create: { userId, tanggal: tgl, jamMasuk: now, lat, lng, status },
  });
};

const catatAlfaHariIni = async () => {
  const now = new Date();
  const hariIni = tanggalWib(now);
  const dow = new Date(hariIni + 'T00:00:00Z').getUTCDay();
  if (dow === 0) return;
  const jam = now.toLocaleTimeString('sv-SE', { timeZone: TZ }).slice(0, 5);
  const jamTutup = process.env.JAM_TUTUP || '17:00';
  if (jam <= jamTutup) return;

  const tgl = new Date(hariIni);
  const [users, sudah] = await Promise.all([
    prisma.user.findMany({ where: { role: 'karyawan', aktif: true }, select: { id: true, createdAt: true } }),
    prisma.attendance.findMany({ where: { tanggal: tgl }, select: { userId: true } }),
  ]);
  const ada = new Set(sudah.map((a) => a.userId));
  const data = users
    .filter((u) => tanggalWib(u.createdAt) <= hariIni && !ada.has(u.id))
    .map((u) => ({
      userId: u.id,
      tanggal: tgl,
      jamMasuk: new Date(`${hariIni}T${jamTutup}:00+07:00`),
      lat: 0,
      lng: 0,
      status: 'alfa',
    }));
  if (data.length) await prisma.attendance.createMany({ data, skipDuplicates: true });
};

module.exports = { AbsenError, tanggalWib, waktuWib, tokenHariIni, tokenValid, catatAbsen, catatAlfaHariIni };