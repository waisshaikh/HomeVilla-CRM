const express = require('express');
const propertyController = require('../controllers/property.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/rbac.middleware');
const { requireFields } = require('../middlewares/validate.middleware');
const { uploadPublicImages } = require('../middlewares/upload.middleware');
const { PERMISSIONS } = require('../config/permissions');

const router = express.Router();

// Public property portal endpoints (strictly APPROVED + PUBLISHED only)
router.get('/public/properties', propertyController.listPublicProperties);
router.get('/public/properties/:slug', propertyController.getPublicProperty);

// Internal CRM & Field App endpoints
router.get(
  '/properties/sync-logs',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_PUBLISH, PERMISSIONS.SETTINGS_VIEW),
  propertyController.listSyncLogs
);
router.get('/properties', authenticate, requirePermission(PERMISSIONS.PROPERTIES_VIEW), propertyController.listProperties);
router.get('/properties/:id', authenticate, requirePermission(PERMISSIONS.PROPERTIES_VIEW), propertyController.getProperty);

router.post(
  '/properties',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_CREATE),
  uploadPublicImages.array('photos', 7),
  requireFields(['title', 'propertyType', 'listingType', 'locality', 'city']),
  propertyController.createProperty
);

router.post(
  '/properties/:id/images',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_CREATE, PERMISSIONS.PROPERTIES_UPDATE),
  uploadPublicImages.array('photos', 7),
  propertyController.uploadImages
);

router.patch(
  '/properties/:id',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_UPDATE),
  propertyController.updateProperty
);

router.post(
  '/properties/:id/submit',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_CREATE, PERMISSIONS.PROPERTIES_UPDATE),
  propertyController.submitProperty
);

router.post(
  '/properties/:id/approve',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_APPROVE),
  propertyController.approveProperty
);

router.post(
  '/properties/:id/reject',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_APPROVE),
  requireFields(['reason']),
  propertyController.rejectProperty
);

router.post(
  '/properties/:id/publish',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_PUBLISH),
  propertyController.publishProperty
);

router.post(
  '/properties/:id/unpublish',
  authenticate,
  requirePermission(PERMISSIONS.PROPERTIES_PUBLISH),
  propertyController.unpublishProperty
);

module.exports = router;
