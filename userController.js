const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middlewares/errorHandler');

// ─── Get All Users (Admin Only) ─────────────────────────────────────────────────
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { role, department, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (department) filter.department = { $regex: department, $options: 'i' };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(parseInt(limit)).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      users: users.map((u) => u.toSafeJSON()),
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

// ─── Get User by ID ─────────────────────────────────────────────────────────────
exports.getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    data: { user: user.toSafeJSON() },
  });
});

// ─── Update User (Admin Only) ───────────────────────────────────────────────────
exports.updateUser = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'role', 'department', 'section', 'isActive'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    message: 'User updated',
    data: { user: user.toSafeJSON() },
  });
});

// ─── Delete User (Admin Only) ───────────────────────────────────────────────────
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    message: 'User deleted',
  });
});

// ─── Get Students by Section (Faculty/Admin) ────────────────────────────────────
exports.getStudentsBySection = asyncHandler(async (req, res) => {
  const { section } = req.params;
  const students = await User.find({ role: 'student', section });

  res.json({
    success: true,
    data: { students: students.map((s) => s.toSafeJSON()) },
  });
});
