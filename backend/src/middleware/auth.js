const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/appError');
const asyncHandler = require('./asyncHandler');

/**
 * Verifies the Bearer JWT and loads the fresh user + role permissions from MongoDB
 * on every request so role edits or user deactivation take effect immediately.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401, null, 'NO_TOKEN');
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401, null, 'NO_TOKEN');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired, please log in again.', 401, null, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token. Please log in again.', 401, null, 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.userId).populate('role');
  if (!user) {
    throw new AppError('User account not found. Please log in again.', 401, null, 'INVALID_TOKEN');
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account is deactivated. Contact the administrator.',
      401,
      null,
      'ACCOUNT_DEACTIVATED'
    );
  }

  if (!user.role) {
    throw new AppError('User role assignment is missing.', 403, null, 'FORBIDDEN');
  }

  req.user = user;
  next();
});

module.exports = authenticate;
