require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const { auth, role } = require('./middleware/auth');

app.use(require('./routes/auth'));
app.get('/dashboard', auth, (req, res) => res.json(req.user));
app.get('/admin-test', auth, role('admin', 'subadmin'), (_req, res) => res.send('ok'));

app.use(require('./routes/absen'));
app.get('/dashboard', auth, (req, res) => res.render('dashboard', { user: req.user }));

app.set('view engine', 'ejs');
app.set('views', 'views');
app.set('io', io);
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static('public'));

app.get('/health', (_req, res) => res.json({ ok: true }));

server.listen(process.env.PORT, () =>
  console.log(`Jalan di :${process.env.PORT}`));