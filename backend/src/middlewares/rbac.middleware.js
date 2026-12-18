const ApiError = require('../utils/ApiError');

/**
 * Checks if authenticated user has at least one of the required permissions.
 */
function requirePermission(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }

    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }

    const userPerms = new Set(req.user.permissions || []);
    const hasAccess = requiredPermissions.some((perm) => userPerms.has(perm));

    if (!hasAccess) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action', {
          requiredPermissions,
        })
      );
    }

    return next();
  };
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'Insufficient role privileges'));
    }

    return next();
  };
}

module.exports = {
  requirePermission,
  requireRole,
};
