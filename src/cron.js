const cron = require('node-cron');
const { mingguLalu, hitungMinggu } = require('./services/payroll');

cron.schedule(
  '5 0 * * 1',
  () => hitungMinggu(mingguLalu()).catch((e) => console.error('Cron gaji gagal:', e)),
  { timezone: 'Asia/Jakarta' }
);