const cron = require('node-cron');
const { mingguLalu, hitungMinggu } = require('./services/payroll');
const { catatAlfaHariIni } = require('./services/absen');

cron.schedule(
  '5 0 * * 1',
  () => hitungMinggu(mingguLalu()).catch((e) => console.error('Cron gaji gagal:', e)),
  { timezone: 'Asia/Jakarta' }
);

cron.schedule(
  '1 17 * * 1-6',
  () => catatAlfaHariIni().catch((e) => console.error('Cron alfa gagal:', e)),
  { timezone: 'Asia/Jakarta' }
);