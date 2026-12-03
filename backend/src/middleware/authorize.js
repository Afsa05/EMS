const AppError = require('../utils/appError');

/**
 * Checks whether req.user.role grants the requested action on the module.
 * Permissions are always read from the database-populated role on req.user.
 */
const authorize = (moduleName, action = 'view') => (req, _res, next) => {
  const permissions = req.user?.role?.permissions || [];
  const modulePerm = permissions.find((p) => p.module === moduleName);

  if (!modulePerm || !modulePerm[action]) {
    return next(
      new AppError(
        `Forbidden: You do not have permission to ${action} ${moduleName}.`,
        403,
        null,
        'FORBIDDEN'
      )
    );
  }

  return next();
};

module.exports = authorize;
