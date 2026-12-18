const ApiError = require('../utils/ApiError');
const { generateCode } = require('../utils/helpers');
const { PERMISSIONS, ROLES } = require('../config/permissions');
const leadRepository = require('../repositories/lead.repository');
const propertyRepository = require('../repositories/property.repository');
const systemService = require('./system.service');
const { applyLeadPhoneMasking } = require('../utils/phoneMasker');

class LeadService {
  buildLeadFilter(query = {}, actor) {
    const filter = {};

    const canViewAll =
      actor.role === ROLES.SUPER_ADMIN ||
      (actor.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);

    if (!canViewAll) {
      filter.assignedEmployee = actor.id;
    } else if (query.assignedEmployee) {
      filter.assignedEmployee = query.assignedEmployee;
    }

    if (query.status) filter.status = String(query.status).toUpperCase();
    if (query.source) filter.source = String(query.source).toUpperCase();
    if (query.temperature) filter.temperature = String(query.temperature).toUpperCase();

    if (query.search) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { customerName: regex },
        { phone: regex },
        { email: regex },
        { leadCode: regex },
        { preferredLocation: regex },
      ];
    }

    return filter;
  }

  async listLeads(query = {}, actor) {
    const filter = this.buildLeadFilter(query, actor);
    const result = await leadRepository.listLeads(filter, query);
    result.items = result.items.map((item) => applyLeadPhoneMasking(item, actor));
    return result;
  }

  async getLeadById(id, actor) {
    const lead = await leadRepository.findByIdDetailed(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    const canViewAll =
      actor.role === ROLES.SUPER_ADMIN ||
      (actor.permissions || []).includes(PERMISSIONS.LEADS_VIEW_ALL);

    if (!canViewAll && String(lead.assignedEmployee?.id || lead.assignedEmployee) !== String(actor.id)) {
      throw new ApiError(403, 'You can only view leads assigned to you');
    }

    return applyLeadPhoneMasking(lead, actor);
  }

  async createLead(payload, actor) {
    const duplicate = await leadRepository.findDuplicateByPhoneOrEmail(payload.phone, payload.email);

    const lead = await leadRepository.createLead({
      leadCode: generateCode('HV-LEAD'),
      customerName: payload.customerName,
      phone: payload.phone,
      email: payload.email || '',
      source: String(payload.source || 'PHONE_CALL').toUpperCase(),
      interestedProperty: payload.interestedProperty || null,
      budgetMin: Number(payload.budgetMin) || 0,
      budgetMax: Number(payload.budgetMax) || 0,
      budgetLabel: payload.budgetLabel || '',
      preferredLocation: payload.preferredLocation || '',
      configuration: payload.configuration || '',
      assignedEmployee: payload.assignedEmployee || actor.id,
      channelPartner: payload.channelPartner || null,
      temperature: String(payload.temperature || 'WARM').toUpperCase(),
      status: String(payload.status || 'NEW').toUpperCase(),
      nextFollowUpAt: payload.nextFollowUpAt ? new Date(payload.nextFollowUpAt) : null,
      notes: payload.notes || '',
      isPotentialDuplicate: Boolean(duplicate),
      duplicateOfLead: duplicate ? duplicate.id : null,
    });

    await leadRepository.createActivity({
      lead: lead.id,
      property: lead.interestedProperty?.id || null,
      actor: actor.id,
      activityType: 'LEAD_CREATED',
      title: 'Lead Created',
      description: `${actor.name} created lead ${lead.leadCode} via ${lead.source}`,
    });

    await systemService.recordAudit({
      actor,
      action: 'LEAD_CREATED',
      entityType: 'Lead',
      entityId: lead.id,
      summary: `${actor.name} created lead ${lead.leadCode} (${lead.customerName})`,
    });

    return { lead, duplicateDetected: Boolean(duplicate), existingLeadId: duplicate?.id || null };
  }

  /**
   * Public Website Enquiry -> Automatic CRM Lead creation / duplicate linkage.
   */
  async handleWebsiteEnquiry(payload) {
    const customerName = String(payload.customerName || '').trim();
    const phone = String(payload.phone || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const preferredLocation = String(payload.preferredLocation || '').trim();
    const requirement = String(payload.configuration || payload.propertyRequirement || '').trim();
    const rawMessage = String(payload.message || '').trim();
    const message = [
      preferredLocation ? `Preferred location: ${preferredLocation}` : '',
      requirement ? `Requirement: ${requirement}` : '',
      rawMessage,
    ]
      .filter(Boolean)
      .join(' | ');
    const propertyIdOrSlug = payload.propertyId || payload.interestedProperty || '';

    if (!customerName || !phone) {
      throw new ApiError(400, 'Customer name and mobile number are required');
    }

    let property = null;
    if (propertyIdOrSlug) {
      property = await propertyRepository.findByIdOrSlug(propertyIdOrSlug);
      if (!property || property.approvalStatus !== 'APPROVED' || property.publishingStatus !== 'PUBLISHED') {
        throw new ApiError(404, 'Interested property is unavailable or not published');
      }
    }

    const existingLead = await leadRepository.findDuplicateByPhoneOrEmail(phone, email);

    if (existingLead) {
      const additionalIds = new Set(
        (existingLead.additionalInterestedProperties || []).map((id) => String(id))
      );
      if (property && String(existingLead.interestedProperty) !== String(property.id)) {
        additionalIds.add(String(property.id));
      }

      const updated = await leadRepository.updateLead(existingLead.id, {
        enquiryCount: (existingLead.enquiryCount || 1) + 1,
        additionalInterestedProperties: Array.from(additionalIds),
        notes: existingLead.notes
          ? `${existingLead.notes}\n[Website Enquiry]: ${message}`
          : `[Website Enquiry]: ${message}`,
      });

      await leadRepository.createActivity({
        lead: existingLead.id,
        property: property?.id || null,
        activityType: 'WEBSITE_ENQUIRY',
        title: 'Repeat Website Enquiry Recorded',
        description: `${customerName} submitted a website enquiry${property ? ` for ${property.title}` : ''}: "${message || 'Requested callback'}"`,
        metadata: { source: 'WEBSITE', phone, email, duplicateMatched: true },
      });

      await systemService.notify({
        recipient: existingLead.assignedEmployee || property?.assignedSalesperson?.id || null,
        targetRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
        type: 'WEBSITE_ENQUIRY',
        title: 'New Website Enquiry (Existing Lead)',
        message: `${customerName} enquired${property ? ` on "${property.title}"` : ''}. Attached to ${existingLead.leadCode}.`,
        linkPath: `/admin/leads?highlight=${existingLead.id}`,
        relatedEntityType: 'Lead',
        relatedEntityId: existingLead.id,
      });

      return {
        mode: 'EXISTING_LEAD_UPDATED',
        lead: updated,
        message: 'Thank you! Your enquiry has been received and assigned to our property advisor.',
      };
    }

    const assignedEmployeeId =
      property?.assignedSalesperson?.id || property?.submittedBy?.id || null;

    const newLead = await leadRepository.createLead({
      leadCode: generateCode('HV-LEAD'),
      customerName,
      phone,
      email,
      source: 'WEBSITE',
      interestedProperty: property?.id || null,
      preferredLocation: preferredLocation || (property ? `${property.locality}, ${property.city}` : ''),
      configuration: requirement || property?.configuration || '',
      budgetLabel: property
        ? property.listingType === 'RENT'
          ? `Rent ₹${property.rent.toLocaleString('en-IN')}/mo`
          : `₹${property.price.toLocaleString('en-IN')}`
        : '',
      assignedEmployee: assignedEmployeeId,
      temperature: 'HOT',
      status: 'NEW',
      notes: message ? `[Website Enquiry]: ${message}` : '[Website Enquiry]',
    });

    await leadRepository.createActivity({
      lead: newLead.id,
      property: property?.id || null,
      activityType: 'WEBSITE_ENQUIRY',
      title: 'Website Enquiry Lead Created',
      description: `${customerName} (${phone}) enquired via public website${property ? ` for ${property.title} (${property.propertyCode})` : ''}.`,
      metadata: { source: 'WEBSITE', email, message },
    });

    await systemService.notify({
      recipient: assignedEmployeeId,
      targetRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
      type: 'WEBSITE_ENQUIRY',
      title: 'New Website Lead',
      message: `${customerName} enquired${property ? ` about "${property.title}"` : ''}. Lead ${newLead.leadCode} created.`,
      linkPath: `/admin/leads?highlight=${newLead.id}`,
      relatedEntityType: 'Lead',
      relatedEntityId: newLead.id,
    });

    await systemService.recordAudit({
      action: 'WEBSITE_ENQUIRY_LEAD_CREATED',
      entityType: 'Lead',
      entityId: newLead.id,
      summary: `Public website enquiry created lead ${newLead.leadCode} for ${customerName}`,
    });

    return {
      mode: 'NEW_LEAD_CREATED',
      lead: newLead,
      message: 'Thank you! Your enquiry has been submitted. A Homevilla advisor will contact you shortly.',
    };
  }

  async updateLead(id, payload, actor) {
    const existing = await this.getLeadById(id, actor);
    const updates = { ...payload };
    delete updates.leadCode;

    const updated = await leadRepository.updateLead(existing.id, updates);

    await leadRepository.createActivity({
      lead: existing.id,
      actor: actor.id,
      activityType: 'NOTE_ADDED',
      title: 'Lead Details Updated',
      description: `${actor.name} updated lead details`,
    });

    return updated;
  }

  async updateStatus(id, { status, temperature, lostReason }, actor) {
    const existing = await this.getLeadById(id, actor);
    const nextStatus = String(status).toUpperCase();

    const updates = { status: nextStatus };
    if (temperature) updates.temperature = String(temperature).toUpperCase();
    if (lostReason !== undefined) updates.lostReason = lostReason;

    const updated = await leadRepository.updateLead(existing.id, updates);

    await leadRepository.createActivity({
      lead: existing.id,
      actor: actor.id,
      activityType: 'STATUS_CHANGED',
      title: `Status changed to ${nextStatus}`,
      description: `${actor.name} moved lead from ${existing.status} to ${nextStatus}`,
      metadata: { from: existing.status, to: nextStatus },
    });

    await systemService.recordAudit({
      actor,
      action: 'LEAD_STATUS_UPDATED',
      entityType: 'Lead',
      entityId: existing.id,
      summary: `${actor.name} updated ${existing.leadCode} status to ${nextStatus}`,
    });

    return updated;
  }

  async assignLead(id, assignedEmployeeId, actor) {
    const existing = await leadRepository.findByIdDetailed(id);
    if (!existing) throw new ApiError(404, 'Lead not found');

    const updated = await leadRepository.updateLead(existing.id, {
      assignedEmployee: assignedEmployeeId,
    });

    await leadRepository.createActivity({
      lead: existing.id,
      actor: actor.id,
      activityType: 'ASSIGNED',
      title: 'Lead Assigned',
      description: `${actor.name} assigned lead to ${updated.assignedEmployee?.name || 'team member'}`,
    });

    if (assignedEmployeeId) {
      await systemService.notify({
        recipient: assignedEmployeeId,
        type: 'LEAD_ASSIGNED',
        title: 'New Lead Assigned',
        message: `Lead ${existing.leadCode} (${existing.customerName}) has been assigned to you.`,
        linkPath: `/admin/leads?highlight=${existing.id}`,
        relatedEntityType: 'Lead',
        relatedEntityId: existing.id,
      });
    }

    return updated;
  }

  async addNote(id, noteText, actor) {
    const existing = await this.getLeadById(id, actor);
    if (!noteText || !String(noteText).trim()) {
      throw new ApiError(400, 'Note text is required');
    }

    const activity = await leadRepository.createActivity({
      lead: existing.id,
      actor: actor.id,
      activityType: 'NOTE_ADDED',
      title: 'Note Added',
      description: String(noteText).trim(),
    });

    return activity;
  }

  async scheduleFollowUp(id, payload, actor) {
    const existing = await this.getLeadById(id, actor);
    const scheduledAt = new Date(payload.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new ApiError(400, 'Valid follow-up date & time is required');
    }

    const followUp = await leadRepository.createFollowUp({
      lead: existing.id,
      assignedTo: payload.assignedTo || existing.assignedEmployee?.id || actor.id,
      createdBy: actor.id,
      channel: String(payload.channel || 'CALL').toUpperCase(),
      scheduledAt,
      outcome: payload.notes || '',
    });

    await leadRepository.updateLead(existing.id, { nextFollowUpAt: scheduledAt });

    await leadRepository.createActivity({
      lead: existing.id,
      actor: actor.id,
      activityType: 'FOLLOWUP_SCHEDULED',
      title: `${followUp.channel} Follow-up Scheduled`,
      description: `${actor.name} scheduled follow-up for ${scheduledAt.toLocaleString()}`,
    });

    return followUp;
  }
}

module.exports = new LeadService();
