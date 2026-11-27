const EventEmitter = require('events');

/**
 * Exam Event Emitter
 * Uses Node.js EventEmitter for internal application events.
 * Demonstrates decoupled event-driven architecture.
 */
class ExamEventEmitter extends EventEmitter {
  /**
   * Initialize event listeners.
   * Called once at server startup.
   */
  initialize() {
    // ─── Event: attempt-started ────────────────────────────────────────────
    this.on('attempt-started', (data) => {
      console.log(`📝 [EVENT] Exam attempt started:`);
      console.log(`   Student: ${data.studentName} (${data.studentId})`);
      console.log(`   Exam: ${data.examTitle} (${data.examId})`);
      console.log(`   Attempt ID: ${data.attemptId}`);
      console.log(`   Time: ${new Date().toISOString()}`);

      // This is where you could trigger additional side effects:
      // - Send email notifications
      // - Log to audit trail
      // - Update analytics counters
    });

    // ─── Event: exam-submitted ─────────────────────────────────────────────
    this.on('exam-submitted', (data) => {
      console.log(`✅ [EVENT] Exam submitted:`);
      console.log(`   Student: ${data.studentName} (${data.studentId})`);
      console.log(`   Exam: ${data.examTitle} (${data.examId})`);
      console.log(`   Score: ${data.score} (${data.percentage}%)`);
      console.log(`   Time: ${new Date().toISOString()}`);

      // Additional side effects:
      // - Trigger result compilation
      // - Update leaderboards
      // - Send confirmation email
    });

    // ─── Event: exam-auto-submitted ────────────────────────────────────────
    this.on('exam-auto-submitted', (data) => {
      console.log(`⏱️ [EVENT] Exam auto-submitted (time expired):`);
      console.log(`   Student: ${data.studentName} (${data.studentId})`);
      console.log(`   Exam: ${data.examTitle} (${data.examId})`);
      console.log(`   Time: ${new Date().toISOString()}`);
    });

    console.log('🎯 Exam EventEmitter listeners initialized');
  }

  /**
   * Emit when a student starts an exam attempt.
   */
  emitAttemptStarted(data) {
    this.emit('attempt-started', data);
  }

  /**
   * Emit when a student submits an exam.
   */
  emitExamSubmitted(data) {
    this.emit('exam-submitted', data);
  }

  /**
   * Emit when an exam is auto-submitted due to time expiry.
   */
  emitExamAutoSubmitted(data) {
    this.emit('exam-auto-submitted', data);
  }
}

// Singleton instance
const examEvents = new ExamEventEmitter();

module.exports = { examEvents };
