const r = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/auth');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 });

r.get('/login', (req, res) => res.render('login', { error: null, next: req.query.next || '' }));
r.post('/login', limiter, c.login);
r.post('/logout', c.logout);

module.exports = r;