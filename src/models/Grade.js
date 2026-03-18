// src/models/Grade.js
const mongoose = require('mongoose');

const gradeSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    letterGrade: {
      type: String,
      enum: ['A', 'B', 'C', 'D', 'F'],
    },
    semester: { type: String, required: true },
    gradedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
    },
    notes: { type: String },
  },
  { timestamps: true }
);

// Auto-calculate letter grade before save
gradeSchema.pre('save', function (next) {
  const s = this.score;
  if (s >= 90)      this.letterGrade = 'A';
  else if (s >= 80) this.letterGrade = 'B';
  else if (s >= 70) this.letterGrade = 'C';
  else if (s >= 60) this.letterGrade = 'D';
  else              this.letterGrade = 'F';
  next();
});

// One grade per student per course per semester
gradeSchema.index({ studentId: 1, courseId: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model('Grade', gradeSchema);
