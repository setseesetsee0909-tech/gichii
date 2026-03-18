// src/seed.js  — Demo өгөгдөл оруулах
require('dotenv').config();
const mongoose = require('mongoose');
const User       = require('./models/User');
const Student    = require('./models/Student');
const Teacher    = require('./models/Teacher');
const Course     = require('./models/Course');
const Grade      = require('./models/Grade');
const Attendance = require('./models/Attendance');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('🌱 Seeding MongoDB...');

  // Clear existing
  await Promise.all([User, Student, Teacher, Course, Grade, Attendance].map(m => m.deleteMany({})));

  // Users
  const adminUser = await User.create({ username: 'admin', email: 'admin@school.mn', password: 'admin123', role: 'admin' });
  const teacherUser1 = await User.create({ username: 'bold_teacher', email: 'bold@school.mn', password: 'teacher123', role: 'teacher' });
  const teacherUser2 = await User.create({ username: 'sarnai_teacher', email: 'sarnai@school.mn', password: 'teacher123', role: 'teacher' });
  const studentUser1 = await User.create({ username: 'dorj_student', email: 'dorj@student.mn', password: 'student123', role: 'student' });

  // Teachers
  const t1 = await Teacher.create({ userId: teacherUser1._id, firstName: 'Болд', lastName: 'Ганбаатар', email: 'bold@school.mn', phone: '+976 9911 2233', department: 'Математик', subjects: ['Алгебр', 'Геометр'] });
  const t2 = await Teacher.create({ userId: teacherUser2._id, firstName: 'Сарнай', lastName: 'Мөнхзул', email: 'sarnai@school.mn', phone: '+976 9922 3344', department: 'Физик', subjects: ['Физик'] });
  await Teacher.create({ userId: adminUser._id, firstName: 'Энхжаргал', lastName: 'Баатар', email: 'enkh@school.mn', phone: '+976 9933 4455', department: 'Англи хэл', subjects: ['Англи хэл'] });

  // Courses
  const c1 = await Course.create({ code: 'MTH101', name: 'Алгебр I', teacher: t1._id, credits: 4, semester: '2024-1' });
  const c2 = await Course.create({ code: 'PHY101', name: 'Физик I', teacher: t2._id, credits: 4, semester: '2024-1' });
  const c3 = await Course.create({ code: 'ENG201', name: 'Англи хэл II', teacher: t1._id, credits: 3, semester: '2024-1' });

  // Students
  const studentsData = [
    { name: ['Дорж', 'Болд'], email: 'dorj@student.mn', grade: '10А', userId: studentUser1._id },
    { name: ['Ган', 'Цэцэг'], email: 'tsetseg@student.mn', grade: '10А' },
    { name: ['Бат', 'Анхбаяр'], email: 'ankh@student.mn', grade: '10Б' },
    { name: ['Нар', 'Сувд'], email: 'suvd@student.mn', grade: '11А' },
    { name: ['Мөнх', 'Эрдэнэ'], email: 'erdene@student.mn', grade: '11А' },
  ];

  const students = [];
  for (const d of studentsData) {
    let userId = d.userId;
    if (!userId) {
      const u = await User.create({ username: d.email.split('@')[0], email: d.email, password: 'student123', role: 'student' });
      userId = u._id;
    }
    const s = await Student.create({ userId, lastName: d.name[0], firstName: d.name[1], email: d.email, grade: d.grade, phone: `+976 9900 ${Math.floor(1000+Math.random()*9000)}`, enrolledCourses: [c1._id, c2._id] });
    students.push(s);
  }

  // Grades
  const scores = [92, 85, 78, 91, 95];
  for (let i = 0; i < students.length; i++) {
    await Grade.create({ studentId: students[i]._id, courseId: c1._id, score: scores[i], semester: '2024-1', gradedBy: t1._id });
    await Grade.create({ studentId: students[i]._id, courseId: c2._id, score: scores[(i+2)%5], semester: '2024-1', gradedBy: t2._id });
  }

  // Attendance
  const statuses = ['present', 'present', 'absent', 'present', 'late'];
  const today = new Date();
  for (let i = 0; i < students.length; i++) {
    await Attendance.create({ studentId: students[i]._id, courseId: c1._id, date: today, status: statuses[i], recordedBy: adminUser._id });
  }

  console.log('✅ Seed дууслаа!');
  console.log(`   👑 Admin: admin@school.mn / admin123`);
  console.log(`   🎓 Teacher: bold@school.mn / teacher123`);
  console.log(`   📚 Student: dorj@student.mn / student123`);
  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });
