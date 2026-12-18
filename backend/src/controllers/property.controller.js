const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const propertyService = require('../services/property.service');

const listProperties = asyncHandler(async (req, res) => {
  const result = await propertyService.listCrmProperties(req.query, req.user);
  return sendSuccess(res, { data: result.items, meta: result.meta });
});

const listPublicProperties = asyncHandler(async (req, res) => {
  const result = await propertyService.listPublicProperties(req.query);
  return sendSuccess(res, { data: result.items, meta: result.meta });
});

const getProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.getPropertyByIdOrSlug(req.params.id, {
    publicOnly: false,
    actor: req.user,
  });
  return sendSuccess(res, { data: property });
});

const getPublicProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.getPropertyByIdOrSlug(req.params.slug, { publicOnly: true });
  return sendSuccess(res, { data: property });
});

const createProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.createProperty(req.body, req.files || [], req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message:
      property.approvalStatus === 'PENDING_APPROVAL'
        ? 'Property submitted for admin approval'
        : 'Property draft saved',
    data: property,
  });
});

const uploadImages = asyncHandler(async (req, res) => {
  const images = await propertyService.attachUploadedFiles(req.params.id, req.files || [], req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Photos uploaded', data: images });
});

const updateProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.updateProperty(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Property updated', data: property });
});

const submitProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.submitForApproval(req.params.id, req.user);
  return sendSuccess(res, { message: 'Property submitted for approval', data: property });
});

const approveProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.approveProperty(req.params.id, req.user, req.body?.note);
  return sendSuccess(res, { message: 'Property approved', data: property });
});

const rejectProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.rejectProperty(req.params.id, req.body?.reason, req.user, {
    isEditRequest: Boolean(req.body?.isEditRequest),
  });
  return sendSuccess(res, {
    message: req.body?.isEditRequest ? 'Edit request sent to submitter' : 'Property rejected',
    data: property,
  });
});

const publishProperty = asyncHandler(async (req, res) => {
  const result = await propertyService.publishToWebsite(req.params.id, req.user);
  return sendSuccess(res, {
    message: result.syncResult.message,
    data: result.property,
  });
});

const unpublishProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.unpublishFromWebsite(req.params.id, req.user);
  return sendSuccess(res, { message: 'Property unpublished from website', data: property });
});

const listSyncLogs = asyncHandler(async (req, res) => {
  const logs = await propertyService.listSyncLogs(req.query.propertyId || null);
  return sendSuccess(res, { data: logs });
});

module.exports = {
  listProperties,
  listPublicProperties,
  getProperty,
  getPublicProperty,
  createProperty,
  uploadImages,
  updateProperty,
  submitProperty,
  approveProperty,
  rejectProperty,
  publishProperty,
  unpublishProperty,
  listSyncLogs,
};
