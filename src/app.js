require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const { auth, role } = require('./middleware/auth');
const absenSvc = require('./services/absen');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server);

io.use((socket, next) => {
  try {
    const m = /(?:^|;\s*)token=([^;]+)/.exec(socket.handshake.headers.cookie || '');
    const u = jwt.verify(decodeURIComponent(m[1]), process.env.JWT_SECRET);
    if (!['admin', 'subadmin'].includes(u.role)) return next(new Error('forbidden'));
    socket.join('admin');
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});

app.set('view engine', 'ejs');
app.set('views', 'views');
app.set('io', io);
app.use(helmet());
app.use((_req, res, next) => { res.setHeader('X-Robots-Tag', 'noindex, nofollow'); next(); });
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static('public'));

app.get('/', async (req, res) => {
  try {
    const u = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
    if (['admin', 'subadmin'].includes(u.role)) return res.redirect('/dashboard');
  } catch {}
  const base = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  const url = `${base}/absen?t=${absenSvc.tokenHariIni()}`;
  const img = await QRCode.toDataURL(url, { width: 280 });
  res.render('home', { img, url, tanggal: absenSvc.tanggalWib() });
});
app.use(require('./routes/auth'));
app.get('/dashboard', auth, (req, res) => res.render('dashboard', { user: req.user }));
app.get('/admin-test', auth, role('admin', 'subadmin'), (_req, res) => res.send('ok'));

app.use(require('./routes/absen'));
app.use(require('./routes/laporan'));
app.use(require('./routes/gaji'));
app.use(require('./routes/karyawan'));

app.get('/health', (_req, res) => res.json({ ok: true }));

require('./cron');

const port = process.env.PORT || 3000;
server.listen(port, () =>
  console.log(`Jalan di :${port}`));