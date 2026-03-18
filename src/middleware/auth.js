// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ── Verify JWT Token ──
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Нэвтрэх шаардлагатай — JWT token байхгүй' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.sub).select('-password');

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Хэрэглэгч олдсонгүй эсвэл идэвхгүй' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token хугацаа дуусжээ' });
    }
    return res.status(401).json({ error: 'Token буруу байна' });
  }
};

// ── Role-Based Access Control ──
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `"${req.user.role}" эрхтэй хэрэглэгч энэ үйлдлийг хийх эрхгүй`,
        required: roles,
      });
    }
    next();
  };
};

// Shortcut helpers
const adminOnly    = authorize('admin');
const teacherUp    = authorize('admin', 'teacher');
const allRoles     = authorize('admin', 'teacher', 'student');

module.exports = { protect, authorize, adminOnly, teacherUp, allRoles };
