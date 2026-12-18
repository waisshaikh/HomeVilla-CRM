const ApiError = require('../utils/ApiError');
const { generateCode } = require('../utils/helpers');
const callRepository = require('../repositories/call.repository');
const leadRepository = require('../repositories/lead.repository');
const systemService = require('./system.service');
const callService = require('./call.service');

/**
 * Phase 3: Admin-controlled Power / Auto Dialer Service.
 * Prevents simultaneous dialing, excludes opted-out/invalid/duplicate leads,
 * and enforces calling hours, daily limits, lead attempt limits, and budget caps.
 */
class DialerService {
  isWithinCallingHours(campaign) {
    if (!campaign.quietHoursEnabled) return true;
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const [sh, sm] = String(campaign.callingHoursStart || '09:30').split(':').map(Number);
    const [eh, em] = String(campaign.callingHoursEnd || '19:30').split(':').map(Number);
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    return currentMinutes >= startMins && currentMinutes <= endMins;
  }

  async previewEligibleLeads({ limit = 50, leadAttemptLimit = 5, retryIntervalMinutes = 180 } = {}) {
    const result = await leadRepository.listLeads(
      {
        doNotCall: { $ne: true },
        invalidNumber: { $ne: true },
        isPotentialDuplicate: { $ne: true },
        status: { $nin: ['BOOKED', 'LOST'] },
        'activeCallLock.lockedBy': null,
      },
      { limit }
    );

    const retryCutoff = Date.now() - retryIntervalMinutes * 60 * 1000;
    const eligible = result.items.filter((lead) => {
      if ((lead.callAttemptsCount || 0) >= leadAttemptLimit) return false;
      if (lead.lastContactedAt && new Date(lead.lastContactedAt).getTime() > retryCutoff) {
        return false;
      }
      return true;
    });

    return eligible;
  }

  async listCampaigns() {
    return callRepository.listCampaigns();
  }

  async createCampaign(payload, actor) {
    const eligible = await this.previewEligibleLeads({
      limit: Number(payload.queueSize) || 50,
      leadAttemptLimit: Number(payload.leadAttemptLimit) || 5,
      retryIntervalMinutes: Number(payload.retryIntervalMinutes) || 180,
    });

    const queueLeadIds = Array.isArray(payload.queueLeadIds) && payload.queueLeadIds.length
      ? payload.queueLeadIds
      : eligible.map((l) => l.id);

    const campaign = await callRepository.createCampaign({
      campaignCode: generateCode('HV-DIAL'),
      name: payload.name,
      createdBy: actor.id,
      assignedAgents: payload.assignedAgents || [actor.id],
      availableAgents: payload.assignedAgents || [actor.id],
      queueLeadIds,
      dailyCallingLimit: Number(payload.dailyCallingLimit) || 120,
      leadAttemptLimit: Number(payload.leadAttemptLimit) || 5,
      retryIntervalMinutes: Number(payload.retryIntervalMinutes) || 180,
      callingHoursStart: payload.callingHoursStart || '09:30',
      callingHoursEnd: payload.callingHoursEnd || '19:30',
      quietHoursEnabled: payload.quietHoursEnabled !== false,
      callerIdNumber: payload.callerIdNumber || '+91 22 4001 9900',
      language: payload.language || 'English / Hindi',
      scriptText: payload.scriptText || undefined,
      budgetLimitINR: Number(payload.budgetLimitINR) || 5000,
      branch: payload.branch || 'All Branches',
    });

    await systemService.recordAudit({
      actor,
      action: 'DIALER_CAMPAIGN_CREATED',
      entityType: 'DialerCampaign',
      entityId: campaign.id,
      summary: `${actor.name} created Power Dialer campaign ${campaign.campaignCode} (${queueLeadIds.length} eligible leads)`,
    });

    return campaign;
  }

  async transitionCampaign(id, action, actor) {
    const campaign = await callRepository.findCampaignById(id);
    if (!campaign) throw new ApiError(404, 'Dialer campaign not found');

    const map = {
      START: { status: 'RUNNING', startedAt: new Date() },
      PAUSE: { status: 'PAUSED', pausedAt: new Date() },
      RESUME: { status: 'RUNNING' },
      STOP: { status: 'STOPPED', stoppedAt: new Date() },
    };

    const patch = map[String(action).toUpperCase()];
    if (!patch) throw new ApiError(400, 'Invalid dialer action (START, PAUSE, RESUME, STOP)');

    const updated = await callRepository.updateCampaign(id, patch);

    await systemService.recordAudit({
      actor,
      action: `DIALER_${String(action).toUpperCase()}`,
      entityType: 'DialerCampaign',
      entityId: id,
      summary: `${actor.name} set campaign ${campaign.campaignCode} to ${updated.status}`,
    });

    return updated;
  }

  async toggleAgentAvailability(campaignId, available, actor) {
    const campaign = await callRepository.findCampaignById(campaignId);
    if (!campaign) throw new ApiError(404, 'Dialer campaign not found');

    const currentIds = new Set((campaign.availableAgents || []).map((a) => String(a.id || a)));
    if (available) currentIds.add(String(actor.id));
    else currentIds.delete(String(actor.id));

    return callRepository.updateCampaign(campaignId, {
      availableAgents: Array.from(currentIds),
    });
  }

  async dialNextInQueue(campaignId, actor) {
    const campaign = await callRepository.findCampaignById(campaignId);
    if (!campaign) throw new ApiError(404, 'Dialer campaign not found');
    if (campaign.status !== 'RUNNING') {
      throw new ApiError(400, `Campaign is ${campaign.status}. Start or resume the campaign first.`);
    }
    if (!this.isWithinCallingHours(campaign)) {
      throw new ApiError(
        400,
        `Quiet hours guardrail active. Allowed calling window: ${campaign.callingHoursStart} – ${campaign.callingHoursEnd}`
      );
    }
    if ((campaign.budgetUsedINR || 0) >= (campaign.budgetLimitINR || 5000)) {
      throw new ApiError(400, 'Campaign budget cap reached');
    }

    const callsToday = await callRepository.countAgentCallsToday(actor.id);
    if (callsToday >= campaign.dailyCallingLimit) {
      throw new ApiError(400, `Daily calling limit (${campaign.dailyCallingLimit}) reached for agent`);
    }

    const queue = campaign.queueLeadIds || [];
    let idx = campaign.currentIndex || 0;
    let selectedLead = null;

    while (idx < queue.length) {
      const candidateId = queue[idx];
      const lead = await leadRepository.findByIdDetailed(candidateId);
      idx += 1;

      if (!lead) continue;
      if (lead.doNotCall || lead.invalidNumber || lead.isPotentialDuplicate) continue;
      if (['BOOKED', 'LOST'].includes(lead.status)) continue;
      if ((lead.callAttemptsCount || 0) >= campaign.leadAttemptLimit) continue;
      if (lead.activeCallLock?.lockedBy) continue;

      selectedLead = lead;
      break;
    }

    if (!selectedLead) {
      await callRepository.updateCampaign(campaignId, {
        currentIndex: idx,
        status: 'COMPLETED',
      });
      return { completed: true, message: 'No more eligible leads remaining in queue.' };
    }

    const initiated = await callService.initiateCall(
      selectedLead.id,
      { campaignId: campaign.id, callerId: campaign.callerIdNumber },
      actor
    );

    await callRepository.updateCampaign(campaignId, {
      currentIndex: idx,
      totalDialed: (campaign.totalDialed || 0) + 1,
      budgetUsedINR: (campaign.budgetUsedINR || 0) + 2, // Estimated ₹2/attempt telemetry meter
    });

    return {
      completed: false,
      campaignStatus: 'RUNNING',
      lead: callService.applyLeadPhoneMasking(selectedLead, actor),
      callSession: initiated,
      scriptText: String(campaign.scriptText || '').replace('{agentName}', actor.name),
    };
  }
}

module.exports = new DialerService();
