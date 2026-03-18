// src/pages/courses.js
import { courses, teachers } from '../services/api.js';
import { toast, loadingHTML, emptyHTML, errorHTML } from '../utils.js';

let currentUser = null;
export function setUser(u) { currentUser = u; }

export async function renderCourses() {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Хичээлүүд</div>
        <div class="page-desc">GET /api/courses · Redis кэш (TTL: 5 мин)</div>
      </div>
      ${currentUser?.role === 'admin' ? '<button class="btn btn-primary" id="btn-add-course">+ Хичээл нэмэх</button>' : ''}
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">Хичээлийн жагсаалт</div>
        <span class="badge badge-green" id="cache-badge" style="display:none">🚀 Redis Cache</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Код</th><th>Нэр</th><th>Багш</th><th>Кредит</th><th>Улирал</th><th>Статус</th><th></th></tr>
          </thead>
          <tbody id="courses-table">${loadingHTML(7)}</tbody>
        </table>
      </div>
    </div>

    <!-- Modal -->
    <div class="modal-overlay" id="modal-course">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Шинэ хичээл нэмэх</h3>
          <button class="modal-close" onclick="document.getElementById('modal-course').classList.remove('open')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-row cols-2">
            <div class="form-group"><label>Хичээлийн код</label><input class="form-control" id="c-code" placeholder="MTH301"></div>
            <div class="form-group"><label>Хичээлийн нэр</label><input class="form-control" id="c-name" placeholder="Алгебр II"></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group"><label>Кредит</label><input class="form-control" type="number" id="c-credits" placeholder="3" min="1" max="6"></div>
            <div class="form-group">
              <label>Улирал</label>
              <select class="form-control" id="c-semester">
                <option>2024-1</option><option>2024-2</option><option>2025-1</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Багш</label>
            <select class="form-control" id="c-teacher"><option>Татаж байна...</option></select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('modal-course').classList.remove('open')">Болих</button>
          <button class="btn btn-primary" id="btn-save-course">Хадгалах</button>
        </div>
      </div>
    </div>
  `;

  await fetchCourses();

  document.getElementById('btn-add-course')?.addEventListener('click', async () => {
    document.getElementById('modal-course').classList.add('open');
    await loadTeacherOptions();
  });
  document.getElementById('btn-save-course')?.addEventListener('click', saveCourse);
}

async function fetchCourses() {
  const tbody = document.getElementById('courses-table');
  tbody.innerHTML = loadingHTML(7);
  try {
    const data = await courses.getAll();

    // Show cache badge
    if (data.source === 'cache') {
      document.getElementById('cache-badge').style.display = 'inline-flex';
    }

    tbody.innerHTML = data.data.length
      ? data.data.map(c => `
          <tr>
            <td><span class="text-mono fw-600" style="color:var(--blue)">${c.code}</span></td>
            <td class="fw-600">${c.name}</td>
            <td>${c.teacher ? `${c.teacher.lastName} ${c.teacher.firstName}` : '—'}</td>
            <td><span class="badge badge-blue">${c.credits} кредит</span></td>
            <td>${c.semester}</td>
            <td>
              <span class="badge badge-green">Идэвхтэй</span>
              ${data.source === 'cache' ? '<span class="text-muted text-sm" style="margin-left:6px">⚡cache</span>' : ''}
            </td>
            <td><button class="btn btn-secondary btn-sm">Засах</button></td>
          </tr>`).join('')
      : emptyHTML(7, 'Хичээл олдсонгүй');
  } catch (err) {
    tbody.innerHTML = errorHTML(7, err.message);
  }
}

async function loadTeacherOptions() {
  try {
    const data = await teachers.getAll();
    document.getElementById('c-teacher').innerHTML =
      data.data.map(t => `<option value="${t._id}">${t.lastName} ${t.firstName}</option>`).join('');
  } catch (err) {
    toast('Багш жагсаалт татахад алдаа гарлаа', 'error');
  }
}

async function saveCourse() {
  const code = document.getElementById('c-code').value.trim();
  const name = document.getElementById('c-name').value.trim();
  if (!code || !name) { toast('Код болон нэр оруулна уу', 'error'); return; }

  const btn = document.getElementById('btn-save-course');
  btn.disabled = true;
  try {
    await courses.create({
      code,
      name,
      teacher:  document.getElementById('c-teacher').value,
      credits:  parseInt(document.getElementById('c-credits').value) || 3,
      semester: document.getElementById('c-semester').value,
    });
    document.getElementById('modal-course').classList.remove('open');
    toast(`${name} нэмэгдлээ ✓ — Redis cache цэвэрлэгдлээ`, 'success');
    fetchCourses();
  } catch (err) {
    toast('Алдаа: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}
