const sendSuccess = (res, { statusCode = 200, message = 'Success', data = null } = {}) => {
  const payload = {
    success: true,
    message,
  };

  if (data !== null && data !== undefined) {
    payload.data = data;
  }

  return res.status(statusCode).json(payload);
};

const sendError = (res, { statusCode = 500, message = 'Internal server error', errors = null, code = null } = {}) => {
  const payload = {
    success: false,
    message,
  };

  if (Array.isArray(errors) && errors.length > 0) {
    payload.errors = errors;
  }

  if (code) {
    payload.code = code;
  }

  return res.status(statusCode).json(payload);
};

module.exports = { sendSuccess, sendError };
