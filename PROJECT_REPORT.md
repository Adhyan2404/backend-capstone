# Project Report: Online Examination and Assessment Management System
**Course:** Backend Web Development — Capstone Project  
**Tech Stack:** Node.js, Express.js, MongoDB, Mongoose, Socket.IO, JWT  

---

## 1. Executive Summary
The **Online Examination and Assessment Management System** is a robust, production-grade backend application engineered to handle academic workflows for administrators, educators, and students. Built according to clean MVC (Model-View-Controller) architecture, it solves critical challenges in online assessments: automated objective evaluation, server-enforced assessment timing, strictly guarded answer keys, rich aggregation analytics, and real-time proctoring updates.

---

## 2. Problem Statement & Objectives
### Problem Statement
Traditional academic testing systems suffer from manual evaluation delays, vulnerability to client-side tampering (e.g. submitting client-calculated scores or inspecting answer keys via API payloads), and lack of real-time visibility into student exam states.

### Objectives
1. **Centralized Assessment Architecture:** Manage questions, randomized exams, and student attempts through authenticated REST APIs.
2. **Server-Side Security & Integrity:** Enforce exam windows, countdown durations, and MCQ scoring entirely on the backend. Never expose answer keys to student-facing endpoints.
3. **Role-Based Access Control (RBAC):** Provide granular role permissions for `admin`, `faculty`, and `student`.
4. **Data Aggregation & Insights:** Generate multi-dimensional performance statistics using MongoDB aggregation pipelines (`$group`, `$lookup`, `$unwind`, `$project`).
5. **Real-Time Integration:** Deliver immediate status changes and proctoring events via Socket.IO and Node.js `EventEmitter`.

---

## 3. System Architecture & Directory Structure
```
Capstone/
├── src/
│   ├── config/          # MongoDB Connection setup
│   ├── controllers/     # Request handlers & core business logic
│   ├── events/          # Internal application events (EventEmitter)
│   ├── middlewares/     # JWT authentication, RBAC, input validation, error handling
│   ├── models/          # Mongoose Schemas with indexes & lifecycle hooks
│   ├── routes/          # Express route definitions
│   ├── seeders/         # Database seeding script with realistic academic data
│   ├── socket/          # Socket.IO connection manager & room handler
│   ├── utils/           # Async handler, JWT helpers
│   ├── app.js           # Express application configuration
│   └── server.js        # HTTP & WebSocket server entry point
├── postman_collection.json # Ready-to-import Postman test suite
├── .env.example         # Environment template
└── README.md            # Comprehensive installation and API guide
```

---

## 4. Database Modeling & Indexes
The MongoDB database uses four interconnected Mongoose schemas:

1. **User Schema (`src/models/User.js`):**
   - Fields: `name`, `email`, `password` (bcrypt hash, `select: false`), `role` (enum: `admin`, `faculty`, `student`), `department`, `section`, `enrollmentNo`, `refreshToken`.
   - Index: `{ role: 1, department: 1 }`, `{ email: 1 }` (unique).

2. **Question Schema (`src/models/Question.js`):**
   - Fields: `questionText`, `options` (`text`, `isCorrect`), `subject`, `topic`, `difficulty` (`easy`, `medium`, `hard`), `marks`, `negativeMarks`, `explanation`, `createdBy`.
   - Custom Pre-validation: Validates 2 to 6 options and asserts that at least one option is marked correct.
   - Indexes: Compound index `{ subject: 1, topic: 1, difficulty: 1 }`, `{ createdBy: 1 }`.

3. **Exam Schema (`src/models/Exam.js`):**
   - Fields: `title`, `description`, `instructions`, `subject`, `questions` (references Question), `totalMarks`, `duration` (minutes), `startTime`, `endTime`, `maxAttempts`, `randomizeQuestions`, `showResults`, `resultsReleased`, `assignedTo`, `assignedSections`, `createdBy`, `status`.
   - Pre-save Hook: Dynamically computes `totalMarks` from referencing questions.
   - Indexes: Compound index `{ status: 1, startTime: 1, endTime: 1 }`, `{ createdBy: 1, status: 1 }`.

4. **Attempt Schema (`src/models/Attempt.js`):**
   - Fields: `exam`, `student`, `answers` (`question`, `selectedOption`, `isCorrect`, `marksAwarded`), `status` (`in-progress`, `submitted`, `evaluated`), `startedAt`, `submittedAt`, `totalMarksObtained`, `percentage`, `ipAddress`.
   - Indexes: Compound unique index `{ exam: 1, student: 1, status: 1 }` with a partial filter (`status: 'in-progress'`) to prevent concurrent duplicate attempts.

---

## 5. Security & Authentication Implementation
- **Password Protection:** Hashes passwords using `bcrypt` with a work factor of 12 prior to persisting.
- **JWT Dual-Token Workflow:**
  - `accessToken` (15m expiration) for authenticating stateless REST queries.
  - `refreshToken` (7d expiration) stored in the database for secure session renewal without re-entering credentials.
- **Role-Based Access Control (RBAC):** Declarative middleware (`authorize('admin', 'faculty')`) guarantees non-privileged users cannot access sensitive operations.
- **Anti-Cheat Data Sanitation:** Student queries fetching questions explicitly strip the `isCorrect` boolean property.

---

## 6. Aggregation Pipelines & Analytics
1. **Question Bank Distribution:**
   - Aggregates questions across subjects and difficulty tiers, calculating total count, average marks, and total marks available.
2. **Comprehensive Exam Performance Analytics:**
   - Calculates cohort metrics: `averageScore`, `highestScore`, `lowestScore`, `averagePercentage`, total correct vs. incorrect answers.
   - Uses `$lookup` with `users` collection to segment performance section-wise (`CS-A` vs `CS-B`).
3. **Question-Wise Item Analysis:**
   - Unwinds student answers to compute individual question difficulty and accuracy rates (`correctCount / totalAttempted * 100`).

---

## 7. Real-Time Communication
- **Socket.IO:** Handshake authenticated via JWT. Users join rooms (`user:<userId>`). Faculty join monitoring rooms (`exam:<examId>`) to receive instant live notifications when students start or submit attempts.
- **Node.js EventEmitter (`src/events/examEvents.js`):** Decouples core business processes from side-effects (e.g., logging attempt starts, triggering result compilation).

---

## 8. Verification & Demonstration Guidelines
1. Start MongoDB and run:
   ```bash
   npm run seed
   npm run dev
   ```
2. Import `postman_collection.json` into Postman.
3. Run the automated requests:
   - **Login Requests** will populate environment variables (`adminToken`, `facultyToken`, `studentToken`).
   - Run negative test cases to demonstrate centralized error handling and 400/401/403 HTTP status codes.
   - Test Student exam retrieval to demonstrate that answer keys are never returned.
