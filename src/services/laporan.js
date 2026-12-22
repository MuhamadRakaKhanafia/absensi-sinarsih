const { z } = require('zod');
const prisma = require('../db');
const { tanggalWib } = require('./absen');

const tgl = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const schema = z.object({
  dari: tgl.optional(),
  sampai: tgl.optional(),
  userId: z.coerce.number().int().positive().optional(),
  status: z.enum(['hadir', 'telat', 'alfa']).optional(),
});

const parse = (q) => {
  const bersih = Object.fromEntries(Object.entries(q).filter(([, v]) => v !== ''));
  const p = schema.safeParse(bersih);
  if (!p.success) return null;
  const hariIni = tanggalWib();
  return { dari: hariIni, sampai: hariIni, ...p.data };
};

const jam = (d) => d.toLocaleTimeString('sv-SE', { timeZone: 'Asia/Jakarta' });
const tanggal = (d) => d.toISOString().slice(0, 10);
const hari = (d) => d.toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'UTC' });

const belumDilalui = (tglStr) => {
  const now = new Date();
  const hariIni = tanggalWib(now);
  if (tglStr > hariIni) return true;
  if (tglStr === hariIni) {
    const jamNow = now.toLocaleTimeString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 5);
    return jamNow <= (process.env.JAM_TUTUP || '17:00');
  }
  return false;
};

const rentangTanggal = (dari, sampai) => {
  const out = [];
  let cur = new Date(dari + 'T00:00:00Z');
  const end = new Date(sampai + 'T00:00:00Z');
  while (cur <= end && out.length < 31) {
    out.push(cur.toISOString().slice(0, 10));
    cur = new Date(cur.getTime() + 86400000);
  }
  return out;
};

const cari = async (f) => {
  const [absen, karyawan] = await Promise.all([
    prisma.attendance.findMany({
      where: {
        tanggal: { gte: new Date(f.dari), lte: new Date(f.sampai) },
        ...(f.userId && { userId: f.userId }),
        ...(f.status && { status: f.status }),
      },
      include: { user: { select: { nama: true, role: true, profesi: true, profesiWarna: true } } },
      orderBy: [{ tanggal: 'asc' }, { jamMasuk: 'asc' }],
      take: 5000,
    }),
    prisma.user.findMany({
      where: { role: 'karyawan', aktif: true, ...(f.userId && { id: f.userId }) },
      select: { id: true, nama: true, role: true, profesi: true, profesiWarna: true },
      orderBy: { nama: 'asc' },
    }),
  ]);

  const map = new Map(absen.map((a) => [`${a.userId}:${tanggal(a.tanggal)}`, a]));
  const hasil = [];

  for (const tglStr of rentangTanggal(f.dari, f.sampai)) {
    const tglObj = new Date(tglStr + 'T00:00:00Z');
    const belum = belumDilalui(tglStr);
    for (const k of karyawan) {
      const a = map.get(`${k.id}:${tglStr}`);
      if (a) {
        const st = a.status === 'alfa' && belum ? '-' : a.status;
        hasil.push({
          nama: a.user.nama,
          profesi: a.user.profesi || '-',
          profesiWarna: a.user.profesiWarna || warnaProfesi(a.user.profesi),
          role: a.user.role,
          hari: hari(a.tanggal),
          tanggal: tglStr,
          jam: st === 'hadir' ? jam(a.jamMasuk) : '-',
          status: st,
          lat: a.lat,
          lng: a.lng,
        });
      } else if (belum && !f.status) {
        hasil.push({
          nama: k.nama,
          profesi: k.profesi || '-',
          profesiWarna: k.profesiWarna || warnaProfesi(k.profesi),
          role: k.role,
          hari: hari(tglObj),
          tanggal: tglStr,
          jam: '-',
          status: '-',
          lat: null,
          lng: null,
        });
      }
    }
  }
  return hasil;
};

const warnaMap = {
  'administrasi': 'p0',
  'bongkar muat': 'p1',
  'gatekeeper': 'p2',
  'jaga malam': 'p3',
  'sopir': 'p4',
  'sopir grand max': 'p5',
  'sopir truk': 'p6',
};

const warnaProfesi = (p) => {
  if (!p || p === '-') return 'role';
  const s = String(p).trim().toLowerCase();
  if (warnaMap[s]) return warnaMap[s];
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'p' + (h % 8);
};

module.exports = { parse, cari, jam, tanggal, hari, belumDilalui, warnaProfesi };
