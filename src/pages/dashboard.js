// src/pages/dashboard.js
import { students, teachers, courses, grades } from '../services/api.js';
import { fmtDate } from '../utils.js';

export async function renderDashboard() {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Нүүр хуудас</div>
        <div class="page-desc">Системийн ерөнхий мэдээлэл</div>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card"><div class="stat-label">Нийт сурагч</div><div class="stat-value blue" id="stat-students">...</div></div>
      <div class="stat-card"><div class="stat-label">Нийт багш</div><div class="stat-value green" id="stat-teachers">...</div></div>
      <div class="stat-card"><div class="stat-label">Нийт хичээл</div><div class="stat-value orange" id="stat-courses">...</div></div>
      <div class="stat-card"><div class="stat-label">Нийт дүн</div><div class="stat-value red" id="stat-grades">...</div></div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-header"><div class="card-title">Сүүлд нэмэгдсэн сурагчид</div></div>
        <div id="recent-students"><div class="loading"><div class="spinner"></div></div></div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">Хичээлийн дундаж дүн</div></div>
        <div id="grade-summary"><div class="loading"><div class="spinner"></div></div></div>
      </div>
    </div>
  `;

  try {
    // Parallel API calls
    const [studentsRes, teachersRes, coursesRes, gradesRes] = await Promise.allSettled([
      students.getAll({ limit: 10 }),
      teachers.getAll(),
      courses.getAll(),
      grades.getAll(),
    ]);

    // Stats
    if (studentsRes.status === 'fulfilled') {
      document.getElementById('stat-students').textContent = studentsRes.value.total;
      renderRecentStudents(studentsRes.value.data.slice(0, 6));
    }
    if (teachersRes.status === 'fulfilled')
      document.getElementById('stat-teachers').textContent = teachersRes.value.total;
    if (coursesRes.status === 'fulfilled') {
      document.getElementById('stat-courses').textContent = coursesRes.value.total;
      if (gradesRes.status === 'fulfilled')
        renderGradeSummary(coursesRes.value.data, gradesRes.value.data);
    }
    if (gradesRes.status === 'fulfilled')
      document.getElementById('stat-grades').textContent = gradesRes.value.total;

  } catch (err) {
    console.error('Dashboard error:', err);
  }
}

function renderRecentStudents(list) {
  document.getElementById('recent-students').innerHTML = list.length
    ? list.map(s => `
      <div class="flex-center gap-10" style="padding:9px 0;border-bottom:1px solid #f7f8fb">
        <div class="avatar">${s.firstName?.[0] || '?'}</div>
        <div style="flex:1">
          <div class="fw-600">${s.lastName} ${s.firstName}</div>
          <div class="text-muted text-sm">${s.studentId} · ${s.email}</div>
        </div>
        <span class="badge badge-blue">${s.grade}</span>
      </div>`).join('')
    : '<div class="empty-state"><div class="icon">👥</div><p>Сурагч байхгүй</p></div>';
}

function renderGradeSummary(courseList, gradeList) {
  const html = courseList.map(c => {
    const cGrades = gradeList.filter(g => g.courseId?._id === c._id || g.courseId === c._id);
    const avg = cGrades.length
      ? Math.round(cGrades.reduce((a, g) => a + g.score, 0) / cGrades.length)
      : 0;
    const color = avg >= 80 ? 'var(--green)' : avg >= 60 ? 'var(--blue)' : 'var(--red)';
    return `
      <div class="flex-center gap-10" style="padding:8px 0;border-bottom:1px solid #f7f8fb">
        <span class="text-mono text-sm fw-600" style="width:72px;color:var(--blue)">${c.code}</span>
        <div style="flex:1;height:8px;background:#f3f4f6;border-radius:4px;overflow:hidden">
          <div style="height:100%;width:${avg}%;background:${color};border-radius:4px;transition:width .5s"></div>
        </div>
        <span class="fw-600" style="width:36px;text-align:right;color:${color}">${avg}</span>
      </div>`;
  }).join('');
  document.getElementById('grade-summary').innerHTML = html ||
    '<div class="empty-state"><div class="icon">📊</div><p>Дүн байхгүй</p></div>';
}
