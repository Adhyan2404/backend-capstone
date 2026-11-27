const router = require('express').Router();
const questionController = require('../controllers/questionController');
const { authenticate, authorize } = require('../middlewares/auth');

// All question routes require authentication
router.use(authenticate);

// ─── Faculty & Admin Routes ─────────────────────────────────────────────────────
router.post('/', authorize('admin', 'faculty'), questionController.createQuestion);
router.get('/', authorize('admin', 'faculty'), questionController.getQuestions);
router.get('/stats', authorize('admin', 'faculty'), questionController.getQuestionStats);
router.get('/:id', authorize('admin', 'faculty'), questionController.getQuestionById);
router.put('/:id', authorize('admin', 'faculty'), questionController.updateQuestion);
router.delete('/:id', authorize('admin', 'faculty'), questionController.deleteQuestion);

module.exports = router;
