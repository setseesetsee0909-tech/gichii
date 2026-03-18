// src/services/api.js
// ─────────────────────────────────────────────
//  Бүх backend API дуудалтууд энд байна
// ─────────────────────────────────────────────

const BASE_URL = '/api'; // vite proxy → http://localhost:5000/api

// Token-г localStorage-д хадгална
const getToken = () => localStorage.getItem('token');
const setToken = (t) => localStorage.setItem('token', t);
const clearToken = () => localStorage.removeItem('token');

// ── Core fetch wrapper ──
async function request(path, method = 'GET', body = null) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(BASE_URL + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }
  return data;
}

// ─────────────────────────────
//  AUTH
// ─────────────────────────────
export const auth = {
  login: (email, password) =>
    request('/auth/login', 'POST', { email, password }),

  register: (data) =>
    request('/auth/register', 'POST', data),

  me: () => request('/auth/me'),

  logout: () => clearToken(),
};

// ─────────────────────────────
//  STUDENTS   GET /students  POST /students
// ─────────────────────────────
export const students = {
  getAll: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request('/students' + (q ? '?' + q : ''));
  },
  getById: (id) => request(`/students/${id}`),
  create:  (data) => request('/students', 'POST', data),
  update:  (id, data) => request(`/students/${id}`, 'PUT', data),
  remove:  (id) => request(`/students/${id}`, 'DELETE'),
};

// ─────────────────────────────
//  TEACHERS
// ─────────────────────────────
export const teachers = {
  getAll:  (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request('/teachers' + (q ? '?' + q : ''));
  },
  getById: (id)   => request(`/teachers/${id}`),
  create:  (data) => request('/teachers', 'POST', data),
  update:  (id, data) => request(`/teachers/${id}`, 'PUT', data),
  remove:  (id)   => request(`/teachers/${id}`, 'DELETE'),
};

// ─────────────────────────────
//  COURSES   GET /courses (cached)
// ─────────────────────────────
export const courses = {
  getAll:  (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request('/courses' + (q ? '?' + q : ''));
  },
  getById: (id)   => request(`/courses/${id}`),
  getStudents: (id) => request(`/courses/${id}/students`),
  create:  (data) => request('/courses', 'POST', data),
  update:  (id, data) => request(`/courses/${id}`, 'PUT', data),
  remove:  (id)   => request(`/courses/${id}`, 'DELETE'),
};

// ─────────────────────────────
//  GRADES   POST /grades
// ─────────────────────────────
export const grades = {
  getAll:      (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request('/grades' + (q ? '?' + q : ''));
  },
  getByStudent: (id) => request(`/grades/student/${id}`),
  create:  (data) => request('/grades', 'POST', data),
  update:  (id, data) => request(`/grades/${id}`, 'PUT', data),
  remove:  (id)   => request(`/grades/${id}`, 'DELETE'),
};

// ─────────────────────────────
//  ATTENDANCE
// ─────────────────────────────
export const attendance = {
  getAll:  (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request('/attendance' + (q ? '?' + q : ''));
  },
  create:  (data) => request('/attendance', 'POST', data),
  update:  (id, data) => request(`/attendance/${id}`, 'PUT', data),
};

// ─────────────────────────────
//  GRAPHQL
// ─────────────────────────────
export async function graphql(query, variables = {}) {
  const token = getToken();
  const res = await fetch('/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const data = await res.json();
  if (data.errors) throw new Error(data.errors[0].message);
  return data.data;
}

export { setToken, getToken, clearToken };
