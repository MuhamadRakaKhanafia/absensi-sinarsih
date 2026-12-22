const bcrypt = require('bcryptjs');
const prisma = require('../../src/db');

(async () => {
  const password = await bcrypt.hash('Ganti123!', 10);
  const users = [
    { nama: 'Admin', username: 'admin', role: 'admin' },
    { nama: 'Subadmin', username: 'subadmin', role: 'subadmin' },
    { nama: 'Karyawan 1', username: 'karyawan1', role: 'karyawan' },
    { nama: 'Karyawan 2', username: 'karyawan2', role: 'karyawan' },
    { nama: 'Karyawan 3', username: 'karyawan3', role: 'karyawan' },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: { ...u, password },
    });
  }
})().finally(() => prisma.$disconnect());