// src/pages/attendance.js
import { attendance, students, courses } from '../services/api.js';
import { toast, loadingHTML, emptyHTML, errorHTML, fmtDate } from '../utils.js';

let currentUser = null;
export function setUser(u) { currentUser = u; }

export async function renderAttendance() {
  const content = document.getElementById('page-content');
  const canAdd  = currentUser?.role !== 'student';

  content.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Ирцийн бүртгэл</div>
        <div class="page-desc">MongoDB: attendance collection · Өдөр тутмын ирц</div>
      </div>
      ${canAdd ? '<button class="btn btn-primary" id="btn-add-att">+ Ирц бүртгэх</button>' : ''}
    </div>

    <div class="three-col" style="margin-bottom:16px">
      <div class="stat-card"><div class="stat-label">✅ Ирсэн</div><div class="stat-value green" id="att-present">—</div></div>
      <div class="stat-card"><div class="stat-label">❌ Ирээгүй</div><div class="stat-value red" id="att-absent">—</div></div>
      <div class="stat-card"><div class="stat-label">⏰ Хоцорсон</div><div class="stat-value orange" id="att-late">—</div></div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Сурагч</th><th>Хичээл</th><th>Огноо</th><th>Статус</th><th>Тайлбар</th></tr>
          </thead>
          <tbody id="att-table">${loadingHTML(5)}</tbody>
        </table>
      </div>
    </div>

    ${canAdd ? `
    <div class="modal-overlay" id="modal-att">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Ирц бүртгэх</h3>
          <button class="modal-close" onclick="document.getElementById('modal-att').classList.remove('open')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-row cols-2">
            <div class="form-group"><label>Сурагч</label><select class="form-control" id="a-student"><option>Татаж байна...</option></select></div>
            <div class="form-group"><label>Хичээл</label><select class="form-control" id="a-course"><option>Татаж байна...</option></select></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group"><label>Огноо</label><input class="form-control" type="date" id="a-date"></div>
            <div class="form-group">
              <label>Статус</label>
              <select class="form-control" id="a-status">
                <option value="present">✅ Ирсэн</option>
                <option value="absent">❌ Ирээгүй</option>
                <option value="late">⏰ Хоцорсон</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label>Тайлбар (заавал биш)</label><input class="form-control" id="a-note" placeholder="..."></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('modal-att').classList.remove('open')">Болих</button>
          <button class="btn btn-primary" id="btn-save-att">Хадгалах</button>
        </div>
      </div>
    </div>` : ''}
  `;

  document.getElementById('a-date').value = new Date().toISOString().split('T')[0];

  await fetchAttendance();

  if (canAdd) {
    document.getElementById('btn-add-att').addEventListener('click', async () => {
      document.getElementById('modal-att').classList.add('open');
      await loadSelectOptions();
    });
    document.getElementById('btn-save-att').addEventListener('click', saveAttendance);
  }
}

async function fetchAttendance() {
  const tbody = document.getElementById('att-table');
  tbody.innerHTML = loadingHTML(5);
  try {
    const data = await attendance.getAll();

    document.getElementById('att-present').textContent = data.summary.present;
    document.getElementById('att-absent').textContent  = data.summary.absent;
    document.getElementById('att-late').textContent    = data.summary.late;

    const statusMap = {
      present: ['✅ Ирсэн',    'badge-green'],
      absent:  ['❌ Ирээгүй', 'badge-red'],
      late:    ['⏰ Хоцорсон','badge-orange'],
    };

    tbody.innerHTML = data.data.length
      ? data.data.map(a => {
          const st = a.studentId;
          const co = a.courseId;
          const [label, cls] = statusMap[a.status] || ['—', 'badge-gray'];
          return `
            <tr>
              <td>
                <div class="flex-center gap-8">
                  <div class="avatar">${st?.firstName?.[0] || '?'}</div>
                  <span class="fw-600">${st ? `${st.lastName} ${st.firstName}` : '—'}</span>
                </div>
              </td>
              <td class="text-muted">${co?.code || '—'}</td>
              <td class="text-muted">${fmtDate(a.date)}</td>
              <td><span class="badge ${cls}">${label}</span></td>
              <td class="text-muted">${a.note || '—'}</td>
            </tr>`;
        }).join('')
      : emptyHTML(5, 'Ирц бүртгэл олдсонгүй');
  } catch (err) {
    tbody.innerHTML = errorHTML(5, err.message);
  }
}

async function loadSelectOptions() {
  try {
    const [studentsData, coursesData] = await Promise.all([
      students.getAll({ limit: 200 }),
      courses.getAll(),
    ]);
    document.getElementById('a-student').innerHTML =
      studentsData.data.map(s => `<option value="${s._id}">${s.lastName} ${s.firstName}</option>`).join('');
    document.getElementById('a-course').innerHTML =
      coursesData.data.map(c => `<option value="${c._id}">${c.code} — ${c.name}</option>`).join('');
  } catch (err) {
    toast('Жагсаалт татахад алдаа', 'error');
  }
}

async function saveAttendance() {
  const btn = document.getElementById('btn-save-att');
  btn.disabled = true;
  try {
    await attendance.create({
      studentId: document.getElementById('a-student').value,
      courseId:  document.getElementById('a-course').value,
      date:      document.getElementById('a-date').value,
      status:    document.getElementById('a-status').value,
      note:      document.getElementById('a-note').value,
    });
    document.getElementById('modal-att').classList.remove('open');
    toast('Ирц бүртгэгдлээ ✓', 'success');
    fetchAttendance();
  } catch (err) {
    toast('Алдаа: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}
