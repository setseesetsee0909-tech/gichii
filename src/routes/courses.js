// src/routes/courses.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const Course = require('../models/Course');
const cache = require('../config/redis');
const { protect, adminOnly, teacherUp, allRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

const CACHE_KEY = 'courses:all';

// ── GET /courses ──  (All roles) — Redis cached
router.get('/', allRoles, async (req, res) => {
  try {
    const { semester } = req.query;
    const cacheKey = semester ? `courses:semester:${semester}` : CACHE_KEY;

    // Try cache first
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({ ...cached, source: 'cache' });
    }

    const query = { isActive: true };
    if (semester) query.semester = semester;

    const courses = await Course.find(query)
      .populate('teacher', 'firstName lastName department')
      .sort({ code: 1 });

    const result = { total: courses.length, data: courses };

    // Cache for TTL seconds
    await cache.set(cacheKey, result);

    res.json({ ...result, source: 'db' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /courses/:id ──
router.get('/:id', allRoles, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('teacher', 'firstName lastName email department')
      .populate('enrolledStudents', 'firstName lastName studentId grade');

    if (!course) return res.status(404).json({ error: 'Хичээл олдсонгүй' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /courses/:id/students ──
router.get('/:id/students', teacherUp, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('enrolledStudents', 'studentId firstName lastName grade email phone');
    if (!course) return res.status(404).json({ error: 'Хичээл олдсонгүй' });
    res.json({ course: course.name, students: course.enrolledStudents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /courses ──  (Admin)
router.post(
  '/',
  adminOnly,
  [
    body('code').trim().notEmpty().withMessage('Хичээлийн код шаардлагатай'),
    body('name').trim().notEmpty().withMessage('Хичээлийн нэр шаардлагатай'),
    body('teacher').notEmpty().withMessage('Багш шаардлагатай'),
    body('credits').isInt({ min: 1, max: 6 }).withMessage('Кредит 1-6 байх ёстой'),
    body('semester').notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const course = await Course.create(req.body);
      // Invalidate cache when new course added
      await cache.delPattern('courses:*');
      res.status(201).json(course);
    } catch (err) {
      if (err.code === 11000)
        return res.status(409).json({ error: 'Хичээлийн код давхардаж байна' });
      res.status(500).json({ error: err.message });
    }
  }
);

// ── PUT /courses/:id ──  (Admin)
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!course) return res.status(404).json({ error: 'Хичээл олдсонгүй' });
    await cache.delPattern('courses:*'); // invalidate cache
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /courses/:id ──  (Admin)
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await Course.findByIdAndUpdate(req.params.id, { isActive: false });
    await cache.delPattern('courses:*');
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
