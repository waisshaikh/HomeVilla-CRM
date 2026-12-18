const express = require('express');
const leadController = require('../controllers/lead.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/rbac.middleware');
const { requireFields } = require('../middlewares/validate.middleware');
const { websiteEnquiryLimiter } = require('../middlewares/rateLimit.middleware');
const { PERMISSIONS } = require('../config/permissions');

const router = express.Router();

// Public Website Enquiry Endpoint (Rate-limited)
router.post(
  '/leads/website-enquiry',
  websiteEnquiryLimiter,
  requireFields(['customerName', 'phone']),
  leadController.submitWebsiteEnquiry
);

router.get(
  '/leads',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_VIEW_ALL, PERMISSIONS.LEADS_VIEW_ASSIGNED),
  leadController.listLeads
);

router.post(
  '/leads',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_CREATE),
  requireFields(['customerName', 'phone']),
  leadController.createLead
);

router.get(
  '/leads/:id',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_VIEW_ALL, PERMISSIONS.LEADS_VIEW_ASSIGNED),
  leadController.getLead
);

router.patch(
  '/leads/:id',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_UPDATE),
  leadController.updateLead
);

router.patch(
  '/leads/:id/status',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_UPDATE),
  requireFields(['status']),
  leadController.updateLeadStatus
);

router.post(
  '/leads/:id/assign',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_ASSIGN),
  requireFields(['assignedEmployee']),
  leadController.assignLead
);

router.post(
  '/leads/:id/notes',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_UPDATE),
  requireFields(['note']),
  leadController.addLeadNote
);

router.post(
  '/leads/:id/follow-ups',
  authenticate,
  requirePermission(PERMISSIONS.LEADS_UPDATE),
  requireFields(['scheduledAt']),
  leadController.scheduleFollowUp
);

router.post(
  '/leads/:id/ai-summary',
  authenticate,
  requirePermission(PERMISSIONS.AI_REVIEW, PERMISSIONS.LEADS_UPDATE),
  leadController.generateAiDraft
);

module.exports = router;

