// src/routes/students.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const Student = require('../models/Student');
const { protect, adminOnly, teacherUp } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

// ── GET /students ──  (Admin, Teacher)
// Query params: ?search=&grade=&page=&limit=
router.get('/', teacherUp, async (req, res) => {
  try {
    const { search, grade, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };

    if (grade) query.grade = grade;

    if (search) {
      // Uses compound index on lastName + firstName
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName:  { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
        { email:     { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Student.countDocuments(query);
    const students = await Student.find(query)
      .populate('enrolledCourses', 'code name credits')
      .sort({ lastName: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: students,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /students/:id ──
router.get('/:id', async (req, res) => {
  try {
    // Students can only see their own record
    if (req.user.role === 'student') {
      const self = await Student.findOne({ userId: req.user._id });
      if (!self || self._id.toString() !== req.params.id)
        return res.status(403).json({ error: 'Зөвхөн өөрийн мэдээллийг харах боломжтой' });
    }

    const student = await Student.findById(req.params.id)
      .populate('enrolledCourses', 'code name credits semester teacher');

    if (!student) return res.status(404).json({ error: 'Сурагч олдсонгүй' });
    res.json(student);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /students ──  (Admin only)
router.post(
  '/',
  adminOnly,
  [
    body('firstName').trim().notEmpty().withMessage('Нэр шаардлагатай'),
    body('lastName').trim().notEmpty().withMessage('Овог шаардлагатай'),
    body('email').isEmail().withMessage('Имэйл буруу'),
    body('grade').notEmpty().withMessage('Анги шаардлагатай'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const student = await Student.create(req.body);
      res.status(201).json(student);
    } catch (err) {
      if (err.code === 11000)
        return res.status(409).json({ error: 'Имэйл бүртгэлтэй байна' });
      res.status(500).json({ error: err.message });
    }
  }
);

// ── PUT /students/:id ──  (Admin)
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!student) return res.status(404).json({ error: 'Сурагч олдсонгүй' });
    res.json(student);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /students/:id ──  (Admin)
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!student) return res.status(404).json({ error: 'Сурагч олдсонгүй' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
