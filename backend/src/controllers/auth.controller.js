const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const authService = require('../services/auth.service');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  return sendSuccess(res, { message: 'Signed in successfully', data: result });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  return sendSuccess(res, { data: user });
});

const listUsers = asyncHandler(async (_req, res) => {
  const users = await authService.listTeamUsers();
  return sendSuccess(res, { data: users });
});

const listRoles = asyncHandler(async (_req, res) => {
  const roles = await authService.listRoles();
  return sendSuccess(res, { data: roles });
});

const listPermissionCatalog = asyncHandler(async (_req, res) => {
  const catalog = authService.getPermissionCatalog();
  return sendSuccess(res, { data: catalog });
});

const updateRolePermissions = asyncHandler(async (req, res) => {
  const role = await authService.updateRolePermissions(req.params.id, req.body?.permissions, req.user);
  return sendSuccess(res, { message: 'Role permissions updated', data: role });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await authService.createTeamUser(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Team member created', data: user });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await authService.updateTeamUser(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Team member updated', data: user });
});

module.exports = {
  login,
  getMe,
  listUsers,
  listRoles,
  listPermissionCatalog,
  updateRolePermissions,
  createUser,
  updateUser,
};
