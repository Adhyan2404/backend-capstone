const router = require('express').Router();
const attemptController = require('../controllers/attemptController');
const { authenticate, authorize } = require('../middlewares/auth');

// All attempt routes require authentication
router.use(authenticate);

// ─── Student Routes ─────────────────────────────────────────────────────────────
router.post('/start/:examId', authorize('student'), attemptController.startAttempt);
router.post('/:attemptId/answer', authorize('student'), attemptController.submitAnswer);
router.post('/:attemptId/submit', authorize('student'), attemptController.submitExam);
router.get('/my-attempts', authorize('student'), attemptController.getMyAttempts);

// ─── Faculty/Admin Routes ───────────────────────────────────────────────────────
router.get('/exam/:examId', authorize('admin', 'faculty'), attemptController.getExamAttempts);
router.get('/exam/:examId/live', authorize('admin', 'faculty'), attemptController.getLiveExamStatus);

// ─── Shared (role logic inside controller) ──────────────────────────────────────
router.get('/:attemptId', attemptController.getAttempt);

module.exports = router;
