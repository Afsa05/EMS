const User = require('../models/User');
const AppError = require('../utils/appError');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidPhone } = require('../utils/validators');
const asyncHandler = require('../middleware/asyncHandler');

const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile retrieved successfully',
    data: { user: req.user },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, department, phone, currentPassword, newPassword, role } = req.body;

  if (role !== undefined && String(role) !== String(req.user.role._id)) {
    throw new AppError('You cannot change your own role.', 403);
  }

  const fieldErrors = [];

  if (name !== undefined) {
    if (!String(name).trim()) {
      fieldErrors.push({ field: 'name', message: 'Name is required' });
    } else if (String(name).trim().length < 2) {
      fieldErrors.push({ field: 'name', message: 'Name must be at least 2 characters' });
    }
  }

  if (phone !== undefined && !isValidPhone(phone)) {
    fieldErrors.push({ field: 'phone', message: 'Please enter a valid phone number' });
  }

  if (newPassword !== undefined && String(newPassword) !== '') {
    if (!currentPassword || !String(currentPassword)) {
      fieldErrors.push({ field: 'currentPassword', message: 'Current password is required to set a new password' });
    }
    if (String(newPassword).length < 6) {
      fieldErrors.push({ field: 'newPassword', message: 'New password must be at least 6 characters' });
    }
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (newPassword !== undefined && String(newPassword) !== '') {
    const isMatch = await user.comparePassword(String(currentPassword));
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 400, [
        { field: 'currentPassword', message: 'Current password is incorrect' },
      ]);
    }
    user.password = String(newPassword);
  }

  if (name !== undefined) user.name = String(name).trim();
  if (department !== undefined) user.department = String(department).trim();
  if (phone !== undefined) user.phone = String(phone).trim();

  await user.save();

  const updated = await User.findById(user._id).populate('role');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: { user: updated },
  });
});

module.exports = { getProfile, updateProfile };
