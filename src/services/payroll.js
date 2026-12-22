const prisma = require('../db');
const { tanggalWib, catatAlfaHariIni } = require('./absen');

const geser = (s, n) =>
  new Date(new Date(s + 'T00:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10);
const senin = (s) => geser(s, -((new Date(s + 'T00:00:00Z').getUTCDay() + 6) % 7));
const mingguLalu = () => geser(senin(tanggalWib()), -7);
const mingguIni = () => senin(tanggalWib());

const persen = (u, jenis, rules) => {
  const r =
    rules.find((x) => x.jenis === jenis && x.userId === u.id) ||
    rules.find((x) => x.jenis === jenis && !x.userId && x.role === u.role) ||
    rules.find((x) => x.jenis === jenis && !x.userId && !x.role);
  return r ? Number(r.persen) : 0;
};

const hitungMinggu = async (mulai) => {
  await catatAlfaHariIni();
  const hariIni = tanggalWib();
  const hariLampau = [0, 1, 2, 3, 4, 5].map((i) => geser(mulai, i)).filter((d) => d < hariIni);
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
    const hadir = new Set(mine.filter((a) => a.status === 'hadir').map((a) => a.tanggal.toISOString().slice(0, 10)));
    const alfaTercatat = new Set(mine.filter((a) => a.status === 'alfa').map((a) => a.tanggal.toISOString().slice(0, 10)));
    const telat = 0;
    const mulaiKerja = tanggalWib(u.createdAt);
    const alfaLampau = hariLampau.filter((d) => d >= mulaiKerja && !hadir.has(d) && !alfaTercatat.has(d)).length;
    const alfa = alfaTercatat.size + alfaLampau;
    const gaji = Number(u.gajiPokok);
    const potongan = Math.min(gaji, Math.round((gaji * alfa) / 6));
    const data = { gajiPokok: gaji, potongan, gajiBersih: gaji - potongan, telat, alfa };
    await prisma.payroll.upsert({
      where: { userId_mingguMulai: { userId: u.id, mingguMulai: where.mingguMulai } },
      update: data,
      create: { userId: u.id, mingguMulai: where.mingguMulai, ...data },
    });
  }
};

const hitungRentang = async (dari, sampai) => {
  await catatAlfaHariIni();
  const hariIni = tanggalWib();
  const [users, absen] = await Promise.all([
    prisma.user.findMany({ where: { role: 'karyawan', aktif: true }, orderBy: { nama: 'asc' } }),
    prisma.attendance.findMany({ where: { tanggal: { gte: new Date(dari), lte: new Date(sampai) } } }),
  ]);

  const hariKerja = [];
  let cur = new Date(dari + 'T00:00:00Z');
  const end = new Date(sampai + 'T00:00:00Z');
  while (cur <= end && hariKerja.length < 31) {
    if (cur.getUTCDay() !== 0) hariKerja.push(cur.toISOString().slice(0, 10));
    cur = new Date(cur.getTime() + 86400000);
  }
  const hariLampau = hariKerja.filter((d) => d < hariIni);

  return users.map((u) => {
    const mine = absen.filter((a) => a.userId === u.id);
    const hadir = new Set(mine.filter((a) => a.status === 'hadir').map((a) => a.tanggal.toISOString().slice(0, 10)));
    const alfaTercatat = new Set(mine.filter((a) => a.status === 'alfa').map((a) => a.tanggal.toISOString().slice(0, 10)));
    const mulaiKerja = tanggalWib(u.createdAt);
    const alfaLampau = hariLampau.filter((d) => d >= mulaiKerja && !hadir.has(d) && !alfaTercatat.has(d)).length;
    const alfa = alfaTercatat.size + alfaLampau;
    const gaji = Number(u.gajiPokok);
    const potongan = Math.min(gaji, Math.round((gaji * alfa) / 6));
    return {
      userId: u.id,
      nama: u.nama,
      profesi: u.profesi || '-',
      profesiWarna: u.profesiWarna || '',
      gajiPokok: gaji,
      perHari: Math.round(gaji / 6),
      alfa,
      potongan,
      gajiBersih: gaji - potongan,
    };
  });
};

module.exports = { geser, senin, mingguLalu, mingguIni, hitungMinggu, hitungRentang, persen };