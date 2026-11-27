require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const Question = require('../models/Question');
const Exam = require('../models/Exam');
const Attempt = require('../models/Attempt');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/exam_management';

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Question.deleteMany({}),
      Exam.deleteMany({}),
      Attempt.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // ─── Create Users ─────────────────────────────────────────────────────────
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@university.edu',
      password: 'admin123',
      role: 'admin',
      department: 'Administration',
    });

    const faculty1 = await User.create({
      name: 'Dr. Priya Sharma',
      email: 'priya.sharma@university.edu',
      password: 'faculty123',
      role: 'faculty',
      department: 'Computer Science',
    });

    const faculty2 = await User.create({
      name: 'Prof. Rahul Verma',
      email: 'rahul.verma@university.edu',
      password: 'faculty123',
      role: 'faculty',
      department: 'Computer Science',
    });

    const students = await User.create([
      {
        name: 'Aarav Patel',
        email: 'aarav.patel@university.edu',
        password: 'student123',
        role: 'student',
        department: 'Computer Science',
        section: 'CS-A',
        enrollmentNo: 'CS2024001',
      },
      {
        name: 'Diya Gupta',
        email: 'diya.gupta@university.edu',
        password: 'student123',
        role: 'student',
        department: 'Computer Science',
        section: 'CS-A',
        enrollmentNo: 'CS2024002',
      },
      {
        name: 'Vihaan Singh',
        email: 'vihaan.singh@university.edu',
        password: 'student123',
        role: 'student',
        department: 'Computer Science',
        section: 'CS-A',
        enrollmentNo: 'CS2024003',
      },
      {
        name: 'Ananya Reddy',
        email: 'ananya.reddy@university.edu',
        password: 'student123',
        role: 'student',
        department: 'Computer Science',
        section: 'CS-B',
        enrollmentNo: 'CS2024004',
      },
      {
        name: 'Kabir Joshi',
        email: 'kabir.joshi@university.edu',
        password: 'student123',
        role: 'student',
        department: 'Computer Science',
        section: 'CS-B',
        enrollmentNo: 'CS2024005',
      },
    ]);

    console.log(`Created ${2 + students.length + 1} users`);

    // ─── Create Questions ───────────────────────────────────────────────────────
    const questions = await Question.create([
      // --- Node.js Questions ---
      {
        questionText: 'Which of the following is NOT a core module in Node.js?',
        options: [
          { text: 'fs', isCorrect: false },
          { text: 'http', isCorrect: false },
          { text: 'express', isCorrect: true },
          { text: 'path', isCorrect: false },
        ],
        subject: 'Node.js',
        topic: 'Core Modules',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0.5,
        explanation: 'Express is a third-party module installed via npm, not a core Node.js module.',
        createdBy: faculty1._id,
      },
      {
        questionText: 'What does the `process.env` object contain in Node.js?',
        options: [
          { text: 'Command-line arguments', isCorrect: false },
          { text: 'Environment variables', isCorrect: true },
          { text: 'File system paths', isCorrect: false },
          { text: 'Network configurations', isCorrect: false },
        ],
        subject: 'Node.js',
        topic: 'Process Object',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0.5,
        explanation: 'process.env returns an object containing the user environment variables.',
        createdBy: faculty1._id,
      },
      {
        questionText: 'What is the event loop in Node.js?',
        options: [
          { text: 'A loop that iterates over arrays', isCorrect: false },
          { text: 'A mechanism that handles asynchronous callbacks', isCorrect: true },
          { text: 'A type of for-loop', isCorrect: false },
          { text: 'A database query mechanism', isCorrect: false },
        ],
        subject: 'Node.js',
        topic: 'Event Loop',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1,
        explanation: 'The event loop is the mechanism that allows Node.js to perform non-blocking I/O operations.',
        createdBy: faculty1._id,
      },
      {
        questionText: 'Which method is used to read a file asynchronously in Node.js?',
        options: [
          { text: 'fs.readFileSync()', isCorrect: false },
          { text: 'fs.readFile()', isCorrect: true },
          { text: 'fs.read()', isCorrect: false },
          { text: 'fs.open()', isCorrect: false },
        ],
        subject: 'Node.js',
        topic: 'File System',
        difficulty: 'easy',
        marks: 2,
        negativeMarks: 0.5,
        createdBy: faculty1._id,
      },
      {
        questionText: 'What does npm stand for?',
        options: [
          { text: 'Node Package Manager', isCorrect: true },
          { text: 'Node Process Manager', isCorrect: false },
          { text: 'New Package Module', isCorrect: false },
          { text: 'Node Program Manager', isCorrect: false },
        ],
        subject: 'Node.js',
        topic: 'npm',
        difficulty: 'easy',
        marks: 1,
        createdBy: faculty1._id,
      },
      // --- Express.js Questions ---
      {
        questionText: 'Which HTTP method is typically used to update an existing resource?',
        options: [
          { text: 'GET', isCorrect: false },
          { text: 'POST', isCorrect: false },
          { text: 'PUT', isCorrect: true },
          { text: 'DELETE', isCorrect: false },
        ],
        subject: 'Express.js',
        topic: 'HTTP Methods',
        difficulty: 'easy',
        marks: 2,
        createdBy: faculty1._id,
      },
      {
        questionText: 'What is middleware in Express.js?',
        options: [
          { text: 'A database layer', isCorrect: false },
          { text: 'Functions that execute during the request-response cycle', isCorrect: true },
          { text: 'A template engine', isCorrect: false },
          { text: 'A routing mechanism only', isCorrect: false },
        ],
        subject: 'Express.js',
        topic: 'Middleware',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1,
        explanation: 'Middleware functions have access to req, res, and next and execute during the request-response cycle.',
        createdBy: faculty1._id,
      },
      {
        questionText: 'In MVC architecture, what does the Controller do?',
        options: [
          { text: 'Defines the database schema', isCorrect: false },
          { text: 'Renders the user interface', isCorrect: false },
          { text: 'Handles request logic and coordinates between Model and View', isCorrect: true },
          { text: 'Manages database connections', isCorrect: false },
        ],
        subject: 'Express.js',
        topic: 'MVC Architecture',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1,
        createdBy: faculty1._id,
      },
      // --- MongoDB Questions ---
      {
        questionText: 'Which MongoDB operation is used to insert a single document?',
        options: [
          { text: 'db.collection.insertOne()', isCorrect: true },
          { text: 'db.collection.add()', isCorrect: false },
          { text: 'db.collection.create()', isCorrect: false },
          { text: 'db.collection.push()', isCorrect: false },
        ],
        subject: 'MongoDB',
        topic: 'CRUD Operations',
        difficulty: 'easy',
        marks: 2,
        createdBy: faculty2._id,
      },
      {
        questionText: 'What is the purpose of the aggregation pipeline in MongoDB?',
        options: [
          { text: 'To create indexes', isCorrect: false },
          { text: 'To process data records and return computed results', isCorrect: true },
          { text: 'To backup the database', isCorrect: false },
          { text: 'To manage user authentication', isCorrect: false },
        ],
        subject: 'MongoDB',
        topic: 'Aggregation',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1,
        explanation: 'The aggregation pipeline is a framework for data aggregation, modeled on the concept of data processing pipelines.',
        createdBy: faculty2._id,
      },
      {
        questionText: 'Which Mongoose method validates data before saving?',
        options: [
          { text: 'Model.validate()', isCorrect: false },
          { text: 'Schema validators defined in the schema', isCorrect: true },
          { text: 'Model.check()', isCorrect: false },
          { text: 'Model.verify()', isCorrect: false },
        ],
        subject: 'MongoDB',
        topic: 'Mongoose Validation',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1,
        createdBy: faculty2._id,
      },
      {
        questionText: 'What does the $lookup stage do in a MongoDB aggregation pipeline?',
        options: [
          { text: 'Filters documents', isCorrect: false },
          { text: 'Performs a left outer join to another collection', isCorrect: true },
          { text: 'Groups documents', isCorrect: false },
          { text: 'Sorts documents', isCorrect: false },
        ],
        subject: 'MongoDB',
        topic: 'Aggregation',
        difficulty: 'hard',
        marks: 5,
        negativeMarks: 1,
        createdBy: faculty2._id,
      },
      // --- Security Questions ---
      {
        questionText: 'What is the purpose of bcrypt in backend development?',
        options: [
          { text: 'To encrypt API responses', isCorrect: false },
          { text: 'To hash passwords securely', isCorrect: true },
          { text: 'To create JWT tokens', isCorrect: false },
          { text: 'To compress data', isCorrect: false },
        ],
        subject: 'Security',
        topic: 'Password Hashing',
        difficulty: 'easy',
        marks: 2,
        createdBy: faculty2._id,
      },
      {
        questionText: 'What is the difference between authentication and authorization?',
        options: [
          { text: 'They are the same thing', isCorrect: false },
          { text: 'Authentication verifies identity; authorization verifies permissions', isCorrect: true },
          { text: 'Authorization verifies identity; authentication verifies permissions', isCorrect: false },
          { text: 'Authentication is for APIs; authorization is for databases', isCorrect: false },
        ],
        subject: 'Security',
        topic: 'Auth Concepts',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1,
        createdBy: faculty2._id,
      },
      {
        questionText: 'What is a refresh token used for in JWT-based authentication?',
        options: [
          { text: 'To encrypt the access token', isCorrect: false },
          { text: 'To obtain a new access token without re-login', isCorrect: true },
          { text: 'To store user data', isCorrect: false },
          { text: 'To validate the database connection', isCorrect: false },
        ],
        subject: 'Security',
        topic: 'JWT',
        difficulty: 'medium',
        marks: 3,
        negativeMarks: 1,
        createdBy: faculty2._id,
      },
    ]);

    console.log(`❓ Created ${questions.length} questions`);

    // ─── Create Exams ───────────────────────────────────────────────────────────
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const exam1 = await Exam.create({
      title: 'Node.js and Express.js Fundamentals',
      description: 'Mid-term exam covering Node.js core concepts, Express.js, and MVC architecture.',
      instructions: 'Read each question carefully. Each question has only one correct answer. Negative marking applies where mentioned.',
      subject: 'Backend Development',
      questions: questions.slice(0, 8).map((q) => q._id),
      duration: 60,
      startTime: now,
      endTime: nextWeek,
      maxAttempts: 2,
      randomizeQuestions: true,
      assignedTo: students.map((s) => s._id),
      assignedSections: ['CS-A', 'CS-B'],
      createdBy: faculty1._id,
      status: 'published',
    });

    const exam2 = await Exam.create({
      title: 'MongoDB and Security Assessment',
      description: 'Assessment covering MongoDB operations, Mongoose, aggregation, and security concepts.',
      instructions: 'Answer all questions. Time limit is strictly enforced.',
      subject: 'Backend Development',
      questions: questions.slice(8).map((q) => q._id),
      duration: 45,
      startTime: tomorrow,
      endTime: nextWeek,
      maxAttempts: 1,
      randomizeQuestions: false,
      assignedTo: students.map((s) => s._id),
      assignedSections: ['CS-A', 'CS-B'],
      createdBy: faculty2._id,
      status: 'published',
    });

    // Draft exam (not published yet)
    await Exam.create({
      title: 'Comprehensive Backend Final Exam',
      description: 'Final examination covering all backend development topics.',
      instructions: 'This is a comprehensive exam. All topics are covered.',
      subject: 'Backend Development',
      questions: questions.map((q) => q._id),
      duration: 120,
      startTime: nextWeek,
      endTime: new Date(nextWeek.getTime() + 3 * 60 * 60 * 1000),
      maxAttempts: 1,
      randomizeQuestions: true,
      assignedTo: students.map((s) => s._id),
      createdBy: faculty1._id,
      status: 'draft',
    });

    console.log('Created 3 exams');

    // ─── Create Sample Attempt (for student 1 on exam 1) ────────────────────────
    const sampleAnswers = questions.slice(0, 8).map((q, idx) => {
      // Simulate: student answers most questions correctly
      const correctOption = q.options.find((o) => o.isCorrect);
      const wrongOption = q.options.find((o) => !o.isCorrect);
      const isCorrect = idx < 6; // correct for first 6, wrong for last 2
      const selectedOption = isCorrect ? correctOption : wrongOption;

      return {
        question: q._id,
        selectedOption: selectedOption._id,
        isCorrect,
        marksAwarded: isCorrect ? q.marks : -(q.negativeMarks || 0),
      };
    });

    const totalMarks = sampleAnswers.reduce((sum, a) => sum + a.marksAwarded, 0);
    const correctCount = sampleAnswers.filter((a) => a.isCorrect).length;

    await Attempt.create({
      exam: exam1._id,
      student: students[0]._id,
      answers: sampleAnswers,
      status: 'submitted',
      startedAt: new Date(now.getTime() - 45 * 60000),
      submittedAt: new Date(now.getTime() - 5 * 60000),
      totalMarksObtained: Math.max(0, totalMarks),
      totalQuestions: 8,
      correctAnswers: correctCount,
      wrongAnswers: 8 - correctCount,
      unanswered: 0,
      percentage: parseFloat(((Math.max(0, totalMarks) / exam1.totalMarks) * 100).toFixed(2)),
    });

    console.log('Created 1 sample attempt');

    // ─── Summary ────────────────────────────────────────────────────────────────
    console.log('\n════════════════════════════════════════════════════');
    console.log(' Database Seeded Successfully!');
    console.log('════════════════════════════════════════════════════');
    console.log('\n Test Credentials:');
    console.log('────────────────────────────────────────────────────');
    console.log('  Admin:    admin@university.edu     / admin123');
    console.log('  Faculty:  priya.sharma@university.edu / faculty123');
    console.log('  Faculty:  rahul.verma@university.edu  / faculty123');
    console.log('  Student:  aarav.patel@university.edu  / student123');
    console.log('  Student:  diya.gupta@university.edu   / student123');
    console.log('  Student:  vihaan.singh@university.edu / student123');
    console.log('  Student:  ananya.reddy@university.edu / student123');
    console.log('  Student:  kabir.joshi@university.edu  / student123');
    console.log('────────────────────────────────────────────────────\n');

    await mongoose.connection.close();
    console.log('Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
