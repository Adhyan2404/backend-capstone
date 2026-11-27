const Attempt = require('../models/Attempt');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middlewares/errorHandler');
const { examEvents } = require('../events/examEvents');
const { getIO } = require('../socket/socketManager');

// ─── Start Exam Attempt ─────────────────────────────────────────────────────────
exports.startAttempt = asyncHandler(async (req, res) => {
  const { examId } = req.params;
  const student = req.user;
  const now = new Date();

  // Find the exam
  const exam = await Exam.findById(examId).populate('questions');
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  // Check if exam is published/active
  if (!['published', 'active'].includes(exam.status)) {
    throw new AppError('This exam is not available for attempts', 400);
  }

  // Check exam window
  if (now < exam.startTime) {
    throw new AppError('This exam has not started yet', 400);
  }
  if (now > exam.endTime) {
    throw new AppError('This exam has ended', 400);
  }

  // Check if student is assigned
  const isAssigned =
    exam.assignedTo.some((id) => id.toString() === student._id.toString()) ||
    exam.assignedSections.includes(student.section);

  if (!isAssigned) {
    throw new AppError('You are not assigned to this exam', 403);
  }

  // Check existing attempts count
  const previousAttempts = await Attempt.countDocuments({
    exam: examId,
    student: student._id,
    status: { $in: ['submitted', 'auto-submitted', 'evaluated'] },
  });

  if (previousAttempts >= exam.maxAttempts) {
    throw new AppError(`Maximum attempts (${exam.maxAttempts}) reached`, 400);
  }

  // Check for in-progress attempt
  const inProgressAttempt = await Attempt.findOne({
    exam: examId,
    student: student._id,
    status: 'in-progress',
  });

  if (inProgressAttempt) {
    // Return existing in-progress attempt
    return res.json({
      success: true,
      message: 'Resuming existing attempt',
      data: { attempt: inProgressAttempt, exam: sanitizeExamForStudent(exam) },
    });
  }

  // Create new attempt
  const attempt = await Attempt.create({
    exam: examId,
    student: student._id,
    totalQuestions: exam.questions.length,
    unanswered: exam.questions.length,
    ipAddress: req.ip,
  });

  // Update exam status to active if it's the first attempt
  if (exam.status === 'published') {
    exam.status = 'active';
    await exam.save({ validateBeforeSave: false });
  }

  // Emit event: attempt started
  examEvents.emitAttemptStarted({
    attemptId: attempt._id,
    examId: exam._id,
    examTitle: exam.title,
    studentId: student._id,
    studentName: student.name,
  });

  // Notify faculty via Socket.IO
  try {
    const io = getIO();
    io.to(`user:${exam.createdBy.toString()}`).emit('attempt:started', {
      examId: exam._id,
      examTitle: exam.title,
      studentId: student._id,
      studentName: student.name,
      startedAt: attempt.startedAt,
    });
  } catch (err) {
    console.error('Socket notification error:', err.message);
  }

  res.status(201).json({
    success: true,
    message: 'Exam attempt started',
    data: { attempt, exam: sanitizeExamForStudent(exam) },
  });
});

// ─── Submit Answer ──────────────────────────────────────────────────────────────
exports.submitAnswer = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  const { questionId, selectedOptionId } = req.body;

  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    throw new AppError('Attempt not found', 404);
  }

  if (attempt.student.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  if (attempt.status !== 'in-progress') {
    throw new AppError('This attempt has already been submitted', 400);
  }

  // Check time limit
  const exam = await Exam.findById(attempt.exam);
  const now = new Date();
  const deadline = new Date(attempt.startedAt.getTime() + exam.duration * 60000);

  if (now > deadline || now > exam.endTime) {
    throw new AppError('Time is up. Please submit the exam.', 400);
  }

  // Validate question belongs to this exam
  if (!exam.questions.some((qId) => qId.toString() === questionId)) {
    throw new AppError('This question does not belong to this exam', 400);
  }

  // Find the question and validate the option
  const question = await Question.findById(questionId);
  if (!question) {
    throw new AppError('Question not found', 404);
  }

  const selectedOption = question.options.id(selectedOptionId);
  if (!selectedOption) {
    throw new AppError('Invalid option selected', 400);
  }

  // Update or add answer
  const existingAnswerIndex = attempt.answers.findIndex(
    (a) => a.question.toString() === questionId
  );

  const answerData = {
    question: questionId,
    selectedOption: selectedOptionId,
    isCorrect: selectedOption.isCorrect,
    marksAwarded: selectedOption.isCorrect
      ? question.marks
      : -(question.negativeMarks || 0),
  };

  if (existingAnswerIndex >= 0) {
    attempt.answers[existingAnswerIndex] = answerData;
  } else {
    attempt.answers.push(answerData);
  }

  await attempt.save();

  res.json({
    success: true,
    message: 'Answer saved',
    data: { answeredCount: attempt.answers.length, totalQuestions: attempt.totalQuestions },
  });
});

// ─── Submit Exam (Final Submission) ─────────────────────────────────────────────
exports.submitExam = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;

  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    throw new AppError('Attempt not found', 404);
  }

  if (attempt.student.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  if (attempt.status !== 'in-progress') {
    throw new AppError('This attempt has already been submitted', 400);
  }

  // Evaluate the attempt
  await evaluateAttempt(attempt);

  // Emit event: exam submitted
  const exam = await Exam.findById(attempt.exam);
  examEvents.emitExamSubmitted({
    attemptId: attempt._id,
    examId: exam._id,
    examTitle: exam.title,
    studentId: req.user._id,
    studentName: req.user.name,
    score: attempt.totalMarksObtained,
    percentage: attempt.percentage,
  });

  // Notify faculty via Socket.IO
  try {
    const io = getIO();
    io.to(`user:${exam.createdBy.toString()}`).emit('attempt:submitted', {
      examId: exam._id,
      examTitle: exam.title,
      studentId: req.user._id,
      studentName: req.user.name,
      score: attempt.totalMarksObtained,
      submittedAt: attempt.submittedAt,
    });
  } catch (err) {
    console.error('Socket notification error:', err.message);
  }

  res.json({
    success: true,
    message: 'Exam submitted and evaluated',
    data: {
      totalMarksObtained: attempt.totalMarksObtained,
      correctAnswers: attempt.correctAnswers,
      wrongAnswers: attempt.wrongAnswers,
      unanswered: attempt.unanswered,
      percentage: attempt.percentage,
    },
  });
});

// ─── Get Attempt Details ────────────────────────────────────────────────────────
exports.getAttempt = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.attemptId)
    .populate('exam', 'title subject duration totalMarks resultsReleased createdBy')
    .populate('student', 'name email section');

  if (!attempt) {
    throw new AppError('Attempt not found', 404);
  }

  // Students can only view their own attempts
  if (req.user.role === 'student' && attempt.student._id.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  // Faculty can only view attempts for their exams
  if (req.user.role === 'faculty' && attempt.exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  res.json({
    success: true,
    data: { attempt },
  });
});

// ─── Get My Attempts (Student) ──────────────────────────────────────────────────
exports.getMyAttempts = asyncHandler(async (req, res) => {
  const { examId } = req.query;
  const filter = { student: req.user._id };
  if (examId) filter.exam = examId;

  const attempts = await Attempt.find(filter)
    .populate('exam', 'title subject duration totalMarks resultsReleased')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { attempts },
  });
});

// ─── Get Exam Attempts (Faculty View) ───────────────────────────────────────────
exports.getExamAttempts = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  const exam = await Exam.findById(examId);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  const attempts = await Attempt.find({ exam: examId })
    .populate('student', 'name email section enrollmentNo')
    .sort({ submittedAt: -1 });

  res.json({
    success: true,
    data: { attempts },
  });
});

// ─── Get Live Exam Status (Faculty - Socket.IO enhanced) ────────────────────────
exports.getLiveExamStatus = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  const exam = await Exam.findById(examId);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  const [inProgress, submitted, totalAssigned] = await Promise.all([
    Attempt.countDocuments({ exam: examId, status: 'in-progress' }),
    Attempt.countDocuments({ exam: examId, status: { $in: ['submitted', 'auto-submitted', 'evaluated'] } }),
    exam.assignedTo.length,
  ]);

  const activeAttempts = await Attempt.find({ exam: examId, status: 'in-progress' })
    .populate('student', 'name email section')
    .select('student startedAt answers');

  res.json({
    success: true,
    data: {
      examId,
      examTitle: exam.title,
      totalAssigned,
      inProgress,
      submitted,
      notStarted: totalAssigned - inProgress - submitted,
      activeAttempts: activeAttempts.map((a) => ({
        studentName: a.student.name,
        studentEmail: a.student.email,
        section: a.student.section,
        startedAt: a.startedAt,
        questionsAnswered: a.answers.length,
      })),
    },
  });
});

// ─── Helper: Evaluate an attempt ────────────────────────────────────────────────
async function evaluateAttempt(attempt) {
  const exam = await Exam.findById(attempt.exam);

  let totalMarks = 0;
  let correct = 0;
  let wrong = 0;

  for (const answer of attempt.answers) {
    if (answer.isCorrect) {
      totalMarks += answer.marksAwarded;
      correct++;
    } else {
      totalMarks += answer.marksAwarded; // Could be negative
      wrong++;
    }
  }

  attempt.totalMarksObtained = Math.max(0, totalMarks); // No negative total
  attempt.correctAnswers = correct;
  attempt.wrongAnswers = wrong;
  attempt.unanswered = attempt.totalQuestions - attempt.answers.length;
  attempt.percentage = exam.totalMarks > 0
    ? parseFloat(((Math.max(0, totalMarks) / exam.totalMarks) * 100).toFixed(2))
    : 0;
  attempt.status = 'submitted';
  attempt.submittedAt = new Date();

  await attempt.save();
}

// ─── Helper: Sanitize exam for student view ─────────────────────────────────────
function sanitizeExamForStudent(exam) {
  const sanitized = exam.toObject();
  if (exam.randomizeQuestions) {
    sanitized.questions = sanitized.questions.sort(() => Math.random() - 0.5);
  }
  sanitized.questions = sanitized.questions.map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options.map((o) => ({ _id: o._id, text: o.text })),
    marks: q.marks,
    negativeMarks: q.negativeMarks,
  }));
  return sanitized;
}
