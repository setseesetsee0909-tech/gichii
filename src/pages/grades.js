// src/pages/grades.js
import { grades, students, courses } from '../services/api.js';
import { toast, scoreToLetter, loadingHTML, emptyHTML, errorHTML, fmtDate } from '../utils.js';

let currentUser = null;
export function setUser(u) { currentUser = u; }

export async function renderGrades() {
  const content = document.getElementById('page-content');
  const canAdd = currentUser?.role !== 'student';

  content.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Дүнгийн бүртгэл</div>
        <div class="page-desc">POST /api/grades · Автомат үсгэн дүн тооцоолол</div>
      </div>
      ${canAdd ? '<button class="btn btn-primary" id="btn-add-grade">+ Дүн оруулах</button>' : ''}
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Сурагч</th><th>Хичээл</th><th>Оноо</th><th>Үсгэн дүн</th><th>Улирал</th><th>Огноо</th></tr>
          </thead>
          <tbody id="grades-table">${loadingHTML(6)}</tbody>
        </table>
      </div>
    </div>

    <!-- Modal -->
    ${canAdd ? `
    <div class="modal-overlay" id="modal-grade">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Дүн оруулах</h3>
          <button class="modal-close" onclick="document.getElementById('modal-grade').classList.remove('open')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-row cols-2">
            <div class="form-group"><label>Сурагч</label><select class="form-control" id="g-student"><option>Татаж байна...</option></select></div>
            <div class="form-group"><label>Хичээл</label><select class="form-control" id="g-course"><option>Татаж байна...</option></select></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group">
              <label>Оноо (0–100)</label>
              <input class="form-control" type="number" id="g-score" min="0" max="100" placeholder="85">
            </div>
            <div class="form-group">
              <label>Үсгэн дүн</label>
              <input class="form-control readonly" id="g-letter" readonly placeholder="Автомат">
            </div>
          </div>
          <div class="form-group">
            <label>Улирал</label>
            <select class="form-control" id="g-semester"><option>2024-1</option><option>2024-2</option></select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('modal-grade').classList.remove('open')">Болих</button>
          <button class="btn btn-primary" id="btn-save-grade">Хадгалах</button>
        </div>
      </div>
    </div>` : ''}
  `;

  await fetchGrades();

  if (canAdd) {
    document.getElementById('btn-add-grade').addEventListener('click', async () => {
      document.getElementById('modal-grade').classList.add('open');
      await loadSelectOptions();
    });
    document.getElementById('g-score').addEventListener('input', (e) => {
      document.getElementById('g-letter').value = scoreToLetter(parseInt(e.target.value) || 0);
    });
    document.getElementById('btn-save-grade').addEventListener('click', saveGrade);
  }
}

async function fetchGrades() {
  const tbody = document.getElementById('grades-table');
  tbody.innerHTML = loadingHTML(6);
  try {
    const data = await grades.getAll();
    tbody.innerHTML = data.data.length
      ? data.data.map(g => {
          const st  = g.studentId;
          const co  = g.courseId;
          const letter = g.letterGrade || 'F';
          return `
            <tr>
              <td>
                <div class="flex-center gap-8">
                  <div class="avatar">${st?.firstName?.[0] || '?'}</div>
                  <span class="fw-600">${st ? `${st.lastName} ${st.firstName}` : '—'}</span>
                </div>
              </td>
              <td>${co?.name || '—'}</td>
              <td><span class="fw-600" style="font-size:16px">${g.score}</span></td>
              <td><div class="grade-pill grade-${letter}">${letter}</div></td>
              <td>${g.semester}</td>
              <td class="text-muted">${fmtDate(g.createdAt)}</td>
            </tr>`;
        }).join('')
      : emptyHTML(6, 'Дүн олдсонгүй');
  } catch (err) {
    tbody.innerHTML = errorHTML(6, err.message);
  }
}

async function loadSelectOptions() {
  try {
    const [studentsData, coursesData] = await Promise.all([
      students.getAll({ limit: 200 }),
      courses.getAll(),
    ]);
    document.getElementById('g-student').innerHTML =
      studentsData.data.map(s => `<option value="${s._id}">${s.lastName} ${s.firstName} (${s.grade})</option>`).join('');
    document.getElementById('g-course').innerHTML =
      coursesData.data.map(c => `<option value="${c._id}">${c.code} — ${c.name}</option>`).join('');
  } catch (err) {
    toast('Жагсаалт татахад алдаа гарлаа', 'error');
  }
}

async function saveGrade() {
  const score = parseInt(document.getElementById('g-score').value);
  if (isNaN(score) || score < 0 || score > 100) { toast('0-100 оноо оруулна уу', 'error'); return; }

  const btn = document.getElementById('btn-save-grade');
  btn.disabled = true;
  try {
    await grades.create({
      studentId: document.getElementById('g-student').value,
      courseId:  document.getElementById('g-course').value,
      score,
      semester:  document.getElementById('g-semester').value,
    });
    document.getElementById('modal-grade').classList.remove('open');
    toast(`Дүн хадгалагдлаа: ${score} (${scoreToLetter(score)}) ✓`, 'success');
    fetchGrades();
  } catch (err) {
    toast('Алдаа: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}
