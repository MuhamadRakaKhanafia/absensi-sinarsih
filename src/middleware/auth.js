const jwt = require('jsonwebtoken');

exports.auth = (req, res, next) => {
  try {
    req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
    next();
  } catch {
   res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  }
};

exports.role = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).send('Dilarang');