// src/main.js  ─ App entry point & router
import './style.css';
import { auth, getToken } from './services/api.js';
import { renderLogin }     from './pages/login.js';
import { renderLayout }    from './components/layout.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderStudents, setUser as setStudentUser } from './pages/students.js';
import { renderTeachers, setUser as setTeacherUser } from './pages/teachers.js';
import { renderCourses,  setUser as setCourseUser  } from './pages/courses.js';
import { renderGrades,   setUser as setGradeUser   } from './pages/grades.js';
import { renderAttendance, setUser as setAttUser   } from './pages/attendance.js';

let currentUser  = null;
let currentPage  = 'dashboard';

// ── Pass user to all page modules ──
function propagateUser(user) {
  setStudentUser(user);
  setTeacherUser(user);
  setCourseUser(user);
  setGradeUser(user);
  setAttUser(user);
}

// ── Navigate to a page ──
async function navigate(page) {
  currentPage = page;
  switch (page) {
    case 'dashboard':  await renderDashboard(); break;
    case 'students':   await renderStudents();  break;
    case 'teachers':   await renderTeachers();  break;
    case 'courses':    await renderCourses();   break;
    case 'grades':     await renderGrades();    break;
    case 'attendance': await renderAttendance();break;
    default:           await renderDashboard();
  }
}

// ── After login ──
function onLogin(user, token) {
  currentUser = user;
  propagateUser(user);
  renderLayout(user, navigate, onLogout);
  navigate('dashboard');
}

// ── Logout ──
function onLogout() {
  currentUser = null;
  renderLogin(onLogin);
}

// ── Bootstrap ──
async function init() {
  const token = getToken();
  if (token) {
    try {
      // Auto-login if token exists
      const data = await auth.me();
      onLogin(data.user, token);
      return;
    } catch {
      // Token expired or invalid — go to login
    }
  }
  renderLogin(onLogin);
}

init();
