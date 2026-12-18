const express = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission, requireRole } = require('../middlewares/rbac.middleware');
const { requireFields } = require('../middlewares/validate.middleware');
const { authLimiter } = require('../middlewares/rateLimit.middleware');
const { PERMISSIONS, ROLES } = require('../config/permissions');

const router = express.Router();

router.post('/auth/login', authLimiter, requireFields(['email', 'password']), authController.login);
router.get('/auth/me', authenticate, authController.getMe);

router.get('/permissions', authenticate, requirePermission(PERMISSIONS.ROLES_MANAGE), authController.listPermissionCatalog);
router.get('/roles', authenticate, requirePermission(PERMISSIONS.USERS_VIEW, PERMISSIONS.ROLES_MANAGE), authController.listRoles);
router.patch(
  '/roles/:id/permissions',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  requirePermission(PERMISSIONS.ROLES_MANAGE),
  requireFields(['permissions']),
  authController.updateRolePermissions
);
router.get('/users', authenticate, requirePermission(PERMISSIONS.USERS_VIEW, PERMISSIONS.LEADS_ASSIGN), authController.listUsers);
router.post(
  '/users',
  authenticate,
  requirePermission(PERMISSIONS.USERS_MANAGE),
  requireFields(['name', 'email', 'roleName']),
  authController.createUser
);
router.patch('/users/:id', authenticate, requirePermission(PERMISSIONS.USERS_MANAGE), authController.updateUser);

module.exports = router;



