const router = require('express').Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middlewares/auth');

// All user routes require authentication
router.use(authenticate);

// ─── Admin-Only Routes ──────────────────────────────────────────────────────────
router.get('/', authorize('admin'), userController.getAllUsers);
router.get('/:id', authorize('admin', 'faculty'), userController.getUserById);
router.put('/:id', authorize('admin'), userController.updateUser);
router.delete('/:id', authorize('admin'), userController.deleteUser);

// ─── Faculty/Admin ──────────────────────────────────────────────────────────────
router.get('/section/:section', authorize('admin', 'faculty'), userController.getStudentsBySection);

module.exports = router;
