// src/routes/grades.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const Grade = require('../models/Grade');
const Student = require('../models/Student');
const { protect, adminOnly, teacherUp, allRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// ── GET /grades ──  (Admin: all, Teacher: their courses, Student: own)
router.get('/', async (req, res) => {
  try {
    let query = {};
    const { studentId, courseId, semester } = req.query;

    if (req.user.role === 'student') {
      // Student sees only their own grades
      const student = await Student.findOne({ userId: req.user._id });
      if (!student) return res.status(404).json({ error: 'Сурагч профайл олдсонгүй' });
      query.studentId = student._id;
    } else {
      if (studentId) query.studentId = studentId;
      if (courseId)  query.courseId  = courseId;
    }
    if (semester) query.semester = semester;

    const grades = await Grade.find(query)
      .populate('studentId', 'studentId firstName lastName grade')
      .populate('courseId',  'code name credits')
      .populate('gradedBy',  'firstName lastName')
      .sort({ createdAt: -1 });

    res.json({ total: grades.length, data: grades });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /grades/student/:id ──  
router.get('/student/:id', async (req, res) => {
  try {
    // Students can only see their own
    if (req.user.role === 'student') {
      const self = await Student.findOne({ userId: req.user._id });
      if (!self || self._id.toString() !== req.params.id)
        return res.status(403).json({ error: 'Зөвхөн өөрийн дүнг харах боломжтой' });
    }

    const grades = await Grade.find({ studentId: req.params.id })
      .populate('courseId', 'code name credits semester');

    // GPA calculation
    const gpa = grades.length
      ? (grades.reduce((a, g) => a + g.score, 0) / grades.length).toFixed(2)
      : null;

    res.json({ gpa, total: grades.length, data: grades });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /grades ──  (Admin, Teacher)
router.post(
  '/',
  teacherUp,
  [
    body('studentId').notEmpty().withMessage('Сурагч шаардлагатай'),
    body('courseId').notEmpty().withMessage('Хичээл шаардлагатай'),
    body('score').isFloat({ min: 0, max: 100 }).withMessage('Оноо 0-100 байх ёстой'),
    body('semester').notEmpty().withMessage('Улирал шаардлагатай'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const { studentId, courseId, score, semester, notes } = req.body;

      // Check duplicate (unique index)
      const existing = await Grade.findOne({ studentId, courseId, semester });
      if (existing)
        return res.status(409).json({ error: 'Энэ хичээлийн дүн аль хэдийн бүртгэгдсэн байна' });

      const grade = await Grade.create({
        studentId,
        courseId,
        score,
        semester,
        notes,
        gradedBy: req.user._id,
      });

      await grade.populate('studentId', 'firstName lastName studentId');
      await grade.populate('courseId', 'code name');

      res.status(201).json(grade);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ── PUT /grades/:id ──  (Admin, Teacher)
router.put('/:id', teacherUp, async (req, res) => {
  try {
    const grade = await Grade.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!grade) return res.status(404).json({ error: 'Дүн олдсонгүй' });
    res.json(grade);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /grades/:id ──  (Admin)
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await Grade.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
