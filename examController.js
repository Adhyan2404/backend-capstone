const Exam = require('../models/Exam');
const Question = require('../models/Question');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middlewares/errorHandler');
const { getIO } = require('../socket/socketManager');

// ─── Create Exam ────────────────────────────────────────────────────────────────
exports.createExam = asyncHandler(async (req, res) => {
  const {
    title, description, instructions, subject, questions: questionIds,
    duration, startTime, endTime, maxAttempts, randomizeQuestions,
    assignedTo, assignedSections
  } = req.body;

  // Validate that all question IDs exist
  if (questionIds && questionIds.length > 0) {
    const foundQuestions = await Question.find({ _id: { $in: questionIds } });
    if (foundQuestions.length !== questionIds.length) {
      throw new AppError('One or more question IDs are invalid', 400);
    }
  }

  // Validate assigned students exist
  if (assignedTo && assignedTo.length > 0) {
    const foundUsers = await User.find({ _id: { $in: assignedTo }, role: 'student' });
    if (foundUsers.length !== assignedTo.length) {
      throw new AppError('One or more assigned student IDs are invalid', 400);
    }
  }

  const exam = await Exam.create({
    title, description, instructions, subject,
    questions: questionIds || [],
    duration, startTime, endTime,
    maxAttempts: maxAttempts || 1,
    randomizeQuestions: randomizeQuestions || false,
    assignedTo: assignedTo || [],
    assignedSections: assignedSections || [],
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Exam created',
    data: { exam },
  });
});

// ─── Get All Exams (Faculty/Admin) ──────────────────────────────────────────────
exports.getExams = asyncHandler(async (req, res) => {
  const { status, subject, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (req.user.role === 'faculty') {
    filter.createdBy = req.user._id;
  }
  if (status) filter.status = status;
  if (subject) filter.subject = { $regex: subject, $options: 'i' };

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [exams, total] = await Promise.all([
    Exam.find(filter)
      .populate('createdBy', 'name email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 }),
    Exam.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      exams,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

// ─── Get Student's Available Exams ──────────────────────────────────────────────
exports.getStudentExams = asyncHandler(async (req, res) => {
  const now = new Date();
  const student = req.user;

  const exams = await Exam.find({
    status: { $in: ['published', 'active'] },
    $or: [
      { assignedTo: student._id },
      { assignedSections: student.section },
    ],
    endTime: { $gte: now },
  })
    .select('-questions') // Don't expose question IDs in listing
    .populate('createdBy', 'name')
    .sort({ startTime: 1 });

  res.json({
    success: true,
    data: { exams },
  });
});

// ─── Get Exam by ID ─────────────────────────────────────────────────────────────
exports.getExamById = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id)
    .populate('createdBy', 'name email')
    .populate('questions')
    .populate('assignedTo', 'name email section');

  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  // Faculty can only view their own exams
  if (req.user.role === 'faculty' && exam.createdBy._id.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to view this exam', 403);
  }

  // Students: strip correct answers from questions
  if (req.user.role === 'student') {
    // Check assignment
    const isAssigned =
      exam.assignedTo.some((u) => u._id.toString() === req.user._id.toString()) ||
      exam.assignedSections.includes(req.user.section);

    if (!isAssigned) {
      throw new AppError('You are not assigned to this exam', 403);
    }

    // Strip answer keys for students
    const sanitizedExam = exam.toObject();
    sanitizedExam.questions = sanitizedExam.questions.map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      options: q.options.map((o) => ({ _id: o._id, text: o.text })), // Remove isCorrect
      marks: q.marks,
      negativeMarks: q.negativeMarks,
    }));

    return res.json({
      success: true,
      data: { exam: sanitizedExam },
    });
  }

  res.json({
    success: true,
    data: { exam },
  });
});

// ─── Update Exam ────────────────────────────────────────────────────────────────
exports.updateExam = asyncHandler(async (req, res) => {
  let exam = await Exam.findById(req.params.id);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to update this exam', 403);
  }

  // Prevent editing certain fields after publishing
  if (exam.status !== 'draft' && req.body.questions) {
    throw new AppError('Cannot modify questions after the exam is published', 400);
  }

  delete req.body.createdBy;

  exam = await Exam.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Exam updated',
    data: { exam },
  });
});

// ─── Publish Exam ───────────────────────────────────────────────────────────────
exports.publishExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  if (exam.questions.length === 0) {
    throw new AppError('Cannot publish an exam with no questions', 400);
  }

  exam.status = 'published';
  await exam.save();

  // Notify assigned students via Socket.IO
  try {
    const io = getIO();
    const assignedStudentIds = exam.assignedTo.map((id) => id.toString());
    assignedStudentIds.forEach((studentId) => {
      io.to(`user:${studentId}`).emit('exam:published', {
        examId: exam._id,
        title: exam.title,
        subject: exam.subject,
        startTime: exam.startTime,
        endTime: exam.endTime,
        message: `New exam available: ${exam.title}`,
      });
    });
  } catch (err) {
    console.error('Socket notification error:', err.message);
  }

  res.json({
    success: true,
    message: 'Exam published and students notified',
    data: { exam },
  });
});

// ─── Release Results ────────────────────────────────────────────────────────────
exports.releaseResults = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  exam.resultsReleased = true;
  exam.showResults = true;
  await exam.save();

  // Notify students via Socket.IO
  try {
    const io = getIO();
    const assignedStudentIds = exam.assignedTo.map((id) => id.toString());
    assignedStudentIds.forEach((studentId) => {
      io.to(`user:${studentId}`).emit('results:released', {
        examId: exam._id,
        title: exam.title,
        message: `Results released for: ${exam.title}`,
      });
    });
  } catch (err) {
    console.error('Socket notification error:', err.message);
  }

  res.json({
    success: true,
    message: 'Results released to students',
    data: { exam },
  });
});

// ─── Delete Exam ────────────────────────────────────────────────────────────────
exports.deleteExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  if (exam.status !== 'draft') {
    throw new AppError('Can only delete exams in draft status', 400);
  }

  await Exam.findByIdAndDelete(req.params.id);

  res.json({
    success: true,
    message: 'Exam deleted',
  });
});
