// src/routes/attendance.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const { protect, teacherUp, allRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// ── GET /attendance ──
router.get('/', async (req, res) => {
  try {
    const { studentId, courseId, date, status } = req.query;
    let query = {};

    if (req.user.role === 'student') {
      const self = await Student.findOne({ userId: req.user._id });
      if (!self) return res.status(404).json({ error: 'Сурагч олдсонгүй' });
      query.studentId = self._id;
    } else {
      if (studentId) query.studentId = studentId;
      if (courseId)  query.courseId  = courseId;
    }

    if (date)   query.date   = new Date(date);
    if (status) query.status = status;

    const records = await Attendance.find(query)
      .populate('studentId', 'studentId firstName lastName grade')
      .populate('courseId',  'code name')
      .sort({ date: -1 });

    // Summary stats
    const summary = {
      present: records.filter(r => r.status === 'present').length,
      absent:  records.filter(r => r.status === 'absent').length,
      late:    records.filter(r => r.status === 'late').length,
    };

    res.json({ total: records.length, summary, data: records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /attendance ──  (Admin, Teacher)
router.post(
  '/',
  teacherUp,
  [
    body('studentId').notEmpty(),
    body('courseId').notEmpty(),
    body('date').isISO8601().withMessage('Огноо буруу'),
    body('status').isIn(['present', 'absent', 'late']).withMessage('Status буруу'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const record = await Attendance.create({
        ...req.body,
        recordedBy: req.user._id,
      });
      res.status(201).json(record);
    } catch (err) {
      if (err.code === 11000)
        return res.status(409).json({ error: 'Энэ өдрийн ирц аль хэдийн бүртгэгдсэн' });
      res.status(500).json({ error: err.message });
    }
  }
);

// ── PUT /attendance/:id ──
router.put('/:id', teacherUp, async (req, res) => {
  try {
    const record = await Attendance.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!record) return res.status(404).json({ error: 'Бүртгэл олдсонгүй' });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
