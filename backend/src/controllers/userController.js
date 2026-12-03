const User = require('../models/User');
const Role = require('../models/Role');
const Leave = require('../models/Leave');
const AppError = require('../utils/appError');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidEmail, isValidPhone, isValidObjectId } = require('../utils/validators');
const asyncHandler = require('../middleware/asyncHandler');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const search = req.query.search ? String(req.query.search).trim() : '';
  const roleFilter = req.query.role ? String(req.query.role).trim() : '';

  const query = {};

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  if (roleFilter) {
    if (!isValidObjectId(roleFilter)) {
      throw new AppError('Invalid role filter', 400);
    }
    query.role = roleFilter;
  }

  const totalRecords = await User.countDocuments(query);
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  const skip = (page - 1) * limit;

  const users = await User.find(query)
    .populate('role', 'name description isDefault')
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Users retrieved successfully',
    data: {
      users,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecords,
        pageSize: limit,
      },
    },
  });
});

const getUserRoleOptions = asyncHandler(async (_req, res) => {
  const roles = await Role.find().select('name isDefault').sort({ isDefault: -1, name: 1 });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Role options retrieved successfully',
    data: { roles },
  });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, phone, isActive } = req.body;
  const fieldErrors = [];

  if (!name || !String(name).trim()) {
    fieldErrors.push({ field: 'name', message: 'Name is required' });
  } else if (String(name).trim().length < 2) {
    fieldErrors.push({ field: 'name', message: 'Name must be at least 2 characters' });
  }

  if (!email || !String(email).trim()) {
    fieldErrors.push({ field: 'email', message: 'Email is required' });
  } else if (!isValidEmail(email)) {
    fieldErrors.push({ field: 'email', message: 'Please enter a valid email address' });
  }

  if (!password || !String(password)) {
    fieldErrors.push({ field: 'password', message: 'Password is required' });
  } else if (String(password).length < 6) {
    fieldErrors.push({ field: 'password', message: 'Password must be at least 6 characters' });
  }

  if (!role || !isValidObjectId(role)) {
    fieldErrors.push({ field: 'role', message: 'Valid role is required' });
  }

  if (!isValidPhone(phone)) {
    fieldErrors.push({ field: 'phone', message: 'Please enter a valid phone number' });
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('Email already exists.', 409, [
      { field: 'email', message: 'Email already exists.' },
    ]);
  }

  const roleDoc = await Role.findById(role);
  if (!roleDoc) {
    throw new AppError('Selected role does not exist', 400, [
      { field: 'role', message: 'Selected role does not exist' },
    ]);
  }

  const created = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    role: roleDoc._id,
    department: department ? String(department).trim() : 'Engineering',
    phone: phone ? String(phone).trim() : '',
    isActive: typeof isActive === 'boolean' ? isActive : true,
  });

  const populated = await User.findById(created._id).populate('role', 'name description isDefault');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'User created successfully',
    data: { user: populated },
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid user ID', 400);
  }

  const user = await User.findById(id).select('+password');
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const { name, email, password, role, department, phone, isActive } = req.body;
  const fieldErrors = [];

  if (name !== undefined) {
    if (!String(name).trim()) {
      fieldErrors.push({ field: 'name', message: 'Name is required' });
    } else if (String(name).trim().length < 2) {
      fieldErrors.push({ field: 'name', message: 'Name must be at least 2 characters' });
    }
  }

  if (email !== undefined) {
    if (!String(email).trim()) {
      fieldErrors.push({ field: 'email', message: 'Email is required' });
    } else if (!isValidEmail(email)) {
      fieldErrors.push({ field: 'email', message: 'Please enter a valid email address' });
    }
  }

  if (password !== undefined && String(password) !== '') {
    if (String(password).length < 6) {
      fieldErrors.push({ field: 'password', message: 'Password must be at least 6 characters' });
    }
  }

  if (role !== undefined && !isValidObjectId(role)) {
    fieldErrors.push({ field: 'role', message: 'Valid role is required' });
  }

  if (phone !== undefined && !isValidPhone(phone)) {
    fieldErrors.push({ field: 'phone', message: 'Please enter a valid phone number' });
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  if (id === req.user._id.toString() && isActive === false) {
    throw new AppError('You cannot deactivate your own account.', 400);
  }

  if (email !== undefined) {
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: id } });
    if (existing) {
      throw new AppError('Email already exists.', 409, [
        { field: 'email', message: 'Email already exists.' },
      ]);
    }
    user.email = normalizedEmail;
  }

  if (role !== undefined) {
    const roleDoc = await Role.findById(role);
    if (!roleDoc) {
      throw new AppError('Selected role does not exist', 400, [
        { field: 'role', message: 'Selected role does not exist' },
      ]);
    }
    user.role = roleDoc._id;
  }

  if (name !== undefined) user.name = String(name).trim();
  if (department !== undefined) user.department = String(department).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (password !== undefined && String(password) !== '') {
    user.password = String(password);
  }

  await user.save();

  const updated = await User.findById(user._id).populate('role', 'name description isDefault');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User updated successfully',
    data: { user: updated },
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid user ID', 400);
  }

  if (id === req.user._id.toString()) {
    throw new AppError('You cannot delete your own account.', 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  await Promise.all([
    Leave.deleteMany({ employee: user._id }),
    Leave.updateMany({ reviewedBy: user._id }, { $set: { reviewedBy: null } }),
    user.deleteOne(),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User deleted successfully',
  });
});

module.exports = {
  getUsers,
  getUserRoleOptions,
  createUser,
  updateUser,
  deleteUser,
};
