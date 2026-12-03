const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');
const AppError = require('../utils/appError');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidObjectId } = require('../utils/validators');
const asyncHandler = require('../middleware/asyncHandler');

const getReports = asyncHandler(async (req, res) => {
  const roleFilter = req.query.role ? String(req.query.role).trim() : '';

  const matchStage = {};
  if (roleFilter) {
    if (!isValidObjectId(roleFilter)) {
      throw new AppError('Invalid role filter', 400);
    }
    matchStage.role = new mongoose.Types.ObjectId(roleFilter);
  }

  const [roles, totalUsers, activeUsers, inactiveUsers, roleAggregation, departmentAggregation] =
    await Promise.all([
      Role.find().select('name isDefault').sort({ isDefault: -1, name: 1 }),
      User.countDocuments(matchStage),
      User.countDocuments({ ...matchStage, isActive: true }),
      User.countDocuments({ ...matchStage, isActive: false }),
      User.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$role',
            total: { $sum: 1 },
            active: { $sum: { $cond: ['$isActive', 1, 0] } },
            inactive: { $sum: { $cond: ['$isActive', 0, 1] } },
          },
        },
      ]),
      User.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { $ifNull: ['$department', 'Unassigned'] },
            total: { $sum: 1 },
            active: { $sum: { $cond: ['$isActive', 1, 0] } },
            inactive: { $sum: { $cond: ['$isActive', 0, 1] } },
          },
        },
        { $sort: { total: -1, _id: 1 } },
      ]),
    ]);

  const roleMap = new Map(roleAggregation.map((r) => [String(r._id), r]));
  const filteredRoles = roleFilter ? roles.filter((r) => String(r._id) === roleFilter) : roles;

  const usersByRole = filteredRoles.map((role) => {
    const stats = roleMap.get(String(role._id)) || { total: 0, active: 0, inactive: 0 };
    return {
      roleId: role._id,
      roleName: role.name,
      total: stats.total,
      active: stats.active,
      inactive: stats.inactive,
    };
  });

  const usersByDepartment = departmentAggregation.map((item) => ({
    department: item._id || 'Unassigned',
    total: item.total,
    active: item.active,
    inactive: item.inactive,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reports retrieved successfully',
    data: {
      summary: {
        totalUsers,
        activeUsers,
        inactiveUsers,
      },
      usersByRole,
      usersByDepartment,
      roles,
    },
  });
});

module.exports = { getReports };
