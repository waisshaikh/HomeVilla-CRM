const express = require('express');
const callController = require('../controllers/call.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/rbac.middleware');
const { requireFields } = require('../middlewares/validate.middleware');
const { uploadPrivateAudio } = require('../middlewares/upload.middleware');
const { PERMISSIONS } = require('../config/permissions');

const router = express.Router();

// Vendor-neutral Cloud Telephony Webhook (verified by provider secret when configured)
router.post('/telephony/webhooks/:provider', callController.telephonyWebhook);

// Calling & Call Activity
router.get('/calls/status', authenticate, callController.getTelephonyStatus);
router.get(
  '/calls',
  authenticate,
  requirePermission(PERMISSIONS.CALLS_VIEW_ALL, PERMISSIONS.CALLS_VIEW_ASSIGNED),
  callController.listCalls
);
router.post(
  '/calls/initiate/:leadId',
  authenticate,
  requirePermission(PERMISSIONS.CALLS_MAKE),
  callController.initiateCall
);
router.post(
  '/calls/log',
  authenticate,
  requirePermission(PERMISSIONS.CALLS_MAKE, PERMISSIONS.LEADS_UPDATE),
  requireFields(['outcome', 'nextAction']),
  callController.logCallActivity
);
router.post(
  '/calls/offline-sync',
  authenticate,
  requirePermission(PERMISSIONS.CALLS_MAKE, PERMISSIONS.LEADS_UPDATE),
  callController.syncOfflineCalls
);
router.post(
  '/calls/:id/release-lock',
  authenticate,
  requirePermission(PERMISSIONS.CALLS_MAKE, PERMISSIONS.LEADS_UPDATE),
  callController.releaseLock
);

// Recordings & AI Intelligence (Phase 3)
router.post(
  '/calls/:id/recording',
  authenticate,
  requirePermission(PERMISSIONS.CALLS_RECORDING_MANAGE, PERMISSIONS.CALLS_MAKE),
  uploadPrivateAudio.single('audio'),
  callController.syncRecording
);
router.get(
  '/calls/:id/recording',
  authenticate,
  requirePermission(PERMISSIONS.CALLS_RECORDING_VIEW),
  callController.downloadRecording
);
router.post(
  '/calls/:id/ai-analyze',
  authenticate,
  requirePermission(PERMISSIONS.AI_REVIEW, PERMISSIONS.CALL_REPORTS_VIEW),
  callController.analyzeCallAi
);
router.post(
  '/calls/:id/ai-review',
  authenticate,
  requirePermission(PERMISSIONS.AI_REVIEW),
  callController.reviewCallAi
);

// Follow-up Management
router.get(
  '/follow-ups',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_VIEW_ALL, PERMISSIONS.LEADS_VIEW_ASSIGNED, PERMISSIONS.TASKS_VIEW),
  callController.listFollowUps
);
router.patch(
  '/follow-ups/:id/reschedule',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_UPDATE, PERMISSIONS.TASKS_MANAGE),
  requireFields(['scheduledAt']),
  callController.rescheduleFollowUp
);
router.patch(
  '/follow-ups/:id/complete',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_UPDATE, PERMISSIONS.TASKS_MANAGE),
  callController.completeFollowUp
);
router.post(
  '/follow-ups/escalate-overdue',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.SETTINGS_MANAGE),
  callController.escalateOverdueFollowUps
);

// Power / Auto Dialer (Phase 3)
router.get(
  '/dialer/eligible-leads',
  authenticate,
  requirePermission(PERMISSIONS.DIALER_MANAGE),
  callController.previewEligible
);
router.get(
  '/dialer/campaigns',
  authenticate,
  requirePermission(PERMISSIONS.DIALER_MANAGE, PERMISSIONS.DIALER_PARTICIPATE),
  callController.listCampaigns
);
router.post(
  '/dialer/campaigns',
  authenticate,
  requirePermission(PERMISSIONS.DIALER_MANAGE),
  requireFields(['name']),
  callController.createCampaign
);
router.post(
  '/dialer/campaigns/:id/transition',
  authenticate,
  requirePermission(PERMISSIONS.DIALER_MANAGE),
  requireFields(['action']),
  callController.transitionCampaign
);
router.post(
  '/dialer/campaigns/:id/availability',
  authenticate,
  requirePermission(PERMISSIONS.DIALER_PARTICIPATE, PERMISSIONS.DIALER_MANAGE),
  callController.toggleAvailability
);
router.post(
  '/dialer/campaigns/:id/dial-next',
  authenticate,
  requirePermission(PERMISSIONS.DIALER_PARTICIPATE, PERMISSIONS.DIALER_MANAGE),
  callController.dialNext
);

// Telecaller Performance Dashboard
router.get(
  '/reports/telecaller-performance',
  authenticate,
  requirePermission(PERMISSIONS.CALL_REPORTS_VIEW, PERMISSIONS.REPORTS_VIEW),
  callController.getTelecallerPerformance
);

module.exports = router;

