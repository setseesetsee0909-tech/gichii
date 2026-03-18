// src/server.js
require('dotenv').config();
const express      = require('express');
const cors         = require('cors');
const morgan       = require('morgan');
const { createHandler } = require('graphql-http/lib/use/express');
const { ruruHTML }      = require('ruru/server');

const connectDB    = require('./config/db');
const schema       = require('./graphql/schema');
const resolvers    = require('./graphql/resolvers');
const { protect }  = require('./middleware/auth');

// Routes
const authRoutes       = require('./routes/auth');
const studentRoutes    = require('./routes/students');
const teacherRoutes    = require('./routes/teachers');
const courseRoutes     = require('./routes/courses');
const gradeRoutes      = require('./routes/grades');
const attendanceRoutes = require('./routes/attendance');

const app = express();

// ── Connect DB ──
connectDB();

// ── Middleware ──
app.use(cors());
app.use(express.json());
app.use(morgan(process.env.NODE_ENV === 'development' ? 'dev' : 'combined'));

// ── REST Routes ──
app.use('/api/auth',       authRoutes);
app.use('/api/students',   studentRoutes);
app.use('/api/teachers',   teacherRoutes);
app.use('/api/courses',    courseRoutes);
app.use('/api/grades',     gradeRoutes);
app.use('/api/attendance', attendanceRoutes);

// ── GraphQL IDE (development only) ──
if (process.env.NODE_ENV === 'development') {
  app.get('/graphql', (req, res) => {
    res.type('html');
    res.end(ruruHTML({ endpoint: '/graphql' }));
  });
}

// ── GraphQL endpoint ──
app.use(
  '/graphql',
  protect,  // JWT required
  createHandler({
    schema,
    rootValue: resolvers,
    context: (req) => ({ user: req.raw.user }),
  })
);

// ── Health check ──
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SchoolOS API',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ── 404 handler ──
app.use((req, res) => {
  res.status(404).json({ error: `Route олдсонгүй: ${req.method} ${req.path}` });
});

// ── Global error handler ──
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Серверийн алдаа',
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 SchoolOS API running on http://localhost:${PORT}`);
  console.log(`📡 GraphQL:  http://localhost:${PORT}/graphql`);
  console.log(`🏥 Health:   http://localhost:${PORT}/health\n`);
});

module.exports = app;
