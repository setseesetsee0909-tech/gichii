// src/pages/teachers.js
import { teachers, auth } from '../services/api.js';
import { toast, loadingHTML, emptyHTML, errorHTML } from '../utils.js';

let currentUser = null;
export function setUser(u) { currentUser = u; }

export async function renderTeachers() {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Багш нар</div>
        <div class="page-desc">MongoDB: teachers collection</div>
      </div>
      ${currentUser?.role === 'admin' ? '<button class="btn btn-primary" id="btn-add-teacher">+ Багш нэмэх</button>' : ''}
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Дугаар</th><th>Нэр</th><th>Хэлтэс</th><th>Заадаг хичээл</th><th>Имэйл</th><th>Утас</th><th></th></tr>
          </thead>
          <tbody id="teachers-table">${loadingHTML(7)}</tbody>
        </table>
      </div>
    </div>

    <!-- Modal -->
    <div class="modal-overlay" id="modal-teacher">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Шинэ багш нэмэх</h3>
          <button class="modal-close" onclick="document.getElementById('modal-teacher').classList.remove('open')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-row cols-2">
            <div class="form-group"><label>Овог</label><input class="form-control" id="t-lastname" placeholder="Ганбаатар"></div>
            <div class="form-group"><label>Нэр</label><input class="form-control" id="t-firstname" placeholder="Болд"></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group"><label>Имэйл</label><input class="form-control" type="email" id="t-email" placeholder="bagsh@school.mn"></div>
            <div class="form-group"><label>Утас</label><input class="form-control" id="t-phone" placeholder="+976 9900 0000"></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group">
              <label>Хэлтэс</label>
              <select class="form-control" id="t-dept">
                <option>Математик</option><option>Физик</option><option>Хими</option>
                <option>Биологи</option><option>Монгол хэл</option><option>Англи хэл</option><option>Түүх</option>
              </select>
            </div>
            <div class="form-group">
              <label>Заадаг хичээл</label>
              <input class="form-control" id="t-subjects" placeholder="Алгебр, Геометр">
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('modal-teacher').classList.remove('open')">Болих</button>
          <button class="btn btn-primary" id="btn-save-teacher">Хадгалах</button>
        </div>
      </div>
    </div>
  `;

  await fetchTeachers();

  document.getElementById('btn-add-teacher')?.addEventListener('click', () =>
    document.getElementById('modal-teacher').classList.add('open')
  );
  document.getElementById('btn-save-teacher')?.addEventListener('click', saveTeacher);
}

async function fetchTeachers() {
  const tbody = document.getElementById('teachers-table');
  tbody.innerHTML = loadingHTML(7);
  try {
    const data = await teachers.getAll();
    tbody.innerHTML = data.data.length
      ? data.data.map(t => `
          <tr>
            <td><span class="text-mono text-sm text-muted">${t.teacherId}</span></td>
            <td>
              <div class="flex-center gap-8">
                <div class="avatar green">${t.firstName?.[0] || '?'}</div>
                <span class="fw-600">${t.lastName} ${t.firstName}</span>
              </div>
            </td>
            <td><span class="badge badge-orange">${t.department}</span></td>
            <td class="text-muted">${(t.subjects || []).join(', ') || '—'}</td>
            <td class="text-muted">${t.email}</td>
            <td class="text-muted">${t.phone || '—'}</td>
            <td><button class="btn btn-secondary btn-sm">Засах</button></td>
          </tr>`).join('')
      : emptyHTML(7, 'Багш олдсонгүй');
  } catch (err) {
    tbody.innerHTML = errorHTML(7, err.message);
  }
}

async function saveTeacher() {
  const ln = document.getElementById('t-lastname').value.trim();
  const fn = document.getElementById('t-firstname').value.trim();
  const em = document.getElementById('t-email').value.trim();
  if (!ln || !fn || !em) { toast('Нэр болон имэйл оруулна уу', 'error'); return; }

  const btn = document.getElementById('btn-save-teacher');
  btn.disabled = true;
  try {
    const userRes = await auth.register({
      username: em.split('@')[0], email: em, password: 'teacher123', role: 'teacher',
    });
    await teachers.create({
      userId:     userRes.user._id,
      firstName:  fn,
      lastName:   ln,
      email:      em,
      phone:      document.getElementById('t-phone').value,
      department: document.getElementById('t-dept').value,
      subjects:   document.getElementById('t-subjects').value.split(',').map(s => s.trim()),
    });
    document.getElementById('modal-teacher').classList.remove('open');
    toast(`${ln} ${fn} нэмэгдлээ ✓`, 'success');
    fetchTeachers();
  } catch (err) {
    toast('Алдаа: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}
