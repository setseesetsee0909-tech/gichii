// src/routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Generate JWT
const signToken = (user) =>
  jwt.sign(
    { sub: user._id, name: user.username, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

// ── POST /auth/register ──
router.post(
  '/register',
  [
    body('username').trim().isLength({ min: 3 }).withMessage('Username хэт богино'),
    body('email').isEmail().withMessage('Имэйл буруу'),
    body('password').isLength({ min: 6 }).withMessage('Нууц үг 6+ тэмдэгт'),
    body('role').optional().isIn(['admin', 'teacher', 'student']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const { username, email, password, role } = req.body;
      const exists = await User.findOne({ $or: [{ email }, { username }] });
      if (exists)
        return res.status(409).json({ error: 'Имэйл эсвэл username бүртгэлтэй байна' });

      const user = await User.create({ username, email, password, role: role || 'student' });
      const token = signToken(user);

      res.status(201).json({ token, user });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ── POST /auth/login ──
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Имэйл буруу'),
    body('password').notEmpty().withMessage('Нууц үг оруулна уу'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email }).select('+password');

      if (!user || !(await user.comparePassword(password)))
        return res.status(401).json({ error: 'Имэйл эсвэл нууц үг буруу' });

      if (!user.isActive)
        return res.status(403).json({ error: 'Хэрэглэгчийн эрх хаагдсан' });

      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });

      const token = signToken(user);
      res.json({ token, expiresIn: 86400, user });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ── GET /auth/me ──
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
