const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedOption: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
    marksAwarded: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: [true, 'Exam reference is required'],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
    },
    answers: [answerSchema],
    status: {
      type: String,
      enum: {
        values: ['in-progress', 'submitted', 'auto-submitted', 'evaluated'],
        message: 'Status must be in-progress, submitted, auto-submitted, or evaluated',
      },
      default: 'in-progress',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    submittedAt: {
      type: Date,
    },
    totalMarksObtained: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    correctAnswers: {
      type: Number,
      default: 0,
    },
    wrongAnswers: {
      type: Number,
      default: 0,
    },
    unanswered: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    ipAddress: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ────────────────────────────────────────────────────────────────────
attemptSchema.index({ exam: 1, student: 1 });
attemptSchema.index({ student: 1, status: 1 });

// ─── Prevent duplicate in-progress attempts ─────────────────────────────────────
attemptSchema.index(
  { exam: 1, student: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'in-progress' },
  }
);

module.exports = mongoose.model('Attempt', attemptSchema);
