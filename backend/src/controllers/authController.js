const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/appError');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidEmail } = require('../utils/validators');
const asyncHandler = require('../middleware/asyncHandler');

const signToken = (userId) =>
  jwt.sign({ userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const fieldErrors = [];

  if (!email || !String(email).trim()) {
    fieldErrors.push({ field: 'email', message: 'Email is required' });
  } else if (!isValidEmail(email)) {
    fieldErrors.push({ field: 'email', message: 'Please enter a valid email address' });
  }

  if (!password || !String(password).trim()) {
    fieldErrors.push({ field: 'password', message: 'Password is required' });
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password').populate('role');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account is deactivated. Contact the administrator.',
      403,
      null,
      'ACCOUNT_DEACTIVATED'
    );
  }

  const token = signToken(user._id);
  const userObj = user.toJSON();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: {
      token,
      user: userObj,
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current user retrieved successfully',
    data: {
      user: req.user,
    },
  });
});

module.exports = { login, getMe };
