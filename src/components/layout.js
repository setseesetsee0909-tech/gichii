// src/components/layout.js
import { auth } from '../services/api.js';
import { toast } from '../utils.js';

export function renderLayout(user, onNavigate, onLogout) {
  const roleLabel = { admin: 'Admin', teacher: 'Багш', student: 'Сурагч' };
  const roleColor = { admin: '', teacher: 'green', student: 'orange' };

  document.getElementById('root').innerHTML = `
    <div class="app-shell">
      <!-- TOPBAR -->
      <header class="topbar">
        <div class="topbar-left">
          <a class="logo" href="#">
            <div class="logo-dot"></div>
            SchoolOS
          </a>
          <nav class="nav" id="main-nav">
            <button class="nav-btn active" data-page="dashboard">Нүүр</button>
            <button class="nav-btn" data-page="students">Сурагчид</button>
            ${user.role !== 'student' ? '<button class="nav-btn" data-page="teachers">Багш нар</button>' : ''}
            <button class="nav-btn" data-page="courses">Хичээл</button>
            <button class="nav-btn" data-page="grades">Дүн</button>
            <button class="nav-btn" data-page="attendance">Ирц</button>
          </nav>
        </div>
        <div class="topbar-right">
          <div class="user-chip">
            <div class="avatar ${roleColor[user.role]}">${user.username?.[0]?.toUpperCase() || 'U'}</div>
            <span>${user.username}</span>
            <span class="badge badge-blue">${roleLabel[user.role]}</span>
          </div>
          <button class="btn btn-secondary btn-sm" id="logout-btn">Гарах</button>
        </div>
      </header>

      <!-- JWT BAR -->
      <div class="jwt-bar">
        🔐 JWT:
        <code id="jwt-preview"></code>
        <span class="api-url">API: http://localhost:5000</span>
      </div>

      <!-- PAGE CONTENT -->
      <main class="main-content" id="page-content">
        <div class="loading"><div class="spinner"></div></div>
      </main>
    </div>
  `;

  // JWT preview
  const token = localStorage.getItem('token') || '';
  document.getElementById('jwt-preview').textContent = token.substring(0, 55) + '...';

  // Nav click
  document.getElementById('main-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-btn');
    if (!btn) return;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    onNavigate(btn.dataset.page);
  });

  // Logout
  document.getElementById('logout-btn').addEventListener('click', () => {
    auth.logout();
    toast('Гарлаа', 'info');
    onLogout();
  });
}

export function setActivePage(page) {
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.page === page);
  });
}
