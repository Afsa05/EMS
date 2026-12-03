const User = require('../models/User');
const Role = require('../models/Role');
const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../middleware/asyncHandler');

const getDashboardStats = asyncHandler(async (_req, res) => {
  const [totalUsers, totalRoles, activeUsers, inactiveUsers, roles, roleCounts] = await Promise.all([
    User.countDocuments(),
    Role.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ isActive: false }),
    Role.find().select('name').sort({ isDefault: -1, name: 1 }),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);

  const countMap = new Map(roleCounts.map((item) => [String(item._id), item.count]));
  const usersByRole = roles.map((role) => ({
    roleId: role._id,
    roleName: role.name,
    count: countMap.get(String(role._id)) || 0,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard statistics retrieved successfully',
    data: {
      totalUsers,
      totalRoles,
      activeUsers,
      inactiveUsers,
      usersByRole,
    },
  });
});

module.exports = { getDashboardStats };
