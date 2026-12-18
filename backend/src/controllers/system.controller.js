const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const systemService = require('../services/system.service');
const authService = require('../services/auth.service');
const userRepository = require('../repositories/user.repository');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { seedDatabase } = require('../database/seed');

const listNotifications = asyncHandler(async (req, res) => {
  const notifications = await systemService.getNotificationsForUser(req.user);
  return sendSuccess(res, { data: notifications });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const item = await systemService.markNotificationRead(req.params.id, req.user.id);
  return sendSuccess(res, { message: 'Notification marked as read', data: item });
});

const markAllRead = asyncHandler(async (req, res) => {
  await systemService.markAllNotificationsRead(req.user);
  return sendSuccess(res, { message: 'All notifications marked as read' });
});

const listAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await systemService.listAuditLogs();
  return sendSuccess(res, { data: logs });
});

const listIntegrations = asyncHandler(async (_req, res) => {
  const integrations = await systemService.listIntegrations();
  return sendSuccess(res, { data: integrations });
});

const updateIntegration = asyncHandler(async (req, res) => {
  const updated = await systemService.updateIntegration(req.params.key, req.body);
  return sendSuccess(res, { message: 'Integration configuration updated', data: updated });
});

const resetDemoData = asyncHandler(async (req, res) => {
  if (env.nodeEnv === 'production' || !env.enableDemoReset) {
    throw new ApiError(403, 'Demo reset is disabled in this environment');
  }
  const summary = await seedDatabase({ reset: true });
  let freshSession = null;
  if (req.user?.email) {
    const recreated = await userRepository.findOne({ email: req.user.email });
    if (recreated) {
      const safeUser = await authService.getCurrentUser(recreated.id);
      const token = authService.signToken(safeUser);
      freshSession = { token, user: safeUser };
    }
  }
  return sendSuccess(res, {
    message: 'Demo data reset successfully',
    data: { summary, ...freshSession },
  });
});

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllRead,
  listAuditLogs,
  listIntegrations,
  updateIntegration,
  resetDemoData,
};
