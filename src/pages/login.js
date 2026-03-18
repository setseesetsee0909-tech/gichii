// src/pages/login.js
import { auth, setToken } from '../services/api.js';
import { toast } from '../utils.js';

export function renderLogin(onSuccess) {
  let selectedRole = 'admin';

  const roleCredentials = {
    admin:   { email: 'admin@school.mn',   password: 'admin123'   },
    teacher: { email: 'bold@school.mn',    password: 'teacher123' },
    student: { email: 'dorj@student.mn',   password: 'student123' },
  };

  document.getElementById('root').innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-logo">
          <div class="login-logo-icon">🏫</div>
          <div class="login-logo-text">SchoolOS</div>
        </div>
        <div class="login-title">Нэвтрэх</div>
        <div class="login-sub">Сургуулийн удирдлагын систем</div>

        <div class="role-tabs">
          <button class="role-tab active" data-role="admin">👑 Admin</button>
          <button class="role-tab"        data-role="teacher">🎓 Багш</button>
          <button class="role-tab"        data-role="student">📚 Сурагч</button>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Имэйл хаяг</label>
            <input class="form-control" type="email" id="l-email" value="admin@school.mn" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Нууц үг</label>
            <input class="form-control" type="password" id="l-pass" value="admin123" />
          </div>
        </div>

        <button class="btn btn-primary btn-full btn-lg" id="login-btn">
          Нэвтрэх
        </button>

        <div class="login-hint">
          <strong>Admin:</strong> admin@school.mn / admin123<br>
          <strong>Багш:</strong> bold@school.mn / teacher123<br>
          <strong>Сурагч:</strong> dorj@student.mn / student123
        </div>
      </div>
    </div>
  `;

  // Role tab click
  document.querySelectorAll('.role-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.role-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedRole = btn.dataset.role;
      const creds = roleCredentials[selectedRole];
      document.getElementById('l-email').value = creds.email;
      document.getElementById('l-pass').value  = creds.password;
    });
  });

  // Login button
  document.getElementById('login-btn').addEventListener('click', async () => {
    const email    = document.getElementById('l-email').value.trim();
    const password = document.getElementById('l-pass').value;
    if (!email || !password) { toast('Имэйл, нууц үг оруулна уу', 'error'); return; }

    const btn = document.getElementById('login-btn');
    btn.disabled = true;
    btn.textContent = 'Нэвтэрч байна...';

    try {
      const data = await auth.login(email, password);
      setToken(data.token);
      toast(`Тавтай морил, ${data.user.username}! 👋`, 'success');
      onSuccess(data.user, data.token);
    } catch (err) {
      toast('Нэвтрэх амжилтгүй: ' + err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Нэвтрэх';
    }
  });

  // Enter key support
  document.getElementById('l-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('login-btn').click();
  });
}
