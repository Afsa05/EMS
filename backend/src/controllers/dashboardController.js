const User = require('../models/User');
const Role = require('../models/Role');
const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const { buildLeaveSummaryForUser } = require('./leaveController');

const getDashboardStats = asyncHandler(async (req, res) => {
  const canViewLeaves = Boolean(
    req.user?.role?.permissions?.find((p) => p.module === 'leaves')?.view
  );

  const [totalUsers, totalRoles, activeUsers, inactiveUsers, roles, roleCounts, leaveSummary] =
    await Promise.all([
      User.countDocuments(),
      Role.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      Role.find().select('name').sort({ isDefault: -1, name: 1 }),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      canViewLeaves ? buildLeaveSummaryForUser(req.user) : Promise.resolve(null),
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
      leaveSummary,
    },
  });
});

module.exports = { getDashboardStats };
