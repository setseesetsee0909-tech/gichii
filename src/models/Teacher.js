// src/models/Teacher.js
const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    teacherId: { type: String, unique: true },
    firstName:    { type: String, required: true, trim: true },
    lastName:     { type: String, required: true, trim: true },
    email:        { type: String, required: true, unique: true, lowercase: true },
    phone:        { type: String },
    department:   { type: String, required: true },
    subjects:     [{ type: String }],
    qualification:{ type: String },
    courses: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'Course' }
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

teacherSchema.index({ email: 1 });
teacherSchema.index({ department: 1 });

teacherSchema.pre('save', async function (next) {
  if (this.teacherId) return next();
  const count = await mongoose.model('Teacher').countDocuments();
  this.teacherId = `T${String(count + 1).padStart(3, '0')}`;
  next();
});

module.exports = mongoose.model('Teacher', teacherSchema);
