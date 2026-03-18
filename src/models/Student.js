// src/models/Student.js
const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    studentId: {
      type: String,
      unique: true,
      // auto-generated: S001, S002 ...
    },
    firstName: { type: String, required: true, trim: true },
    lastName:  { type: String, required: true, trim: true },
    email:     { type: String, required: true, unique: true, lowercase: true },
    phone:     { type: String, trim: true },
    grade:     { type: String, required: true }, // e.g. "10А"
    gender:    { type: String, enum: ['Эрэгтэй', 'Эмэгтэй'] },
    address:   { type: String },
    birthDate: { type: Date },
    enrolledCourses: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'Course' }
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ── Indexes for fast search ──
studentSchema.index({ email: 1 });          // unique login lookup
studentSchema.index({ studentId: 1 });      // fast ID search
studentSchema.index({ lastName: 1, firstName: 1 }); // name search
studentSchema.index({ grade: 1 });          // class-level filter

// Auto-generate studentId before save
studentSchema.pre('save', async function (next) {
  if (this.studentId) return next();
  const count = await mongoose.model('Student').countDocuments();
  this.studentId = `S${String(count + 1).padStart(3, '0')}`;
  next();
});

module.exports = mongoose.model('Student', studentSchema);
