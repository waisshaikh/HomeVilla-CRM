const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const leadService = require('../services/lead.service');
const operationsService = require('../services/operations.service');

const listLeads = asyncHandler(async (req, res) => {
  const result = await leadService.listLeads(req.query, req.user);
  return sendSuccess(res, { data: result.items, meta: result.meta });
});

const getLead = asyncHandler(async (req, res) => {
  const lead = await leadService.getLeadById(req.params.id, req.user);
  return sendSuccess(res, { data: lead });
});

const createLead = asyncHandler(async (req, res) => {
  const result = await leadService.createLead(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: result.duplicateDetected
      ? 'Lead created (potential duplicate flagged)'
      : 'Lead created',
    data: result.lead,
    meta: { duplicateDetected: result.duplicateDetected, existingLeadId: result.existingLeadId },
  });
});

const submitWebsiteEnquiry = asyncHandler(async (req, res) => {
  const result = await leadService.handleWebsiteEnquiry(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: result.message,
    data: {
      mode: result.mode,
      leadCode: result.lead.leadCode,
      leadId: result.lead.id,
      status: result.lead.status,
      source: result.lead.source,
    },
  });
});

const updateLead = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLead(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Lead updated', data: lead });
});

const updateLeadStatus = asyncHandler(async (req, res) => {
  const lead = await leadService.updateStatus(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Lead status updated', data: lead });
});

const assignLead = asyncHandler(async (req, res) => {
  const lead = await leadService.assignLead(req.params.id, req.body.assignedEmployee, req.user);
  return sendSuccess(res, { message: 'Lead assigned', data: lead });
});

const addLeadNote = asyncHandler(async (req, res) => {
  const activity = await leadService.addNote(req.params.id, req.body.note, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Note added', data: activity });
});

const scheduleFollowUp = asyncHandler(async (req, res) => {
  const followUp = await leadService.scheduleFollowUp(req.params.id, req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Follow-up scheduled', data: followUp });
});

const generateAiDraft = asyncHandler(async (req, res) => {
  const lead = await operationsService.generateReviewableLeadSummary(req.params.id, req.user);
  return sendSuccess(res, {
    message: 'Reviewable AI summary draft generated (offline stub)',
    data: lead,
  });
});

module.exports = {
  listLeads,
  getLead,
  createLead,
  submitWebsiteEnquiry,
  updateLead,
  updateLeadStatus,
  assignLead,
  addLeadNote,
  scheduleFollowUp,
  generateAiDraft,
};
