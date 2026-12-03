const Leave = require('../models/Leave');
const User = require('../models/User');
const Role = require('../models/Role');
const AppError = require('../utils/appError');
const { sendSuccess } = require('../utils/apiResponse');
const { LEAVE_TYPES, LEAVE_STATUSES } = require('../utils/constants');
const { isValidObjectId } = require('../utils/validators');
const asyncHandler = require('../middleware/asyncHandler');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseDateToUTCMidnight = (value) => {
  if (!value) return null;
  const str = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const dt = new Date(Date.UTC(year, month, day));
    if (
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month &&
      dt.getUTCDate() === day
    ) {
      return dt;
    }
    return null;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

const getTodayUTCMidnight = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

const hasRolePermission = (user, moduleName, action) => {
  const perm = user?.role?.permissions?.find((p) => p.module === moduleName);
  return Boolean(perm && perm[action]);
};

const getTeamVisibilityFilter = async (currentUser) => {
  const filter = { employee: { $ne: currentUser._id } };

  // Non-Admin reviewers (e.g. Managers) cannot see Admin or other Manager requests
  if (currentUser.role?.name !== 'Admin') {
    const restrictedRoles = await Role.find({ name: { $in: ['Admin', 'Manager'] } }).select('_id');
    const restrictedRoleIds = restrictedRoles.map((r) => r._id);
    const restrictedUsers = await User.find({ role: { $in: restrictedRoleIds } }).select('_id');
    const excludedIds = [currentUser._id, ...restrictedUsers.map((u) => u._id)];
    filter.employee = { $nin: excludedIds };
  }

  return filter;
};

const buildLeaveSummaryForUser = async (currentUser) => {
  const myAgg = await Leave.aggregate([
    { $match: { employee: currentUser._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const myCounts = { pending: 0, approved: 0, rejected: 0, cancelled: 0, total: 0 };
  for (const row of myAgg) {
    const key = String(row._id).toLowerCase();
    if (key in myCounts) {
      myCounts[key] = row.count;
      myCounts.total += row.count;
    }
  }

  let teamPendingCount = 0;
  const canReviewLeaves = hasRolePermission(currentUser, 'leaves', 'edit');
  if (canReviewLeaves) {
    const teamFilter = await getTeamVisibilityFilter(currentUser);
    teamPendingCount = await Leave.countDocuments({ ...teamFilter, status: 'Pending' });
  }

  return { myCounts, teamPendingCount, canReviewLeaves };
};

const getLeaveSummary = asyncHandler(async (req, res) => {
  const summary = await buildLeaveSummaryForUser(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave summary retrieved successfully',
    data: summary,
  });
});

const getMyLeaves = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const status = req.query.status ? String(req.query.status).trim() : '';

  const query = { employee: req.user._id };
  if (status) {
    if (!LEAVE_STATUSES.includes(status)) {
      throw new AppError('Invalid status filter', 400);
    }
    query.status = status;
  }

  const totalRecords = await Leave.countDocuments(query);
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  const skip = (page - 1) * limit;

  const leaves = await Leave.find(query)
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Your leave requests retrieved successfully',
    data: {
      leaves,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecords,
        pageSize: limit,
      },
    },
  });
});

const getTeamLeaves = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const status = req.query.status ? String(req.query.status).trim() : '';
  const search = req.query.search ? String(req.query.search).trim() : '';

  const query = await getTeamVisibilityFilter(req.user);

  if (status) {
    if (!LEAVE_STATUSES.includes(status)) {
      throw new AppError('Invalid status filter', 400);
    }
    query.status = status;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    const matchingUsers = await User.find({
      $or: [{ name: regex }, { email: regex }],
    }).select('_id');
    const matchingIds = matchingUsers.map((u) => u._id);

    if (query.employee && query.employee.$nin) {
      const ninSet = new Set(query.employee.$nin.map(String));
      const allowedMatching = matchingIds.filter((id) => !ninSet.has(String(id)));
      query.employee = { $in: allowedMatching };
    } else {
      const filtered = matchingIds.filter((id) => String(id) !== String(req.user._id));
      query.employee = { $in: filtered };
    }
  }

  const totalRecords = await Leave.countDocuments(query);
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  const skip = (page - 1) * limit;

  const leaves = await Leave.find(query)
    .populate({
      path: 'employee',
      select: 'name email department role',
      populate: { path: 'role', select: 'name' },
    })
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Team leave requests retrieved successfully',
    data: {
      leaves,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecords,
        pageSize: limit,
      },
    },
  });
});

const applyLeave = asyncHandler(async (req, res) => {
  const { leaveType, startDate, endDate, reason } = req.body;
  const fieldErrors = [];

  if (!leaveType || !LEAVE_TYPES.includes(String(leaveType))) {
    fieldErrors.push({ field: 'leaveType', message: 'Please select a valid leave type' });
  }

  const parsedStart = parseDateToUTCMidnight(startDate);
  const parsedEnd = parseDateToUTCMidnight(endDate);
  const today = getTodayUTCMidnight();

  if (!startDate) {
    fieldErrors.push({ field: 'startDate', message: 'Start date is required' });
  } else if (!parsedStart) {
    fieldErrors.push({ field: 'startDate', message: 'Invalid start date' });
  } else if (parsedStart < today) {
    fieldErrors.push({ field: 'startDate', message: 'Start date cannot be in the past' });
  }

  if (!endDate) {
    fieldErrors.push({ field: 'endDate', message: 'End date is required' });
  } else if (!parsedEnd) {
    fieldErrors.push({ field: 'endDate', message: 'Invalid end date' });
  } else if (parsedStart && parsedEnd < parsedStart) {
    fieldErrors.push({ field: 'endDate', message: 'End date cannot be before start date' });
  }

  const trimmedReason = reason ? String(reason).trim() : '';
  if (!trimmedReason) {
    fieldErrors.push({ field: 'reason', message: 'Reason is required' });
  } else if (trimmedReason.length < 5) {
    fieldErrors.push({ field: 'reason', message: 'Reason must be at least 5 characters' });
  } else if (trimmedReason.length > 500) {
    fieldErrors.push({ field: 'reason', message: 'Reason cannot exceed 500 characters' });
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  // Overlap check with Pending or Approved requests
  const overlapping = await Leave.findOne({
    employee: req.user._id,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lte: parsedEnd },
    endDate: { $gte: parsedStart },
  });

  if (overlapping) {
    throw new AppError('You already have a leave request for these dates.', 409, [
      { field: 'startDate', message: 'You already have a leave request for these dates.' },
    ]);
  }

  const totalDays = Math.round((parsedEnd.getTime() - parsedStart.getTime()) / 86400000) + 1;

  const leave = await Leave.create({
    employee: req.user._id,
    leaveType,
    startDate: parsedStart,
    endDate: parsedEnd,
    totalDays,
    reason: trimmedReason,
    status: 'Pending',
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Leave request submitted',
    data: { leave },
  });
});

const validateReviewAction = async (leaveId, reviewer) => {
  if (!isValidObjectId(leaveId)) {
    throw new AppError('Invalid leave request ID', 400);
  }

  const leave = await Leave.findById(leaveId).populate({
    path: 'employee',
    select: 'name email department role',
    populate: { path: 'role', select: 'name' },
  });

  if (!leave) {
    throw new AppError('Leave request not found', 404);
  }

  if (String(leave.employee?._id || leave.employee) === String(reviewer._id)) {
    throw new AppError('You cannot approve or reject your own leave request.', 403);
  }

  const targetRoleName = leave.employee?.role?.name;
  if ((targetRoleName === 'Manager' || targetRoleName === 'Admin') && reviewer.role?.name !== 'Admin') {
    throw new AppError("Only an Admin can review a Manager's leave request.", 403);
  }

  if (leave.status !== 'Pending') {
    throw new AppError('This request has already been processed.', 400);
  }

  return leave;
};

const approveLeave = asyncHandler(async (req, res) => {
  const leave = await validateReviewAction(req.params.id, req.user);
  const reviewComment = req.body?.reviewComment ? String(req.body.reviewComment).trim() : '';

  leave.status = 'Approved';
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();
  leave.reviewComment = reviewComment;
  await leave.save();

  await leave.populate('reviewedBy', 'name email');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request approved',
    data: { leave },
  });
});

const rejectLeave = asyncHandler(async (req, res) => {
  const leave = await validateReviewAction(req.params.id, req.user);
  const reviewComment = req.body?.reviewComment ? String(req.body.reviewComment).trim() : '';

  if (!reviewComment) {
    throw new AppError('A comment is required when rejecting a leave request.', 400, [
      { field: 'reviewComment', message: 'A comment is required when rejecting a leave request.' },
    ]);
  }

  leave.status = 'Rejected';
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();
  leave.reviewComment = reviewComment;
  await leave.save();

  await leave.populate('reviewedBy', 'name email');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request rejected',
    data: { leave },
  });
});

const cancelLeave = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid leave request ID', 400);
  }

  const canDelete = hasRolePermission(req.user, 'leaves', 'delete');
  const isManagerSelfCancel =
    req.user.role?.name === 'Manager' && hasRolePermission(req.user, 'leaves', 'view');

  if (!canDelete && !isManagerSelfCancel) {
    throw new AppError('Forbidden: You do not have permission to cancel leaves.', 403, null, 'FORBIDDEN');
  }

  const leave = await Leave.findById(id);
  if (!leave) {
    throw new AppError('Leave request not found', 404);
  }

  if (String(leave.employee) !== String(req.user._id)) {
    throw new AppError('You can only cancel your own leave requests.', 403);
  }

  if (leave.status !== 'Pending') {
    throw new AppError('Only pending leave requests can be cancelled.', 400);
  }

  leave.status = 'Cancelled';
  await leave.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request cancelled',
    data: { leave },
  });
});

const deleteLeave = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid leave request ID', 400);
  }

  const leave = await Leave.findById(id);
  if (!leave) {
    throw new AppError('Leave request not found', 404);
  }

  const isOwner = String(leave.employee) === String(req.user._id);
  const isAdmin = req.user.role?.name === 'Admin';

  if (isAdmin && !isOwner) {
    await leave.deleteOne();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Leave request deleted',
    });
  }

  if (!isOwner) {
    throw new AppError('You can only cancel your own leave requests.', 403);
  }

  if (leave.status !== 'Pending') {
    if (isAdmin) {
      await leave.deleteOne();
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Leave request deleted',
      });
    }
    throw new AppError('Only pending leave requests can be cancelled.', 400);
  }

  leave.status = 'Cancelled';
  await leave.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request cancelled',
    data: { leave },
  });
});

module.exports = {
  buildLeaveSummaryForUser,
  getLeaveSummary,
  getMyLeaves,
  getTeamLeaves,
  applyLeave,
  approveLeave,
  rejectLeave,
  cancelLeave,
  deleteLeave,
};
