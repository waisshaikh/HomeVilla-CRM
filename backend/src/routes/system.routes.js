const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const systemController = require('../controllers/system.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/rbac.middleware');
const { PERMISSIONS } = require('../config/permissions');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'homevilla-crm-backend',
    timestamp: new Date().toISOString(),
  });
});

router.get('/dashboard/overview', authenticate, requirePermission(PERMISSIONS.DASHBOARD_VIEW), dashboardController.getOverview);
router.get('/reports', authenticate, requirePermission(PERMISSIONS.REPORTS_VIEW), dashboardController.getReports);

router.get('/notifications', authenticate, systemController.listNotifications);
router.patch('/notifications/:id/read', authenticate, systemController.markNotificationRead);
router.post('/notifications/read-all', authenticate, systemController.markAllRead);

router.get('/audit-logs', authenticate, requirePermission(PERMISSIONS.SETTINGS_VIEW, PERMISSIONS.PROPERTIES_APPROVE), systemController.listAuditLogs);
router.get('/integrations', authenticate, requirePermission(PERMISSIONS.SETTINGS_VIEW), systemController.listIntegrations);
router.patch('/integrations/:key', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), systemController.updateIntegration);

router.post('/system/reset-demo', authenticate, requirePermission(PERMISSIONS.SETTINGS_MANAGE), systemController.resetDemoData);

module.exports = router;
