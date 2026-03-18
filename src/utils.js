// src/utils.js

// ── TOAST notifications ──
export function toast(message, type = 'info') {
  const wrap = document.getElementById('toast-wrap');
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .3s, transform .3s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(12px)';
    setTimeout(() => el.remove(), 320);
  }, 3500);
}

// ── Score → Letter grade ──
export function scoreToLetter(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

// ── Date formatter ──
export function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('mn-MN', { year:'numeric', month:'2-digit', day:'2-digit' });
}

// ── Loading HTML ──
export const loadingHTML = (cols) =>
  `<tr><td colspan="${cols}"><div class="loading"><div class="spinner"></div>Татаж байна...</div></td></tr>`;

// ── Empty state HTML ──
export const emptyHTML = (cols, msg = 'Өгөгдөл олдсонгүй') =>
  `<tr><td colspan="${cols}"><div class="empty-state"><div class="icon">📭</div><p>${msg}</p></div></td></tr>`;

// ── Error HTML ──
export const errorHTML = (cols, msg) =>
  `<tr><td colspan="${cols}"><div class="error-box">⚠️ ${msg}</div></td></tr>`;

// ── Avatar initials ──
export function initials(firstName, lastName) {
  return (firstName?.[0] || '') + (lastName?.[0] || '') || '?';
}

// ── Debounce ──
export function debounce(fn, delay = 400) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

// ── Modal helper ──
export function openModal(id)  { document.getElementById(id)?.classList.add('open'); }
export function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

// Close modal when clicking outside
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});
