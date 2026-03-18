// src/pages/students.js
import { students, auth } from '../services/api.js';
import { toast, openModal, closeModal, debounce, loadingHTML, emptyHTML, errorHTML, fmtDate } from '../utils.js';

let currentUser = null;
export function setUser(u) { currentUser = u; }

export async function renderStudents() {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Сурагчид</div>
        <div class="page-desc">MongoDB: students collection · Index: email, studentId, lastName</div>
      </div>
      ${currentUser?.role === 'admin' ? '<button class="btn btn-primary" id="btn-add-student">+ Сурагч нэмэх</button>' : ''}
    </div>

    <div class="card">
      <div class="card-header">
        <div class="search-wrap">
          <input class="search-input" id="student-search" placeholder="Нэр, ID хайх...">
          <select class="form-control" id="grade-filter" style="width:130px">
            <option value="">Бүх анги</option>
            <option>10А</option><option>10Б</option>
            <option>11А</option><option>11Б</option>
            <option>12А</option><option>12Б</option>
          </select>
          <span class="text-muted text-sm" id="student-count"></span>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Дугаар</th><th>Нэр</th><th>Имэйл</th>
              <th>Анги</th><th>Утас</th><th>Статус</th>
              ${currentUser?.role === 'admin' ? '<th></th>' : ''}
            </tr>
          </thead>
          <tbody id="students-table">${loadingHTML(7)}</tbody>
        </table>
      </div>
    </div>

    <!-- Modal: Add Student -->
    <div class="modal-overlay" id="modal-student">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Шинэ сурагч нэмэх</h3>
          <button class="modal-close" onclick="document.getElementById('modal-student').classList.remove('open')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-row cols-2">
            <div class="form-group"><label>Овог</label><input class="form-control" id="s-lastname" placeholder="Дорж"></div>
            <div class="form-group"><label>Нэр</label><input class="form-control" id="s-firstname" placeholder="Болд"></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group"><label>Имэйл</label><input class="form-control" type="email" id="s-email" placeholder="bold@student.mn"></div>
            <div class="form-group"><label>Утас</label><input class="form-control" id="s-phone" placeholder="+976 9900 0000"></div>
          </div>
          <div class="form-row cols-2">
            <div class="form-group">
              <label>Нууц үг</label>
              <input class="form-control" type="password" id="s-password" placeholder="Min 6 тэмдэгт">
            </div>
            <div class="form-group">
              <label>Анги</label>
              <select class="form-control" id="s-grade">
                <option>10А</option><option>10Б</option>
                <option>11А</option><option>11Б</option>
                <option>12А</option><option>12Б</option>
              </select>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('modal-student').classList.remove('open')">Болих</button>
          <button class="btn btn-primary" id="btn-save-student">Хадгалах</button>
        </div>
      </div>
    </div>
  `;

  await fetchStudents();

  // Search with debounce
  document.getElementById('student-search').addEventListener('input',
    debounce(() => fetchStudents(), 400)
  );
  document.getElementById('grade-filter').addEventListener('change', fetchStudents);

  // Add student modal
  document.getElementById('btn-add-student')?.addEventListener('click', () =>
    openModal('modal-student')
  );
  document.getElementById('btn-save-student')?.addEventListener('click', saveStudent);
}

async function fetchStudents() {
  const search = document.getElementById('student-search')?.value || '';
  const grade  = document.getElementById('grade-filter')?.value  || '';
  const tbody  = document.getElementById('students-table');
  tbody.innerHTML = loadingHTML(7);

  try {
    const params = {};
    if (search) params.search = search;
    if (grade)  params.grade  = grade;

    const data = await students.getAll(params);
    document.getElementById('student-count').textContent = data.total + ' сурагч';

    tbody.innerHTML = data.data.length
      ? data.data.map(s => `
          <tr>
            <td><span class="text-mono text-sm text-muted">${s.studentId}</span></td>
            <td>
              <div class="flex-center gap-8">
                <div class="avatar">${s.firstName?.[0] || '?'}</div>
                <span class="fw-600">${s.lastName} ${s.firstName}</span>
              </div>
            </td>
            <td class="text-muted">${s.email}</td>
            <td><span class="badge badge-blue">${s.grade}</span></td>
            <td class="text-muted">${s.phone || '—'}</td>
            <td><span class="badge badge-green">Идэвхтэй</span></td>
            ${currentUser?.role === 'admin' ? `
            <td>
              <button class="btn btn-danger btn-sm" data-id="${s._id}" data-name="${s.lastName} ${s.firstName}">
                Устгах
              </button>
            </td>` : ''}
          </tr>`).join('')
      : emptyHTML(7, 'Сурагч олдсонгүй');

    // Delete handlers
    tbody.querySelectorAll('[data-id]').forEach(btn => {
      btn.addEventListener('click', () => deleteStudent(btn.dataset.id, btn.dataset.name));
    });
  } catch (err) {
    tbody.innerHTML = errorHTML(7, err.message);
  }
}

async function saveStudent() {
  const ln = document.getElementById('s-lastname').value.trim();
  const fn = document.getElementById('s-firstname').value.trim();
  const em = document.getElementById('s-email').value.trim();
  const pw = document.getElementById('s-password').value;
  if (!ln || !fn || !em || !pw) { toast('Бүх талбарыг бөглөнө үү', 'error'); return; }

  const btn = document.getElementById('btn-save-student');
  btn.disabled = true;
  btn.textContent = 'Хадгалж байна...';

  try {
    // 1. User бүртгэх
    const userRes = await auth.register({
      username: em.split('@')[0],
      email: em,
      password: pw,
      role: 'student',
    });

    // 2. Student профайл үүсгэх
    await students.create({
      userId:    userRes.user._id,
      firstName: fn,
      lastName:  ln,
      email:     em,
      phone:     document.getElementById('s-phone').value,
      grade:     document.getElementById('s-grade').value,
    });

    document.getElementById('modal-student').classList.remove('open');
    ['s-lastname','s-firstname','s-email','s-phone','s-password'].forEach(id =>
      document.getElementById(id).value = ''
    );
    toast(`${ln} ${fn} нэмэгдлээ ✓`, 'success');
    fetchStudents();
  } catch (err) {
    toast('Алдаа: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Хадгалах';
  }
}

async function deleteStudent(id, name) {
  if (!confirm(`"${name}" устгах уу?`)) return;
  try {
    await students.remove(id);
    toast(`${name} устгагдлаа`, 'info');
    fetchStudents();
  } catch (err) {
    toast('Устгах амжилтгүй: ' + err.message, 'error');
  }
}
