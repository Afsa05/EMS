const Role = require('../models/Role');
const User = require('../models/User');
const AppError = require('../utils/appError');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidObjectId, normalizePermissions } = require('../utils/validators');
const asyncHandler = require('../middleware/asyncHandler');

const getRoles = asyncHandler(async (_req, res) => {
  const [roles, counts] = await Promise.all([
    Role.find().sort({ isDefault: -1, createdAt: 1 }),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);

  const countMap = new Map(counts.map((item) => [String(item._id), item.count]));
  const rolesWithCount = roles.map((role) => ({
    ...role.toJSON(),
    userCount: countMap.get(String(role._id)) || 0,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Roles retrieved successfully',
    data: { roles: rolesWithCount },
  });
});

const createRole = asyncHandler(async (req, res) => {
  const { name, description, permissions } = req.body;
  const fieldErrors = [];

  if (!name || !String(name).trim()) {
    fieldErrors.push({ field: 'name', message: 'Role name is required' });
  } else if (String(name).trim().length < 2) {
    fieldErrors.push({ field: 'name', message: 'Role name must be at least 2 characters' });
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  const trimmedName = String(name).trim();
  const existing = await Role.findOne({ name: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
  if (existing) {
    throw new AppError('Role name already exists.', 409, [
      { field: 'name', message: 'Role name already exists.' },
    ]);
  }

  const role = await Role.create({
    name: trimmedName,
    description: description ? String(description).trim() : '',
    isDefault: false,
    permissions: normalizePermissions(permissions),
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Role created successfully',
    data: { role: { ...role.toJSON(), userCount: 0 } },
  });
});

const updateRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid role ID', 400);
  }

  const role = await Role.findById(id);
  if (!role) {
    throw new AppError('Role not found', 404);
  }

  const { name, description, permissions } = req.body;
  const fieldErrors = [];

  if (name !== undefined) {
    if (!String(name).trim()) {
      fieldErrors.push({ field: 'name', message: 'Role name is required' });
    } else if (String(name).trim().length < 2) {
      fieldErrors.push({ field: 'name', message: 'Role name must be at least 2 characters' });
    }
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (role.isDefault && role.name === 'Admin' && trimmedName !== 'Admin') {
      throw new AppError('The default Admin role name cannot be changed.', 400);
    }

    const existing = await Role.findOne({
      name: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      _id: { $ne: id },
    });
    if (existing) {
      throw new AppError('Role name already exists.', 409, [
        { field: 'name', message: 'Role name already exists.' },
      ]);
    }
    role.name = trimmedName;
  }

  if (description !== undefined) {
    role.description = String(description).trim();
  }

  if (permissions !== undefined) {
    role.permissions = normalizePermissions(permissions);
  }

  await role.save();
  const userCount = await User.countDocuments({ role: role._id });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Role updated successfully',
    data: { role: { ...role.toJSON(), userCount } },
  });
});

const deleteRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid role ID', 400);
  }

  const role = await Role.findById(id);
  if (!role) {
    throw new AppError('Role not found', 404);
  }

  if (role.isDefault && role.name === 'Admin') {
    throw new AppError('The default Admin role cannot be deleted.', 400);
  }

  const assignedUsersCount = await User.countDocuments({ role: role._id });
  if (assignedUsersCount > 0) {
    throw new AppError(
      `Cannot delete "${role.name}" because ${assignedUsersCount} user(s) are still assigned to it.`,
      400
    );
  }

  await role.deleteOne();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Role deleted successfully',
  });
});

module.exports = {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
};
