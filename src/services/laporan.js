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

const cari = (f) =>
  prisma.attendance.findMany({
    where: {
      tanggal: { gte: new Date(f.dari), lte: new Date(f.sampai) },
      ...(f.userId && { userId: f.userId }),
      ...(f.status && { status: f.status }),
    },
    include: { user: { select: { nama: true, role: true, profesi: true } } },
    orderBy: [{ tanggal: 'desc' }, { jamMasuk: 'desc' }],
    take: 5000,
  });

const jam = (d) => d.toLocaleTimeString('sv-SE', { timeZone: 'Asia/Jakarta' });
const tanggal = (d) => d.toISOString().slice(0, 10);
const hari = (d) => d.toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'UTC' });

module.exports = { parse, cari, jam, tanggal, hari };