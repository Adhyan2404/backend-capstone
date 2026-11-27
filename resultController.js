const Attempt = require('../models/Attempt');
const Exam = require('../models/Exam');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middlewares/errorHandler');

// ─── Get Student Result for an Exam ─────────────────────────────────────────────
exports.getStudentResult = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  const exam = await Exam.findById(examId);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  // Students can only view released results
  if (req.user.role === 'student' && !exam.resultsReleased) {
    throw new AppError('Results have not been released yet', 403);
  }

  const filter = { exam: examId, status: { $in: ['submitted', 'auto-submitted', 'evaluated'] } };

  if (req.user.role === 'student') {
    filter.student = req.user._id;
  }

  const attempts = await Attempt.find(filter)
    .populate('student', 'name email section enrollmentNo')
    .sort({ totalMarksObtained: -1 });

  res.json({
    success: true,
    data: {
      exam: { _id: exam._id, title: exam.title, subject: exam.subject, totalMarks: exam.totalMarks },
      results: attempts.map((a) => ({
        student: a.student,
        totalMarksObtained: a.totalMarksObtained,
        correctAnswers: a.correctAnswers,
        wrongAnswers: a.wrongAnswers,
        unanswered: a.unanswered,
        percentage: a.percentage,
        submittedAt: a.submittedAt,
      })),
    },
  });
});

// ─── Exam Performance Analytics (Aggregation Pipeline #2) ───────────────────────
exports.getExamAnalytics = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  const exam = await Exam.findById(examId);
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  // Aggregation: Performance summary per exam
  const analytics = await Attempt.aggregate([
    {
      $match: {
        exam: exam._id,
        status: { $in: ['submitted', 'auto-submitted', 'evaluated'] },
      },
    },
    {
      $group: {
        _id: '$exam',
        totalAttempts: { $sum: 1 },
        averageScore: { $avg: '$totalMarksObtained' },
        highestScore: { $max: '$totalMarksObtained' },
        lowestScore: { $min: '$totalMarksObtained' },
        averagePercentage: { $avg: '$percentage' },
        totalCorrect: { $sum: '$correctAnswers' },
        totalWrong: { $sum: '$wrongAnswers' },
        totalUnanswered: { $sum: '$unanswered' },
      },
    },
    {
      $project: {
        _id: 0,
        totalAttempts: 1,
        averageScore: { $round: ['$averageScore', 2] },
        highestScore: 1,
        lowestScore: 1,
        averagePercentage: { $round: ['$averagePercentage', 2] },
        totalCorrect: 1,
        totalWrong: 1,
        totalUnanswered: 1,
      },
    },
  ]);

  // Section-wise performance aggregation
  const sectionWise = await Attempt.aggregate([
    {
      $match: {
        exam: exam._id,
        status: { $in: ['submitted', 'auto-submitted', 'evaluated'] },
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: 'student',
        foreignField: '_id',
        as: 'studentInfo',
      },
    },
    { $unwind: '$studentInfo' },
    {
      $group: {
        _id: '$studentInfo.section',
        averageScore: { $avg: '$totalMarksObtained' },
        averagePercentage: { $avg: '$percentage' },
        totalStudents: { $sum: 1 },
        highestScore: { $max: '$totalMarksObtained' },
        lowestScore: { $min: '$totalMarksObtained' },
      },
    },
    {
      $project: {
        _id: 0,
        section: '$_id',
        averageScore: { $round: ['$averageScore', 2] },
        averagePercentage: { $round: ['$averagePercentage', 2] },
        totalStudents: 1,
        highestScore: 1,
        lowestScore: 1,
      },
    },
    { $sort: { section: 1 } },
  ]);

  res.json({
    success: true,
    data: {
      exam: { _id: exam._id, title: exam.title, subject: exam.subject, totalMarks: exam.totalMarks },
      overall: analytics[0] || {},
      sectionWise,
    },
  });
});

// ─── Question-wise Performance ──────────────────────────────────────────────────
exports.getQuestionWisePerformance = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  const exam = await Exam.findById(examId).populate('questions', 'questionText marks difficulty');
  if (!exam) {
    throw new AppError('Exam not found', 404);
  }

  if (req.user.role === 'faculty' && exam.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }

  const questionPerformance = await Attempt.aggregate([
    {
      $match: {
        exam: exam._id,
        status: { $in: ['submitted', 'auto-submitted', 'evaluated'] },
      },
    },
    { $unwind: '$answers' },
    {
      $group: {
        _id: '$answers.question',
        totalAttempted: { $sum: 1 },
        correctCount: { $sum: { $cond: ['$answers.isCorrect', 1, 0] } },
        wrongCount: { $sum: { $cond: ['$answers.isCorrect', 0, 1] } },
      },
    },
    {
      $project: {
        _id: 0,
        questionId: '$_id',
        totalAttempted: 1,
        correctCount: 1,
        wrongCount: 1,
        correctPercentage: {
          $round: [{ $multiply: [{ $divide: ['$correctCount', '$totalAttempted'] }, 100] }, 2],
        },
      },
    },
  ]);

  // Merge with question details
  const result = exam.questions.map((q) => {
    const perf = questionPerformance.find(
      (p) => p.questionId.toString() === q._id.toString()
    ) || { totalAttempted: 0, correctCount: 0, wrongCount: 0, correctPercentage: 0 };

    return {
      questionId: q._id,
      questionText: q.questionText,
      marks: q.marks,
      difficulty: q.difficulty,
      ...perf,
    };
  });

  res.json({
    success: true,
    data: { examTitle: exam.title, questions: result },
  });
});
