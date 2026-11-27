# Online Examination and Assessment Management System

## Backend Capstone Project — Backend Development

A comprehensive online assessment platform built with **Node.js**, **Express.js**, **MongoDB**, and **Mongoose**. The system supports question-bank management, exam creation & scheduling, online exam attempts with auto-evaluation, result analytics, and real-time notifications via **Socket.IO**.

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Database Seeding](#database-seeding)
- [API Documentation](#api-documentation)
- [Socket.IO Events](#socketio-events)
- [EventEmitter Usage](#eventemitter-usage)
- [Aggregation Pipelines](#aggregation-pipelines)
- [Database Indexes](#database-indexes)
- [Project Structure](#project-structure)
- [Test Credentials](#test-credentials)

---

## Features

- **User Management** — Admin, Faculty, and Student roles with RBAC
- **Authentication** — JWT access/refresh tokens, bcrypt password hashing, protected routes
- **Question Bank** — CRUD with filtering by subject, topic, difficulty; pagination
- **Exam Management** — Create, schedule, publish, assign to students/sections
- **Exam Attempts** — Time-enforced attempts, answer submission, auto-evaluation of MCQs
- **Results & Analytics** — Student results, exam analytics, section-wise & question-wise performance
- **Real-Time Features** — Socket.IO for exam notifications, live attempt monitoring
- **EventEmitter** — Internal event-driven architecture for exam lifecycle events
- **Aggregation Pipelines** — Question statistics, exam performance analytics, section-wise reports
- **Centralized Error Handling** — Custom AppError class, Mongoose error formatting
- **Input Validation** — Request body validation middleware, Mongoose schema validators

---

## Technology Stack

| Technology | Purpose |
|------------|---------|
| Node.js | Runtime environment |
| Express.js | Web framework / REST API |
| MongoDB | NoSQL database |
| Mongoose | ODM / schema modelling |
| bcrypt | Password hashing |
| jsonwebtoken | JWT authentication |
| Socket.IO | Real-time communication |
| dotenv | Environment configuration |
| morgan | HTTP request logging |
| cors | Cross-Origin Resource Sharing |

---

## Architecture

The project follows the **MVC (Model-View-Controller)** pattern:

```
Request → Route → Middleware (auth, validation) → Controller → Model → MongoDB → Response
```

**Layers:**
- **Routes** — Define API endpoints and attach middleware
- **Middleware** — Authentication, authorization, validation, error handling
- **Controllers** — Business logic and request handling
- **Models** — Mongoose schemas, validators, indexes
- **Events** — EventEmitter for decoupled internal events
- **Socket** — Socket.IO manager for real-time features

---

## Prerequisites

- **Node.js** v18 or higher
- **MongoDB** v6 or higher (running locally or a cloud instance like MongoDB Atlas)
- **npm** v9 or higher

---

## Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Capstone
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your MongoDB URI and JWT secrets.

4. **Seed the database** (sample data)
   ```bash
   npm run seed
   ```

5. **Start the server**
   ```bash
   # Development (with hot reload)
   npm run dev

   # Production
   npm start
   ```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/exam_management` |
| `JWT_ACCESS_SECRET` | Secret for access tokens | — |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | — |
| `JWT_ACCESS_EXPIRY` | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRY` | Refresh token expiry | `7d` |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:3000` |

---

## Running the Application

```bash
# Development mode (auto-restart on changes)
npm run dev

# Production mode
npm start

# Seed database with sample data
npm run seed
```

The server starts at `http://localhost:5000`.

---

## Database Seeding

Run `npm run seed` to populate the database with:

- 1 Admin, 2 Faculty, 5 Students
- 15 MCQ questions across 4 subjects
- 3 exams (2 published, 1 draft)
- 1 sample completed attempt

---

## API Documentation

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login and get tokens |
| POST | `/api/auth/refresh-token` | Public | Refresh access token |
| POST | `/api/auth/logout` | Bearer | Logout (invalidate refresh token) |
| GET | `/api/auth/profile` | Bearer | Get current user profile |
| PUT | `/api/auth/profile` | Bearer | Update profile |
| PUT | `/api/auth/change-password` | Bearer | Change password |

### User Management (Admin)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/users` | Admin | List all users (with filters, pagination) |
| GET | `/api/users/:id` | Admin/Faculty | Get user by ID |
| PUT | `/api/users/:id` | Admin | Update user |
| DELETE | `/api/users/:id` | Admin | Delete user |
| GET | `/api/users/section/:section` | Admin/Faculty | Get students by section |

### Question Bank (Faculty/Admin)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/questions` | Faculty/Admin | Create question |
| GET | `/api/questions` | Faculty/Admin | List questions (filters, pagination) |
| GET | `/api/questions/stats` | Faculty/Admin | Question statistics (aggregation) |
| GET | `/api/questions/:id` | Faculty/Admin | Get question by ID |
| PUT | `/api/questions/:id` | Faculty/Admin | Update question |
| DELETE | `/api/questions/:id` | Faculty/Admin | Delete question |

### Exam Management

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/exams` | Faculty/Admin | Create exam |
| GET | `/api/exams` | Faculty/Admin | List exams |
| GET | `/api/exams/my-exams` | Student | Get assigned available exams |
| GET | `/api/exams/:id` | All (role-based) | Get exam details |
| PUT | `/api/exams/:id` | Faculty/Admin | Update exam |
| DELETE | `/api/exams/:id` | Faculty/Admin | Delete exam (draft only) |
| PATCH | `/api/exams/:id/publish` | Faculty/Admin | Publish exam (notify students) |
| PATCH | `/api/exams/:id/release-results` | Faculty/Admin | Release results to students |

### Exam Attempts (Student)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/attempts/start/:examId` | Student | Start exam attempt |
| POST | `/api/attempts/:attemptId/answer` | Student | Submit answer for a question |
| POST | `/api/attempts/:attemptId/submit` | Student | Final exam submission |
| GET | `/api/attempts/my-attempts` | Student | Get all my attempts |
| GET | `/api/attempts/:attemptId` | All (role-based) | Get attempt details |
| GET | `/api/attempts/exam/:examId` | Faculty/Admin | Get all attempts for an exam |
| GET | `/api/attempts/exam/:examId/live` | Faculty/Admin | Live exam monitoring status |

### Results & Analytics

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/results/exam/:examId` | All (role-based) | Get exam results |
| GET | `/api/results/exam/:examId/analytics` | Faculty/Admin | Exam performance analytics |
| GET | `/api/results/exam/:examId/question-performance` | Faculty/Admin | Question-wise performance |

### Common Response Format

**Success:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Validation error 1", "Validation error 2"]
}
```

---

## Socket.IO Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join:exam-monitor` | `examId` | Faculty joins exam monitoring room |
| `leave:exam-monitor` | `examId` | Faculty leaves exam monitoring room |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `exam:published` | `{ examId, title, subject, startTime, endTime }` | Notifies assigned students of a new exam |
| `results:released` | `{ examId, title }` | Notifies students that results are released |
| `attempt:started` | `{ examId, examTitle, studentId, studentName, startedAt }` | Notifies faculty when a student starts |
| `attempt:submitted` | `{ examId, examTitle, studentId, studentName, score, submittedAt }` | Notifies faculty when a student submits |

### Connection

```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'your-access-token' }
});
```

---

## EventEmitter Usage

The application uses Node.js `EventEmitter` for internal events:

| Event | Trigger | Purpose |
|-------|---------|---------|
| `attempt-started` | Student starts an exam | Logs attempt details; extensible for email, audit |
| `exam-submitted` | Student submits an exam | Logs submission with score; extensible for analytics |
| `exam-auto-submitted` | Time expires | Logs auto-submission; extensible for notifications |

**Location:** `src/events/examEvents.js`

---

## Aggregation Pipelines

### Pipeline 1: Question Statistics
**Endpoint:** `GET /api/questions/stats`
Groups questions by subject and difficulty, calculates count, average marks, and total marks per subject.

### Pipeline 2: Exam Performance Analytics
**Endpoint:** `GET /api/results/exam/:examId/analytics`
Calculates overall performance (avg/highest/lowest score, correct/wrong/unanswered totals) and section-wise breakdown using `$lookup` with the users collection.

---

## Database Indexes

| Collection | Index | Purpose |
|------------|-------|---------|
| `users` | `{ email: 1 }` | Fast login lookups |
| `users` | `{ role: 1, department: 1 }` | Filter users by role and department |
| `questions` | `{ subject: 1, topic: 1, difficulty: 1 }` | Question bank filtering |
| `questions` | `{ createdBy: 1 }` | Faculty-specific question queries |
| `exams` | `{ status: 1, startTime: 1, endTime: 1 }` | Available exam queries |
| `exams` | `{ createdBy: 1, status: 1 }` | Faculty exam management |
| `attempts` | `{ exam: 1, student: 1 }` | Attempt lookups per student-exam |
| `attempts` | `{ student: 1, status: 1 }` | Student's attempt history |
| `attempts` | `{ exam: 1, student: 1, status: 1 }` (partial, unique) | Prevent duplicate in-progress |

---

## Project Structure

```
Capstone/
├── .env                        # Environment variables (not committed)
├── .env.example                # Environment template
├── .gitignore
├── package.json
├── README.md
└── src/
    ├── server.js               # Entry point: HTTP server, MongoDB, Socket.IO
    ├── app.js                  # Express app: middleware, routes, error handling
    ├── config/
    │   └── db.js               # MongoDB connection utility
    ├── models/
    │   ├── User.js             # User schema (admin, faculty, student)
    │   ├── Question.js         # Question bank schema (MCQ)
    │   ├── Exam.js             # Exam schema (scheduling, assignment)
    │   └── Attempt.js          # Attempt schema (answers, scoring)
    ├── controllers/
    │   ├── authController.js   # Register, login, tokens, profile
    │   ├── userController.js   # User CRUD (admin)
    │   ├── questionController.js # Question CRUD, stats aggregation
    │   ├── examController.js   # Exam CRUD, publish, release results
    │   ├── attemptController.js # Start, answer, submit, live status
    │   └── resultController.js # Results, analytics, question performance
    ├── routes/
    │   ├── authRoutes.js
    │   ├── userRoutes.js
    │   ├── questionRoutes.js
    │   ├── examRoutes.js
    │   ├── attemptRoutes.js
    │   └── resultRoutes.js
    ├── middlewares/
    │   ├── auth.js             # JWT authentication & RBAC authorization
    │   ├── errorHandler.js     # AppError, 404 handler, global error handler
    │   └── validate.js         # Request body validation middleware
    ├── utils/
    │   ├── tokenUtils.js       # JWT token generation & verification
    │   └── asyncHandler.js     # Async error wrapper
    ├── events/
    │   └── examEvents.js       # EventEmitter for exam lifecycle events
    ├── socket/
    │   └── socketManager.js    # Socket.IO initialization & auth
    └── seeders/
        └── seed.js             # Database seed script with sample data
```

---

## Test Credentials

After running `npm run seed`:

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@university.edu` | `admin123` |
| Faculty | `priya.sharma@university.edu` | `faculty123` |
| Faculty | `rahul.verma@university.edu` | `faculty123` |
| Student | `aarav.patel@university.edu` | `student123` |
| Student | `diya.gupta@university.edu` | `student123` |
| Student | `vihaan.singh@university.edu` | `student123` |
| Student | `ananya.reddy@university.edu` | `student123` |
| Student | `kabir.joshi@university.edu` | `student123` |

---

## Testing with Postman

1. **Login** using `POST /api/auth/login` to get an access token.
2. **Set the token** in Postman's Authorization header: `Bearer <accessToken>`.
3. **Test CRUD** operations for questions, exams, and attempts.
4. **Test validation** by sending invalid data (missing fields, wrong types).
5. **Test authorization** by trying faculty-only routes with a student token.
6. **Test exam flow**: Create questions → Create exam → Publish → Start attempt → Answer → Submit → View results.

---

## License

This project is part of an academic capstone assignment.
