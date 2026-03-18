// src/graphql/resolvers.js
const Student    = require('../models/Student');
const Teacher    = require('../models/Teacher');
const Course     = require('../models/Course');
const Grade      = require('../models/Grade');
const Attendance = require('../models/Attendance');
const cache      = require('../config/redis');

const resolvers = {
  // ── QUERIES ──

  // courses — Redis cached
  courses: async ({ semester }) => {
    const cacheKey = semester ? `gql:courses:${semester}` : 'gql:courses:all';
    const cached = await cache.get(cacheKey);
    if (cached) return { ...cached, source: 'cache' };

    const query = { isActive: true };
    if (semester) query.semester = semester;

    const data = await Course.find(query)
      .populate('teacher')
      .sort({ code: 1 });

    const result = {
      total: data.length,
      data: data.map(c => ({
        ...c.toObject(),
        enrolledCount: c.enrolledStudents.length,
      })),
    };

    await cache.set(cacheKey, result);
    return { ...result, source: 'db' };
  },

  course: async ({ id }) => {
    return Course.findById(id).populate('teacher');
  },

  // student(id) — full detail with grades
  student: async ({ id }) => {
    const student = await Student.findById(id)
      .populate('enrolledCourses');

    if (!student) return null;

    const grades = await Grade.find({ studentId: id })
      .populate('courseId');

    return {
      ...student.toObject(),
      grades: grades.map(g => ({
        ...g.toObject(),
        course: g.courseId,
      })),
    };
  },

  students: async ({ search, grade }) => {
    const query = { isActive: true };
    if (grade) query.grade = grade;
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName:  { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
      ];
    }
    return Student.find(query).sort({ lastName: 1 });
  },

  teachers: async () => {
    return Teacher.find({ isActive: true });
  },

  grades: async ({ studentId, courseId }) => {
    const query = {};
    if (studentId) query.studentId = studentId;
    if (courseId)  query.courseId  = courseId;

    return Grade.find(query)
      .populate('studentId')
      .populate('courseId');
  },

  // ── MUTATIONS ──

  createStudent: async ({ input }) => {
    const count = await Student.countDocuments();
    const studentId = `S${String(count + 1).padStart(3, '0')}`;
    return Student.create({ ...input, studentId });
  },

  submitGrade: async ({ input }) => {
    const existing = await Grade.findOne({
      studentId: input.studentId,
      courseId: input.courseId,
      semester: input.semester,
    });

    if (existing) {
      existing.score = input.score;
      await existing.save();
      return { _id: existing._id, letterGrade: existing.letterGrade, score: existing.score, gradedAt: existing.updatedAt };
    }

    const grade = await Grade.create(input);
    return { _id: grade._id, letterGrade: grade.letterGrade, score: grade.score, gradedAt: grade.createdAt };
  },
};

module.exports = resolvers;
