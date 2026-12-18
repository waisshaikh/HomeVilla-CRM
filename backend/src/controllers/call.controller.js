const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const callService = require('../services/call.service');
const dialerService = require('../services/dialer.service');
const callReportsService = require('../services/callReports.service');
const callIntelligenceAdapter = require('../services/callIntelligence.adapter');
const cloudTelephonyAdapter = require('../services/cloudTelephony.adapter');

// --- Phase 1 & 2: Calling & Activity Logging ---
const getTelephonyStatus = asyncHandler(async (_req, res) => {
  const [telephony, policy] = await Promise.all([
    cloudTelephonyAdapter.getConfig(),
    callIntelligenceAdapter.getPolicyStatus(),
  ]);
  return sendSuccess(res, { data: { telephony, policy } });
});

const initiateCall = asyncHandler(async (req, res) => {
  const result = await callService.initiateCall(req.params.leadId, req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: result.telephony.message,
    data: result,
  });
});

const logCallActivity = asyncHandler(async (req, res) => {
  const result = await callService.submitPostCallActivity(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: result.deduplicated
      ? 'Offline call entry already synced'
      : 'Call activity & follow-up saved',
    data: result,
  });
});

const syncOfflineCalls = asyncHandler(async (req, res) => {
  const entries = Array.isArray(req.body.entries) ? req.body.entries : [];
  const results = [];
  for (const entry of entries) {
    try {
      const saved = await callService.submitPostCallActivity(entry, req.user);
      results.push({ offlineClientId: entry.offlineClientId, success: true, callId: saved.callLog.id });
    } catch (err) {
      results.push({ offlineClientId: entry.offlineClientId, success: false, message: err.message });
    }
  }
  return sendSuccess(res, { message: 'Offline call queue processed', data: results });
});

const releaseLock = asyncHandler(async (req, res) => {
  const result = await callService.releaseCallLock(req.params.id, req.user);
  return sendSuccess(res, { message: 'Call lock released', data: result });
});

const listCalls = asyncHandler(async (req, res) => {
  const result = await callService.listCalls(req.query, req.user);
  return sendSuccess(res, { data: result.items, meta: result.meta });
});

const telephonyWebhook = asyncHandler(async (req, res) => {
  const result = await callService.handleTelephonyWebhook(
    req.params.provider,
    req.body,
    req.headers
  );
  return sendSuccess(res, { message: 'Telephony webhook processed', data: result });
});

// --- Follow-up Management ---
const listFollowUps = asyncHandler(async (req, res) => {
  const data = await callService.listFollowUps(req.query, req.user);
  return sendSuccess(res, { data });
});

const rescheduleFollowUp = asyncHandler(async (req, res) => {
  const updated = await callService.rescheduleFollowUp(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Follow-up rescheduled', data: updated });
});

const completeFollowUp = asyncHandler(async (req, res) => {
  const updated = await callService.completeFollowUp(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Follow-up marked completed', data: updated });
});

const escalateOverdueFollowUps = asyncHandler(async (req, res) => {
  const result = await callService.escalateOverdueFollowUps(req.user);
  return sendSuccess(res, {
    message: `Escalated ${result.escalatedCount} overdue follow-up(s)`,
    data: result,
  });
});

// --- Phase 3: Recordings & AI Intelligence ---
const syncRecording = asyncHandler(async (req, res) => {
  const updated = await callService.syncCallRecording(req.params.id, req.file, req.body, req.user);
  return sendSuccess(res, { message: 'Encrypted recording synced', data: updated });
});

const downloadRecording = asyncHandler(async (req, res) => {
  const { buffer, mimeType, filename } = await callService.downloadPrivateRecording(
    req.params.id,
    req.user
  );
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  return res.send(buffer);
});

const analyzeCallAi = asyncHandler(async (req, res) => {
  const updated = await callService.runAiIntelligence(req.params.id, req.user);
  return sendSuccess(res, { message: 'AI call analysis updated', data: updated });
});

const reviewCallAi = asyncHandler(async (req, res) => {
  const updated = await callService.reviewAiInsights(req.params.id, req.user);
  return sendSuccess(res, { message: 'AI call insights marked reviewed', data: updated });
});

// --- Phase 3: Power / Auto Dialer ---
const previewEligible = asyncHandler(async (req, res) => {
  const leads = await dialerService.previewEligibleLeads(req.query);
  return sendSuccess(res, { data: leads });
});

const listCampaigns = asyncHandler(async (_req, res) => {
  const campaigns = await dialerService.listCampaigns();
  return sendSuccess(res, { data: campaigns });
});

const createCampaign = asyncHandler(async (req, res) => {
  const campaign = await dialerService.createCampaign(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Dialer campaign created', data: campaign });
});

const transitionCampaign = asyncHandler(async (req, res) => {
  const updated = await dialerService.transitionCampaign(req.params.id, req.body.action, req.user);
  return sendSuccess(res, { message: `Campaign ${updated.status}`, data: updated });
});

const toggleAvailability = asyncHandler(async (req, res) => {
  const updated = await dialerService.toggleAgentAvailability(
    req.params.id,
    Boolean(req.body.available),
    req.user
  );
  return sendSuccess(res, { message: 'Agent availability updated', data: updated });
});

const dialNext = asyncHandler(async (req, res) => {
  const result = await dialerService.dialNextInQueue(req.params.id, req.user);
  return sendSuccess(res, { data: result });
});

// --- Telecaller Performance Dashboard ---
const getTelecallerPerformance = asyncHandler(async (req, res) => {
  const report = await callReportsService.getTelecallerDashboard(req.query);
  return sendSuccess(res, { data: report });
});

module.exports = {
  getTelephonyStatus,
  initiateCall,
  logCallActivity,
  syncOfflineCalls,
  releaseLock,
  listCalls,
  telephonyWebhook,
  listFollowUps,
  rescheduleFollowUp,
  completeFollowUp,
  escalateOverdueFollowUps,
  syncRecording,
  downloadRecording,
  analyzeCallAi,
  reviewCallAi,
  previewEligible,
  listCampaigns,
  createCampaign,
  transitionCampaign,
  toggleAvailability,
  dialNext,
  getTelecallerPerformance,
};
