const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Option text is required'],
      trim: true,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      minlength: [5, 'Question text must be at least 5 characters'],
    },
    options: {
      type: [optionSchema],
      validate: {
        validator: function (opts) {
          return opts && opts.length >= 2 && opts.length <= 6;
        },
        message: 'A question must have between 2 and 6 options',
      },
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
    },
    topic: {
      type: String,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: {
        values: ['easy', 'medium', 'hard'],
        message: 'Difficulty must be easy, medium, or hard',
      },
      default: 'medium',
    },
    marks: {
      type: Number,
      required: [true, 'Marks are required'],
      min: [0.5, 'Marks must be at least 0.5'],
      max: [100, 'Marks must not exceed 100'],
    },
    negativeMarks: {
      type: Number,
      default: 0,
      min: [0, 'Negative marks cannot be negative'],
    },
    explanation: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes ────────────────────────────────────────────────────────────────────
questionSchema.index({ subject: 1, topic: 1, difficulty: 1 });
questionSchema.index({ createdBy: 1 });

// ─── Custom Validation: At least one correct option ────────────────────────────
questionSchema.pre('validate', function (next) {
  if (this.options && this.options.length > 0) {
    const hasCorrect = this.options.some((opt) => opt.isCorrect === true);
    if (!hasCorrect) {
      this.invalidate('options', 'At least one option must be marked as correct');
    }
  }
  next();
});

module.exports = mongoose.model('Question', questionSchema);
