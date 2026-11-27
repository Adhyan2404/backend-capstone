const router = require('express').Router();
const examController = require('../controllers/examController');
const { authenticate, authorize } = require('../middlewares/auth');

// All exam routes require authentication
router.use(authenticate);

// ─── Student Routes ─────────────────────────────────────────────────────────────
router.get('/my-exams', authorize('student'), examController.getStudentExams);

// ─── Faculty & Admin Routes ─────────────────────────────────────────────────────
router.post('/', authorize('admin', 'faculty'), examController.createExam);
router.get('/', authorize('admin', 'faculty'), examController.getExams);

// ─── Specific exam (all roles, with role-based logic inside controller) ─────────
router.get('/:id', examController.getExamById);
router.put('/:id', authorize('admin', 'faculty'), examController.updateExam);
router.delete('/:id', authorize('admin', 'faculty'), examController.deleteExam);

// ─── Exam Status Actions ────────────────────────────────────────────────────────
router.patch('/:id/publish', authorize('admin', 'faculty'), examController.publishExam);
router.patch('/:id/release-results', authorize('admin', 'faculty'), examController.releaseResults);

module.exports = router;
