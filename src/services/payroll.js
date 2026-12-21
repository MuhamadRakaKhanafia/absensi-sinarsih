const prisma = require('../db');
const { tanggalWib } = require('./absen');

const geser = (s, n) =>
  new Date(new Date(s + 'T00:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10);
const senin = (s) => geser(s, -((new Date(s + 'T00:00:00Z').getUTCDay() + 6) % 7));
const mingguLalu = () => geser(senin(tanggalWib()), -7);

const persen = (u, jenis, rules) => {
  const r =
    rules.find((x) => x.jenis === jenis && x.userId === u.id) ||
    rules.find((x) => x.jenis === jenis && !x.userId && x.role === u.role) ||
    rules.find((x) => x.jenis === jenis && !x.userId && !x.role);
  return r ? Number(r.persen) : 0;
};

const hitungMinggu = async (mulai) => {
  const hariIni = tanggalWib();
  const hariKerja = [0, 1, 2, 3, 4].map((i) => geser(mulai, i)).filter((d) => d < hariIni);
  const where = { mingguMulai: new Date(mulai) };
  const [users, rules, absen, ada] = await Promise.all([
    prisma.user.findMany({ where: { role: 'karyawan', aktif: true } }),
    prisma.payrollRule.findMany(),
    prisma.attendance.findMany({
      where: { tanggal: { gte: new Date(mulai), lte: new Date(geser(mulai, 6)) } },
    }),
    prisma.payroll.findMany({ where }),
  ]);
  const manual = new Set(ada.filter((p) => p.manual).map((p) => p.userId));

  for (const u of users) {
    if (manual.has(u.id)) continue;
    const mine = absen.filter((a) => a.userId === u.id);
    const hadir = new Set(mine.map((a) => a.tanggal.toISOString().slice(0, 10)));
    const telat = mine.filter((a) => a.status === 'telat').length;
    const alfa = hariKerja.filter((d) => !hadir.has(d)).length;
    const gaji = Number(u.gajiPokok);
    const pct = Math.min(100, telat * persen(u, 'telat', rules) + alfa * persen(u, 'alfa', rules));
    const potongan = Math.round((gaji * pct) / 100);
    const data = { gajiPokok: gaji, potongan, gajiBersih: gaji - potongan, telat, alfa };
    await prisma.payroll.upsert({
      where: { userId_mingguMulai: { userId: u.id, mingguMulai: where.mingguMulai } },
      update: data,
      create: { userId: u.id, mingguMulai: where.mingguMulai, ...data },
    });
  }
};

module.exports = { geser, senin, mingguLalu, hitungMinggu };