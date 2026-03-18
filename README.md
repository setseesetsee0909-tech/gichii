# 🏫 SchoolOS — Backend API

**Node.js + Express + MongoDB + Redis + JWT + GraphQL**

---

## 📁 Файлын бүтэц

```
schoolos/
├── src/
│   ├── server.js              # Express app, entry point
│   ├── seed.js                # Demo өгөгдөл оруулах
│   ├── config/
│   │   ├── db.js              # MongoDB холболт
│   │   └── redis.js           # Redis cache
│   ├── models/
│   │   ├── User.js            # Хэрэглэгч (Admin/Teacher/Student)
│   │   ├── Student.js         # Сурагч — indexed
│   │   ├── Teacher.js         # Багш
│   │   ├── Course.js          # Хичээл
│   │   ├── Grade.js           # Дүн
│   │   └── Attendance.js      # Ирц
│   ├── routes/
│   │   ├── auth.js            # POST /auth/login, /register
│   │   ├── students.js        # GET/POST/PUT/DELETE /students
│   │   ├── teachers.js        # GET/POST/PUT/DELETE /teachers
│   │   ├── courses.js         # GET/POST /courses (Redis cached)
│   │   ├── grades.js          # GET/POST /grades
│   │   └── attendance.js      # GET/POST /attendance
│   ├── middleware/
│   │   └── auth.js            # JWT protect + RBAC authorize
│   └── graphql/
│       ├── schema.js          # GraphQL type definitions
│       └── resolvers.js       # Query & Mutation resolvers
├── .env                       # Орчны тохиргоо
├── package.json
└── README.md
```

---

## ⚙️ Суулгах & Ажиллуулах

### 1. Шаардлага
- Node.js v18+
- MongoDB (local эсвэл MongoDB Atlas)
- Redis (optional — cache-д хэрэглэнэ)

### 2. Суулгах
```bash
git clone <repo>
cd schoolos
npm install
```

### 3. .env тохируулах
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/schoolos
JWT_SECRET=schoolos_super_secret_key_2024
JWT_EXPIRES_IN=24h
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL=300
NODE_ENV=development
```

### 4. Demo өгөгдөл оруулах
```bash
npm run seed
```

### 5. Сервер ажиллуулах
```bash
# Development
npm run dev

# Production
npm start
```

---

## 🔐 Authentication

### Нэвтрэх
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@school.mn",
  "password": "admin123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "expiresIn": 86400,
  "user": { "_id": "...", "role": "admin" }
}
```

### Дараагийн request бүрт:
```
Authorization: Bearer <token>
```

---

## 👤 Хэрэглэгчийн эрх (RBAC)

| Endpoint               | Admin | Teacher | Student   |
|------------------------|-------|---------|-----------|
| GET /students          | ✅    | ✅      | ❌        |
| POST /students         | ✅    | ❌      | ❌        |
| GET /courses           | ✅    | ✅      | ✅        |
| POST /grades           | ✅    | ✅      | ❌        |
| GET /grades            | ✅    | ✅      | Зөвхөн өөрийнх |
| DELETE /*              | ✅    | ❌      | ❌        |

---

## 📡 REST API

### Students
```
GET    /api/students              # ?search=&grade=&page=&limit=
GET    /api/students/:id
POST   /api/students              # Admin only
PUT    /api/students/:id          # Admin only
DELETE /api/students/:id          # Admin only (soft delete)
```

### Courses (Redis cached)
```
GET    /api/courses               # ?semester=  ← Redis cache
GET    /api/courses/:id
GET    /api/courses/:id/students
POST   /api/courses               # Admin + cache invalidate
PUT    /api/courses/:id
DELETE /api/courses/:id
```

### Grades
```
GET    /api/grades                # ?studentId=&courseId=&semester=
GET    /api/grades/student/:id
POST   /api/grades                # Admin, Teacher
PUT    /api/grades/:id
DELETE /api/grades/:id            # Admin only
```

### Attendance
```
GET    /api/attendance            # ?date=&courseId=&status=
POST   /api/attendance
PUT    /api/attendance/:id
```

---

## 🔷 GraphQL

**URL:** `http://localhost:5000/graphql`  
**Header:** `Authorization: Bearer <token>`

### Queries
```graphql
# Бүх хичээл (Redis cached)
query {
  courses(semester: "2024-1") {
    total
    source
    data {
      code
      name
      credits
      teacher { firstName lastName }
    }
  }
}

# Сурагчийн дэлгэрэнгүй мэдээлэл + дүн
query {
  student(id: "64f...") {
    studentId
    firstName
    lastName
    grade
    enrolledCourses { code name }
    grades {
      course { name }
      score
      letterGrade
    }
  }
}

# Сурагч хайх
query {
  students(search: "Болд", grade: "10А") {
    studentId
    firstName
    lastName
  }
}
```

### Mutations
```graphql
# Шинэ сурагч нэмэх
mutation {
  createStudent(input: {
    firstName: "Болд"
    lastName: "Дорж"
    email: "bold@student.mn"
    grade: "10А"
    userId: "64f..."
  }) {
    _id
    studentId
  }
}

# Дүн оруулах
mutation {
  submitGrade(input: {
    studentId: "64f..."
    courseId: "64a..."
    score: 92
    semester: "2024-1"
  }) {
    _id
    letterGrade
    gradedAt
  }
}
```

---

## 🗄️ MongoDB Indexes

| Collection  | Index                                    | Зорилго              |
|-------------|------------------------------------------|----------------------|
| students    | `{ email: 1 }`                           | Unique login lookup  |
| students    | `{ studentId: 1 }`                       | ID хайлт             |
| students    | `{ lastName: 1, firstName: 1 }`          | Нэрээр хайх          |
| students    | `{ grade: 1 }`                           | Ангиар шүүх          |
| grades      | `{ studentId, courseId, semester }` unique | Давхардлаас хамгаалах |
| attendance  | `{ studentId, courseId, date }` unique   | Өдрийн ирц           |
| attendance  | `{ date: 1 }`                            | Огноогоор шүүх       |

---

## 🚀 Redis Cache

```
GET /api/courses    →  Cache key: "courses:all"   TTL: 300s
                    →  Cache HIT → MongoDB skip
POST /api/courses   →  INVALIDATE "courses:*"
PUT  /api/courses   →  INVALIDATE "courses:*"
```

Redis байхгүй үед систем **автоматаар MongoDB-с** татна — cache optional.

---

## 🔢 Дүнгийн тооцоо

| Оноо  | Үсгэн дүн |
|-------|-----------|
| 90–100 | A        |
| 80–89  | B        |
| 70–79  | C        |
| 60–69  | D        |
| 0–59   | F        |

---

## 🌱 Demo нэвтрэлт (seed хийсний дараа)

| Эрх     | Имэйл                | Нууц үг     |
|---------|----------------------|-------------|
| Admin   | admin@school.mn      | admin123    |
| Teacher | bold@school.mn       | teacher123  |
| Student | dorj@student.mn      | student123  |
