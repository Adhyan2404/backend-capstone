const router = require('express').Router();
const resultController = require('../controllers/resultController');
const { authenticate, authorize } = require('../middlewares/auth');

// All result routes require authentication
router.use(authenticate);

// ─── Results ────────────────────────────────────────────────────────────────────
router.get('/exam/:examId', resultController.getStudentResult);
router.get('/exam/:examId/analytics', authorize('admin', 'faculty'), resultController.getExamAnalytics);
router.get('/exam/:examId/question-performance', authorize('admin', 'faculty'), resultController.getQuestionWisePerformance);

module.exports = router;
