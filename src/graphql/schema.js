// src/graphql/schema.js
const { buildSchema } = require('graphql');

const schema = buildSchema(`
  type User {
    _id: ID!
    username: String!
    email: String!
    role: String!
    isActive: Boolean!
    createdAt: String
  }

  type Student {
    _id: ID!
    studentId: String!
    firstName: String!
    lastName: String!
    email: String!
    phone: String
    grade: String!
    isActive: Boolean!
    enrolledCourses: [Course]
    createdAt: String
  }

  type Teacher {
    _id: ID!
    teacherId: String!
    firstName: String!
    lastName: String!
    email: String!
    department: String!
    subjects: [String]
    isActive: Boolean!
  }

  type Course {
    _id: ID!
    code: String!
    name: String!
    credits: Int!
    semester: String!
    teacher: Teacher
    enrolledCount: Int
    isActive: Boolean!
  }

  type Grade {
    _id: ID!
    student: Student
    course: Course
    score: Float!
    letterGrade: String!
    semester: String!
    gradedAt: String
  }

  type Attendance {
    _id: ID!
    student: Student
    course: Course
    date: String!
    status: String!
    note: String
  }

  type StudentDetail {
    _id: ID!
    studentId: String!
    firstName: String!
    lastName: String!
    email: String!
    grade: String!
    enrolledCourses: [Course]
    grades: [Grade]
  }

  type CourseList {
    total: Int!
    data: [Course]!
    source: String
  }

  input CreateStudentInput {
    firstName: String!
    lastName: String!
    email: String!
    grade: String!
    phone: String
    userId: ID!
  }

  input SubmitGradeInput {
    studentId: ID!
    courseId: ID!
    score: Float!
    semester: String!
    notes: String
  }

  type GradeResult {
    _id: ID!
    letterGrade: String!
    score: Float!
    gradedAt: String
  }

  type Query {
    courses(semester: String): CourseList!
    course(id: ID!): Course
    student(id: ID!): StudentDetail
    students(search: String, grade: String): [Student]!
    teachers: [Teacher]!
    grades(studentId: ID, courseId: ID): [Grade]!
  }

  type Mutation {
    createStudent(input: CreateStudentInput!): Student
    submitGrade(input: SubmitGradeInput!): GradeResult
  }
`);

module.exports = schema;
