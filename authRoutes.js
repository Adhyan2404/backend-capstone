const router = require('express').Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

// ─── Validation Rules ───────────────────────────────────────────────────────────
const registerRules = {
  name: { required: true, type: 'string', min: 2, max: 100 },
  email: { required: true, type: 'string', match: /^\S+@\S+\.\S+$/, matchMessage: 'Invalid email format' },
  password: { required: true, type: 'string', min: 6 },
};

const loginRules = {
  email: { required: true, type: 'string' },
  password: { required: true, type: 'string' },
};

// ─── Public Routes ──────────────────────────────────────────────────────────────
router.post('/register', validate(registerRules), authController.register);
router.post('/login', validate(loginRules), authController.login);
router.post('/refresh-token', authController.refreshToken);

// ─── Protected Routes ───────────────────────────────────────────────────────────
router.post('/logout', authenticate, authController.logout);
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);
router.put('/change-password', authenticate, authController.changePassword);

module.exports = router;
