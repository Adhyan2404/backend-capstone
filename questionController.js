const Question = require('../models/Question');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middlewares/errorHandler');

// ─── Create Question ────────────────────────────────────────────────────────────
exports.createQuestion = asyncHandler(async (req, res) => {
  const question = await Question.create({
    ...req.body,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Question created',
    data: { question },
  });
});

// ─── Get All Questions (Faculty/Admin with filters) ─────────────────────────────
exports.getQuestions = asyncHandler(async (req, res) => {
  const { subject, topic, difficulty, page = 1, limit = 20, search } = req.query;
  const filter = {};

  // Faculty can only see their own questions; admin sees all
  if (req.user.role === 'faculty') {
    filter.createdBy = req.user._id;
  }

  if (subject) filter.subject = { $regex: subject, $options: 'i' };
  if (topic) filter.topic = { $regex: topic, $options: 'i' };
  if (difficulty) filter.difficulty = difficulty;
  if (search) {
    filter.questionText = { $regex: search, $options: 'i' };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [questions, total] = await Promise.all([
    Question.find(filter)
      .populate('createdBy', 'name email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 }),
    Question.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      questions,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

// ─── Get Question by ID ────────────────────────────────────────────────────────
exports.getQuestionById = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id).populate('createdBy', 'name email');
  if (!question) {
    throw new AppError('Question not found', 404);
  }

  // Faculty can only view their own questions
  if (
    req.user.role === 'faculty' &&
    question.createdBy._id.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Not authorized to view this question', 403);
  }

  res.json({
    success: true,
    data: { question },
  });
});

// ─── Update Question ────────────────────────────────────────────────────────────
exports.updateQuestion = asyncHandler(async (req, res) => {
  let question = await Question.findById(req.params.id);
  if (!question) {
    throw new AppError('Question not found', 404);
  }

  // Faculty can only edit their own questions
  if (
    req.user.role === 'faculty' &&
    question.createdBy.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Not authorized to update this question', 403);
  }

  // Prevent editing createdBy
  delete req.body.createdBy;

  question = await Question.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Question updated',
    data: { question },
  });
});

// ─── Delete Question ────────────────────────────────────────────────────────────
exports.deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    throw new AppError('Question not found', 404);
  }

  if (
    req.user.role === 'faculty' &&
    question.createdBy.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Not authorized to delete this question', 403);
  }

  await Question.findByIdAndDelete(req.params.id);

  res.json({
    success: true,
    message: 'Question deleted',
  });
});

// ─── Get Question Stats (Aggregation Pipeline #1) ───────────────────────────────
exports.getQuestionStats = asyncHandler(async (req, res) => {
  const stats = await Question.aggregate([
    {
      $group: {
        _id: { subject: '$subject', difficulty: '$difficulty' },
        count: { $sum: 1 },
        avgMarks: { $avg: '$marks' },
        totalMarks: { $sum: '$marks' },
      },
    },
    {
      $group: {
        _id: '$_id.subject',
        difficulties: {
          $push: {
            difficulty: '$_id.difficulty',
            count: '$count',
            avgMarks: '$avgMarks',
            totalMarks: '$totalMarks',
          },
        },
        totalQuestions: { $sum: '$count' },
      },
    },
    {
      $project: {
        _id: 0,
        subject: '$_id',
        totalQuestions: 1,
        difficulties: 1,
      },
    },
    { $sort: { subject: 1 } },
  ]);

  res.json({
    success: true,
    data: { stats },
  });
});
