const ApiError = require('../utils/ApiError');
const { generateCode } = require('../utils/helpers');
const { PERMISSIONS, ROLES } = require('../config/permissions');
const callRepository = require('../repositories/call.repository');
const leadRepository = require('../repositories/lead.repository');
const { taskRepo } = require('../repositories/crm.repository');
const systemService = require('./system.service');
const cloudTelephonyAdapter = require('./cloudTelephony.adapter');
const callIntelligenceAdapter = require('./callIntelligence.adapter');
const { readDecryptedRecording } = require('../utils/cryptoStorage');

const OPEN_TERMINAL_STATUSES = new Set(['BOOKED', 'LOST']);

class CallService {
  canUnmaskPhone(actor) {
    if (!actor) return false;
    if (actor.role === ROLES.SUPER_ADMIN) return true;
    return (actor.permissions || []).includes(PERMISSIONS.CALLS_UNMASK_PHONE);
  }

  maskPhone(phone = '') {
    const str = String(phone || '').trim();
    if (!str) return '';
    const digits = str.replace(/\D/g, '');
    if (digits.length <= 4) return '••••';
    const last4 = digits.slice(-4);
    const prefix = str.startsWith('+') ? `${str.split(' ')[0]} ` : '';
    return `${prefix}••••• ${last4}`;
  }

  applyLeadPhoneMasking(lead, actor) {
    if (!lead) return lead;
    const unmasked = this.canUnmaskPhone(actor);
    return {
      ...lead,
      phoneMasked: this.maskPhone(lead.phone),
      phone: unmasked ? lead.phone : this.maskPhone(lead.phone),
      isPhoneMasked: !unmasked,
    };
  }

  async assertLeadAccess(leadId, actor) {
    const lead = await leadRepository.findByIdDetailed(leadId);
    if (!lead) throw new ApiError(404, 'Lead not found');

    const canViewAll =
      actor.role === ROLES.SUPER_ADMIN ||
      (actor.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);

    const assignedId = String(lead.assignedEmployee?.id || lead.assignedEmployee || '');
    if (!canViewAll && assignedId !== String(actor.id)) {
      throw new ApiError(403, 'You can only call or log calls for leads assigned to you');
    }
    return lead;
  }

  /**
   * Click-to-Call initiation with simultaneous-call lock, DNC check, and virtual caller ID.
   */
  async initiateCall(leadId, payload = {}, actor) {
    const lead = await this.assertLeadAccess(leadId, actor);

    if (lead.doNotCall) {
      throw new ApiError(400, 'Customer has opted out (Do Not Call). Calling is blocked.');
    }
    if (lead.invalidNumber) {
      throw new ApiError(400, 'Lead phone number is marked invalid.');
    }

    const callCode = generateCode('HV-CALL');
    const locked = await callRepository.acquireLeadCallLock(lead.id, actor.id, callCode);
    if (!locked) {
      throw new ApiError(409, 'Another agent is currently on an active call with this lead.');
    }

    try {
      const dispatch = await cloudTelephonyAdapter.initiateCall({
        agentPhone: actor.phone || '',
        customerPhone: lead.phone,
        leadCode: lead.leadCode,
        callerId: payload.callerId,
      });

      const callLog = await callRepository.createCall({
        callCode,
        lead: lead.id,
        agent: actor.id,
        property: payload.propertyId || lead.interestedProperty?.id || null,
        project: payload.projectId || null,
        campaign: payload.campaignId || null,
        direction: 'OUTBOUND',
        callMode: payload.campaignId ? 'POWER_DIALER' : dispatch.callMode,
        status: dispatch.status,
        outcome: 'PENDING',
        verificationStatus: 'MANUAL_UNVERIFIED',
        providerName: dispatch.providerName,
        providerCallId: dispatch.providerCallId,
        virtualCallerId: dispatch.virtualCallerId,
        startedAt: new Date(),
      });

      await systemService.recordAudit({
        actor,
        action: 'CALL_INITIATED',
        entityType: 'CallLog',
        entityId: callLog.id,
        summary: `${actor.name} initiated outbound call ${callCode} to ${lead.leadCode} (${dispatch.providerName})`,
      });

      const canUnmask = this.canUnmaskPhone(actor);
      return {
        callLog: {
          ...callLog,
          lead: this.applyLeadPhoneMasking(callLog.lead, actor),
        },
        telephony: {
          providerName: dispatch.providerName,
          virtualCallerId: dispatch.virtualCallerId,
          providerConfirmed: false,
          message: dispatch.message,
          dialNumber: canUnmask ? lead.phone : null,
        },
      };
    } catch (err) {
      await callRepository.releaseLeadCallLock(lead.id);
      throw err;
    }
  }

  /**
   * Post-Call Activity submission (supports initiated calls AND offline/manual sync).
   */
  async submitPostCallActivity(payload, actor) {
    if (payload.offlineClientId) {
      const existingOffline = await callRepository.findByOfflineClientId(payload.offlineClientId);
      if (existingOffline) {
        return { callLog: existingOffline, deduplicated: true };
      }
    }

    let existingCall = null;
    if (payload.callId) {
      existingCall = await callRepository.findCallById(payload.callId);
      if (!existingCall) throw new ApiError(404, 'Call session not found');
    }

    const leadId = payload.leadId || existingCall?.lead?.id || existingCall?.lead;
    if (!leadId) throw new ApiError(400, 'leadId is required');
    const lead = await this.assertLeadAccess(leadId, actor);

    const outcome = String(payload.outcome || '').toUpperCase();
    const validOutcomes = ['CONNECTED', 'NO_ANSWER', 'BUSY', 'WRONG_NUMBER', 'INTERESTED', 'NOT_INTERESTED'];
    if (!validOutcomes.includes(outcome)) {
      throw new ApiError(400, `Invalid call outcome. Must be one of: ${validOutcomes.join(', ')}`);
    }

    const nextAction = String(payload.nextAction || '').toUpperCase();
    const validNextActions = ['CALL_BACK', 'SHARE_PROPERTY', 'ARRANGE_SITE_VISIT', 'SEND_WHATSAPP', 'CLOSE_LEAD'];
    if (!validNextActions.includes(nextAction)) {
      throw new ApiError(400, 'A valid next action is required after every call');
    }

    const isClosingLead =
      nextAction === 'CLOSE_LEAD' ||
      outcome === 'WRONG_NUMBER' ||
      OPEN_TERMINAL_STATUSES.has(String(payload.leadStatus || '').toUpperCase());

    let nextFollowUpDate = null;
    if (!isClosingLead) {
      if (!payload.nextFollowUpAt) {
        throw new ApiError(400, 'Next follow-up date & time are required for every open lead');
      }
      nextFollowUpDate = new Date(payload.nextFollowUpAt);
      if (Number.isNaN(nextFollowUpDate.getTime())) {
        throw new ApiError(400, 'Invalid follow-up date & time');
      }
    }

    // Never mark a call PROVIDER_CONFIRMED unless already confirmed by provider webhook
    const isProviderConfirmed = existingCall?.verificationStatus === 'PROVIDER_CONFIRMED';
    const verificationStatus = isProviderConfirmed ? 'PROVIDER_CONFIRMED' : 'MANUAL_UNVERIFIED';

    const statusFromOutcome =
      outcome === 'NO_ANSWER'
        ? 'NO_ANSWER'
        : outcome === 'BUSY'
          ? 'BUSY'
          : outcome === 'WRONG_NUMBER'
            ? 'FAILED'
            : 'COMPLETED';

    const durationSeconds = isProviderConfirmed && existingCall.durationSeconds > 0
      ? existingCall.durationSeconds
      : Math.max(0, Number(payload.durationSeconds) || 0);

    const callPatch = {
      lead: lead.id,
      agent: existingCall?.agent?.id || actor.id,
      property: payload.propertyId || existingCall?.property?.id || lead.interestedProperty?.id || null,
      project: payload.projectId || existingCall?.project?.id || null,
      campaign: payload.campaignId || existingCall?.campaign?.id || null,
      direction: String(payload.direction || existingCall?.direction || 'OUTBOUND').toUpperCase(),
      callMode: existingCall?.callMode || (payload.campaignId ? 'POWER_DIALER' : 'MANUAL_DEVICE'),
      status: statusFromOutcome,
      outcome,
      verificationStatus,
      endedAt: payload.endedAt ? new Date(payload.endedAt) : new Date(),
      durationSeconds,
      customerRequirements: String(payload.customerRequirements || '').trim(),
      summary: String(payload.summary || '').trim(),
      nextAction,
      nextFollowUpAt: nextFollowUpDate,
      ...(payload.offlineClientId ? { offlineClientId: payload.offlineClientId, syncedFromOffline: true } : {}),
    };

    let savedCall;
    if (existingCall) {
      savedCall = await callRepository.updateCall(existingCall.id, callPatch);
    } else {
      savedCall = await callRepository.createCall({
        callCode: generateCode('HV-CALL'),
        startedAt: payload.startedAt ? new Date(payload.startedAt) : new Date(),
        providerName: 'NOT_CONFIGURED',
        ...callPatch,
      });
    }

    await callRepository.releaseLeadCallLock(lead.id);

    // Update canonical Lead record
    const leadUpdates = {
      lastContactedAt: new Date(),
      callAttemptsCount: (lead.callAttemptsCount || 0) + (existingCall ? 0 : 1),
      nextAction: isClosingLead ? 'CLOSE_LEAD' : nextAction,
      ...(nextFollowUpDate ? { nextFollowUpAt: nextFollowUpDate } : {}),
    };
    if (isProviderConfirmed && ['CONNECTED', 'INTERESTED', 'NOT_INTERESTED'].includes(outcome)) {
      leadUpdates.connectedCallsCount = (lead.connectedCallsCount || 0) + 1;
    }
    if (outcome === 'WRONG_NUMBER') {
      leadUpdates.invalidNumber = true;
    }
    if (outcome === 'NOT_INTERESTED' && nextAction === 'CLOSE_LEAD') {
      leadUpdates.status = 'LOST';
    } else if (payload.leadStatus) {
      leadUpdates.status = String(payload.leadStatus).toUpperCase();
    } else if (lead.status === 'NEW' && ['CONNECTED', 'INTERESTED'].includes(outcome)) {
      leadUpdates.status = 'CONTACTED';
    }
    if (outcome === 'INTERESTED') {
      leadUpdates.temperature = 'HOT';
      if (lead.status === 'NEW' || lead.status === 'CONTACTED') {
        leadUpdates.status = 'QUALIFIED';
      }
    }

    await leadRepository.updateLead(lead.id, leadUpdates);

    // Canonical LeadActivity timeline entry
    const verificationBadge =
      verificationStatus === 'PROVIDER_CONFIRMED' ? 'Provider Confirmed' : 'Manual / Unverified';
    await leadRepository.createActivity({
      lead: lead.id,
      property: savedCall.property?.id || null,
      actor: actor.id,
      activityType: 'CALL_LOGGED',
      title: `${savedCall.direction} Call — ${outcome} (${verificationBadge})`,
      description:
        `${savedCall.summary || 'Call activity recorded'}` +
        (savedCall.customerRequirements ? ` | Req: ${savedCall.customerRequirements}` : '') +
        ` | Next: ${nextAction}` +
        (nextFollowUpDate ? ` on ${nextFollowUpDate.toLocaleString()}` : ''),
      metadata: {
        callId: savedCall.id,
        callCode: savedCall.callCode,
        outcome,
        verificationStatus,
        durationSeconds,
        nextAction,
        providerCallId: savedCall.providerCallId || '',
      },
    });

    // Automatically create FollowUp + Task for open leads
    let followUp = null;
    let task = null;
    if (!isClosingLead && nextFollowUpDate) {
      const channelMap = {
        CALL_BACK: 'CALL',
        SHARE_PROPERTY: 'WHATSAPP',
        ARRANGE_SITE_VISIT: 'SITE_VISIT',
        SEND_WHATSAPP: 'WHATSAPP',
      };
      followUp = await leadRepository.createFollowUp({
        lead: lead.id,
        callLog: savedCall.id,
        assignedTo: lead.assignedEmployee?.id || actor.id,
        createdBy: actor.id,
        channel: channelMap[nextAction] || 'CALL',
        nextAction,
        scheduledAt: nextFollowUpDate,
        outcome: savedCall.summary || `${nextAction} scheduled after call`,
      });

      task = await taskRepo.create({
        title: `${nextAction.replace(/_/g, ' ')}: ${lead.customerName} (${lead.leadCode})`,
        description: savedCall.customerRequirements || savedCall.summary || 'Auto-created from call outcome',
        assignedTo: lead.assignedEmployee?.id || actor.id,
        createdBy: actor.id,
        relatedLead: lead.id,
        relatedProperty: savedCall.property?.id || null,
        priority: outcome === 'INTERESTED' ? 'HIGH' : 'MEDIUM',
        dueDate: nextFollowUpDate,
      });

      await systemService.notify({
        recipient: lead.assignedEmployee?.id || actor.id,
        type: 'CALL_FOLLOWUP_DUE',
        title: 'Follow-up Scheduled from Call',
        message: `${nextAction.replace(/_/g, ' ')} with ${lead.customerName} on ${nextFollowUpDate.toLocaleString()}.`,
        linkPath: '/admin/follow-ups',
        relatedEntityType: 'FollowUp',
        relatedEntityId: followUp.id,
      });
    }

    await systemService.recordAudit({
      actor,
      action: 'CALL_ACTIVITY_LOGGED',
      entityType: 'CallLog',
      entityId: savedCall.id,
      summary: `${actor.name} logged ${verificationBadge} call ${savedCall.callCode} (${outcome}) for ${lead.leadCode}`,
    });

    return {
      callLog: {
        ...savedCall,
        lead: this.applyLeadPhoneMasking(savedCall.lead, actor),
      },
      followUp,
      task,
    };
  }

  async releaseCallLock(callId, actor) {
    const call = await callRepository.findCallById(callId);
    if (!call) throw new ApiError(404, 'Call not found');
    const leadId = call.lead?.id || call.lead;
    await callRepository.releaseLeadCallLock(leadId);
    await systemService.recordAudit({
      actor,
      action: 'CALL_LOCK_RELEASED',
      entityType: 'CallLog',
      entityId: callId,
      summary: `Released call lock on call ${call.callCode}`,
    });
    return { released: true };
  }

  async listCalls(query = {}, actor) {
    const filter = {};
    const canViewAll =
      actor.role === ROLES.SUPER_ADMIN ||
      (actor.permissions || []).includes(PERMISSIONS.CALLS_VIEW_ALL);

    if (!canViewAll) {
      filter.agent = actor.id;
    } else if (query.agentId) {
      filter.agent = query.agentId;
    }

    if (query.leadId) filter.lead = query.leadId;
    if (query.campaignId) filter.campaign = query.campaignId;
    if (query.outcome) filter.outcome = String(query.outcome).toUpperCase();
    if (query.verificationStatus) filter.verificationStatus = String(query.verificationStatus).toUpperCase();

    const result = await callRepository.listCalls(filter, query);
    result.items = result.items.map((item) => ({
      ...item,
      lead: this.applyLeadPhoneMasking(item.lead, actor),
    }));
    return result;
  }

  /**
   * Idempotent Cloud Telephony Webhook Handler (Phase 2).
   */
  async handleTelephonyWebhook(provider, payload, headers) {
    const cfg = await cloudTelephonyAdapter.getConfig();
    if (!cloudTelephonyAdapter.verifyWebhookSignature(headers, cfg.config?.configPublic?.webhookSecret)) {
      throw new ApiError(401, 'Invalid telephony webhook signature');
    }

    const event = cloudTelephonyAdapter.normalizeWebhookEvent({
      ...payload,
      providerName: provider || payload.providerName,
    });

    if (!event.providerCallId) {
      throw new ApiError(400, 'providerCallId is required in webhook payload');
    }

    const callLog = await callRepository.findByProviderCallId(event.providerCallId);
    if (!callLog) {
      throw new ApiError(404, `No call session matched providerCallId: ${event.providerCallId}`);
    }

    if ((callLog.webhookEventIds || []).includes(event.eventId)) {
      return { deduplicated: true, callLog };
    }

    const updated = await callRepository.updateCall(callLog.id, {
      status: event.status,
      ...(event.outcome !== 'PENDING' ? { outcome: event.outcome } : {}),
      verificationStatus: 'PROVIDER_CONFIRMED',
      durationSeconds: event.durationSeconds || callLog.durationSeconds,
      endedAt: ['COMPLETED', 'BUSY', 'NO_ANSWER', 'FAILED'].includes(event.status) ? event.endedAt : null,
      webhookEventIds: [...(callLog.webhookEventIds || []), event.eventId],
    });

    if (['COMPLETED', 'BUSY', 'NO_ANSWER', 'FAILED'].includes(event.status)) {
      const leadId = callLog.lead?.id || callLog.lead;
      await callRepository.releaseLeadCallLock(leadId);
      if (event.status === 'COMPLETED' && event.durationSeconds > 0) {
        const lead = await leadRepository.findById(leadId);
        if (lead) {
          await leadRepository.updateLead(leadId, {
            connectedCallsCount: (lead.connectedCallsCount || 0) + 1,
          });
        }
      }
    }

    return { deduplicated: false, callLog: updated };
  }

  // --- Phase 3: Recording Sync & AI Review ---
  async syncCallRecording(callId, file, body = {}, actor) {
    const call = await callRepository.findCallById(callId);
    if (!call) throw new ApiError(404, 'Call not found');

    const stored = await callIntelligenceAdapter.storeEncryptedRecording({
      file,
      source: String(body.source || 'SAMSUNG_NATIVE_SYNC').toUpperCase(),
      deviceModel: body.deviceModel || '',
      lawfulNoticeConfirmed:
        body.lawfulNoticeConfirmed === true || body.lawfulNoticeConfirmed === 'true',
    });

    const updated = await callRepository.updateCall(callId, stored);

    await systemService.recordAudit({
      actor,
      action: 'CALL_RECORDING_SYNCED',
      entityType: 'CallLog',
      entityId: callId,
      summary: `${actor.name} synced encrypted recording (${stored.recordingSource}) for ${call.callCode}`,
    });

    return updated;
  }

  async downloadPrivateRecording(callId, actor) {
    const call = await callRepository.findCallById(callId);
    if (!call) throw new ApiError(404, 'Call not found');
    if (!call.recordingStorageKey) {
      throw new ApiError(404, 'No recording available for this call');
    }

    const buffer = readDecryptedRecording(call.recordingStorageKey);
    if (!buffer) throw new ApiError(404, 'Encrypted recording file missing');

    await systemService.recordAudit({
      actor,
      action: 'CALL_RECORDING_ACCESSED',
      entityType: 'CallLog',
      entityId: callId,
      summary: `${actor.name} accessed private recording for ${call.callCode}`,
    });

    return {
      buffer,
      mimeType: call.recordingMimeType || 'audio/mpeg',
      filename: `${call.callCode}.mp3`,
    };
  }

  async runAiIntelligence(callId, actor) {
    const call = await callRepository.findCallById(callId);
    if (!call) throw new ApiError(404, 'Call not found');
    const leadId = call.lead?.id || call.lead;
    const lead = await leadRepository.findById(leadId);

    const aiPayload = await callIntelligenceAdapter.generateReviewableInsights(call, lead);
    const updated = await callRepository.updateCall(callId, aiPayload);

    await systemService.recordAudit({
      actor,
      action: 'CALL_AI_ANALYZED',
      entityType: 'CallLog',
      entityId: callId,
      summary: `${actor.name} triggered AI intelligence (${aiPayload.aiStatus}) on ${call.callCode}`,
    });

    return updated;
  }

  async reviewAiInsights(callId, actor) {
    const call = await callRepository.findCallById(callId);
    if (!call) throw new ApiError(404, 'Call not found');

    const updated = await callRepository.updateCall(callId, {
      aiStatus: 'REVIEWED',
      'aiInsights.reviewedBy': actor.id,
      'aiInsights.reviewedAt': new Date(),
    });

    await systemService.recordAudit({
      actor,
      action: 'CALL_AI_REVIEWED',
      entityType: 'CallLog',
      entityId: callId,
      summary: `${actor.name} reviewed AI insights for ${call.callCode}`,
    });

    return updated;
  }

  // --- Follow-Up Management ---
  async listFollowUps(query = {}, actor) {
    const filter = {};
    const canViewAll =
      actor.role === ROLES.SUPER_ADMIN ||
      (actor.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);

    if (!canViewAll) {
      filter.assignedTo = actor.id;
    } else if (query.assignedTo) {
      filter.assignedTo = query.assignedTo;
    }

    const items = await callRepository.listFollowUpsDetailed(filter);
    const now = Date.now();
    const maskedItems = items.map((f) => ({
      ...f,
      lead: this.applyLeadPhoneMasking(f.lead, actor),
      isOverdue: f.status === 'PENDING' && new Date(f.scheduledAt).getTime() < now,
    }));

    return {
      upcoming: maskedItems.filter((f) => f.status === 'PENDING' && !f.isOverdue),
      overdue: maskedItems.filter((f) => f.status === 'PENDING' && f.isOverdue),
      completed: maskedItems.filter((f) => f.status === 'COMPLETED'),
      all: maskedItems,
    };
  }

  async rescheduleFollowUp(id, { scheduledAt, reason = '' }, actor) {
    const existing = await callRepository.findFollowUpById(id);
    if (!existing) throw new ApiError(404, 'Follow-up not found');

    const nextDate = new Date(scheduledAt);
    if (Number.isNaN(nextDate.getTime())) {
      throw new ApiError(400, 'Valid follow-up date & time is required');
    }

    const historyEntry = {
      fromDate: existing.scheduledAt,
      toDate: nextDate,
      reason: String(reason).trim(),
      rescheduledBy: actor.id,
      rescheduledAt: new Date(),
    };

    const updated = await callRepository.updateFollowUpById(id, {
      scheduledAt: nextDate,
      status: 'PENDING',
      $push: { rescheduleHistory: historyEntry },
    });

    const leadId = existing.lead?.id || existing.lead;
    await leadRepository.updateLead(leadId, { nextFollowUpAt: nextDate });
    await leadRepository.createActivity({
      lead: leadId,
      actor: actor.id,
      activityType: 'FOLLOWUP_SCHEDULED',
      title: 'Follow-up Rescheduled',
      description: `${actor.name} rescheduled follow-up to ${nextDate.toLocaleString()}${reason ? ` (${reason})` : ''}`,
    });

    await systemService.recordAudit({
      actor,
      action: 'FOLLOWUP_RESCHEDULED',
      entityType: 'FollowUp',
      entityId: id,
      summary: `${actor.name} rescheduled follow-up for ${existing.lead?.leadCode || leadId}`,
    });

    return updated;
  }

  async completeFollowUp(id, { outcome = '' }, actor) {
    const existing = await callRepository.findFollowUpById(id);
    if (!existing) throw new ApiError(404, 'Follow-up not found');

    const updated = await callRepository.updateFollowUpById(id, {
      status: 'COMPLETED',
      completedAt: new Date(),
      ...(outcome ? { outcome } : {}),
    });

    await systemService.recordAudit({
      actor,
      action: 'FOLLOWUP_COMPLETED',
      entityType: 'FollowUp',
      entityId: id,
      summary: `${actor.name} completed follow-up for ${existing.lead?.leadCode || existing.lead}`,
    });

    return updated;
  }

  async escalateOverdueFollowUps(actor) {
    const allPending = await callRepository.listFollowUpsDetailed({ status: 'PENDING' });
    const now = Date.now();
    const overdue = allPending.filter((f) => new Date(f.scheduledAt).getTime() < now && !f.escalatedAt);

    for (const item of overdue) {
      await callRepository.updateFollowUpById(item.id, {
        priority: 'ESCALATED',
        escalatedAt: new Date(),
        escalatedTo: actor.id,
      });

      await systemService.notifyAdmins({
        type: 'FOLLOWUP_ESCALATED',
        title: 'Overdue Follow-up Escalated',
        message: `Follow-up for ${item.lead?.customerName || 'Lead'} (assigned to ${item.assignedTo?.name || 'Agent'}) is overdue and escalated.`,
        linkPath: '/admin/follow-ups',
        relatedEntityType: 'FollowUp',
        relatedEntityId: item.id,
      });
    }

    await systemService.recordAudit({
      actor,
      action: 'OVERDUE_FOLLOWUPS_ESCALATED',
      entityType: 'FollowUp',
      entityId: 'batch',
      summary: `${actor.name} escalated ${overdue.length} overdue follow-up(s) to Admin`,
    });

    return { escalatedCount: overdue.length };
  }
}

module.exports = new CallService();
