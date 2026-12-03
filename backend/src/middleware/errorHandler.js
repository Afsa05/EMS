const AppError = require('../utils/appError');
const { sendError } = require('../utils/apiResponse');
const env = require('../config/env');

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;
  let code = err.code || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Validation failed';
  }

  // Mongoose duplicate key error (11000)
  if (err.code === 11000 && err.keyValue) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    if (field === 'email') {
      message = 'Email already exists.';
      errors = [{ field: 'email', message: 'Email already exists.' }];
    } else if (field === 'name') {
      message = 'Role name already exists.';
      errors = [{ field: 'name', message: 'Role name already exists.' }];
    } else {
      message = `${field} already exists.`;
      errors = [{ field, message }];
    }
  }

  if (!(err instanceof AppError) && statusCode === 500 && env.nodeEnv === 'production') {
    message = 'Internal server error';
  }

  return sendError(res, { statusCode, message, errors, code });
};

module.exports = errorHandler;
