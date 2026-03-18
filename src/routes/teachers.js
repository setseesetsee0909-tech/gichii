// src/routes/teachers.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const Teacher = require('../models/Teacher');
const { protect, adminOnly, teacherUp } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// ── GET /teachers ──  (Admin, Teacher)
router.get('/', teacherUp, async (req, res) => {
  try {
    const { department } = req.query;
    const query = { isActive: true };
    if (department) query.department = department;

    const teachers = await Teacher.find(query)
      .populate('courses', 'code name semester')
      .sort({ lastName: 1 });

    res.json({ total: teachers.length, data: teachers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /teachers/:id ──
router.get('/:id', teacherUp, async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('courses', 'code name credits semester');
    if (!teacher) return res.status(404).json({ error: 'Багш олдсонгүй' });
    res.json(teacher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /teachers ──  (Admin)
router.post(
  '/',
  adminOnly,
  [
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('email').isEmail(),
    body('department').notEmpty(),
    body('userId').notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const teacher = await Teacher.create(req.body);
      res.status(201).json(teacher);
    } catch (err) {
      if (err.code === 11000)
        return res.status(409).json({ error: 'Имэйл бүртгэлтэй байна' });
      res.status(500).json({ error: err.message });
    }
  }
);

// ── PUT /teachers/:id ──  (Admin)
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!teacher) return res.status(404).json({ error: 'Багш олдсонгүй' });
    res.json(teacher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /teachers/:id ──  (Admin)
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await Teacher.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
