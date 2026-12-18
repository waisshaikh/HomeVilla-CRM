const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { resolveEffectivePermissions } = require('../config/permissions');
const userRepository = require('../repositories/user.repository');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token missing');
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await userRepository.findByIdWithRole(decoded.sub);

    if (!user || !user.isActive) {
      throw new ApiError(401, 'User account is inactive or not found');
    }

    const roleName = user.roleName;
    const permissions = resolveEffectivePermissions(
      roleName,
      user.role?.permissions,
      user.customPermissions
    );

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: roleName,
      permissions,
      employeeId: user.employeeId || null,
    };

    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Invalid or expired authentication token'));
    }
    return next(error);
  }
}

module.exports = { authenticate };
