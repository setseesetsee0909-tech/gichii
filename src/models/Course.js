// src/models/Course.js
const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name:     { type: String, required: true, trim: true },
    teacher:  { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    credits:  { type: Number, required: true, min: 1, max: 6 },
    semester: { type: String, required: true }, // e.g. "2024-1"
    description: { type: String },
    maxStudents: { type: Number, default: 40 },
    enrolledStudents: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'Student' }
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

courseSchema.index({ code: 1 });
courseSchema.index({ semester: 1 });
courseSchema.index({ teacher: 1 });

module.exports = mongoose.model('Course', courseSchema);
